'use client';
import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Car,
  MapPin,
  Clock,
  Users,
  Filter,
  Star,
  ArrowLeft,
  Map as MapIcon,
  List as ListIcon,
  Sparkles,
} from 'lucide-react';
import { PUNE_LOCALITIES } from '@/lib/constants';
import type { MapPin as IMapPin } from '@/components/map/MapComponent';
import CabShareBanner from '@/components/cab-share/CabShareBanner';
import CabShareModal from '@/components/cab-share/CabShareModal';

// Dynamically import map with SSR disabled for Leaflet window compatibility
const MapComponent = dynamic(() => import('@/components/map/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="h-[280px] w-full rounded-2xl bg-green-900/40 border border-green-800 flex items-center justify-center text-green-400 text-sm">
      Loading Pune Commuter Routes Map...
    </div>
  ),
});

interface Ride {
  id: string;
  pickupLocality: string;
  pickupAddress: string;
  departureTime: string;
  availableSeats: number;
  totalSeats: number;
  fuelContribution: number;
  femaleOnly: boolean;
  distanceKm: number;
  vehicle: { type: string; make: string; model: string; color: string };
  driver: { name: string; greenPoints: number };
}

export default function RidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ locality: '', femaleOnly: false, vehicleType: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'both' | 'map' | 'list'>('both');
  const [showCabModal, setShowCabModal] = useState(false);

  async function fetchRides() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.locality) params.set('locality', filters.locality);
    if (filters.femaleOnly) params.set('femaleOnly', 'true');
    if (filters.vehicleType) params.set('vehicleType', filters.vehicleType);
    try {
      const res = await fetch(`/api/rides?${params.toString()}`);
      if (res.ok) setRides((await res.json()).rides);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRides();
  }, [filters]);

  // Construct map pins based on Pune localities with active rides count
  const mapPins: IMapPin[] = useMemo(() => {
    return PUNE_LOCALITIES.map((loc) => {
      const count = rides.filter((r) => r.pickupLocality.toLowerCase() === loc.name.toLowerCase()).length;
      return {
        id: loc.name,
        label: loc.name,
        sublabel: `${count} active ride(s) · ${loc.distKm} km to VIT`,
        lat: loc.lat,
        lng: loc.lng,
        type: filters.locality === loc.name ? 'destination' : 'pickup',
      };
    });
  }, [rides, filters.locality]);

  return (
    <div className="standalone-page min-h-screen bg-green-950 text-white pb-24">
      {/* Header */}
      <div className="bg-green-900/90 backdrop-blur-md border-b border-green-800 px-4 py-3 sticky top-0 z-20">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="p-1 rounded-lg hover:bg-green-800 transition-colors">
              <ArrowLeft size={20} className="text-green-400" />
            </Link>
            <div>
              <h1 className="font-bold text-lg leading-tight">Find a Ride to VIT</h1>
              <p className="text-xs text-green-400">VIT Pune, Bibwewadi Commutes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-green-950 p-1 rounded-lg border border-green-800 flex text-xs">
              <button
                onClick={() => setViewMode(viewMode === 'map' ? 'both' : 'map')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 ${
                  viewMode === 'map' ? 'bg-green-500 text-green-950 font-bold' : 'text-green-400'
                }`}
                title="Toggle Map"
              >
                <MapIcon size={13} />
                <span className="hidden sm:inline">Map</span>
              </button>
              <button
                onClick={() => setViewMode(viewMode === 'list' ? 'both' : 'list')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 ${
                  viewMode === 'list' ? 'bg-green-500 text-green-950 font-bold' : 'text-green-400'
                }`}
                title="Toggle List"
              >
                <ListIcon size={13} />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>

            <button
              onClick={() => setShowFilters((s) => !s)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                showFilters || filters.locality || filters.femaleOnly || filters.vehicleType
                  ? 'bg-green-500 text-green-950 border-green-400'
                  : 'border-green-700 text-green-400 hover:bg-green-900'
              }`}
            >
              <Filter size={14} /> Filters
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        {/* App-Wide Cab Share Alert Banner */}
        <CabShareBanner onOpenBroadcastModal={() => setShowCabModal(true)} />
        {/* Interactive Pune Hub Map */}
        {viewMode !== 'list' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-green-300 px-1">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles size={13} className="text-green-400" />
                Pune Commuter Hubs &rarr; VIT Bibwewadi (Click a pin to filter)
              </span>
              {filters.locality && (
                <button
                  onClick={() => setFilters((f) => ({ ...f, locality: '' }))}
                  className="text-xs text-green-400 hover:underline"
                >
                  Clear Selection ({filters.locality})
                </button>
              )}
            </div>
            <MapComponent
              pins={mapPins}
              height="280px"
              onPinClick={(pin) => {
                setFilters((f) => ({
                  ...f,
                  locality: f.locality === pin.label ? '' : pin.label,
                }));
              }}
            />
          </div>
        )}

        {/* Filter Panel */}
        {showFilters && (
          <div className="bg-green-900/60 border border-green-700/80 rounded-2xl p-4 space-y-3.5 backdrop-blur-sm shadow-lg">
            <div className="flex items-center justify-between border-b border-green-800 pb-2">
              <h3 className="text-sm font-bold text-green-300">Filter Rides</h3>
              <button
                onClick={() => setFilters({ locality: '', femaleOnly: false, vehicleType: '' })}
                className="text-xs text-green-400 hover:text-green-200 underline"
              >
                Reset All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-green-400 mb-1.5 block font-medium">Pickup Area (Pune Locality)</label>
                <select
                  value={filters.locality}
                  onChange={(e) => setFilters((f) => ({ ...f, locality: e.target.value }))}
                  className="w-full bg-green-950/80 border border-green-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-green-400"
                >
                  <option value="">All localities in Pune</option>
                  {PUNE_LOCALITIES.map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name} ({l.distKm} km)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-green-400 mb-1.5 block font-medium">Vehicle Preference</label>
                <select
                  value={filters.vehicleType}
                  onChange={(e) => setFilters((f) => ({ ...f, vehicleType: e.target.value }))}
                  className="w-full bg-green-950/80 border border-green-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-green-400"
                >
                  <option value="">Any Vehicle (Car or Bike)</option>
                  <option value="CAR">Car Pool (4+ Wheelers)</option>
                  <option value="BIKE">Bike Pool (2-Wheeler)</option>
                </select>
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2.5 p-2 rounded-xl bg-pink-950/30 border border-pink-900/50 cursor-pointer hover:bg-pink-950/50 transition-colors">
                <input
                  type="checkbox"
                  id="femaleOnly"
                  checked={filters.femaleOnly}
                  onChange={(e) => setFilters((f) => ({ ...f, femaleOnly: e.target.checked }))}
                  className="w-4 h-4 accent-pink-500 rounded"
                />
                <span className="text-xs sm:text-sm text-pink-300 font-semibold flex items-center gap-1.5">
                  <span>👩‍🎓</span> Female-Only Pool (Safe carpooling exclusively for women)
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Destination Info Pill */}
        <div className="flex items-center justify-between bg-green-900/40 border border-green-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-ping" />
            <span className="text-green-300">
              Campus Destination: <strong className="text-white">VIT Pune, Bibwewadi</strong>
            </span>
          </div>
          <span className="text-xs text-green-400 font-medium">
            {loading ? 'Searching...' : `${rides.length} ride(s)`}
          </span>
        </div>

        {/* Ride Cards List */}
        {viewMode !== 'map' && (
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-green-900/40 border border-green-800 rounded-2xl p-4 animate-pulse h-32"
                  />
                ))}
              </div>
            ) : rides.length === 0 ? (
              <div className="text-center py-16 text-green-600 bg-green-900/20 border border-green-800/50 rounded-2xl p-8">
                <Car size={48} className="mx-auto mb-3 opacity-40 text-green-400" />
                <h3 className="text-base font-bold text-white mb-1">No rides found</h3>
                <p className="text-sm text-green-400 mb-4">
                  No active rides match your selected route or filters right now.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => setFilters({ locality: '', femaleOnly: false, vehicleType: '' })}
                    className="px-4 py-2 bg-green-800 hover:bg-green-700 text-green-200 text-xs rounded-lg transition-colors"
                  >
                    Clear Filters
                  </button>
                  <Link
                    href="/rides/offer"
                    className="px-4 py-2 bg-green-400 hover:bg-green-300 text-green-950 font-bold text-xs rounded-lg transition-colors"
                  >
                    Offer This Ride
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {rides.map((ride) => (
                  <Link
                    key={ride.id}
                    href={`/rides/${ride.id}`}
                    className="block bg-green-900/40 border border-green-800 hover:border-green-400/80 rounded-2xl p-4 sm:p-5 transition-all hover:shadow-xl hover:shadow-green-950/80 hover:-translate-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <MapPin size={17} className="text-green-400 flex-shrink-0" />
                          <span className="font-bold text-base text-white">{ride.pickupLocality}</span>
                          {ride.femaleOnly && (
                            <span className="text-[11px] font-semibold bg-pink-900/60 text-pink-300 border border-pink-700/80 px-2 py-0.5 rounded-full">
                              👩 Female Only
                            </span>
                          )}
                          <span className="text-[11px] font-medium bg-green-800/80 text-green-300 px-2 py-0.5 rounded-full">
                            {ride.vehicle.type === 'BIKE' ? '🛵 Bike Pool' : '🚗 Car Pool'}
                          </span>
                        </div>
                        <p className="text-xs text-green-400 ml-6">
                          &rarr; VIT Pune, Bibwewadi ({ride.distanceKm} km route)
                        </p>
                      </div>

                      <div className="text-right flex-shrink-0 bg-green-950/60 border border-green-800/70 px-3 py-1.5 rounded-xl">
                        <div className="text-green-400 font-extrabold text-base">₹{ride.fuelContribution}</div>
                        <div className="text-[10px] text-green-500 uppercase tracking-wider">fuel split</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-green-300 py-2.5 px-3 bg-green-950/40 rounded-xl mb-3 border border-green-800/40">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-green-400" />
                        {new Date(ride.departureTime).toLocaleString('en-IN', {
                          weekday: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users size={13} className="text-green-400" />
                        <strong className="text-white">{ride.availableSeats}</strong> seat(s) available
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-green-800/60 text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-green-600 to-emerald-700 flex items-center justify-center text-xs font-bold shadow">
                          {ride.driver.name[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-white leading-tight">{ride.driver.name}</p>
                          <p className="text-[11px] text-green-400 flex items-center gap-1">
                            <Star size={10} className="text-yellow-400 fill-yellow-400" /> {ride.driver.greenPoints} Green Pts
                          </p>
                        </div>
                      </div>

                      <span className="text-[11px] text-green-300 font-medium">
                        {ride.vehicle.color} {ride.vehicle.make} {ride.vehicle.model}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Offer Ride Button */}
      <Link
        href="/rides/offer"
        className="fixed bottom-6 right-6 bg-gradient-to-r from-green-400 to-emerald-400 text-green-950 rounded-full px-5 py-3 font-extrabold shadow-2xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all z-20 border border-green-300"
      >
        <Car size={18} />
        <span>+ Offer Ride</span>
      </Link>

      {showCabModal && (
        <CabShareModal
          onClose={() => setShowCabModal(false)}
          onBroadcastCreated={() => {
            fetchRides();
          }}
        />
      )}
    </div>
  );
}
