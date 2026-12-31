'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Car, ArrowLeft, CheckCircle } from 'lucide-react';

export default function AddVehiclePage() {
  const router = useRouter();
  const [form, setForm] = useState({ type: 'CAR', make: '', model: '', color: '', plateNumber: '', totalSeats: 4 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { setSuccess(true); setTimeout(() => router.push('/rides/offer'), 1500); }
      else { setError(data.error || 'Failed to add vehicle'); }
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }

  if (success) return (
    <div className="min-h-screen bg-green-950 flex items-center justify-center text-white">
      <div className="text-center">
        <CheckCircle size={64} className="text-green-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Vehicle Added!</h2>
        <p className="text-green-400">Redirecting...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-green-950 text-white">
      <div className="bg-green-900/80 border-b border-green-800 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link href="/rides/offer"><ArrowLeft size={20} className="text-green-400" /></Link>
          <h1 className="font-bold text-lg flex items-center gap-2"><Car size={18} /> Add Vehicle</h1>
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-6">
        {error && <div className="bg-red-900/50 border border-red-700 rounded-lg p-3 mb-4 text-red-300 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-green-400 mb-1">Vehicle Type</label>
            <div className="grid grid-cols-2 gap-3">
              {['CAR', 'BIKE'].map(t => (
                <button key={t} type="button" onClick={() => setForm(f => ({ ...f, type: t, totalSeats: t === 'BIKE' ? 1 : 4 }))}
                  className={`py-3 rounded-xl border-2 font-semibold transition-colors ${form.type === t ? 'border-green-400 bg-green-800/60 text-green-300' : 'border-green-800 text-green-600 hover:border-green-600'}`}>
                  {t === 'CAR' ? '🚗 Car' : '🛵 Bike'}
                </button>
              ))}
            </div>
          </div>
          {[
            { label: 'Make (Brand)', key: 'make', placeholder: 'e.g. Honda, Maruti' },
            { label: 'Model', key: 'model', placeholder: 'e.g. City, Swift' },
            { label: 'Color', key: 'color', placeholder: 'e.g. Silver, White' },
            { label: 'Registration Plate', key: 'plateNumber', placeholder: 'e.g. MH12-AB-1234' },
          ].map(field => (
            <div key={field.key}>
              <label className="block text-sm text-green-400 mb-1">{field.label}</label>
              <input type="text" placeholder={field.placeholder}
                value={(form as Record<string, unknown>)[field.key] as string}
                onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))} required
                className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-2.5 text-white placeholder:text-green-700 focus:outline-none focus:border-green-400 text-sm" />
            </div>
          ))}
          <div>
            <label className="block text-sm text-green-400 mb-1">Total Seats (excluding driver)</label>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setForm(f => ({ ...f, totalSeats: Math.max(1, f.totalSeats - 1) }))}
                className="w-10 h-10 rounded-full bg-green-800 flex items-center justify-center hover:bg-green-700">−</button>
              <span className="text-2xl font-bold w-8 text-center">{form.totalSeats}</span>
              <button type="button" onClick={() => setForm(f => ({ ...f, totalSeats: Math.min(7, f.totalSeats + 1) }))}
                className="w-10 h-10 rounded-full bg-green-800 flex items-center justify-center hover:bg-green-700">+</button>
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 bg-green-400 text-green-900 font-bold rounded-xl hover:bg-green-300 transition-colors disabled:opacity-50 mt-2">
            {loading ? 'Adding...' : 'Add Vehicle'}
          </button>
        </form>
      </div>
    </div>
  );
}
