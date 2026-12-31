'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  Phone,
  AlertTriangle,
  MapPin,
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  Share2,
  UserPlus,
  Trash2,
  Clock,
  MessageSquare,
} from 'lucide-react';
import { EMERGENCY_CONTACTS } from '@/lib/constants';
import {
  extractCoordsFromMessage,
  loadLocalSafetyLog,
  loadTrustedContacts,
  saveLocalSafetyLog,
  saveTrustedContacts,
  type LocalSafetyLog,
  type TrustedContact,
} from '@/lib/client-utils';

export default function SafetyPage() {
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 18.4635, lng: 73.8606 });
  const [hasLiveLocation, setHasLiveLocation] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelation, setContactRelation] = useState('Friend');
  const [history, setHistory] = useState<LocalSafetyLog[]>([]);

  const loadHistory = useCallback(async () => {
    const localLogs = loadLocalSafetyLog();
    try {
      const res = await fetch('/api/safety');
      if (res.ok) {
        const data = await res.json();
        const serverLogs: LocalSafetyLog[] = (data.events || []).map(
          (event: { id: string; type: 'SOS' | 'CHECK_IN'; message?: string | null; createdAt: string }) => {
            const msg = event.message || (event.type === 'SOS' ? 'Emergency assistance requested' : 'Arrived safely');
            const parsed = extractCoordsFromMessage(msg);
            return {
              id: event.id,
              type: event.type,
              message: msg,
              createdAt: event.createdAt,
              source: 'server' as const,
              lat: parsed?.lat,
              lng: parsed?.lng,
            };
          }
        );
        const merged = [...serverLogs, ...localLogs.filter((item) => item.source === 'local')].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setHistory(merged);
        return;
      }
    } catch {
      // Fall back to local history
    }
    setHistory(localLogs);
  }, []);

  useEffect(() => {
    setContacts(loadTrustedContacts());
    void loadHistory();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setHasLiveLocation(true);
        },
        () => {
          setHasLiveLocation(false);
        }
      );
    }
  }, [loadHistory]);

  async function recordSafetyEvent(type: 'SOS' | 'CHECK_IN') {
    setBusy(true);
    setFeedback('');
    const baseMessage =
      type === 'SOS'
        ? 'Emergency assistance requested via Safety Center'
        : 'Checked in safely via Safety Center';
    let savedToServer = false;
    try {
      const res = await fetch('/api/safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          message: baseMessage,
          location: coords,
        }),
      });
      if (res.ok) {
        savedToServer = true;
      }
    } catch {
      savedToServer = false;
    }

    if (!savedToServer) {
      const localEntry: LocalSafetyLog = {
        id: `local-${Date.now()}`,
        type,
        message: `${baseMessage} (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`,
        createdAt: new Date().toISOString(),
        source: 'local',
        lat: coords.lat,
        lng: coords.lng,
      };
      const updated = [localEntry, ...loadLocalSafetyLog()];
      saveLocalSafetyLog(updated);
    }

    await loadHistory();
    if (type === 'SOS') {
      setSosActive(true);
      setTimeout(() => setSosActive(false), 6000);
      setFeedback(
        savedToServer
          ? 'SOS alert saved to your account. Call emergency services directly if urgent.'
          : 'SOS logged locally (database offline / not signed in). Call emergency services directly if urgent.'
      );
    } else {
      setFeedback(
        savedToServer
          ? 'Safe arrival check-in saved to your account.'
          : 'Check-in saved locally on this device.'
      );
    }
    setBusy(false);
  }

  async function shareLocationLink() {
    const mapsUrl = `https://www.google.com/maps?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
    const text = `VIT-Pool safety update: my current location is ${mapsUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Location link copied — paste it into WhatsApp or SMS for a trusted contact.');
    } catch {
      setFeedback(`Share this link: ${mapsUrl}`);
    }
  }

  function addContact(event: FormEvent) {
    event.preventDefault();
    const trimmedName = contactName.trim();
    const trimmedPhone = contactPhone.trim();
    if (!trimmedName || !trimmedPhone) return;
    const next: TrustedContact[] = [
      { id: `contact-${Date.now()}`, name: trimmedName, phone: trimmedPhone, relation: contactRelation },
      ...contacts,
    ];
    setContacts(next);
    saveTrustedContacts(next);
    setContactName('');
    setContactPhone('');
    setFeedback(`${trimmedName} added to your trusted contacts on this device.`);
  }

  function removeContact(id: string) {
    const next = contacts.filter((c) => c.id !== id);
    setContacts(next);
    saveTrustedContacts(next);
  }

  const mapsLink = `https://www.google.com/maps?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;

  return (
    <div className="standalone-page min-h-screen bg-green-950 text-white pb-20">
      <div className="bg-green-900/80 border-b border-green-800 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <Link href="/"><ArrowLeft size={20} className="text-green-400" /></Link>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <Shield size={20} className="text-red-400" /> Safety & SOS
            </h1>
          </div>
          <Link href="/" className="text-xs text-green-300 hover:text-white">Dashboard</Link>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* SOS & Safe Check-in */}
        <div className="bg-red-900/30 border border-red-700 rounded-2xl p-6 text-center">
          <AlertTriangle size={36} className="text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-red-200 mb-2">Emergency SOS</h2>
          <p className="text-sm text-red-300 mb-5">
            Logs an SOS event with your coordinates. For urgent help, call emergency services directly.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => void recordSafetyEvent('SOS')}
              disabled={busy}
              className={`w-32 h-32 rounded-full border-4 text-xl font-black transition-all disabled:opacity-60 ${
                sosActive
                  ? 'bg-red-500 border-red-300 scale-110 shadow-lg shadow-red-500/50 animate-pulse'
                  : 'bg-red-700 border-red-500 hover:bg-red-600 hover:scale-105'
              }`}
            >
              {sosActive ? 'LOGGED' : 'SOS'}
            </button>
            <div className="flex flex-col gap-2.5 w-full sm:w-auto">
              <button
                onClick={() => void recordSafetyEvent('CHECK_IN')}
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <CheckCircle2 size={16} /> I arrived safely
              </button>
              <button
                onClick={() => void shareLocationLink()}
                className="px-4 py-2.5 rounded-xl bg-green-900 hover:bg-green-800 border border-green-700 text-green-200 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Share2 size={16} /> Copy live location link
              </button>
            </div>
          </div>
          {feedback && (
            <p className="mt-4 text-amber-200 text-xs bg-black/30 border border-amber-700/50 rounded-xl px-3 py-2">
              {feedback}
            </p>
          )}
        </div>

        {/* Current Location */}
        <div className="bg-green-900/40 border border-green-700 rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold mb-1 flex items-center gap-2 text-sm">
              <MapPin size={16} className="text-green-400" />
              {hasLiveLocation ? 'Your Current GPS Location' : 'Campus Default Location (VIT Pune)'}
            </h3>
            <p className="text-green-300 text-sm font-mono">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </p>
          </div>
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200 px-3 py-2 rounded-lg bg-blue-950/60 border border-blue-800 flex-shrink-0"
          >
            Open Maps <ExternalLink size={12} />
          </a>
        </div>

        {/* Trusted Contacts Manager */}
        <div className="bg-green-900/35 border border-green-800 rounded-2xl p-4 space-y-4">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <UserPlus size={17} className="text-green-400" /> Trusted Contacts (Saved on this device)
            </h2>
            <p className="text-xs text-green-400 mt-0.5">
              Quickly call or send your current coordinates link via SMS during late commutes.
            </p>
          </div>

          <form onSubmit={addContact} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Name (e.g. Mom)"
              className="bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-green-600"
            />
            <input
              required
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Phone number"
              className="bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-green-600"
            />
            <select
              value={contactRelation}
              onChange={(e) => setContactRelation(e.target.value)}
              className="bg-green-950 border border-green-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option>Friend</option>
              <option>Family</option>
              <option>Roommate</option>
              <option>Mentor</option>
            </select>
            <button
              type="submit"
              className="bg-green-500 hover:bg-green-400 text-green-950 font-bold text-xs rounded-xl px-3 py-2"
            >
              + Add Contact
            </button>
          </form>

          {contacts.length === 0 ? (
            <p className="text-xs text-green-500 italic">No trusted contacts added yet.</p>
          ) : (
            <div className="space-y-2">
              {contacts.map((c) => {
                const smsBody = encodeURIComponent(`Hey ${c.name}, sharing my VIT-Pool location: ${mapsLink}`);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-green-950/70 border border-green-800"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{c.name} <span className="text-[11px] text-green-400 font-normal">· {c.relation}</span></p>
                      <p className="text-xs text-green-400">{c.phone}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <a
                        href={`tel:${c.phone}`}
                        className="p-2 rounded-lg bg-green-800 hover:bg-green-700 text-green-200"
                        title={`Call ${c.name}`}
                      >
                        <Phone size={13} />
                      </a>
                      <a
                        href={`sms:${c.phone}?body=${smsBody}`}
                        className="p-2 rounded-lg bg-blue-900/70 hover:bg-blue-800 text-blue-200"
                        title={`SMS location to ${c.name}`}
                      >
                        <MessageSquare size={13} />
                      </a>
                      <button
                        onClick={() => removeContact(c.id)}
                        className="p-2 rounded-lg bg-red-950 hover:bg-red-900 text-red-300"
                        title="Remove contact"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Safety Activity History */}
        <div className="bg-green-900/35 border border-green-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Clock size={17} className="text-green-400" /> Safety Activity Log
            </h2>
            <span className="text-[11px] text-green-400">{history.length} event{history.length === 1 ? '' : 's'}</span>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-green-500">No SOS alerts or safe check-ins recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-green-950/70 border border-green-800 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          item.type === 'SOS'
                            ? 'bg-red-900 text-red-200 border border-red-700'
                            : 'bg-emerald-900 text-emerald-200 border border-emerald-700'
                        }`}
                      >
                        {item.type === 'SOS' ? 'SOS ALERT' : 'CHECK-IN'}
                      </span>
                      <span className="text-[10px] text-green-400">
                        {item.source === 'server' ? 'Saved' : 'Local'}
                      </span>
                    </div>
                    <p className="text-green-100">{item.message}</p>
                    {item.lat !== undefined && item.lng !== undefined && (
                      <a
                        href={`https://www.google.com/maps?q=${item.lat},${item.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-blue-300 hover:underline inline-flex items-center gap-1 mt-1"
                      >
                        View coordinates <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                  <span className="text-[10px] text-green-400 whitespace-nowrap">
                    {new Date(item.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Emergency Contacts */}
        <div>
          <h2 className="font-bold text-lg mb-3">Emergency Contacts</h2>
          <div className="space-y-2">
            {EMERGENCY_CONTACTS.map((contact) => (
              <a
                key={`${contact.name}-${contact.number}`}
                href={`tel:${contact.number}`}
                className={`flex items-center justify-between p-4 rounded-xl border transition-colors hover:opacity-80 ${
                  contact.type === 'campus'
                    ? 'bg-blue-900/30 border-blue-800'
                    : contact.type === 'emergency'
                    ? 'bg-red-900/30 border-red-800'
                    : 'bg-green-900/30 border-green-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Phone
                    size={18}
                    className={
                      contact.type === 'campus'
                        ? 'text-blue-400'
                        : contact.type === 'emergency'
                        ? 'text-red-400'
                        : 'text-green-400'
                    }
                  />
                  <div>
                    <p className="font-semibold text-sm">{contact.name}</p>
                    <p
                      className={`text-xs ${
                        contact.type === 'campus'
                          ? 'text-blue-400'
                          : contact.type === 'emergency'
                          ? 'text-red-400'
                          : 'text-green-400'
                      }`}
                    >
                      {contact.number}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    contact.type === 'campus'
                      ? 'bg-blue-900 text-blue-300'
                      : contact.type === 'emergency'
                      ? 'bg-red-900 text-red-300'
                      : 'bg-green-900 text-green-300'
                  }`}
                >
                  {contact.type}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
