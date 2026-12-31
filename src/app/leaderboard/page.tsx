'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Leaf, Star, ArrowLeft, Trophy, RefreshCw } from 'lucide-react';

interface LeaderUser { id: string; name: string; email: string; greenPoints: number; co2Saved: number; }

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/leaderboard');
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load community rankings.');
      }
      setLeaders(data.leaderboard || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load community rankings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="standalone-page min-h-screen bg-green-950 text-white pb-20">
      <div className="bg-green-900/80 border-b border-green-800 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link href="/dashboard"><ArrowLeft size={20} className="text-green-400" /></Link>
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Leaf size={20} className="text-green-400" /> Eco Leaderboard
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-green-800 to-emerald-800 rounded-2xl p-5 mb-6 text-center border border-green-600">
          <Trophy size={36} className="text-yellow-400 mx-auto mb-2" />
          <h2 className="text-xl font-bold mb-1">Green Champions</h2>
          <p className="text-sm text-green-300">Top CO₂ savers in the VIT Pune community</p>
        </div>

        {/* CO2 formula note */}
        <div className="bg-green-900/30 border border-green-700 rounded-lg px-4 py-3 mb-6 text-xs text-green-400">
          <strong>How points are calculated:</strong> Each carpooled ride earns +10 Green Points and saves{' '}
          <span className="font-mono">distance × 0.21 kg</span> of CO₂ per seat shared.
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="bg-green-900/40 border border-green-800 rounded-xl h-16 animate-pulse" />)}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-amber-700 bg-amber-950/40 p-5 text-center">
            <p className="mb-3 text-sm text-amber-200">{error}</p>
            <button
              onClick={() => void loadLeaderboard()}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-300"
            >
              <RefreshCw size={15} /> Try again
            </button>
          </div>
        ) : leaders.length === 0 ? (
          <div className="rounded-xl border border-green-800 bg-green-900/30 p-5 text-center text-sm text-green-300">
            No community rankings yet. Complete a shared ride to be the first on the board.
          </div>
        ) : (
          <div className="space-y-3">
            {leaders.map((u, i) => (
              <div key={u.id}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                  i === 0 ? 'bg-yellow-900/30 border-yellow-700 ring-1 ring-yellow-600' :
                  i === 1 ? 'bg-gray-800/30 border-gray-600' :
                  i === 2 ? 'bg-orange-900/20 border-orange-800' :
                  'bg-green-900/30 border-green-800'
                }`}>
                <div className="text-2xl w-8 text-center flex-shrink-0">
                  {medals[i] || <span className="text-green-500 text-sm font-bold">#{i + 1}</span>}
                </div>
                <div className="w-10 h-10 rounded-full bg-green-700 flex items-center justify-center font-bold flex-shrink-0">
                  {u.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{u.name}</p>
                  <p className="text-xs text-green-500 truncate">{u.email}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="flex items-center gap-1 justify-end text-yellow-400 font-bold">
                    <Star size={14} /> {u.greenPoints}
                  </div>
                  <div className="flex items-center gap-1 justify-end text-green-400 text-xs">
                    <Leaf size={10} /> {u.co2Saved.toFixed(1)} kg saved
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
