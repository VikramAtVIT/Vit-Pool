'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Car, MapPin, Clock, Users, IndianRupee, ArrowLeft, CheckCircle, Plus } from 'lucide-react';
import { PUNE_LOCALITIES } from '@/lib/constants';

interface Vehicle { id: string; type: string; make: string; model: string; totalSeats: number; }

export default function OfferRidePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    vehicleId: '', pickupLocality: '', departureTime: '', availableSeats: 2,
    fuelContribution: 30, femaleOnly: false, notes: '',
  });

  useEffect(() => {
    fetch('/api/vehicles').then(r => r.ok ? r.json() : null).then(d => { if (d) setVehicles(d.vehicles || []); });
  }, []);

  const selectedLocality = PUNE_LOCALITIES.find(l => l.name === form.pickupLocality);

  async function handleSubmit() {
    setLoading(true); setError('');
    if (!form.vehicleId) { setError('Please select or add a vehicle.'); setLoading(false); return; }
    if (!form.pickupLocality) { setError('Please select pickup area.'); setLoading(false); return; }
    if (!form.departureTime) { setError('Please set departure time.'); setLoading(false); return; }
    try {
      const res = await fetch('/api/rides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          pickupLat: selectedLocality?.lat,
          pickupLng: selectedLocality?.lng,
          pickupAddress: `${form.pickupLocality}, Pune`,
          distanceKm: selectedLocality?.distKm || 10,
        }),
      });
      const data = await res.json();
      if (res.ok) { setSuccess(true); setTimeout(() => router.push(`/rides/${data.ride.id}`), 2000); }
      else { setError(data.error || 'Failed to create ride'); }
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }

  if (success) return (
    <div className="min-h-screen bg-green-950 flex items-center justify-center text-white">
      <div className="text-center px-4">
        <CheckCircle size={64} className="text-green-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Ride Posted!</h2>
        <p className="text-green-400">Redirecting to your ride...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-green-950 text-white pb-24">
      <div className="bg-green-900/80 border-b border-green-800 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link href="/rides"><ArrowLeft size={20} className="text-green-400" /></Link>
          <h1 className="font-bold text-lg">Offer a Ride</h1>
        </div>
      </div>

      {/* Steps indicator */}
      <div className="max-w-2xl mx-auto px-4 py-4">
        <div className="flex items-center gap-2 mb-6">
          {[1,2,3].map(s => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                step >= s ? 'bg-green-400 border-green-400 text-green-900' : 'border-green-700 text-green-600'
              }`}>{s}</div>
              {s < 3 && <div className={`h-0.5 w-8 mx-1 ${step > s ? 'bg-green-400' : 'bg-green-800'}`} />}
            </div>
          ))}
          <span className="ml-2 text-sm text-green-400">
            {step === 1 ? 'Vehicle & Route' : step === 2 ? 'Schedule' : 'Confirm'}
          </span>
        </div>

        {error && <div className="bg-red-900/50 border border-red-700 rounded-lg p-3 mb-4 text-red-300 text-sm">{error}</div>}

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-green-400 mb-2 flex items-center gap-2"><Car size={14} /> Your Vehicle</label>
              {vehicles.length === 0 ? (
                <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-4 text-center">
                  <p className="text-yellow-300 text-sm mb-3">No vehicles added yet.</p>
                  <Link href="/vehicles/add" className="inline-flex items-center gap-1 text-yellow-400 text-sm underline"><Plus size={14} /> Add Vehicle</Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {vehicles.map(v => (
                    <button key={v.id} onClick={() => setForm(f => ({ ...f, vehicleId: v.id }))}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${form.vehicleId === v.id ? 'border-green-400 bg-green-800/50' : 'border-green-800 bg-green-900/40 hover:border-green-600'}`}>
                      <span className="font-semibold">{v.make} {v.model}</span>
                      <span className="text-green-500 text-sm ml-2">· {v.type} · {v.totalSeats} seats</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm text-green-400 mb-2 flex items-center gap-2"><MapPin size={14} /> Pickup Area</label>
              <select value={form.pickupLocality} onChange={e => setForm(f => ({ ...f, pickupLocality: e.target.value }))}
                className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-3 text-white focus:outline-none focus:border-green-400">
                <option value="">Select locality</option>
                {PUNE_LOCALITIES.map(l => <option key={l.name} value={l.name}>{l.name} ({l.distKm} km to VIT)</option>)}
              </select>
            </div>
            <div className="bg-green-900/30 border border-green-700 rounded-lg p-3 text-sm text-green-400">
              <MapPin size={12} className="inline mr-1" /> Destination is always <strong className="text-white">VIT Pune, Bibwewadi</strong>
            </div>
            <button onClick={() => { if (!form.pickupLocality) { setError('Select a pickup area'); return; } setError(''); setStep(2); }}
              className="w-full py-3 bg-green-400 text-green-900 font-bold rounded-xl hover:bg-green-300 transition-colors">
              Next: Schedule →
            </button>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-green-400 mb-2 flex items-center gap-2"><Clock size={14} /> Departure Date & Time</label>
              <input type="datetime-local" value={form.departureTime} onChange={e => setForm(f => ({ ...f, departureTime: e.target.value }))}
                min={new Date().toISOString().slice(0,16)}
                className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-3 text-white focus:outline-none focus:border-green-400" />
            </div>
            <div>
              <label className="block text-sm text-green-400 mb-2 flex items-center gap-2"><Users size={14} /> Available Seats</label>
              <div className="flex items-center gap-4">
                <button onClick={() => setForm(f => ({ ...f, availableSeats: Math.max(1, f.availableSeats - 1) }))}
                  className="w-10 h-10 rounded-full bg-green-800 flex items-center justify-center text-lg hover:bg-green-700">−</button>
                <span className="text-2xl font-bold w-8 text-center">{form.availableSeats}</span>
                <button onClick={() => setForm(f => ({ ...f, availableSeats: Math.min(6, f.availableSeats + 1) }))}
                  className="w-10 h-10 rounded-full bg-green-800 flex items-center justify-center text-lg hover:bg-green-700">+</button>
              </div>
            </div>
            <div>
              <label className="block text-sm text-green-400 mb-2 flex items-center gap-2"><IndianRupee size={14} /> Fuel Contribution (₹ per person)</label>
              <input type="number" value={form.fuelContribution} onChange={e => setForm(f => ({ ...f, fuelContribution: Number(e.target.value) }))}
                min={0} max={500} step={5}
                className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-3 text-white focus:outline-none focus:border-green-400" />
              <p className="text-xs text-green-500 mt-1">Suggested: ₹{selectedLocality ? Math.round(selectedLocality.distKm * 2.5) : 30}  based on distance</p>
            </div>
            <div className="flex items-center gap-3 bg-green-900/40 border border-green-700 rounded-xl p-4">
              <input type="checkbox" id="femaleOnly" checked={form.femaleOnly}
                onChange={e => setForm(f => ({ ...f, femaleOnly: e.target.checked }))}
                className="w-4 h-4 accent-pink-500" />
              <label htmlFor="femaleOnly" className="text-sm text-pink-300">Female-Only Pool (only female VIT members can join)</label>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 py-3 border border-green-700 text-green-400 font-semibold rounded-xl hover:bg-green-900/30">← Back</button>
              <button onClick={() => { if (!form.departureTime) { setError('Set departure time'); return; } setError(''); setStep(3); }}
                className="flex-1 py-3 bg-green-400 text-green-900 font-bold rounded-xl hover:bg-green-300">Next →</button>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-bold text-lg mb-2">Confirm Ride Details</h2>
            <div className="bg-green-900/50 border border-green-700 rounded-xl p-5 space-y-3">
              {[
                { label: 'From', value: `${form.pickupLocality}, Pune` },
                { label: 'To', value: 'VIT Pune, Bibwewadi' },
                { label: 'Departure', value: new Date(form.departureTime).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) },
                { label: 'Seats', value: `${form.availableSeats} passenger(s)` },
                { label: 'Cost/person', value: `₹${form.fuelContribution}` },
                { label: 'Pool type', value: form.femaleOnly ? '♀ Female-Only' : 'Open to all' },
              ].map(item => (
                <div key={item.label} className="flex justify-between text-sm">
                  <span className="text-green-400">{item.label}</span>
                  <span className="text-white font-semibold">{item.value}</span>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm text-green-400 mb-2">Additional Notes (optional)</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="e.g., Will wait 5 mins, pick up from gate..."
                rows={3}
                className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-2 text-white placeholder:text-green-700 focus:outline-none focus:border-green-400 text-sm resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="flex-1 py-3 border border-green-700 text-green-400 font-semibold rounded-xl hover:bg-green-900/30">← Back</button>
              <button onClick={handleSubmit} disabled={loading}
                className="flex-1 py-3 bg-green-400 text-green-900 font-bold rounded-xl hover:bg-green-300 disabled:opacity-50">
                {loading ? 'Posting...' : '🚗 Post Ride'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
