'use client';
import Link from 'next/link';
import { ArrowLeft, Shield, Sparkles } from 'lucide-react';
import CabShareSection from '@/components/cab-share/CabShareSection';

export default function CabSharePage() {
  return (
    <div className="standalone-page min-h-screen bg-green-950 text-white pb-24">
      {/* Header */}
      <div className="bg-green-900/90 backdrop-blur-md border-b border-green-800 px-4 py-3 sticky top-0 z-20">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-1.5 rounded-xl hover:bg-green-800 transition-colors">
              <ArrowLeft size={20} className="text-green-400" />
            </Link>
            <div>
              <h1 className="font-extrabold text-base sm:text-lg flex items-center gap-2">
                <span>🚕 Cab Share Bulletin</span>
                <span className="text-[10px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full font-bold">
                  CAMPUS BROADCAST
                </span>
              </h1>
              <p className="text-xs text-green-400">
                Split Uber, Ola, or Auto rides heading to the same drop point in Pune
              </p>
            </div>
          </div>

          <Link
            href="/safety"
            className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold"
          >
            <Shield size={14} /> Safety & SOS
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Info card */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-green-950/30 to-emerald-950/40 border border-amber-500/40 flex items-start gap-3">
          <Sparkles className="text-amber-400 flex-shrink-0 mt-0.5" size={18} />
          <div className="text-xs text-amber-100">
            <strong className="text-white">How Cab Sharing Works on VIT-Pool:</strong> When booking a cab (Uber, Ola, Auto) from or to campus, broadcast your destination. Fellow riders heading to the same station, airport, or area can join, share the fare, and ride together safely with verified VIT community members!
          </div>
        </div>

        {/* Core Cab Share Module */}
        <CabShareSection />
      </div>
    </div>
  );
}
