'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Car,
  Clock,
  Users,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Filter,
  LogOut,
  Share2,
  Trash2,
  Flag,
} from 'lucide-react';
import type { CabShareItem } from '@/app/api/cab-share/route';
import { getCabClientId } from '@/lib/client-utils';
import CabShareModal from './CabShareModal';

const SERVICES = ['All', 'Uber', 'Ola', 'Auto', 'Rapido', 'InDrive'] as const;

export default function CabShareSection() {
  const [cabs, setCabs] = useState<CabShareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDestination, setSelectedDestination] = useState('All');
  const [selectedService, setSelectedService] = useState<(typeof SERVICES)[number]>('All');
  const [sortBy, setSortBy] = useState<'soonest' | 'cheapest' | 'seats'>('soonest');
  const [searchQuery, setSearchQuery] = useState('');
  const [femaleOnlyFilter, setFemaleOnlyFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState('');

  useEffect(() => {
    setClientId(getCabClientId());
  }, []);

  const fetchCabs = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedDestination !== 'All') params.set('destination', selectedDestination);
      if (selectedService !== 'All') params.set('service', selectedService);
      if (femaleOnlyFilter) params.set('femaleOnly', 'true');
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      params.set('sort', sortBy);

      const res = await fetch(`/api/cab-share?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCabs(data.cabShares || []);
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, [selectedDestination, selectedService, femaleOnlyFilter, searchQuery, sortBy]);

  useEffect(() => {
    fetchCabs();
    const interval = setInterval(fetchCabs, 6000);
    return () => clearInterval(interval);
  }, [fetchCabs]);

  async function handleJoinCab(cabId: string) {
    setBusyId(cabId);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/cab-share/${cabId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: clientId || getCabClientId() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to join cab share');
      } else {
        setNotice(data.message || 'Confirmed on this cab share!');
        await fetchCabs();
      }
    } catch {
      setError('Network error while joining cab');
    } finally {
      setBusyId(null);
    }
  }

  async function handleLeaveCab(cabId: string) {
    setBusyId(cabId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/cab-share/${cabId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'leave', clientId: clientId || getCabClientId() }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Could not leave cab share');
      else {
        setNotice(data.message || 'You left the cab share.');
        await fetchCabs();
      }
    } catch {
      setError('Network error while leaving cab');
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkDeparted(cabId: string) {
    setBusyId(cabId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/cab-share/${cabId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'depart', clientId: clientId || getCabClientId() }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Could not mark cab as departed');
      else {
        setNotice('Broadcast closed — marked as departed.');
        await fetchCabs();
      }
    } catch {
      setError('Network error updating cab status');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteCab(cabId: string) {
    setBusyId(cabId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/cab-share/${cabId}?clientId=${encodeURIComponent(clientId || getCabClientId())}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Could not delete broadcast');
      else {
        setNotice('Cab share broadcast deleted.');
        await fetchCabs();
      }
    } catch {
      setError('Network error deleting broadcast');
    } finally {
      setBusyId(null);
    }
  }

  async function handleShareCab(cab: CabShareItem) {
    const shareText = `VIT-Pool ${cab.service} Share: ${cab.pickupPoint} -> ${cab.destination} (${cab.departureEstimate}). ₹${cab.estimatedFareSplit}/person, ${cab.availableSeats} seat(s) left. Posted by ${cab.creatorName}.`;
    try {
      await navigator.clipboard.writeText(shareText);
      setNotice('Cab share details copied — paste into your WhatsApp group!');
    } catch {
      setNotice(shareText);
    }
  }

  const popularDestinations = [
    'All',
    'Pune Railway Station',
    'Pune Airport (Lohegaon)',
    'VIIT Kondhwa',
    'Hinjewadi',
    'Swargate',
    'VIT Pune, Bibwewadi',
    'Kothrud',
  ];

  return (
    <div className="space-y-4 cab-share-page">
      {/* Header bar */}
      <div className="cab-share-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-950/90 via-green-950/90 to-emerald-950/90 p-4 rounded-2xl border border-amber-500/40">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h2 className="text-base sm:text-lg font-black text-white">
Live Cab Sharing
            </h2>
            <span className="text-[10px] bg-sky-300 text-slate-950 px-2 py-0.5 rounded-full font-bold shadow-sm">
              LIVE
            </span>
          </div>
          <p className="text-xs text-green-300">
            Booked a ride or looking for one? Share your destination app-wide to split fares with fellow VITians.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-sky-300 hover:bg-sky-200 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl border border-sky-400 shadow-lg active:scale-95 transition-all flex items-center gap-1.5 flex-shrink-0"
          style={{ color: '#20252b', WebkitTextFillColor: '#20252b', backgroundColor: '#9ed3ec', borderColor: '#78bde2' }}
        >
          <Plus size={16} />
          <span style={{ color: '#000000', WebkitTextFillColor: '#000000', fontWeight: 900 }}>Share my cab</span>
        </button>
      </div>

      {/* Search + Service + Sort controls */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pickup, destination, creator, or notes..."
            className="w-full bg-green-950/90 border border-green-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-green-500 focus:outline-none focus:border-amber-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value as (typeof SERVICES)[number])}
            aria-label="Filter by cab service"
            className="bg-green-950/90 border border-green-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          >
            {SERVICES.map((svc) => (
              <option key={svc} value={svc}>{svc === 'All' ? 'All services' : svc}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'soonest' | 'cheapest' | 'seats')}
            aria-label="Sort cab shares"
            className="bg-green-950/90 border border-green-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          >
            <option value="soonest">Sort: Newest</option>
            <option value="cheapest">Sort: Lowest fare</option>
            <option value="seats">Sort: Most seats</option>
          </select>
        </div>
      </div>

      {/* Filter by drop point */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-green-400 font-semibold flex items-center gap-1">
          <Filter size={13} /> Drop Point:
        </span>
        {popularDestinations.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDestination(d)}
            className={`text-xs px-3 py-1 rounded-full border transition-all ${
              selectedDestination === d
                ? 'bg-amber-400 text-amber-950 border-amber-300 font-bold shadow'
                : 'bg-green-950/80 text-green-200 border-green-800 hover:border-green-600'
            }`}
          >
            {d}
          </button>
        ))}

        <label className="ml-auto flex items-center gap-1.5 text-xs text-pink-200 cursor-pointer bg-pink-950/70 border border-pink-800 px-2.5 py-1 rounded-full hover:bg-pink-950">
          <input
            type="checkbox"
            checked={femaleOnlyFilter}
            onChange={(e) => setFemaleOnlyFilter(e.target.checked)}
            className="w-3.5 h-3.5 accent-pink-500 rounded"
          />
          <span>Female-Only Cabs</span>
        </label>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-red-200 text-xs flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-600 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} /> {notice}
        </div>
      )}

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-green-900/40 border border-green-800 animate-pulse" />
          ))}
        </div>
      ) : cabs.length === 0 ? (
        <div className="text-center py-12 bg-green-950/80 border border-green-800/80 rounded-2xl p-6 text-green-300">
          <Car size={40} className="mx-auto mb-2 text-amber-400 opacity-60" />
          <h4 className="font-bold text-sm text-white mb-1">No active cab broadcasts match your filters</h4>
          <p className="text-xs text-green-400 mb-3">
            Try clearing the filters or broadcast your own cab share to find fellow riders!
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-amber-400 text-amber-950 font-bold text-xs rounded-xl shadow"
          >
            + Broadcast Your Cab
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cabs.map((cab) => {
            const isCreator = Boolean(clientId && cab.clientId && cab.clientId === clientId);
            const hasJoined = cab.passengers.some((p) => clientId && p.clientId === clientId);
            return (
              <div
                key={cab.id}
                className="cab-share-card bg-green-950/90 hover:bg-green-900/95 border border-green-700/80 rounded-2xl p-4 transition-all shadow-md relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black uppercase px-2 py-0.5 rounded bg-sky-300 text-slate-950 border border-sky-400 shadow-sm">
                        {cab.service}
                      </span>
                      {cab.femaleOnly && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-900/80 text-pink-200 border border-pink-700">
                          Female-Only
                        </span>
                      )}
                      {isCreator && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-900 text-emerald-200 border border-emerald-700">
                          Your post
                        </span>
                      )}
                      <span className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                        <Clock size={11} /> {cab.departureEstimate}
                      </span>
                    </div>

                    <div className="text-right bg-green-900/90 px-2.5 py-1 rounded-xl border border-green-700">
                      <div className="text-sm font-extrabold text-amber-300 flex items-center justify-end">
                        <IndianRupee size={12} /> {cab.estimatedFareSplit}
                      </div>
                      <div className="text-[10px] text-green-300">
                        {cab.totalFare ? `of ₹${cab.totalFare} total` : 'per person'}
                      </div>
                    </div>
                  </div>

                  {/* Pickup & Destination */}
                  <div className="space-y-1 mb-2.5">
                    <div className="text-xs text-green-200 flex items-center gap-1.5">
                      <span className="text-green-400 text-[10px] font-semibold">PICKUP:</span>
                      <strong className="text-white truncate">{cab.pickupPoint}</strong>
                    </div>
                    <div className="text-xs text-amber-200 flex items-center gap-1.5">
                      <span className="text-amber-400 text-[10px] font-semibold">DROP:</span>
                      <strong className="text-amber-100 bg-amber-950/90 px-2 py-0.5 rounded border border-amber-500/40 truncate">
                        {cab.destination}
                      </strong>
                    </div>
                  </div>

                  {/* Message */}
                  <div className="p-2.5 rounded-xl bg-green-900/60 border border-green-800 text-xs text-green-100 mb-2.5 italic">
                    &ldquo;{cab.message}&rdquo;
                  </div>

                  {cab.passengers.length > 0 && (
                    <div className="text-[11px] text-emerald-300 mb-2">
                      Riding: {cab.passengers.map((p) => p.name).join(', ')}
                    </div>
                  )}
                </div>

                {/* Footer info & actions */}
                <div className="pt-2.5 border-t border-green-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1">
                      <span>{cab.creatorName}</span>
                      <span className="text-[10px] text-green-400">· {cab.creatorEmail.split('@')[0]}</span>
                    </div>
                    <div className="text-[11px] text-green-300 font-semibold flex items-center gap-1">
                      <Users size={11} />
                      <span>{cab.availableSeats} of {cab.totalSeats} seats open</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => handleShareCab(cab)}
                      className="p-2 rounded-xl bg-green-900 hover:bg-green-800 border border-green-700 text-green-200 transition-colors"
                      title="Copy cab share details"
                      aria-label="Copy cab share details"
                    >
                      <Share2 size={13} />
                    </button>

                    {isCreator ? (
                      <>
                        <button
                          onClick={() => handleMarkDeparted(cab.id)}
                          disabled={busyId === cab.id}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-900/70 hover:bg-amber-800 border border-amber-600/50 text-amber-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Flag size={12} /> Departed
                        </button>
                        <button
                          onClick={() => handleDeleteCab(cab.id)}
                          disabled={busyId === cab.id}
                          className="p-2 rounded-xl bg-red-950/90 hover:bg-red-900 border border-red-800 text-red-300"
                          title="Delete broadcast"
                          aria-label="Delete broadcast"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    ) : hasJoined ? (
                      <div className="flex items-center gap-1.5">
                        {cab.creatorPhone && (
                          <a
                            href={`https://wa.me/91${cab.creatorPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            WhatsApp
                          </a>
                        )}
                        <button
                          onClick={() => handleLeaveCab(cab.id)}
                          disabled={busyId === cab.id}
                          className="px-2.5 py-1.5 rounded-xl bg-red-950/90 hover:bg-red-900 border border-red-700 text-red-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <LogOut size={12} /> Leave
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleJoinCab(cab.id)}
                        disabled={busyId === cab.id || cab.availableSeats <= 0}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-amber-950 font-extrabold text-xs shadow-md active:scale-95 transition-all disabled:opacity-40"
                      >
                        {busyId === cab.id
                          ? 'Joining...'
                          : cab.availableSeats <= 0
                          ? 'Cab Full'
                          : 'Join ride →'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <CabShareModal
          onClose={() => setShowModal(false)}
          onBroadcastCreated={() => {
            setNotice('Your cab share broadcast is live across campus!');
            fetchCabs();
          }}
        />
      )}
    </div>
  );
}
