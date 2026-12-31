'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Car, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGuestLogin() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'rahul.sharma@vit.edu',
          password: 'password123',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Guest login failed');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Login failed'); return; }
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
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Car className="text-green-400" size={32} />
            <span className="text-2xl font-bold text-white">VIT-Pool</span>
          </div>
          <p className="text-green-300 text-sm">Welcome back! Log in to your account.</p>
        </div>
        <div className="bg-white/10 backdrop-blur-sm border border-green-700 rounded-2xl p-6">
          {error && (
            <div className="flex items-center gap-2 bg-red-900/50 border border-red-700 rounded-lg p-3 mb-4 text-red-300 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-green-300 mb-1">VIT Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input
                  type="email"
                  placeholder="yourname@vit.edu"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-9 pr-3 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-green-300 mb-1">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-green-500" />
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                  className="w-full bg-green-900/50 border border-green-700 rounded-lg pl-9 pr-10 py-2.5 text-white placeholder:text-green-600 focus:outline-none focus:border-green-400 text-sm"
                />
                <button type="button" onClick={() => setShowPw(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 hover:text-green-300">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-green-400 text-green-900 font-bold rounded-lg hover:bg-green-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : 'Log In'}
            </button>
          </form>
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={loading}
            className="mt-4 w-full py-3 bg-amber-400 text-amber-950 font-bold rounded-lg hover:bg-amber-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Opening guest dashboard...' : 'Continue as Guest — Dashboard' }
          </button>
          <div className="mt-4 text-center">
            <p className="text-green-400 text-sm">
              Demo: <span className="font-mono text-xs">rahul.sharma@vit.edu</span> / <span className="font-mono text-xs">password123</span>
            </p>
          </div>
        </div>
        <p className="text-center text-green-400 text-sm mt-4">
          New to VIT-Pool?{' '}
          <Link href="/register" className="text-green-300 font-semibold hover:underline">Create account</Link>
        </p>
      </div>
    </div>
  );
}
