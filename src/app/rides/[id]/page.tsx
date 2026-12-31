'use client';
import { useEffect, useState, useMemo, use } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Car,
  MapPin,
  Clock,
  Users,
  ArrowLeft,
  Star,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Leaf,
  MessageSquare,
  Send,
  Phone,
  AlertCircle,
  ShieldCheck,
  Play,
  Flag,
} from 'lucide-react';
import type { MapPin as IMapPin } from '@/components/map/MapComponent';

const MapComponent = dynamic(() => import('@/components/map/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="h-[240px] w-full rounded-2xl bg-green-900/40 border border-green-800 flex items-center justify-center text-green-400 text-sm">
      Loading route preview...
    </div>
  ),
});

interface Booking {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  seatsBooked: number;
  rider: {
    id: string;
    name: string;
    email: string;
    gender: string;
    phone?: string;
  };
}

interface Message {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
  };
}

interface Ride {
  id: string;
  driverId: string;
  pickupLocality: string;
  pickupLat: number;
  pickupLng: number;
  pickupAddress: string;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  departureTime: string;
  availableSeats: number;
  totalSeats: number;
  fuelContribution: number;
  femaleOnly: boolean;
  notes?: string;
  status: 'OPEN' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  distanceKm: number;
  vehicle: {
    type: string;
    make: string;
    model: string;
    color: string;
    plateNumber: string;
    totalSeats: number;
  };
  driver: {
    id: string;
    name: string;
    email: string;
    gender: string;
    phone?: string;
    greenPoints: number;
  };
  bookings: Booking[];
  messages: Message[];
}

export default function RideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const rideId = resolvedParams.id;

  const [ride, setRide] = useState<Ride | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Fetch ride details & current user
  async function loadData() {
    try {
      const [rideRes, userRes] = await Promise.all([
        fetch(`/api/rides/${rideId}`),
        fetch('/api/auth/me'),
      ]);

      if (rideRes.ok) {
        const data = await rideRes.json();
        setRide(data.ride);
      }
      if (userRes.ok) {
        const u = await userRes.json();
        setCurrentUserId(u.user?.id || '');

      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // Poll ride updates and chat every 4 seconds for live ride coordination
    const interval = setInterval(() => {
      fetch(`/api/rides/${rideId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.ride) setRide(d.ride);
        })
        .catch(() => {});
    }, 4000);

    return () => clearInterval(interval);
  }, [rideId]);

  // Request to join ride (for riders)
  async function handleBookRide() {
    setBookingLoading(true);
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rideId, seatsBooked: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to request ride');
      } else {
        setActionSuccess('Ride request sent to driver! Awaiting confirmation.');
        loadData();
      }
    } catch {
      setActionError('Network error. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  }

  // Update booking status (for driver accepting/rejecting)
  async function handleBookingStatus(bookingId: string, status: string) {
    try {
      const res = await fetch('/api/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, status }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Update ride status (for driver starting / completing ride)
  async function handleRideStatus(status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED') {
    try {
      const res = await fetch(`/api/rides/${rideId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Send coordination chat message
  async function handleSendMessage(e?: React.FormEvent, customText?: string) {
    if (e) e.preventDefault();
    const textToSend = customText || chatMessage;
    if (!textToSend.trim() || sendingMsg) return;

    setSendingMsg(true);
    try {
      const res = await fetch(`/api/rides/${rideId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textToSend }),
      });
      if (res.ok) {
        setChatMessage('');
        loadData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSendingMsg(false);
    }
  }

  const isDriver = useMemo(() => {
    return ride?.driverId === currentUserId;
  }, [ride, currentUserId]);

  const userBooking = useMemo(() => {
    return ride?.bookings.find((b) => b.rider?.id === currentUserId);
  }, [ride, currentUserId]);

  const mapPins: IMapPin[] = useMemo(() => {
    if (!ride) return [];
    return [
      {
        id: 'pickup',
        label: ride.pickupLocality,
        sublabel: ride.pickupAddress,
        lat: ride.pickupLat,
        lng: ride.pickupLng,
        type: 'pickup',
      },
    ];
  }, [ride]);

  if (loading) {
    return (
      <div className="min-h-screen bg-green-950 flex flex-col items-center justify-center text-white p-4">
        <Car size={42} className="text-green-400 mb-3 animate-bounce" />
        <p className="text-green-300 font-medium">Loading ride coordination...</p>
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="min-h-screen bg-green-950 flex flex-col items-center justify-center text-white p-4">
        <AlertCircle size={48} className="text-red-400 mb-3" />
        <h2 className="text-xl font-bold mb-2">Ride Not Found</h2>
        <p className="text-green-400 text-sm mb-4">This commute might have ended or been cancelled.</p>
        <Link href="/rides" className="px-5 py-2.5 bg-green-500 text-green-950 font-bold rounded-xl text-sm">
          Back to Rides
        </Link>
      </div>
    );
  }

  const co2Saved = ((ride.distanceKm || 10) * 0.21).toFixed(1);

  return (
    <div className="min-h-screen bg-green-950 text-white pb-32">
      {/* Top Navbar */}
      <div className="bg-green-900/90 backdrop-blur-md border-b border-green-800 px-4 py-3 sticky top-0 z-20">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <Link href="/rides" className="p-1 rounded-lg hover:bg-green-800 transition-colors">
              <ArrowLeft size={20} className="text-green-400" />
            </Link>
            <div>
              <h1 className="font-bold text-base leading-tight">Ride Coordination</h1>
              <p className="text-xs text-green-400">
                {ride.pickupLocality} &rarr; VIT Bibwewadi
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider border ${
              ride.status === 'OPEN'
                ? 'bg-emerald-950 text-emerald-400 border-emerald-600'
                : ride.status === 'ACTIVE'
                ? 'bg-blue-950 text-blue-400 border-blue-600 animate-pulse'
                : ride.status === 'COMPLETED'
                ? 'bg-purple-950 text-purple-400 border-purple-600'
                : 'bg-gray-900 text-gray-400 border-gray-700'
            }`}
          >
            {ride.status === 'OPEN'
              ? 'Seats Open'
              : ride.status === 'ACTIVE'
              ? 'Ride In Progress'
              : ride.status === 'COMPLETED'
              ? 'Completed'
              : 'Cancelled'}
          </span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* Route Preview Map */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-green-300 px-1">
            <span className="font-medium flex items-center gap-1">
              <MapPin size={13} className="text-green-400" />
              Live Route: {ride.pickupLocality} &rarr; VIT Pune, Bibwewadi
            </span>
            <span className="text-green-400 font-bold">{ride.distanceKm} km</span>
          </div>
          <MapComponent pins={mapPins} height="220px" center={{ lat: ride.pickupLat, lng: ride.pickupLng }} zoom={12} />
        </div>

        {/* Core Ride Card */}
        <div className="bg-green-900/40 border border-green-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-extrabold text-xl">{ride.pickupLocality}</span>
                {ride.femaleOnly && (
                  <span className="text-xs font-semibold bg-pink-900/60 text-pink-300 border border-pink-700 px-2 py-0.5 rounded-full">
                    👩 Female Only
                  </span>
                )}
              </div>
              <p className="text-xs text-green-400">{ride.pickupAddress}</p>
            </div>

            <div className="text-right bg-green-950/70 border border-green-800 px-3 py-1.5 rounded-xl">
              <span className="text-green-400 font-extrabold text-lg">₹{ride.fuelContribution}</span>
              <div className="text-[10px] text-green-500 uppercase">per person</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center mb-4">
            <div className="bg-green-950/60 border border-green-800/80 rounded-xl p-3">
              <Clock size={16} className="text-green-400 mx-auto mb-1" />
              <div className="text-[10px] text-green-500 uppercase font-semibold">Departure</div>
              <div className="font-bold text-sm text-white">
                {new Date(ride.departureTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-[10px] text-green-400">
                {new Date(ride.departureTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </div>
            </div>

            <div className="bg-green-950/60 border border-green-800/80 rounded-xl p-3">
              <Users size={16} className="text-green-400 mx-auto mb-1" />
              <div className="text-[10px] text-green-500 uppercase font-semibold">Seats</div>
              <div className="font-bold text-sm text-white">
                {ride.availableSeats} of {ride.totalSeats}
              </div>
              <div className="text-[10px] text-green-400">Available</div>
            </div>

            <div className="bg-green-950/60 border border-green-800/80 rounded-xl p-3">
              <Car size={16} className="text-green-400 mx-auto mb-1" />
              <div className="text-[10px] text-green-500 uppercase font-semibold">Vehicle</div>
              <div className="font-bold text-sm text-white">{ride.vehicle.type}</div>
              <div className="text-[10px] text-green-400 capitalize">{ride.vehicle.make}</div>
            </div>
          </div>

          {/* Eco Banner */}
          <div className="bg-gradient-to-r from-emerald-950 to-green-900 border border-emerald-800/80 rounded-xl p-3 flex items-center gap-3">
            <Leaf size={22} className="text-emerald-400 flex-shrink-0" />
            <div className="text-xs text-emerald-200">
              Carpooling this route saves <strong className="text-white font-bold">{co2Saved} kg of CO₂</strong> and
              rewards passengers with <strong className="text-yellow-400">+10 Green Points</strong>!
            </div>
          </div>

          {/* Notes */}
          {ride.notes && (
            <div className="mt-4 pt-3 border-t border-green-800/80 text-xs">
              <span className="text-green-400 font-semibold">Driver Notes: </span>
              <span className="text-green-200">{ride.notes}</span>
            </div>
          )}
        </div>

        {/* Driver Profile & Vehicle Card */}
        <div className="bg-green-900/40 border border-green-800 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Driver Details</span>
            <span className="text-xs bg-green-800/60 text-green-300 px-2 py-0.5 rounded-full flex items-center gap-1">
              <ShieldCheck size={12} className="text-green-400" /> VIT Verified Community
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-green-600 to-emerald-500 flex items-center justify-center text-lg font-black shadow-md">
              {ride.driver.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-bold text-white truncate">{ride.driver.name}</p>
                {isDriver && (
                  <span className="text-[10px] bg-green-400 text-green-950 font-bold px-1.5 py-0.5 rounded">You</span>
                )}
              </div>
              <p className="text-xs text-green-400 truncate">{ride.driver.email}</p>
              <p className="text-xs text-yellow-400 flex items-center gap-1 mt-0.5">
                <Star size={11} className="fill-yellow-400" /> {ride.driver.greenPoints} Green Points
              </p>
            </div>
            {ride.driver.phone && (
              <a
                href={`tel:${ride.driver.phone}`}
                className="p-2.5 rounded-xl bg-green-800/80 hover:bg-green-700 text-green-300 transition-colors"
                title="Call Driver"
              >
                <Phone size={16} />
              </a>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-green-800/80 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-green-500">Vehicle:</span>{' '}
              <span className="text-white font-medium">
                {ride.vehicle.color} {ride.vehicle.make} {ride.vehicle.model}
              </span>
            </div>
            <div>
              <span className="text-green-500">Reg No:</span>{' '}
              <span className="text-white font-mono font-medium">{ride.vehicle.plateNumber}</span>
            </div>
          </div>
        </div>

        {/* Driver Lifecycle Controls (Only visible to Ride Host/Driver) */}
        {isDriver && (
          <div className="bg-green-900/50 border border-green-600/80 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-green-300 flex items-center gap-2">
                <Car size={16} className="text-green-400" /> Driver Commute Controls
              </h3>
              <span className="text-xs text-green-400">Manage Ride & Passengers</span>
            </div>

            {/* Ride state actions */}
            <div className="flex flex-wrap gap-2">
              {ride.status === 'OPEN' && (
                <button
                  onClick={() => handleRideStatus('ACTIVE')}
                  className="flex-1 py-2.5 px-4 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Play size={14} /> Start Ride (Departing)
                </button>
              )}
              {ride.status === 'ACTIVE' && (
                <button
                  onClick={() => handleRideStatus('COMPLETED')}
                  className="flex-1 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Flag size={14} /> Complete Ride (Arrived at VIT)
                </button>
              )}
              {ride.status !== 'COMPLETED' && ride.status !== 'CANCELLED' && (
                <button
                  onClick={() => handleRideStatus('CANCELLED')}
                  className="py-2.5 px-3 bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-800 font-semibold rounded-xl text-xs"
                >
                  Cancel Ride
                </button>
              )}
            </div>

            {/* Passenger Booking Requests List */}
            <div className="space-y-2 pt-2 border-t border-green-800">
              <div className="text-xs font-semibold text-green-300">
                Passenger Requests ({ride.bookings.length})
              </div>
              {ride.bookings.length === 0 ? (
                <p className="text-xs text-green-500 italic">No passenger requests yet for this ride.</p>
              ) : (
                <div className="space-y-2">
                  {ride.bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-green-950/70 border border-green-800 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {booking.rider?.name}
                          <span className="text-[10px] text-green-400">({booking.rider?.gender})</span>
                        </div>
                        <div className="text-[11px] text-green-500">{booking.rider?.email}</div>
                      </div>

                      <div className="flex items-center gap-2">
                        {booking.status === 'PENDING' ? (
                          <>
                            <button
                              onClick={() => handleBookingStatus(booking.id, 'ACCEPTED')}
                              className="px-2.5 py-1 bg-green-500 hover:bg-green-400 text-green-950 font-bold rounded-lg text-xs"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleBookingStatus(booking.id, 'REJECTED')}
                              className="px-2 py-1 bg-red-900/60 hover:bg-red-800 text-red-300 rounded-lg text-xs"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              booking.status === 'ACCEPTED'
                                ? 'bg-green-900 text-green-300'
                                : booking.status === 'COMPLETED'
                                ? 'bg-blue-900 text-blue-300'
                                : 'bg-red-900/50 text-red-400'
                            }`}
                          >
                            {booking.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Rider Status (When logged in as a rider who booked) */}
        {!isDriver && userBooking && (
          <div className="bg-green-900/60 border border-green-700 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {userBooking.status === 'PENDING' ? (
                <Clock className="text-yellow-400 animate-pulse" size={24} />
              ) : userBooking.status === 'ACCEPTED' ? (
                <CheckCircle2 className="text-green-400" size={24} />
              ) : (
                <XCircle className="text-red-400" size={24} />
              )}
              <div>
                <p className="font-bold text-sm text-white">
                  {userBooking.status === 'PENDING'
                    ? 'Ride Request Pending'
                    : userBooking.status === 'ACCEPTED'
                    ? 'Confirmed Rider!'
                    : userBooking.status === 'COMPLETED'
                    ? 'Commute Completed'
                    : 'Request Not Accepted'}
                </p>
                <p className="text-xs text-green-400">
                  {userBooking.status === 'PENDING'
                    ? 'Waiting for the driver to approve your seat.'
                    : userBooking.status === 'ACCEPTED'
                    ? 'Be ready at pickup spot on departure time!'
                    : ''}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Live Ride Chat / Coordination */}
        <div className="bg-green-900/40 border border-green-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-green-800 pb-2">
            <h3 className="text-sm font-bold text-green-300 flex items-center gap-1.5">
              <MessageSquare size={15} className="text-green-400" />
              Live Ride Coordination
            </h3>
            <span className="text-[11px] text-green-500">Real-time room</span>
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap gap-1.5">
            {[
              "I'm at the pickup spot! 📍",
              'Running 2 mins late ⏳',
              'Car is outside the gate 🚗',
              'Reached VIT campus! 🎓',
            ].map((quick) => (
              <button
                key={quick}
                onClick={() => handleSendMessage(undefined, quick)}
                className="text-[11px] bg-green-950/70 hover:bg-green-800 text-green-300 border border-green-800 px-2.5 py-1 rounded-full transition-colors"
              >
                {quick}
              </button>
            ))}
          </div>

          {/* Messages list */}
          <div className="h-44 overflow-y-auto space-y-2 pr-1 rounded-xl bg-green-950/60 p-3 border border-green-800/80">
            {ride.messages.length === 0 ? (
              <p className="text-xs text-green-600 text-center py-8">
                No coordination messages yet. Chat with the pool group here!
              </p>
            ) : (
              ride.messages.map((msg) => {
                const isMe = msg.sender.id === currentUserId;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="text-[10px] text-green-500 mb-0.5 px-1">{msg.sender.name}</div>
                    <div
                      className={`text-xs px-3 py-1.5 rounded-2xl max-w-[80%] ${
                        isMe
                          ? 'bg-green-500 text-green-950 font-medium rounded-br-none'
                          : 'bg-green-800/90 text-white rounded-bl-none border border-green-700/60'
                      }`}
                    >
                      {msg.content}
                    </div>
                    <div className="text-[9px] text-green-600 mt-0.5 px-1">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Chat input form */}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              placeholder="Message your carpool group..."
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              className="flex-1 bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-green-600 focus:outline-none focus:border-green-400"
            />
            <button
              type="submit"
              disabled={sendingMsg || !chatMessage.trim()}
              className="px-3.5 py-2 bg-green-400 hover:bg-green-300 text-green-950 font-bold rounded-xl text-xs flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <Send size={13} />
            </button>
          </form>
        </div>

        {/* Feedback Messages */}
        {actionError && (
          <div className="p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle size={15} /> {actionError}
          </div>
        )}
        {actionSuccess && (
          <div className="p-3 rounded-xl bg-green-950/80 border border-green-600 text-green-300 text-xs flex items-center gap-2">
            <CheckCircle2 size={15} /> {actionSuccess}
          </div>
        )}
      </div>

      {/* Floating Bottom Booking Action for Riders */}
      {!isDriver && !userBooking && ride.status === 'OPEN' && ride.availableSeats > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-green-900/95 backdrop-blur-md border-t border-green-800 p-4 z-20 shadow-2xl">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-green-400">Total Fuel Contribution</div>
              <div className="text-xl font-extrabold text-white flex items-center">
                <IndianRupee size={18} /> {ride.fuelContribution}
              </div>
            </div>

            <button
              onClick={handleBookRide}
              disabled={bookingLoading}
              className="flex-1 py-3.5 px-6 bg-gradient-to-r from-green-400 to-emerald-400 hover:from-green-300 hover:to-emerald-300 text-green-950 font-extrabold rounded-xl text-sm transition-all shadow-lg active:scale-95 disabled:opacity-50"
            >
              {bookingLoading ? 'Submitting Request...' : 'Request to Join Ride'}
            </button>
          </div>
        </div>
      )}

      {/* Ride Completed/Full Notice */}
      {!isDriver && !userBooking && (ride.status !== 'OPEN' || ride.availableSeats <= 0) && (
        <div className="fixed bottom-0 left-0 right-0 bg-green-950/95 border-t border-green-800 p-4 text-center z-20">
          <p className="text-xs font-semibold text-green-400">
            {ride.availableSeats <= 0
              ? 'This pool has reached maximum capacity.'
              : `This ride is ${ride.status.toLowerCase()}.`}
          </p>
        </div>
      )}
    </div>
  );
}
