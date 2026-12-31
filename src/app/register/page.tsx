'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Car, Mail, Lock, User, Phone, AlertCircle, CheckCircle } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'RIDER', gender: 'PREFER_NOT_TO_SAY' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    if (!form.email.endsWith('@vit.edu')) { setError('Only @vit.edu emails are allowed.'); setLoading(false); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); setLoading(false); return; }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Registration failed'); return; }
      router.push('/dashboard');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Car className="text-green-400" size={28} />
            <span className="text-xl font-bold text-white">VIT-Pool</span>
          </div>
          <p className="text-green-300 text-sm">Create your VIT campus carpooling account</p>
        </div>
        <div className="bg-white/10 backdrop-blur-sm border border-green-700 rounded-2xl p-6">
          {error && (
            <div className="flex items-center gap-2 bg-red-900/50 border border-red-700 rounded-lg p-3 mb-4 text-red-300 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs text-green-400 mb-1">Full Name</label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input type="text" placeholder="Your full name" value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-8 pr-3 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-green-400 mb-1">VIT Email (@vit.edu)</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input type="email" placeholder="yourname@vit.edu" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-8 pr-3 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm" />
              </div>
              {form.email && (
                <p className={`text-xs mt-1 flex items-center gap-1 ${form.email.endsWith('@vit.edu') ? 'text-green-400' : 'text-red-400'}`}>
                  <CheckCircle size={10} /> {form.email.endsWith('@vit.edu') ? 'Valid VIT email' : 'Must end with @vit.edu'}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs text-green-400 mb-1">Phone (optional)</label>
              <div className="relative">
                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input type="tel" placeholder="10-digit mobile" value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-8 pr-3 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-green-400 mb-1">Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input type="password" placeholder="Min 6 characters" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-8 pr-3 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-green-400 mb-1">I am a</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-green-400 text-sm">
                  <option value="RIDER">Rider</option>
                  <option value="DRIVER">Driver</option>
                  <option value="BOTH">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-green-400 mb-1">Gender</label>
                <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-green-400 text-sm">
                  <option value="PREFER_NOT_TO_SAY">Prefer not</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-green-400 text-green-900 font-bold rounded-lg hover:bg-green-300 transition-colors disabled:opacity-50 mt-2">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>
        <p className="text-center text-green-400 text-sm mt-4">
          Already have an account?{' '}
          <Link href="/login" className="text-green-300 font-semibold hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
