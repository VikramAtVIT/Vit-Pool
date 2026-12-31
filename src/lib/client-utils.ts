import { PUNE_LOCALITIES, VIT_LOCATION } from "@/lib/constants";

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface LocalSafetyLog {
  id: string;
  type: "SOS" | "CHECK_IN";
  message: string;
  createdAt: string;
  source: "server" | "local";
  lat?: number;
  lng?: number;
}

const CAB_CLIENT_KEY = "vit-pool-cab-client-id";
const CONTACTS_KEY = "vit-pool-trusted-contacts";
const SAFETY_LOG_KEY = "vit-pool-safety-log";

export function getCabClientId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(CAB_CLIENT_KEY);
    if (!id) {
      id = `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(CAB_CLIENT_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function loadTrustedContacts(): TrustedContact[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTrustedContacts(contacts: TrustedContact[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalSafetyLog(): LocalSafetyLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAFETY_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalSafetyLog(logs: LocalSafetyLog[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAFETY_LOG_KEY, JSON.stringify(logs.slice(0, 30)));
  } catch {
    // Ignore storage quota issues
  }
}

const EXTRA_LANDMARKS: Array<{ match: string[]; lat: number; lng: number }> = [
  { match: ["vit main gate", "vit gate", "vit hostel", "vit pune", "bibwewadi"], lat: VIT_LOCATION.lat, lng: VIT_LOCATION.lng },
  { match: ["swargate"], lat: 18.5018, lng: 73.8636 },
  { match: ["railway station", "pune station"], lat: 18.5289, lng: 73.8745 },
  { match: ["airport", "lohegaon"], lat: 18.5822, lng: 73.9197 },
  { match: ["shivajinagar"], lat: 18.5308, lng: 73.8475 },
  { match: ["viit", "kondhwa"], lat: 18.4596, lng: 73.8837 },
  { match: ["market yard"], lat: 18.4844, lng: 73.8698 },
  { match: ["khadki"], lat: 18.5629, lng: 73.848 },
];

export function resolveLandmarkCoords(text: string): { lat: number; lng: number } {
  const lower = text.toLowerCase();
  const extra = EXTRA_LANDMARKS.find((item) => item.match.some((token) => lower.includes(token)));
  if (extra) return { lat: extra.lat, lng: extra.lng };
  const locality = PUNE_LOCALITIES.find((loc) => lower.includes(loc.name.toLowerCase()));
  if (locality) return { lat: locality.lat, lng: locality.lng };
  return { lat: VIT_LOCATION.lat, lng: VIT_LOCATION.lng };
}

export function extractCoordsFromMessage(message: string): { lat: number; lng: number } | undefined {
  const match = message.match(/\((-?\d+\.\d+),\s*(-?\d+\.\d+)\)/);
  if (!match) return undefined;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return { lat, lng };
}
