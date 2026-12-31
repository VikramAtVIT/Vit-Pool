'use client';
import { useState } from 'react';
import {
  Car,
  MapPin,
  Clock,
  Users,
  IndianRupee,
  Send,
  X,
  AlertCircle,
  Calculator,
} from 'lucide-react';
import { getCabClientId } from '@/lib/client-utils';

interface CabShareModalProps {
  onClose: () => void;
  onBroadcastCreated: () => void;
}

const COMMON_PICKUPS = [
  'VIT Main Gate, Bibwewadi',
  'VIT Gate 2 (Boat Club Rd)',
  'VIT Hostel Block A/B',
  'Swargate Metro Station',
  'Kothrud (Chandani Chowk)',
  'Market Yard Corner',
];

const COMMON_DROP_POINTS = [
  'Pune Railway Station',
  'Pune Airport (Lohegaon)',
  'VIIT Kondhwa',
  'Hinjewadi Phase 1 IT Park',
  'Swargate Bus Terminal',
  'VIT Pune, Bibwewadi',
  'Shivajinagar Bus/Metro',
  'Phoenix Mall, Viman Nagar',
  'Khadki / Aundh',
];

export default function CabShareModal({ onClose, onBroadcastCreated }: CabShareModalProps) {
  const [service, setService] = useState<'Uber' | 'Ola' | 'Auto' | 'Rapido' | 'InDrive' | 'Other'>('Uber');
  const [pickupPoint, setPickupPoint] = useState(COMMON_PICKUPS[0]);
  const [customPickup, setCustomPickup] = useState('');
  const [destination, setDestination] = useState(COMMON_DROP_POINTS[0]);
  const [customDestination, setCustomDestination] = useState('');
  const [departureEstimate, setDepartureEstimate] = useState('Leaving in 10 mins');
  const [availableSeats, setAvailableSeats] = useState(2);
  const [totalFare, setTotalFare] = useState(240);
  const [useAutoSplit, setUseAutoSplit] = useState(true);
  const [estimatedFareSplit, setEstimatedFareSplit] = useState(80);
  const [femaleOnly, setFemaleOnly] = useState(false);
  const [message, setMessage] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [creatorPhone, setCreatorPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const finalPickup = customPickup.trim() || pickupPoint;
  const finalDestination = customDestination.trim() || destination;
  const computedSplit = Math.ceil((Math.max(0, totalFare) || 0) / (availableSeats + 1));
  const finalSplit = useAutoSplit ? computedSplit : estimatedFareSplit;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!finalPickup || !finalDestination) {
      setError('Please provide pickup spot and destination drop point');
      setLoading(false);
      return;
    }

    try {
      const clientId = getCabClientId();
      const res = await fetch('/api/cab-share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service,
          pickupPoint: finalPickup,
          destination: finalDestination,
          departureEstimate,
          availableSeats,
          totalFare: useAutoSplit ? totalFare : undefined,
          estimatedFareSplit: finalSplit,
          femaleOnly,
          message:
            message.trim() ||
            `Booked ${service} from ${finalPickup} to ${finalDestination}. ${availableSeats} seat(s) open, ₹${finalSplit}/person split. Join the ride!`,
          creatorName: creatorName.trim() || undefined,
          creatorPhone: creatorPhone.trim() || undefined,
          clientId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to broadcast cab share');
      } else {
        onBroadcastCreated();
        onClose();
      }
    } catch {
      setError('Network error while broadcasting');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-gradient-to-b from-green-900 to-green-950 border border-green-600/80 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl text-white my-8 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-full bg-green-800/60 hover:bg-green-700 text-green-300 transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-1">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
            <Car size={22} />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-1.5 flex-wrap">
              <span>Share a Cab</span>
              <span className="text-[11px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full font-bold uppercase">
                App-wide Alert
              </span>
            </h2>
            <p className="text-xs text-green-300">
              Booked a cab? Broadcast your destination so fellow VITians going the same way can split the fare!
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs sm:text-sm">
          {/* Service Picker */}
          <div>
            <label className="block text-xs font-semibold text-green-300 mb-1.5">
              Cab / Taxi Service Booked
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['Uber', 'Ola', 'Auto', 'Rapido', 'InDrive', 'Other'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setService(s)}
                  className={`py-2 px-1 rounded-xl font-bold text-xs border transition-all ${
                    service === s
                      ? 'bg-amber-400 text-amber-950 border-amber-300 shadow-md'
                      : 'bg-green-950/60 text-green-300 border-green-800 hover:border-green-600'
                  }`}
                >
                  {s === 'Uber' ? 'Uber' : s === 'Ola' ? 'Ola' : s === 'Auto' ? 'Auto' : s}
                </button>
              ))}
            </div>
          </div>

          {/* Pickup Location */}
          <div>
            <label className="block text-xs font-semibold text-green-300 mb-1.5 flex items-center gap-1">
              <MapPin size={13} className="text-green-400" />
              Pickup Point
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {COMMON_PICKUPS.slice(0, 4).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPickupPoint(p);
                    setCustomPickup('');
                  }}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                    pickupPoint === p && !customPickup
                      ? 'bg-green-600 text-white border-green-400 font-bold'
                      : 'bg-green-950/70 text-green-300 border-green-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Or specify custom pickup spot..."
              value={customPickup}
              onChange={(e) => setCustomPickup(e.target.value)}
              className="w-full bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-xs"
            />
          </div>

          {/* Destination Drop Point */}
          <div>
            <label className="block text-xs font-semibold text-green-300 mb-1.5 flex items-center gap-1">
              <MapPin size={13} className="text-amber-400" />
              Destination Drop Point
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {COMMON_DROP_POINTS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDestination(d);
                    setCustomDestination('');
                  }}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                    destination === d && !customDestination
                      ? 'bg-amber-500 text-amber-950 border-amber-300 font-bold'
                      : 'bg-green-950/70 text-green-300 border-green-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Or type custom destination (e.g. Pune Station, Kothrud, Airport)..."
              value={customDestination}
              onChange={(e) => setCustomDestination(e.target.value)}
              className="w-full bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-xs"
            />
          </div>

          {/* Departure Window & Seats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-green-400 mb-1 flex items-center gap-1">
                <Clock size={12} /> Departing In
              </label>
              <select
                value={departureEstimate}
                onChange={(e) => setDepartureEstimate(e.target.value)}
                className="w-full bg-green-950 border border-green-700 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none focus:border-green-400"
              >
                <option value="Cab arriving in ~3 mins">In ~3 mins (Arriving)</option>
                <option value="Leaving in 5 mins">In 5 mins</option>
                <option value="Leaving in 10 mins">In 10 mins</option>
                <option value="Leaving in 15 mins">In 15 mins</option>
                <option value="Leaving in 25 mins">In 25 mins</option>
                <option value="Leaving around 5:30 PM">Around 5:30 PM</option>
                <option value="Leaving around 7:00 PM">Around 7:00 PM</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-green-400 mb-1 flex items-center gap-1">
                <Users size={12} /> Empty Seats (excluding you)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setAvailableSeats(num)}
                    className={`flex-1 py-1.5 rounded-xl font-bold text-xs border ${
                      availableSeats === num
                        ? 'bg-green-500 text-green-950 border-green-400'
                        : 'bg-green-950 border-green-800 text-green-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Fare-Split Calculator */}
          <div className="p-3 rounded-2xl bg-green-950/70 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Calculator size={13} /> Fare-Split Calculator
              </span>
              <label className="flex items-center gap-1.5 text-[10px] text-green-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAutoSplit}
                  onChange={(e) => setUseAutoSplit(e.target.checked)}
                  className="accent-amber-400"
                />
                Auto-divide equally
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-green-400 mb-1">Total Cab Fare (₹)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    step="10"
                    value={totalFare}
                    disabled={!useAutoSplit}
                    onChange={(e) => setTotalFare(Number(e.target.value))}
                    className="w-full bg-green-950 border border-green-700 rounded-xl pl-6 pr-2 py-1.5 text-white text-xs disabled:opacity-50 focus:outline-none focus:border-amber-400"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-green-500 text-xs">₹</span>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-green-400 mb-1 flex items-center gap-1">
                  <IndianRupee size={10} /> Per Person ({availableSeats + 1} riders)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    step="5"
                    value={finalSplit}
                    disabled={useAutoSplit}
                    onChange={(e) => setEstimatedFareSplit(Number(e.target.value))}
                    className="w-full bg-green-950 border border-amber-500/50 rounded-xl pl-6 pr-2 py-1.5 text-amber-300 font-bold text-xs disabled:opacity-90 focus:outline-none focus:border-amber-400"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-amber-400 text-xs">₹</span>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-green-400">
              {useAutoSplit
                ? `₹${Math.max(0, totalFare)} ÷ ${availableSeats + 1} people (you + ${availableSeats} fellow rider${availableSeats === 1 ? '' : 's'}) = ₹${computedSplit}/person`
                : 'Using custom per-person split amount.'}
            </p>
          </div>

          {/* Female-only pool toggle */}
          <div>
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-pink-950/40 border border-pink-900/60 cursor-pointer hover:bg-pink-950/60 transition-colors">
              <input
                type="checkbox"
                checked={femaleOnly}
                onChange={(e) => setFemaleOnly(e.target.checked)}
                className="w-4 h-4 accent-pink-500 rounded"
              />
              <span className="text-xs text-pink-300 font-semibold flex items-center gap-1.5">
                Female-Only Cab Split (Safe pool exclusively for women students/staff)
              </span>
            </label>
          </div>

          {/* Optional Message */}
          <div>
            <label className="block text-xs font-semibold text-green-400 mb-1">
              Live Broadcast Message / Notes for Fellow Riders
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Booked Uber XL for 8:15 PM train, waiting near Gate 2 security cabin. Plenty of boot space."
              className="w-full bg-green-950 border border-green-700 rounded-xl p-2.5 text-white placeholder:text-green-700 text-xs focus:outline-none focus:border-green-400 resize-none"
            />
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-green-400 mb-1">Your Name</label>
              <input
                type="text"
                placeholder="e.g. Rohan"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="w-full bg-green-950 border border-green-700 rounded-xl px-2.5 py-1.5 text-white text-xs placeholder:text-green-700"
              />
            </div>
            <div>
              <label className="block text-[11px] text-green-400 mb-1">Phone / WhatsApp (for riders)</label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={creatorPhone}
                onChange={(e) => setCreatorPhone(e.target.value)}
                className="w-full bg-green-950 border border-green-700 rounded-xl px-2.5 py-1.5 text-white text-xs placeholder:text-green-700"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-green-950/80 hover:bg-green-900 border border-green-800 text-green-400 font-semibold rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-2 py-3 px-6 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-amber-950 font-extrabold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all disabled:opacity-50"
            >
              <Send size={14} />
              <span>{loading ? 'Broadcasting...' : 'Broadcast to Campus'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
