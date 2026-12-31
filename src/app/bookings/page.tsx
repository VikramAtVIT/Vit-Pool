'use client';
import { useEffect, useState, type ReactElement } from 'react';
import Link from 'next/link';
import { Car, MapPin, Clock, Users, ArrowLeft, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface Booking {
  id: string; status: string; seatsBooked: number; createdAt: string;
  ride: { id: string; pickupLocality: string; departureTime: string; fuelContribution: number; femaleOnly: boolean; vehicle: { type: string }; driver: { name: string } };
}

const statusConfig: Record<string, { label: string; color: string; icon: ReactElement }> = {
  PENDING: { label: 'Pending', color: 'text-yellow-400 bg-yellow-900/30 border-yellow-700', icon: <AlertCircle size={14} /> },
  ACCEPTED: { label: 'Accepted', color: 'text-green-400 bg-green-900/30 border-green-700', icon: <CheckCircle size={14} /> },
  REJECTED: { label: 'Rejected', color: 'text-red-400 bg-red-900/30 border-red-700', icon: <XCircle size={14} /> },
  CANCELLED: { label: 'Cancelled', color: 'text-gray-400 bg-gray-900/30 border-gray-700', icon: <XCircle size={14} /> },
  COMPLETED: { label: 'Completed', color: 'text-blue-400 bg-blue-900/30 border-blue-700', icon: <CheckCircle size={14} /> },
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/bookings').then(r => r.json()).then(d => { setBookings(d.bookings || []); setLoading(false); });
  }, []);

  async function cancelBooking(bookingId: string) {
    await fetch('/api/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId, status: 'CANCELLED' }) });
    setBookings(bs => bs.map(b => b.id === bookingId ? { ...b, status: 'CANCELLED' } : b));
  }

  return (
    <div className="standalone-page min-h-screen bg-green-950 text-white pb-20">
      <div className="bg-green-900/80 border-b border-green-800 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link href="/dashboard"><ArrowLeft size={20} className="text-green-400" /></Link>
          <h1 className="font-bold text-lg">My Bookings</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="bg-green-900/40 border border-green-800 rounded-xl h-24 animate-pulse" />)}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-16 text-green-600">
            <Car size={48} className="mx-auto mb-3 opacity-30" />
            <p className="mb-4">No bookings yet.</p>
            <Link href="/rides" className="text-green-400 underline text-sm">Browse available rides</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map(booking => {
              const sc = statusConfig[booking.status] || statusConfig.PENDING;
              return (
                <div key={booking.id} className="bg-green-900/40 border border-green-800 rounded-xl p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <MapPin size={15} className="text-green-400" />
                        <span className="font-bold">{booking.ride.pickupLocality}</span>
                        <span className="text-green-500 text-xs">→ VIT Bibwewadi</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-green-500">
                        <span className="flex items-center gap-1"><Clock size={11} />
                          {new Date(booking.ride.departureTime).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="flex items-center gap-1"><Users size={11} /> {booking.seatsBooked} seat(s)</span>
                      </div>
                    </div>
                    <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full border ${sc.color}`}>
                      {sc.icon} {sc.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-green-800">
                    <div className="text-sm">
                      <span className="text-green-400">Driver: </span>
                      <span className="text-white">{booking.ride.driver.name}</span>
                      <span className="text-green-500 ml-2">· ₹{booking.ride.fuelContribution}/person</span>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/rides/${booking.ride.id}`} className="text-xs text-green-400 hover:text-green-300 underline">View</Link>
                      {booking.status === 'PENDING' && (
                        <button onClick={() => cancelBooking(booking.id)} className="text-xs text-red-400 hover:text-red-300">Cancel</button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
