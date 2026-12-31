'use client';
import { useState, useEffect } from 'react';
import {
  Car,
  Clock,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Megaphone,
  X,
} from 'lucide-react';
import type { CabShareItem } from '@/app/api/cab-share/route';
import { getCabClientId } from '@/lib/client-utils';

interface CabShareBannerProps {
  onOpenBroadcastModal: () => void;
  onSelectCab?: (cab: CabShareItem) => void;
}

export default function CabShareBanner({ onOpenBroadcastModal }: CabShareBannerProps) {
  const [cabShares, setCabShares] = useState<CabShareItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<{ id: string; msg: string; phone?: string } | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  async function fetchCabShares() {
    try {
      const res = await fetch('/api/cab-share');
      if (res.ok) {
        const data = await res.json();
        setCabShares(data.cabShares || []);
      }
    } catch {
      // Ignore network noise
    }
  }

  useEffect(() => {
    fetchCabShares();
    const timer = setInterval(fetchCabShares, 6000);
    return () => clearInterval(timer);
  }, []);

  // Auto-cycle banner if multiple broadcasts exist
  useEffect(() => {
    if (cabShares.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % cabShares.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [cabShares.length]);

  async function handleJoinCab(cab: CabShareItem, e: React.MouseEvent) {
    e.stopPropagation();
    setJoiningId(cab.id);
    setJoinError(null);

    try {
      const res = await fetch(`/api/cab-share/${cab.id}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: getCabClientId() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJoinError(data.error || 'Failed to join cab share');
      } else {
        setJoinSuccess({
          id: cab.id,
          msg: data.message,
          phone: cab.creatorPhone,
        });
        fetchCabShares();
      }
    } catch {
      setJoinError('Network error joining cab');
    } finally {
      setJoiningId(null);
    }
  }

  if (dismissed) return null;

  const currentCab = cabShares[currentIndex] || cabShares[0];

  return (
    <div className="w-full mb-4 cab-share-banner">
      {/* If there's an active broadcast */}
      {currentCab ? (
        <div className="cab-share-alert relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-emerald-500/20 border-2 border-amber-400/80 shadow-xl backdrop-blur-md p-3 sm:p-4 text-white">
          <button
            onClick={() => setDismissed(true)}
            className="absolute right-2.5 top-2.5 p-1 rounded-full text-amber-200 hover:text-white hover:bg-black/30 transition-colors"
            title="Dismiss alert"
          >
            <X size={14} />
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0 pr-6 sm:pr-0">
              <div className="p-2.5 rounded-xl bg-amber-400 text-amber-950 font-black shadow-lg flex-shrink-0 flex items-center justify-center animate-pulse">
                <Car size={20} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 tracking-wider">
                    {currentCab.service} Share Alert
                  </span>
                  {currentCab.femaleOnly && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-900/80 text-pink-300 border border-pink-700">
                      👩 Women Only
                    </span>
                  )}
                  <span className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                    <Clock size={11} /> {currentCab.departureEstimate}
                  </span>
                  {cabShares.length > 1 && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-400/90">
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((prev) => (prev - 1 + cabShares.length) % cabShares.length)}
                        className="p-0.5 rounded hover:bg-black/20"
                        aria-label="Previous cab share"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      {currentIndex + 1} / {cabShares.length}
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((prev) => (prev + 1) % cabShares.length)}
                        className="p-0.5 rounded hover:bg-black/20"
                        aria-label="Next cab share"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold text-white flex flex-wrap items-center gap-1.5">
                  <span className="text-amber-200">{currentCab.creatorName}</span>
                  <span className="text-xs text-green-300">from {currentCab.pickupPoint}</span>
                  <span className="text-amber-400">→</span>
                  <strong className="text-white bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/40">
                    {currentCab.destination}
                  </strong>
                </div>

                <p className="text-xs text-amber-100/90 mt-1 line-clamp-1 italic">
                  &ldquo;{currentCab.message}&rdquo;
                </p>
              </div>
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
              <div className="text-right mr-1">
                <div className="text-sm font-extrabold text-amber-300 flex items-center justify-end">
                  <IndianRupee size={13} /> {currentCab.estimatedFareSplit}
                  <span className="text-[10px] text-amber-200 font-normal ml-0.5">/split</span>
                </div>
                <div className="text-[10px] text-emerald-300 font-medium">
                  {currentCab.availableSeats} seat{currentCab.availableSeats !== 1 ? 's' : ''} left
                </div>
              </div>

              {joinSuccess?.id === currentCab.id ? (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  <span>Confirmed!</span>
                  {joinSuccess.phone && (
                    <a
                      href={`https://wa.me/91${joinSuccess.phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px]"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              ) : (
                <button
                  onClick={(e) => handleJoinCab(currentCab, e)}
                  disabled={joiningId === currentCab.id || currentCab.availableSeats <= 0}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-amber-950 font-extrabold text-xs shadow-md active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1"
                >
                  {joiningId === currentCab.id ? 'Joining...' : 'Join ride →'}
                </button>
              )}

              <button
                onClick={onOpenBroadcastModal}
                className="px-2.5 py-2 rounded-xl bg-green-950/80 hover:bg-green-900 border border-green-700 text-green-300 text-xs font-semibold transition-colors"
                title="Post your own cab share"
              >
                + Share Mine
              </button>
            </div>
          </div>

          {joinError && (
            <div className="mt-2 text-xs text-red-300 bg-red-950/80 p-2 rounded-lg flex items-center gap-1 border border-red-800">
              <AlertCircle size={13} /> {joinError}
            </div>
          )}
        </div>
      ) : (
        /* Empty State CTA banner */
        <div className="cab-share-empty-alert rounded-2xl bg-gradient-to-r from-green-900/60 to-emerald-950/60 border border-green-700/80 p-3 sm:p-4 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-400/20 text-amber-400 border border-amber-400/40">
              <Megaphone size={18} />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <span>Booked an Uber, Ola, or Auto from campus?</span>
              </h4>
              <p className="text-[11px] sm:text-xs text-green-300">
                Broadcast your drop point app-wide and find fellow VIT students going the same way to split the bill!
              </p>
            </div>
          </div>

          <button
            onClick={onOpenBroadcastModal}
            className="px-4 py-2 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-amber-950 font-extrabold text-xs rounded-xl shadow transition-all active:scale-95 flex items-center gap-1.5 flex-shrink-0"
          >
            <Car size={14} />
            <span>Broadcast Cab Share</span>
          </button>
        </div>
      )}
    </div>
  );
}
