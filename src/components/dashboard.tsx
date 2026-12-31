"use client";

import {
  ArrowLeftRight, ArrowRight, Bell, CalendarDays, CarFront,
  Check, ChevronDown, ChevronRight, CircleHelp, CloudSun, Compass, Leaf,
  MapPin, Menu, MessageCircle, Plus, Search, ShieldCheck, Siren, SlidersHorizontal,
  Moon, Sparkles, Star, Sun, Users, X, Phone, Trash2, Share2, MessageSquare,
  Play, Flag, Ban, Clock, ExternalLink, UserPlus, CheckCircle2, XCircle,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { PuneMapCabPin, PuneMapHub } from "@/components/pune-map";
import type { CabShareItem } from "@/app/api/cab-share/route";
import RideLivePanel from "@/components/ride-live-panel";
import CabShareBanner from "@/components/cab-share/CabShareBanner";
import CabShareModal from "@/components/cab-share/CabShareModal";
import CabShareSection from "@/components/cab-share/CabShareSection";
import { PUNE_LOCALITIES, VIT_LOCATION } from "@/lib/constants";
import { THEME_KEY, normalizeTheme, writeThemeCookie, type SiteTheme } from "@/lib/theme";
import {
  extractCoordsFromMessage,
  loadLocalSafetyLog,
  loadTrustedContacts,
  resolveLandmarkCoords,
  saveLocalSafetyLog,
  saveTrustedContacts,
  type LocalSafetyLog,
  type TrustedContact,
} from "@/lib/client-utils";

const PuneMap = dynamic(() => import("@/components/pune-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[200px] w-full rounded-2xl bg-amber-950/20 animate-pulse flex items-center justify-center text-xs text-amber-700">
      Loading Pune routes map...
    </div>
  ),
});

type Ride = {
  id: string;
  locality: string;
  time: string;
  departureMinutes: number;
  driver: string;
  initials: string;
  vehicle: string;
  vehicleType: "CAR" | "BIKE";
  seats: number;
  totalSeats?: number;
  distance: string;
  distanceKm: number;
  womenOnly?: boolean;
  color: string;
  rating: string;
  match: number;
  gateSlot?: string | null;
  notes?: string | null;
};

type TrackedRide = {
  id: string;
  bookingId?: string;
  locality: string;
  time: string;
  driver: string;
  vehicle?: string;
  status: string;
  isDriver: boolean;
  seats?: number;
  totalSeats?: number;
  gateSlot?: string | null;
  isDemo?: boolean;
};

type DriverRequest = {
  id: string;
  rideId: string;
  locality: string;
  time: string;
  riderName: string;
  riderEmail: string;
  riderGender: string;
  seatsBooked: number;
  status: string;
  isDemo?: boolean;
};

type PilotSummary = {
  ridesOffered: number;
  pooledSeats: number;
  averageWaitMinutes: number;
  seatFillRate: number;
  estimatedSavingsPerRider: number;
  singleOccupancyReduced: number;
};

type CommuteSummary = {
  locality: string;
  departureTime: string;
  returnTime: string;
};

type SortOption = "match" | "earliest" | "seats" | "closest";
type TimeFilter = "All day" | "Morning" | "Evening";

function formatClock(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function parseDisplayTimeMinutes(display: string): number {
  const match = display.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 8 * 60;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

const initialRides: Ride[] = [
  { id: "demo-1", locality: "Kothrud", time: "8:15 AM", departureMinutes: 495, driver: "Aarav Kulkarni", initials: "AK", vehicle: "Honda City · Silver", vehicleType: "CAR", seats: 2, totalSeats: 4, distance: "7.2 km", distanceKm: 7.2, color: "lavender", rating: "4.9", match: 98, gateSlot: "Gate 1 · 8:45 AM" },
  { id: "demo-2", locality: "Baner", time: "8:30 AM", departureMinutes: 510, driver: "Ananya Deshmukh", initials: "AD", vehicle: "Maruti Baleno · Blue", vehicleType: "CAR", seats: 3, totalSeats: 4, distance: "13.2 km", distanceKm: 13.2, womenOnly: true, color: "peach", rating: "5.0", match: 94, gateSlot: "Gate 2 · 9:10 AM" },
  { id: "demo-3", locality: "Karve Nagar", time: "8:45 AM", departureMinutes: 525, driver: "Rohan Mehta", initials: "RM", vehicle: "Honda Activa · Grey", vehicleType: "BIKE", seats: 1, totalSeats: 2, distance: "3.8 km", distanceKm: 3.8, color: "mint", rating: "4.8", match: 91 },
  { id: "demo-4", locality: "Hadapsar", time: "9:00 AM", departureMinutes: 540, driver: "Sana Shaikh", initials: "SS", vehicle: "Tata Nexon · Green", vehicleType: "CAR", seats: 2, totalSeats: 4, distance: "10.5 km", distanceKm: 10.5, womenOnly: true, color: "sky", rating: "4.9", match: 88, gateSlot: "Gate 1 · 9:35 AM" },
  { id: "demo-5", locality: "Wakad", time: "5:30 PM", departureMinutes: 1050, driver: "Devansh Patil", initials: "DP", vehicle: "Hyundai i20 · White", vehicleType: "CAR", seats: 3, totalSeats: 4, distance: "16.8 km", distanceKm: 16.8, color: "lavender", rating: "4.7", match: 85, gateSlot: "Main Gate · 5:30 PM" },
  { id: "demo-6", locality: "Katraj", time: "6:15 PM", departureMinutes: 1095, driver: "Meera Joshi", initials: "MJ", vehicle: "TVS Jupiter · Matte Black", vehicleType: "BIKE", seats: 1, totalSeats: 2, distance: "2.5 km", distanceKm: 2.5, womenOnly: true, color: "peach", rating: "4.9", match: 84 },
];

const demoTrackedRides: TrackedRide[] = [
  {
    id: "demo-offer-1",
    locality: "Kothrud",
    time: "8:20 AM",
    driver: "You",
    vehicle: "Maruti Swift · Silver",
    status: "OPEN",
    isDriver: true,
    seats: 2,
    totalSeats: 4,
    gateSlot: "Gate 2 · 8:50 AM",
    isDemo: true,
  },
];

const demoDriverRequests: DriverRequest[] = [
  {
    id: "demo-req-1",
    rideId: "demo-offer-1",
    locality: "Kothrud",
    time: "8:20 AM",
    riderName: "Siddharth Rao",
    riderEmail: "siddharth.r@vit.edu",
    riderGender: "MALE",
    seatsBooked: 1,
    status: "PENDING",
    isDemo: true,
  },
  {
    id: "demo-req-2",
    rideId: "demo-offer-1",
    locality: "Kothrud",
    time: "8:20 AM",
    riderName: "Kavya Nair",
    riderEmail: "kavya.n@vit.edu",
    riderGender: "FEMALE",
    seatsBooked: 1,
    status: "PENDING",
    isDemo: true,
  },
];

const localityNames = ["All areas", ...PUNE_LOCALITIES.map((loc) => loc.name)];
const navigation = [
  { id: "rides", label: "Find a ride", icon: Compass },
  { id: "cab-share", label: "Cab Share (Uber/Ola)", icon: CarFront },
  { id: "my-rides", label: "My rides", icon: ArrowLeftRight },
  { id: "safety", label: "Safety", icon: ShieldCheck },
  { id: "impact", label: "My impact", icon: Leaf },
  { id: "profile", label: "My commute", icon: MapPin },
];

const DEMO_RIDES_KEY = "vit-pool-demo-tracked-rides";
const DEMO_REQUESTS_KEY = "vit-pool-demo-driver-requests";

export default function Dashboard({
  initialTheme = "dark",
}: {
  initialTheme?: SiteTheme;
}) {
  const [theme, setTheme] = useState<SiteTheme>(initialTheme);
  const [activePage, setActivePage] = useState("rides");
  const [selectedLocality, setSelectedLocality] = useState("All areas");
  const [rides, setRides] = useState<Ride[]>(initialRides);
  const [trackedRides, setTrackedRides] = useState<TrackedRide[]>([]);
  const [driverRequests, setDriverRequests] = useState<DriverRequest[]>([]);
  const [cabShares, setCabShares] = useState<CabShareItem[]>([]);
  const [booked, setBooked] = useState<string[]>([]);
  const [modal, setModal] = useState<"ride" | "profile" | "auth" | null>(null);
  const [showCabModal, setShowCabModal] = useState(false);
  const [toast, setToast] = useState("");
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [signedIn, setSignedIn] = useState(false);
  const [userFullName, setUserFullName] = useState("Guest commuter");
  const [search, setSearch] = useState("");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("All day");
  const [womenOnlyFilter, setWomenOnlyFilter] = useState(false);
  const [vehicleFilter, setVehicleFilter] = useState<"ALL" | "CAR" | "BIKE">("ALL");
  const [minSeats, setMinSeats] = useState<number>(1);
  const [sortBy, setSortBy] = useState<SortOption>("match");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const [pilotSummary, setPilotSummary] = useState<PilotSummary>({
    ridesOffered: 420,
    pooledSeats: 900,
    averageWaitMinutes: 13,
    seatFillRate: 0.71,
    estimatedSavingsPerRider: 1100,
    singleOccupancyReduced: 315,
  });
  const [commute, setCommute] = useState<CommuteSummary>({
    locality: "Kothrud",
    departureTime: "08:15",
    returnTime: "17:30",
  });
  const [analyticsLoaded, setAnalyticsLoaded] = useState(false);
  const [co2Saved, setCo2Saved] = useState(18.4);

  // Safety features state
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRelation, setContactRelation] = useState("Friend");
  const [safetyLog, setSafetyLog] = useState<LocalSafetyLog[]>([]);
  const [safetyBusy, setSafetyBusy] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const nextTheme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : normalizeTheme(document.documentElement.getAttribute("data-theme") || initialTheme);
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    document.documentElement.style.colorScheme = nextTheme;
    writeThemeCookie(nextTheme);
    setTrustedContacts(loadTrustedContacts());
  }, [initialTheme]);

  // Global Cmd/Ctrl+K shortcut & Escape handler
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setActivePage("rides");
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (event.key === "Escape") {
        if (filtersOpen) setFiltersOpen(false);
        if (modal) setModal(null);
        if (showCabModal) setShowCabModal(false);
        if (document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filtersOpen, modal, showCabModal]);

  const loadSafetyHistory = useCallback(async () => {
    const localLogs = loadLocalSafetyLog();
    try {
      const response = await fetch("/api/safety");
      if (response.ok) {
        const data = await response.json();
        const serverLogs: LocalSafetyLog[] = (data.events || []).map(
          (event: { id: string; type: "SOS" | "CHECK_IN"; message?: string | null; createdAt: string }) => {
            const msg = event.message || (event.type === "SOS" ? "Emergency assistance requested" : "Arrived safely");
            const parsed = extractCoordsFromMessage(msg);
            return {
              id: event.id,
              type: event.type,
              message: msg,
              createdAt: event.createdAt,
              source: "server" as const,
              lat: parsed?.lat,
              lng: parsed?.lng,
            };
          }
        );
        const merged = [...serverLogs, ...localLogs.filter((item) => item.source === "local")].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setSafetyLog(merged);
        return;
      }
    } catch {
      // Offline / unauthenticated fallback
    }
    setSafetyLog(localLogs);
  }, []);

  useEffect(() => {
    void loadSafetyHistory();
  }, [loadSafetyHistory, signedIn]);

  const fetchLiveCabShares = useCallback(async () => {
    try {
      const res = await fetch("/api/cab-share");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.cabShares)) setCabShares(data.cabShares);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    void fetchLiveCabShares();
    const timer = window.setInterval(() => {
      void fetchLiveCabShares();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [fetchLiveCabShares]);

  useEffect(() => {
    let active = true;
    fetch("/api/matches?locality=Kothrud&departureTime=08%3A15")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (!active || !Array.isArray(data.matches)) return;
        if (data.matches.length === 0) {
          setRides([]);
          setDemoMode(false);
          return;
        }
        setDemoMode(false);
        const formatted: Ride[] = data.matches.map(
          (
            ride: {
              id: string;
              pickupLocality: string;
              departureTime: string;
              availableSeats: number;
              totalSeats?: number;
              distanceKm: number;
              femaleOnly: boolean;
              driver?: { name?: string };
              vehicle?: { make?: string; model?: string; color?: string; type?: string };
              matchScore: number;
              gateSlot?: string | null;
              notes?: string | null;
            },
            index: number
          ) => {
            const dt = new Date(ride.departureTime);
            const vehicleType = ride.vehicle?.type === "BIKE" ? "BIKE" : "CAR";
            return {
              id: ride.id,
              locality: ride.pickupLocality,
              time: dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
              departureMinutes: dt.getHours() * 60 + dt.getMinutes(),
              driver: ride.driver?.name ?? "VIT-Pool driver",
              initials: (ride.driver?.name ?? "VP")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2),
              vehicle: [ride.vehicle?.make, ride.vehicle?.model, ride.vehicle?.color].filter(Boolean).join(" · "),
              vehicleType,
              seats: ride.availableSeats,
              totalSeats: ride.totalSeats,
              distance: `${ride.distanceKm} km`,
              distanceKm: ride.distanceKm,
              womenOnly: ride.femaleOnly,
              color: ["lavender", "peach", "mint", "sky"][index % 4],
              rating: "4.9",
              match: ride.matchScore,
              gateSlot: ride.gateSlot,
              notes: ride.notes,
            };
          }
        );
        setRides(formatted);
      })
      .catch(() => setDemoMode(true));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (data.user?.name) {
          setUserFullName(data.user.name);
          setSignedIn(true);
        }
        if (typeof data.user?.co2Saved === "number") setCo2Saved(data.user.co2Saved);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch("/api/analytics")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (typeof data.pilot?.ridesOffered !== "number") return;
        setPilotSummary({
          ridesOffered: data.pilot.ridesOffered,
          pooledSeats: data.pilot.pooledSeats,
          averageWaitMinutes: data.pilot.averageWaitMinutes,
          seatFillRate: data.pilot.seatFillRate,
          estimatedSavingsPerRider: data.pilot.estimatedSavingsPerRider,
          singleOccupancyReduced: data.pilot.singleOccupancyReduced,
        });
        setAnalyticsLoaded(true);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch("/api/commute-profile")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (data.route) {
          setCommute({
            locality: data.route.originLocality,
            departureTime: data.route.departureTime,
            returnTime: data.route.returnTime,
          });
        }
      })
      .catch(() => undefined);
  }, []);

  const loadBookingsAndRides = useCallback(async () => {
    let loadedAnyServer = false;
    try {
      const [bookingsRes, mineRes, requestsRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/rides/mine"),
        fetch("/api/driver/requests"),
      ]);

      const nextTracked: TrackedRide[] = [];
      const nextBooked: string[] = [];

      if (mineRes.ok) {
        loadedAnyServer = true;
        const data = await mineRes.json();
        if (Array.isArray(data.rides)) {
          data.rides.forEach(
            (ride: {
              id: string;
              pickupLocality: string;
              departureTime: string;
              status: string;
              availableSeats: number;
              totalSeats: number;
              gateSlot?: string | null;
              vehicle?: { make?: string; model?: string; color?: string };
            }) => {
              nextTracked.push({
                id: ride.id,
                locality: ride.pickupLocality,
                time: new Date(ride.departureTime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
                driver: "You",
                vehicle: [ride.vehicle?.make, ride.vehicle?.model, ride.vehicle?.color].filter(Boolean).join(" · "),
                status: ride.status,
                isDriver: true,
                seats: ride.availableSeats,
                totalSeats: ride.totalSeats,
                gateSlot: ride.gateSlot,
              });
            }
          );
        }
      }

      if (bookingsRes.ok) {
        loadedAnyServer = true;
        const data = await bookingsRes.json();
        if (Array.isArray(data.bookings)) {
          data.bookings.forEach(
            (booking: {
              id: string;
              status: string;
              seatsBooked: number;
              ride: {
                id: string;
                pickupLocality: string;
                departureTime: string;
                gateSlot?: string | null;
                driver?: { name?: string };
                vehicle?: { make?: string; model?: string };
              };
            }) => {
              nextTracked.push({
                id: booking.ride.id,
                bookingId: booking.id,
                locality: booking.ride.pickupLocality,
                time: new Date(booking.ride.departureTime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
                driver: booking.ride.driver?.name ?? "VIT-Pool driver",
                vehicle: [booking.ride.vehicle?.make, booking.ride.vehicle?.model].filter(Boolean).join(" "),
                status: booking.status,
                isDriver: false,
                seats: booking.seatsBooked,
                gateSlot: booking.ride.gateSlot,
              });
              if (booking.status !== "CANCELLED") nextBooked.push(booking.ride.id);
            }
          );
        }
      }

      if (requestsRes.ok) {
        loadedAnyServer = true;
        const data = await requestsRes.json();
        if (Array.isArray(data.bookings)) {
          setDriverRequests(
            data.bookings.map(
              (b: {
                id: string;
                seatsBooked: number;
                status: string;
                rider?: { name?: string; email?: string; gender?: string };
                ride: { id: string; pickupLocality: string; departureTime: string };
              }) => ({
                id: b.id,
                rideId: b.ride.id,
                locality: b.ride.pickupLocality,
                time: new Date(b.ride.departureTime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
                riderName: b.rider?.name ?? "VIT Student",
                riderEmail: b.rider?.email ?? "student@vit.edu",
                riderGender: b.rider?.gender ?? "PREFER_NOT_TO_SAY",
                seatsBooked: b.seatsBooked,
                status: b.status,
              })
            )
          );
        }
      }

      if (loadedAnyServer) {
        setTrackedRides(nextTracked);
        setBooked(nextBooked);
        return;
      }
    } catch {
      // Fall through to local demo storage
    }

    try {
      const savedRides = JSON.parse(window.localStorage.getItem(DEMO_RIDES_KEY) || "null");
      const savedRequests = JSON.parse(window.localStorage.getItem(DEMO_REQUESTS_KEY) || "null");
      const ridesToUse: TrackedRide[] = Array.isArray(savedRides) ? savedRides : demoTrackedRides;
      const reqsToUse: DriverRequest[] = Array.isArray(savedRequests) ? savedRequests : demoDriverRequests;
      setTrackedRides(ridesToUse);
      setDriverRequests(reqsToUse);
      setBooked(ridesToUse.filter((item) => !item.isDriver && item.status !== "CANCELLED").map((item) => item.id));
    } catch {
      setTrackedRides(demoTrackedRides);
      setDriverRequests(demoDriverRequests);
    }
  }, []);

  useEffect(() => {
    void loadBookingsAndRides();
  }, [loadBookingsAndRides, signedIn]);

  function persistDemoState(nextTracked: TrackedRide[], nextRequests?: DriverRequest[]) {
    try {
      window.localStorage.setItem(DEMO_RIDES_KEY, JSON.stringify(nextTracked));
      if (nextRequests) {
        window.localStorage.setItem(DEMO_REQUESTS_KEY, JSON.stringify(nextRequests));
      }
    } catch {
      // Ignore storage errors
    }
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeFilterCount =
    (womenOnlyFilter ? 1 : 0) +
    (vehicleFilter !== "ALL" ? 1 : 0) +
    (minSeats > 1 ? 1 : 0) +
    (selectedLocality !== "All areas" ? 1 : 0);

  const filteredRides = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = rides.filter((ride) => {
      const localityMatches = selectedLocality === "All areas" || ride.locality === selectedLocality;
      const searchMatches =
        !query ||
        `${ride.locality} ${ride.driver} ${ride.vehicle} ${ride.gateSlot ?? ""}`.toLowerCase().includes(query);
      const timeMatches =
        timeFilter === "All day" ||
        (timeFilter === "Morning" ? ride.departureMinutes < 720 : ride.departureMinutes >= 720);
      const womenMatches = !womenOnlyFilter || Boolean(ride.womenOnly);
      const vehicleMatches = vehicleFilter === "ALL" || ride.vehicleType === vehicleFilter;
      const seatsMatch = ride.seats >= minSeats;
      return localityMatches && searchMatches && timeMatches && womenMatches && vehicleMatches && seatsMatch;
    });

    const sorted = [...list];
    if (sortBy === "earliest") sorted.sort((a, b) => a.departureMinutes - b.departureMinutes);
    else if (sortBy === "seats") sorted.sort((a, b) => b.seats - a.seats);
    else if (sortBy === "closest") sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    else sorted.sort((a, b) => b.match - a.match);
    return sorted;
  }, [rides, search, selectedLocality, timeFilter, womenOnlyFilter, vehicleFilter, minSeats, sortBy]);

  const mapHubs: PuneMapHub[] = useMemo(() => {
    return PUNE_LOCALITIES.map((loc) => ({
      name: loc.name,
      lat: loc.lat,
      lng: loc.lng,
      rideCount: rides.filter((r) => r.locality.toLowerCase() === loc.name.toLowerCase()).length,
    }));
  }, [rides]);

  const mapCabPins: PuneMapCabPin[] = useMemo(() => {
    return cabShares.map((cab) => {
      const coords = resolveLandmarkCoords(cab.pickupPoint);
      return {
        id: cab.id,
        service: cab.service,
        pickupPoint: cab.pickupPoint,
        destination: cab.destination,
        lat: coords.lat,
        lng: coords.lng,
        seats: cab.availableSeats,
        fare: cab.estimatedFareSplit,
      };
    });
  }, [cabShares]);

  const pendingRequestCount = driverRequests.filter((r) => r.status === "PENDING").length;
  const driverTrips = trackedRides.filter((t) => t.isDriver);
  const riderBookings = trackedRides.filter((t) => !t.isDriver);
  const firstName = userFullName.split(" ")[0] || "Guest";

  function resetAllFilters() {
    setSelectedLocality("All areas");
    setTimeFilter("All day");
    setWomenOnlyFilter(false);
    setVehicleFilter("ALL");
    setMinSeats(1);
    setSearch("");
    setSortBy("match");
  }

  async function handleBook(ride: Ride) {
    if (booked.includes(ride.id)) {
      setActivePage("my-rides");
      return;
    }

    if (demoMode || ride.id.startsWith("demo-")) {
      const newTrip: TrackedRide = {
        id: ride.id,
        bookingId: `demo-booking-${Date.now()}`,
        locality: ride.locality,
        time: ride.time,
        driver: ride.driver,
        vehicle: ride.vehicle,
        status: "PENDING",
        isDriver: false,
        seats: 1,
        gateSlot: ride.gateSlot,
        isDemo: true,
      };
      const nextTracked = [newTrip, ...trackedRides.filter((item) => item.id !== ride.id)];
      setTrackedRides(nextTracked);
      setBooked((current) => [...current, ride.id]);
      persistDemoState(nextTracked);
      setToast("Seat requested in local demo mode — manage it under My rides.");
      return;
    }

    if (!signedIn) {
      setAuthMode("login");
      setModal("auth");
      return;
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rideId: ride.id, seatsBooked: 1 }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Could not request this seat.");
      }
      setBooked((current) => [...current, ride.id]);
      setTrackedRides((current) => [
        {
          id: ride.id,
          bookingId: data.booking.id,
          locality: ride.locality,
          time: ride.time,
          driver: ride.driver,
          vehicle: ride.vehicle,
          status: data.booking.status,
          isDriver: false,
          seats: 1,
          gateSlot: ride.gateSlot,
        },
        ...current.filter((item) => item.id !== ride.id),
      ]);
      setToast("Seat requested — your driver will confirm shortly.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not request this seat.");
    }
  }

  async function handleDriverRequestDecision(req: DriverRequest, status: "ACCEPTED" | "REJECTED") {
    if (req.isDemo) {
      const nextRequests = driverRequests.map((item) => (item.id === req.id ? { ...item, status } : item));
      const nextTracked =
        status === "ACCEPTED"
          ? trackedRides.map((trip) =>
              trip.id === req.rideId && typeof trip.seats === "number"
                ? { ...trip, seats: Math.max(0, trip.seats - req.seatsBooked) }
                : trip
            )
          : trackedRides;
      setDriverRequests(nextRequests);
      setTrackedRides(nextTracked);
      persistDemoState(nextTracked, nextRequests);
      setToast(`${req.riderName}'s request ${status.toLowerCase()} (demo mode).`);
      return;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: req.id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not update request.");
      setToast(`Request ${status.toLowerCase()}.`);
      await loadBookingsAndRides();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update request.");
    }
  }

  async function handleCancelBooking(trip: TrackedRide) {
    if (!trip.bookingId) return;
    if (trip.isDemo) {
      const nextTracked = trackedRides.map((item) =>
        item.id === trip.id && !item.isDriver ? { ...item, status: "CANCELLED" } : item
      );
      setTrackedRides(nextTracked);
      setBooked((current) => current.filter((id) => id !== trip.id));
      persistDemoState(nextTracked);
      setToast("Booking cancelled (demo mode).");
      return;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: trip.bookingId, status: "CANCELLED" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not cancel booking.");
      setToast("Booking cancelled.");
      await loadBookingsAndRides();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not cancel booking.");
    }
  }

  async function handleUpdateRideStatus(trip: TrackedRide, status: "ACTIVE" | "COMPLETED" | "CANCELLED") {
    if (trip.isDemo) {
      const nextTracked = trackedRides.map((item) =>
        item.id === trip.id && item.isDriver ? { ...item, status } : item
      );
      const nextRequests =
        status === "COMPLETED"
          ? driverRequests.map((req) =>
              req.rideId === trip.id && req.status === "ACCEPTED" ? { ...req, status: "COMPLETED" } : req
            )
          : driverRequests;
      setTrackedRides(nextTracked);
      setDriverRequests(nextRequests);
      persistDemoState(nextTracked, nextRequests);
      setToast(`Ride marked ${status.toLowerCase()} (demo mode).`);
      return;
    }

    try {
      const res = await fetch(`/api/rides/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not update ride status.");
      setToast(`Ride marked ${status.toLowerCase()}.`);
      await loadBookingsAndRides();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update ride status.");
    }
  }

  function captureCoords(): Promise<{ lat: number; lng: number }> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve({ lat: VIT_LOCATION.lat, lng: VIT_LOCATION.lng });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve({ lat: VIT_LOCATION.lat, lng: VIT_LOCATION.lng }),
        { timeout: 4000 }
      );
    });
  }

  async function handleSafety(action: "SOS" | "CHECK_IN") {
    setSafetyBusy(true);
    const coords = await captureCoords();
    const baseMessage = action === "SOS" ? "Emergency assistance requested" : "Arrived safely";
    let savedToServer = false;

    if (signedIn) {
      try {
        const response = await fetch("/api/safety", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: action, message: baseMessage, location: coords }),
        });
        savedToServer = response.ok;
      } catch {
        savedToServer = false;
      }
    }

    if (!savedToServer) {
      const localEntry: LocalSafetyLog = {
        id: `local-${Date.now()}`,
        type: action,
        message: `${baseMessage} (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`,
        createdAt: new Date().toISOString(),
        source: "local",
        lat: coords.lat,
        lng: coords.lng,
      };
      saveLocalSafetyLog([localEntry, ...loadLocalSafetyLog()]);
    }

    await loadSafetyHistory();
    setSafetyBusy(false);
    setToast(
      action === "SOS"
        ? savedToServer
          ? "SOS saved. Call emergency services directly if urgent."
          : "SOS logged locally. Call emergency services directly if urgent."
        : savedToServer
        ? "Check-in saved to your account."
        : "Check-in saved on this device."
    );
  }

  async function handleShareLocation() {
    const coords = await captureCoords();
    const activeTrip = trackedRides.find((t) => t.status === "ACTIVE" || t.status === "ACCEPTED");
    const url = `https://www.google.com/maps?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
    const text = activeTrip
      ? `VIT-Pool trip (${activeTrip.locality} -> VIT Pune, ${activeTrip.driver}): ${url}`
      : `VIT-Pool location share: ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setToast("Live location link copied — paste to share with your trusted circle.");
    } catch {
      setToast(url);
    }
  }

  function handleAddTrustedContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    const next: TrustedContact[] = [
      { id: `tc-${Date.now()}`, name: contactName.trim(), phone: contactPhone.trim(), relation: contactRelation },
      ...trustedContacts,
    ];
    setTrustedContacts(next);
    saveTrustedContacts(next);
    setContactName("");
    setContactPhone("");
    setToast(`${contactName.trim()} added to trusted contacts.`);
  }

  function handleRemoveTrustedContact(id: string) {
    const next = trustedContacts.filter((c) => c.id !== id);
    setTrustedContacts(next);
    saveTrustedContacts(next);
  }

  function changePage(page: string) {
    setActivePage(page);
    setMobileMenuOpen(false);
  }

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    window.localStorage.setItem(THEME_KEY, nextTheme);
    writeThemeCookie(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    document.documentElement.style.colorScheme = nextTheme;
  }

  return (
    <div className={`app-shell ${isSidebarCollapsed ? "sidebar-is-collapsed" : ""}`} data-theme={theme}>
      <aside className={`sidebar ${isMobileMenuOpen ? "sidebar-open" : ""} ${isSidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <button
          type="button"
          className="sidebar-collapse-button"
          aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
        >
          {isSidebarCollapsed ? <ChevronRight size={15} /> : <ArrowLeftRight size={15} />}
        </button>
        <div className="brand">
          <div className="brand-mark"><CarFront size={20} strokeWidth={2.5} /></div>
          <span>vit<span className="brand-accent">pool</span></span>
          <span className="brand-dot">.</span>
        </div>
        <div className="workspace-label">YOUR CAMPUS COMMUNITY</div>
        <div className="campus-select">
          <div className="campus-icon">V</div>
          <div><strong>VIT Pune</strong><small>Bibwewadi campus</small></div>
          <ChevronDown size={15} />
        </div>
        <div className="side-label">COMMUTE</div>
        <nav className="side-nav">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => changePage(id)} className={`nav-link ${activePage === id ? "nav-active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {id === "rides" && <span className="nav-count">{rides.length}</span>}
              {id === "my-rides" && pendingRequestCount > 0 && (
                <span className="nav-count nav-count-alert">{pendingRequestCount}</span>
              )}
              {id === "cab-share" && cabShares.length > 0 && (
                <span className="nav-count">{cabShares.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="side-label side-label-lower">YOUR CIRCLE</div>
        <Link className="nav-link" href="/leaderboard"><Users size={18} /><span>Community</span></Link>
        <Link className="nav-link" href="/safety"><CircleHelp size={18} /><span>Help & support</span></Link>
        <div className="sidebar-bottom">
          <div className="mini-impact">
            <div className="mini-impact-icon"><Leaf size={17} /></div>
            <div>
              <strong>Good things add up.</strong>
              <p>Your rides have saved <b>{co2Saved.toFixed(1)} kg</b> of CO₂.</p>
            </div>
          </div>
          <button className="profile-button" onClick={() => setModal("auth")}>
            <div className="avatar avatar-lavender">{firstName.slice(0, 1).toUpperCase()}</div>
            <span>
              <b>{userFullName}</b>
              <small>{signedIn ? "Student · VIT Pune" : "Sign in with @vit.edu"}</small>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" aria-label="Open menu" onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}><Menu size={19} /></button>
          <div className="breadcrumbs">VIT Pune <ChevronRight size={14} /> <span>{navigation.find((item) => item.id === activePage)?.label}</span></div>
          <div className="topbar-right">
            <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} title={`Switch to ${theme === "light" ? "dark" : "light"} theme`} onClick={toggleTheme}>{theme === "light" ? <Moon size={17} /> : <Sun size={17} />}</button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setToast(pendingRequestCount > 0 ? `${pendingRequestCount} pending rider request${pendingRequestCount === 1 ? "" : "s"} in My rides.` : "You’re all caught up.")}><Bell size={18} />{pendingRequestCount > 0 && <i />}</button>
            <div className="topbar-divider" />
            <button className="topbar-profile" onClick={() => setModal("auth")}><div className="avatar avatar-lavender">{firstName.slice(0, 1).toUpperCase()}</div><ChevronDown size={14} /></button>
          </div>
        </header>

        {activePage === "rides" && (
          <div className="page-wrap">
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><CloudSun size={15} /> VIT PUNE COMMUNITY <span className="eyebrow-dot" /> BIBWEWADI CAMPUS</div>
                <h1>A better commute starts <span>together.</span></h1>
                <p className="page-subtitle">A few seats, one shared route, and a little less rush hour.</p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <button
                  className="primary-button"
                  style={{
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "#1c1917",
                    fontWeight: 800,
                    boxShadow: "0 4px 14px rgba(245, 158, 11, 0.35)",
                  }}
                  onClick={() => setShowCabModal(true)}
                >
                  Share an Uber / Ola
                </button>
                <button className="primary-button create-button" onClick={() => setModal("ride")}>
                  <Plus size={17} /> Offer personal ride
                </button>
              </div>
            </div>

            <CabShareBanner onOpenBroadcastModal={() => setShowCabModal(true)} />

            <section className="impact-strip">
              <div className="strip-intro"><div className="strip-icon"><Users size={18} /></div><div><span>THE COMMUTE, REIMAGINED</span><strong>Small rides. Big campus impact.</strong></div></div>
              <div className="strip-stat"><b>68<span>%</span></b><small>usually commute alone</small></div>
              <div className="strip-stat"><b>₹100</b><small>average daily commute</small></div>
              <div className="strip-stat"><b>20 <span>min</span></b><small>lost to waiting each day</small></div>
            </section>

            <div className="dashboard-grid">
              <section className="ride-search-section">
                <div className="section-heading">
                  <div><div className="section-kicker">YOUR WAY TO CAMPUS</div><h2>Find a ride</h2></div>
                  {activeFilterCount > 0 || search || timeFilter !== "All day" ? (
                    <button className="text-button" onClick={resetAllFilters}><X size={14} /> Clear filters</button>
                  ) : (
                    <button className="text-button" onClick={() => setToast("Matches are ranked by pickup distance, departure time, and seat availability.")}><Sparkles size={15} /> Best matches <ChevronDown size={14} /></button>
                  )}
                </div>

                <div className="search-panel">
                  <div className="search-field">
                    <Search size={17} />
                    <input
                      ref={searchInputRef}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search localities, drivers, vehicles, or gate slots..."
                      aria-label="Search localities and drivers"
                    />
                    {search && (
                      <button type="button" className="plain-icon" aria-label="Clear search" onClick={() => setSearch("")}>
                        <X size={14} />
                      </button>
                    )}
                    <span className="search-shortcut">Ctrl K</span>
                  </div>
                  <div className="search-panel-bottom">
                    <div className="filter-left">
                      <div className="segmented-control">
                        {(["All day", "Morning", "Evening"] as TimeFilter[]).map((item) => (
                          <button key={item} onClick={() => setTimeFilter(item)} className={timeFilter === item ? "segment-active" : ""}>
                            {item}
                          </button>
                        ))}
                      </div>
                      <span className="date-filter"><CalendarDays size={15} /> Tomorrow</span>
                    </div>
                    <button
                      type="button"
                      className={`filter-button ${filtersOpen || activeFilterCount > 0 ? "filter-button-active" : ""}`}
                      onClick={() => setFiltersOpen((open) => !open)}
                      aria-expanded={filtersOpen}
                    >
                      <SlidersHorizontal size={16} />
                      <span>Filters</span>
                      {activeFilterCount > 0 && <i>{activeFilterCount}</i>}
                    </button>
                  </div>

                  {filtersOpen && (
                    <div className="filter-drawer">
                      <div className="filter-group">
                        <label className="filter-label">Vehicle type</label>
                        <div className="segmented-control">
                          {(["ALL", "CAR", "BIKE"] as const).map((type) => (
                            <button
                              key={type}
                              type="button"
                              className={vehicleFilter === type ? "segment-active" : ""}
                              onClick={() => setVehicleFilter(type)}
                            >
                              {type === "ALL" ? "Any" : type === "CAR" ? "Car" : "Bike"}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="filter-group">
                        <label className="filter-label">Min open seats</label>
                        <div className="segmented-control">
                          {[1, 2, 3].map((count) => (
                            <button
                              key={count}
                              type="button"
                              className={minSeats === count ? "segment-active" : ""}
                              onClick={() => setMinSeats(count)}
                            >
                              {count}+
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="filter-toggle">
                        <input
                          type="checkbox"
                          checked={womenOnlyFilter}
                          onChange={(e) => setWomenOnlyFilter(e.target.checked)}
                        />
                        <span>Women-only rides only</span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="route-map-card">
                  <div className="map-copy">
                    <div className="map-heading"><span className="map-pin-dot" /> ROUTE OVERVIEW <span className="map-live"><i /> OSM</span></div>
                    <h3>{selectedLocality === "All areas" ? "Click a hub to filter." : `From ${selectedLocality}.`}</h3>
                    <p><b>{rides.length} rides</b> &amp; <b>{cabShares.length} cab shares</b> active near VIT.</p>
                    <div className="map-route-legend">
                      <span><i className="legend-origin" />Hub</span>
                      <span><i className="legend-cab" />Cab</span>
                      <span><i className="legend-destination" />VIT</span>
                    </div>
                    <div className="map-destination">
                      <MapPin size={15} />
                      <span>{selectedLocality === "All areas" ? "VIT Pune, Bibwewadi" : `Showing ${selectedLocality}`}</span>
                      {selectedLocality !== "All areas" ? (
                        <button type="button" className="map-reset-btn" onClick={() => setSelectedLocality("All areas")}>Reset</button>
                      ) : (
                        <b>18.46° N, 73.86° E</b>
                      )}
                    </div>
                  </div>
                  <div className="map-visual">
                    <PuneMap
                      hubs={mapHubs}
                      selectedLocality={selectedLocality}
                      onSelectLocality={setSelectedLocality}
                      cabShares={mapCabPins}
                    />
                  </div>
                </div>

                <div className="locality-filter">
                  {localityNames.map((locality) => (
                    <button
                      key={locality}
                      onClick={() => setSelectedLocality(locality)}
                      className={selectedLocality === locality ? "locality-active" : ""}
                    >
                      {locality}
                    </button>
                  ))}
                </div>

                <div className="rides-list-heading">
                  <span>
                    {timeFilter.toLowerCase()} rides <b>{filteredRides.length}</b>
                    {demoMode && <small className="demo-badge">SAMPLE</small>}
                  </span>
                  <select
                    aria-label="Sort rides"
                    className="sort-select"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortOption)}
                  >
                    <option value="match">Sort: Best match</option>
                    <option value="earliest">Sort: Earliest</option>
                    <option value="seats">Sort: Most seats</option>
                    <option value="closest">Sort: Closest</option>
                  </select>
                </div>

                <div className="ride-list">
                  {filteredRides.length === 0 ? (
                    <div className="empty-state">
                      No rides match these filters. Try adjusting your search or{" "}
                      <button type="button" className="inline-link" onClick={resetAllFilters}>reset filters</button>.
                    </div>
                  ) : (
                    filteredRides.map((ride) => (
                      <article key={ride.id} className="ride-card">
                        <div className={`driver-avatar avatar-${ride.color}`} title="VIT Pune community member">
                          {ride.initials}
                          <span className="verified-check"><Check size={9} /></span>
                        </div>
                        <div className="ride-card-main">
                          <div className="ride-route-line">
                            <div><h3>{ride.locality}</h3><span>{ride.time} <i>·</i> {ride.distance} away</span></div>
                            <div className="route-arrow"><ArrowRight size={15} /></div>
                            <div><h3>VIT Pune</h3><span>Bibwewadi campus</span></div>
                          </div>
                          <div className="ride-meta">
                            <span><b>{ride.driver}</b> <Star size={12} fill="currentColor" /> {ride.rating}</span>
                            <i />
                            <span>{ride.vehicle || "Campus car"} · {ride.vehicleType === "BIKE" ? "Bike" : "Car"}</span>
                            <span className="private-ride-badge">Private ride · no seat charge</span>
                            {ride.gateSlot && <span><MapPin size={11} /> {ride.gateSlot}</span>}
                            {ride.womenOnly && <span className="women-badge"><ShieldCheck size={12} /> Women only</span>}
                          </div>
                        </div>
                        <div className="ride-card-action">
                          <button className={`seat-button ${booked.includes(ride.id) ? "seat-requested" : ""}`} onClick={() => handleBook(ride)}>
                            {booked.includes(ride.id) ? <><Check size={14} /> Requested</> : "Request seat"}
                          </button>
                          <span className="seats-left">{ride.seats} {ride.seats === 1 ? "seat" : "seats"} left</span>
                        </div>
                        <span className="match-badge"><Sparkles size={11} /> {ride.match}% match</span>
                      </article>
                    ))
                  )}
                </div>
                <button className="show-more" onClick={() => setToast(`Showing ${filteredRides.length} matching ride${filteredRides.length === 1 ? "" : "s"}.`)}>
                  You’re all caught up <Check size={14} />
                </button>
              </section>

              <aside className="right-rail">
                <div className="rail-card commute-card">
                  <div className="rail-card-heading"><div><span className="section-kicker">YOUR ROUTINE</span><h3>Tomorrow’s commute</h3></div><button className="plain-icon" aria-label="Edit commute profile" onClick={() => setModal("profile")}><ChevronRight size={18} /></button></div>
                  <div className="routine-journey"><div className="journey-marker"><i /><span /></div><div className="routine-points"><div><span>Pickup around {formatClock(commute.departureTime)}</span><b>{commute.locality}, Pune</b></div><div><span>Usual return around {formatClock(commute.returnTime)}</span><b>VIT Pune, Bibwewadi</b></div></div></div>
                  <div className="routine-foot"><span><CalendarDays size={14} /> Mon – Fri</span><button onClick={() => setModal("profile")}>Edit routine <ArrowRight size={13} /></button></div>
                </div>
                <div className="rail-card safety-card">
                  <div className="safety-top"><div className="safety-icon"><ShieldCheck size={18} /></div><span>YOUR SAFETY MATTERS</span><button className="plain-icon" aria-label="Safety information" onClick={() => changePage("safety")}><ArrowRight size={15} /></button></div>
                  <h3>Every ride, looked after.</h3>
                  <p>Keep trusted contacts close, share your GPS link, and log check-ins on every commute.</p>
                  <div className="safety-actions"><button onClick={() => changePage("safety")}><ShieldCheck size={14} />Safety tools</button><button onClick={() => void handleShareLocation()}><Share2 size={14} />Share loc</button></div>
                </div>
                <div className="rail-card impact-card">
                  <div className="impact-card-top"><div className="impact-leaf"><Leaf size={17} /></div><span>YOUR POSITIVE MILEAGE</span><button className="plain-icon" aria-label="View impact" onClick={() => changePage("impact")}><ArrowRight size={15} /></button></div>
                  <strong>{co2Saved.toFixed(1)} <small>kg CO₂</small></strong>
                  <p>{signedIn ? "saved by sharing rides this semester." : "sample impact · sign in to track yours."}</p>
                  <div className="impact-progress"><i style={{ width: `${Math.min((co2Saved / 25) * 100, 100)}%` }} /></div>
                  <div className="impact-goal"><span>On your way to 25 kg</span><span>{Math.min(Math.round((co2Saved / 25) * 100), 100)}%</span></div>
                </div>
                <div className="rail-help"><MessageCircle size={16} /><span>Need a hand?</span><button onClick={() => setToast("Contact campus security at 020-24261084 for urgent help.")}>Talk to our team <ArrowRight size={13} /></button></div>
              </aside>
            </div>
          </div>
        )}

        {activePage === "cab-share" && (
          <div className="page-wrap subpage">
            <CabShareSection />
          </div>
        )}

        {activePage === "my-rides" && (
          <div className="page-wrap subpage">
            <div className="subpage-heading">
              <div className="section-kicker">YOUR COMMUTE, ALL IN ONE PLACE</div>
              <h1>Your rides &amp; requests.</h1>
              <p>Manage incoming passenger requests, control your offered trips, and track seats you&apos;ve requested.</p>
            </div>

            {demoMode && (
              <div className="demo-notice">
                <Sparkles size={14} /> Showing local demo rides &amp; requests because PostgreSQL is offline. Actions persist in this browser until you connect a database.
              </div>
            )}

            {/* Driver Incoming Requests */}
            <section className="my-rides-section">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">DRIVER INBOX</div>
                  <h2>Passenger requests ({pendingRequestCount} pending)</h2>
                </div>
              </div>
              {driverRequests.length === 0 ? (
                <div className="empty-state">No incoming passenger requests right now.</div>
              ) : (
                <div className="request-list">
                  {driverRequests.map((req) => (
                    <article key={req.id} className="request-card">
                      <div>
                        <div className="request-title">
                          <strong>{req.riderName}</strong>
                          <span className={`trip-status status-${req.status.toLowerCase()}`}>{req.status}</span>
                        </div>
                        <p className="request-meta">
                          {req.locality} · {req.time} · {req.seatsBooked} seat{req.seatsBooked === 1 ? "" : "s"} · {req.riderEmail}
                        </p>
                      </div>
                      {req.status === "PENDING" && (
                        <div className="request-actions">
                          <button type="button" className="action-accept" onClick={() => void handleDriverRequestDecision(req, "ACCEPTED")}>
                            <CheckCircle2 size={14} /> Accept
                          </button>
                          <button type="button" className="action-reject" onClick={() => void handleDriverRequestDecision(req, "REJECTED")}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Offered Rides (Driver Controls) */}
            <section className="my-rides-section">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">OFFERED BY YOU</div>
                  <h2>Your rides ({driverTrips.length})</h2>
                </div>
                <button className="primary-button" onClick={() => setModal("ride")}><Plus size={15} /> Offer ride</button>
              </div>
              {driverTrips.length === 0 ? (
                <div className="empty-state">You haven&apos;t offered a ride yet. Share an empty seat to help a fellow VIT commuter.</div>
              ) : (
                <div className="tracked-rides">
                  {driverTrips.map((trip) => (
                    <article key={trip.id} className="tracked-ride-card">
                      <div className="tracked-ride-top">
                        <div>
                          <div className="section-kicker">YOUR OFFERED RIDE {trip.isDemo ? "· DEMO" : ""}</div>
                          <h2>{trip.locality} <ArrowRight size={14} /> VIT Pune</h2>
                          <p>
                            {trip.time} · {trip.vehicle || "Personal vehicle"}
                            {typeof trip.seats === "number" && ` · ${trip.seats}${trip.totalSeats ? `/${trip.totalSeats}` : ""} seats open`}
                            {trip.gateSlot ? ` · ${trip.gateSlot}` : ""}
                          </p>
                        </div>
                        <span className={`trip-status status-${trip.status.toLowerCase()}`}>{trip.status}</span>
                      </div>

                      <div className="ride-control-bar">
                        {trip.status === "OPEN" && (
                          <button type="button" className="live-action" onClick={() => void handleUpdateRideStatus(trip, "ACTIVE")}>
                            <Play size={13} /> Start trip
                          </button>
                        )}
                        {trip.status === "ACTIVE" && (
                          <button type="button" className="live-action" onClick={() => void handleUpdateRideStatus(trip, "COMPLETED")}>
                            <Flag size={13} /> Complete ride
                          </button>
                        )}
                        {(trip.status === "OPEN" || trip.status === "ACTIVE") && (
                          <button type="button" className="live-action action-danger" onClick={() => void handleUpdateRideStatus(trip, "CANCELLED")}>
                            <Ban size={13} /> Cancel ride
                          </button>
                        )}
                      </div>

                      {trip.isDemo ? (
                        <div className="live-ride-panel">
                          <span className="live-empty"><ShieldCheck size={13} /> Connect PostgreSQL and sign in to enable real-time Socket.IO chat &amp; live GPS sharing for this ride.</span>
                        </div>
                      ) : (
                        <RideLivePanel key={trip.id} rideId={trip.id} isDriver initialStatus={trip.status} />
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Rider Bookings */}
            <section className="my-rides-section">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">SEAT REQUESTS</div>
                  <h2>Rides you&apos;re joining ({riderBookings.length})</h2>
                </div>
              </div>
              {riderBookings.length === 0 ? (
                <div className="empty-panel">
                  <div className="empty-icon"><ArrowLeftRight size={24} /></div>
                  <h2>No seat requests yet.</h2>
                  <p>Browse rides from your area and request a seat in one tap.</p>
                  <button className="primary-button" onClick={() => changePage("rides")}>Find a ride <ArrowRight size={15} /></button>
                </div>
              ) : (
                <div className="tracked-rides">
                  {riderBookings.map((trip) => (
                    <article key={`${trip.id}-${trip.bookingId ?? "rider"}`} className="tracked-ride-card">
                      <div className="tracked-ride-top">
                        <div>
                          <div className="section-kicker">YOUR RIDE REQUEST {trip.isDemo ? "· DEMO" : ""}</div>
                          <h2>{trip.locality} <ArrowRight size={14} /> VIT Pune</h2>
                          <p>
                            {trip.time} · {trip.driver}
                            {trip.seats ? ` · ${trip.seats} seat${trip.seats === 1 ? "" : "s"}` : ""}
                            {trip.gateSlot ? ` · ${trip.gateSlot}` : ""}
                          </p>
                        </div>
                        <span className={`trip-status status-${trip.status.toLowerCase()}`}>{trip.status}</span>
                      </div>
                      {(trip.status === "PENDING" || trip.status === "ACCEPTED") && trip.bookingId && (
                        <div className="ride-control-bar">
                          <button type="button" className="live-action action-danger" onClick={() => void handleCancelBooking(trip)}>
                            <XCircle size={13} /> Cancel request
                          </button>
                        </div>
                      )}
                      {trip.isDemo ? (
                        <div className="live-ride-panel">
                          <span className="live-empty"><ShieldCheck size={13} /> Sample booking saved locally in your browser.</span>
                        </div>
                      ) : (
                        <RideLivePanel key={trip.id} rideId={trip.id} isDriver={false} initialStatus={trip.status} />
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activePage === "safety" && (
          <div className="page-wrap subpage">
            <div className="subpage-heading">
              <div className="section-kicker">TRAVEL WITH PEACE OF MIND</div>
              <h1>Your safety, <span>together.</span></h1>
              <p>Manage trusted contacts, share live coordinates, and keep a log of check-ins and SOS alerts.</p>
            </div>

            <div className="safety-dashboard">
              <div className="safety-feature">
                <div className="feature-icon"><Share2 size={20} /></div>
                <h2>Share live location</h2>
                <p>Copy a Google Maps link with your current coordinates and active ride info to send to anyone.</p>
                <button className="outline-button" onClick={() => void handleShareLocation()}><Share2 size={14} /> Copy location link</button>
              </div>
              <div className="safety-feature">
                <div className="feature-icon feature-icon-blue"><MapPin size={20} /></div>
                <h2>Check in with your circle</h2>
                <p>Record a safe-arrival check-in with timestamp and location coordinates.</p>
                <button className="outline-button" disabled={safetyBusy} onClick={() => void handleSafety("CHECK_IN")}><Check size={14} /> I arrived safely</button>
              </div>
              <div className="safety-feature sos-feature">
                <div className="feature-icon feature-icon-red"><Siren size={20} /></div>
                <h2>Need urgent help?</h2>
                <p>SOS records your alert and coordinates. For immediate help, call emergency services directly.</p>
                <button className="sos-button" disabled={safetyBusy} onClick={() => void handleSafety("SOS")}><Siren size={15} /> Send SOS alert</button>
              </div>

              {/* Trusted Contacts */}
              <div className="safety-wide-card">
                <div className="section-kicker">TRUSTED CIRCLE · SAVED ON THIS DEVICE</div>
                <h2><UserPlus size={16} /> Trusted contacts</h2>
                <form className="contact-form" onSubmit={handleAddTrustedContact}>
                  <input required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Name (e.g. Mom)" />
                  <input required type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Phone number" />
                  <select value={contactRelation} onChange={(e) => setContactRelation(e.target.value)}>
                    <option>Friend</option>
                    <option>Family</option>
                    <option>Roommate</option>
                    <option>Mentor</option>
                  </select>
                  <button type="submit" className="primary-button">Add contact</button>
                </form>
                {trustedContacts.length === 0 ? (
                  <p className="muted-note">No trusted contacts yet. Add someone you can call or text during late commutes.</p>
                ) : (
                  <div className="contact-list">
                    {trustedContacts.map((c) => {
                      const smsBody = encodeURIComponent(`Hey ${c.name}, checking in from VIT-Pool.`);
                      return (
                        <div key={c.id} className="contact-item">
                          <div>
                            <strong>{c.name}</strong>
                            <span>{c.relation} · {c.phone}</span>
                          </div>
                          <div className="contact-actions">
                            <a href={`tel:${c.phone}`} className="outline-button"><Phone size={12} /> Call</a>
                            <a href={`sms:${c.phone}?body=${smsBody}`} className="outline-button"><MessageSquare size={12} /> SMS</a>
                            <button type="button" className="plain-icon" aria-label={`Remove ${c.name}`} onClick={() => handleRemoveTrustedContact(c.id)}><Trash2 size={14} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Safety Activity History */}
              <div className="safety-wide-card">
                <div className="safety-log-header">
                  <div>
                    <div className="section-kicker">HISTORY</div>
                    <h2><Clock size={16} /> Check-in &amp; SOS log</h2>
                  </div>
                  <Link href="/safety" className="text-button">Full Safety Center <ArrowRight size={13} /></Link>
                </div>
                {safetyLog.length === 0 ? (
                  <p className="muted-note">No check-ins or SOS events recorded yet.</p>
                ) : (
                  <div className="safety-log-list">
                    {safetyLog.map((entry) => (
                      <div key={entry.id} className="safety-log-item">
                        <div>
                          <div className="request-title">
                            <span className={`trip-status ${entry.type === "SOS" ? "status-sos" : "status-accepted"}`}>
                              {entry.type === "SOS" ? "SOS ALERT" : "CHECK-IN"}
                            </span>
                            <small className="log-source">{entry.source === "server" ? "Saved" : "Local"}</small>
                          </div>
                          <p>{entry.message}</p>
                          {entry.lat !== undefined && entry.lng !== undefined && (
                            <a
                              href={`https://www.google.com/maps?q=${entry.lat},${entry.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-link"
                            >
                              Open coordinates <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                        <time>
                          {new Date(entry.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="emergency-contacts">
                <div><div className="section-kicker">KEEP THESE CLOSE</div><h2>Emergency contacts</h2></div>
                <a href="tel:100"><span>Police</span><b>100 <ArrowRight size={13} /></b></a>
                <a href="tel:108"><span>Ambulance</span><b>108 <ArrowRight size={13} /></b></a>
                <a href="tel:1091"><span>Women’s helpline</span><b>1091 <ArrowRight size={13} /></b></a>
                <a href="tel:02024261084"><span>VIT Campus Security</span><b>020-24261084 <ArrowRight size={13} /></b></a>
              </div>
            </div>
          </div>
        )}

        {activePage === "impact" && (
          <div className="page-wrap subpage">
            <div className="subpage-heading"><div className="section-kicker">BETTER TOGETHER, EVERY DAY</div><h1>Look what we’ve <span>shared.</span></h1><p>Your everyday commute adds up to a lighter footprint and a kinder campus.</p></div>
            <div className="impact-overview">
              <div className="impact-large-card"><Leaf size={22} /><div className="section-kicker">YOUR CO₂ SAVINGS</div><strong>{co2Saved.toFixed(1)} <small>kg</small></strong><p>{signedIn ? "Your recorded VIT-Pool savings." : "Sample account impact. Sign in to track your rides."}</p><div className="impact-progress"><i style={{ width: `${Math.min((co2Saved / 25) * 100, 100)}%` }} /></div><span>{co2Saved.toFixed(1)} of 25 kg semester goal</span></div>
              <div className="impact-number-card"><div className="impact-number-icon"><CarFront size={18} /></div><span>RIDES OFFERED · 30 DAYS</span><strong>{pilotSummary.ridesOffered.toLocaleString("en-IN")}</strong><small>{analyticsLoaded ? "pilot data" : "sample pilot data"}</small></div>
              <div className="impact-number-card"><div className="impact-number-icon"><Users size={18} /></div><span>POOLED SEATS · 30 DAYS</span><strong>{pilotSummary.pooledSeats.toLocaleString("en-IN")}</strong><small>{analyticsLoaded ? "pilot data" : "sample pilot data"}</small></div>
              <div className="impact-number-card"><div className="impact-number-icon impact-money"><span>₹</span></div><span>SAVINGS / RIDER · 30 DAYS</span><strong>₹{pilotSummary.estimatedSavingsPerRider.toLocaleString("en-IN")}</strong><small>{analyticsLoaded ? "estimated vs. solo commute" : "sample estimate"}</small></div>
              <div className="baseline-card"><div className="section-kicker">PILOT SNAPSHOT</div><h2>Making the campus commute work better.</h2><div className="baseline-row"><span>Students commuting alone · baseline</span><b>68%</b><i><em style={{ width: "68%" }} /></i></div><div className="baseline-row"><span>Average daily wait · survey baseline</span><b>20 min</b><i><em style={{ width: "42%" }} /></i></div><div className="baseline-row"><span>Average daily cost · survey baseline</span><b>₹100</b><i><em style={{ width: "58%" }} /></i></div><div className="baseline-row"><span>Seat fill rate · pilot</span><b>{Math.round(pilotSummary.seatFillRate * 100)}%</b><i><em style={{ width: `${Math.min(pilotSummary.seatFillRate * 100, 100)}%` }} /></i></div><div className="baseline-row"><span>Average wait · pilot</span><b>{Math.round(pilotSummary.averageWaitMinutes)} min</b><i><em style={{ width: `${Math.max(4, Math.min((pilotSummary.averageWaitMinutes / 30) * 100, 100))}%` }} /></i></div><div className="baseline-row"><span>Single-occupancy trips reduced · pilot</span><b>{pilotSummary.singleOccupancyReduced.toLocaleString("en-IN")}</b><i><em style={{ width: `${Math.min((pilotSummary.singleOccupancyReduced / 400) * 100, 100)}%` }} /></i></div><p>{analyticsLoaded ? "Pilot metrics · rolling 30-day window" : "Sample pilot metrics · illustrative only"} · baseline from the student commute survey</p></div>
            </div>
          </div>
        )}

        {activePage === "profile" && (
          <div className="page-wrap subpage">
            <div className="subpage-heading"><div className="section-kicker">YOUR ROUTE, YOUR RHYTHM</div><h1>Make it <span>your commute.</span></h1><p>Share where and when you travel. We’ll find campus rides that fit your day.</p></div>
            <div className="profile-panel"><div className="profile-panel-icon"><MapPin size={20} /></div><div><h2>Tell us about your route</h2><p>Pickup locality, usual time, waiting point, and daily commute cost help us find better matches.</p></div><button className="primary-button" onClick={() => setModal("profile")}>Set up my commute <ArrowRight size={15} /></button></div>
            <div className="onboarding-steps"><div className="onboarding-step"><span>01</span><h3>Your route</h3><p>Where in Pune do you start?</p></div><div className="onboarding-step"><span>02</span><h3>Your rhythm</h3><p>When do you travel to and from campus?</p></div><div className="onboarding-step"><span>03</span><h3>Your preferences</h3><p>Choose your pickup point and ride preferences.</p></div></div>
          </div>
        )}

        <footer className="page-footer"><span>Made for the VIT Pune community <span className="footer-heart">♥</span></span><span>VIT-Pool · Bibwewadi campus</span><button onClick={() => setToast("VIT-Pool pilot · Support: 020-24261084")}>About this pilot</button></footer>
      </main>

      {modal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" onClick={() => setModal(null)} aria-label="Close"><X size={18} /></button>
            {modal === "ride" && (
              <RideModal
                demoMode={demoMode}
                signedIn={signedIn}
                onClose={() => setModal(null)}
                onCreated={(ride, isDemo) => {
                  const newTracked: TrackedRide = {
                    id: ride.id,
                    locality: ride.locality,
                    time: ride.time,
                    driver: "You",
                    vehicle: ride.vehicle,
                    status: "OPEN",
                    isDriver: true,
                    seats: ride.seats,
                    totalSeats: ride.totalSeats,
                    gateSlot: ride.gateSlot,
                    isDemo,
                  };
                  const nextTracked = [newTracked, ...trackedRides];
                  setTrackedRides(nextTracked);
                  if (isDemo) {
                    setRides((current) => [ride, ...current]);
                    persistDemoState(nextTracked);
                  }
                  setSelectedLocality("All areas");
                  setModal(null);
                  setToast(
                    isDemo
                      ? "Ride listed in local demo mode — view it in Find a ride & My rides."
                      : "Your ride is now listed for VIT commuters."
                  );
                }}
              />
            )}
            {modal === "profile" && (
              <ProfileModal
                initial={commute}
                demoMode={demoMode || !signedIn}
                onClose={() => setModal(null)}
                onSaved={(profile, isLocal) => {
                  setCommute(profile);
                  setModal(null);
                  setToast(isLocal ? "Commute routine updated for this session." : "Your commute preferences have been saved.");
                }}
              />
            )}
            {modal === "auth" && (
              <AuthModal
                mode={authMode}
                setMode={setAuthMode}
                onClose={() => setModal(null)}
                onSignIn={(fullName) => {
                  setSignedIn(true);
                  setUserFullName(fullName);
                  setModal(null);
                  setToast(`Welcome to VIT-Pool, ${fullName.split(" ")[0]}.`);
                }}
              />
            )}
          </section>
        </div>
      )}

      {showCabModal && (
        <CabShareModal
          onClose={() => setShowCabModal(false)}
          onBroadcastCreated={() => {
            void fetchLiveCabShares();
            setToast("Your cab share is live for nearby VIT riders.");
          }}
        />
      )}

      {toast && (
        <div role="status" className="toast">
          <Check size={16} />
          {toast}
          <button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={14} /></button>
        </div>
      )}
    </div>
  );
}

function RideModal({
  demoMode,
  signedIn,
  onClose,
  onCreated,
}: {
  demoMode: boolean;
  signedIn: boolean;
  onClose: () => void;
  onCreated: (ride: Ride, isDemo: boolean) => void;
}) {
  const [locality, setLocality] = useState("Kothrud");
  const [time, setTime] = useState("08:15");
  const [seats, setSeats] = useState("2");
  const [vehicleType, setVehicleType] = useState<"CAR" | "BIKE">("CAR");
  const [femaleOnly, setFemaleOnly] = useState(false);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleSeats, setVehicleSeats] = useState("4");
  const [gateSlot, setGateSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedLoc = PUNE_LOCALITIES.find((item) => item.name === locality) ?? PUNE_LOCALITIES[0];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const departureTime = new Date();
    departureTime.setDate(departureTime.getDate() + 1);
    const [hour, minute] = time.split(":").map(Number);
    departureTime.setHours(hour, minute, 0, 0);
    const timeLabel = departureTime.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

    if (demoMode || !signedIn) {
      const demoRide: Ride = {
        id: `demo-offer-${Date.now()}`,
        locality,
        time: timeLabel,
        departureMinutes: parseDisplayTimeMinutes(timeLabel),
        driver: "You",
        initials: "ME",
        vehicle: `${make || "Personal"} ${model || vehicleType} · ${color || "Silver"}`,
        vehicleType,
        seats: Number(seats),
        totalSeats: Number(vehicleSeats),
        distance: `${selectedLoc.distKm} km`,
        distanceKm: selectedLoc.distKm,
        womenOnly: femaleOnly,
        color: "lavender",
        rating: "5.0",
        match: 100,
        gateSlot: gateSlot.trim() || null,
        notes: notes.trim() || null,
      };
      onCreated(demoRide, true);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupLocality: locality,
          departureTime: departureTime.toISOString(),
          availableSeats: Number(seats),
          fuelContribution: 0,
          pickupAddress: `${locality}, Pune`,
          pickupLat: selectedLoc.lat,
          pickupLng: selectedLoc.lng,
          distanceKm: selectedLoc.distKm,
          femaleOnly,
          notes: notes.trim() || undefined,
          gateSlot: gateSlot.trim() || undefined,
          vehicle: { make, model, color, plateNumber, totalSeats: Number(vehicleSeats) },
        }),
      });
      if (response.status === 401) throw new Error("Please sign in before offering a ride.");
      if (response.ok) {
        const { ride } = await response.json();
        onCreated(
          {
            id: ride.id,
            locality,
            time: timeLabel,
            departureMinutes: parseDisplayTimeMinutes(timeLabel),
            driver: ride.driver?.name ?? "You",
            initials: "ME",
            vehicle: `${ride.vehicle?.make ?? make} ${ride.vehicle?.model ?? model} · ${color}`,
            vehicleType,
            seats: Number(seats),
            totalSeats: Number(vehicleSeats),
            distance: `${selectedLoc.distKm} km`,
            distanceKm: selectedLoc.distKm,
            womenOnly: femaleOnly,
            color: "lavender",
            rating: "5.0",
            match: 100,
            gateSlot: gateSlot.trim() || null,
            notes: notes.trim() || null,
          },
          false
        );
      } else {
        const data = await response.json();
        throw new Error(data.error ?? "Could not offer your ride.");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not offer your ride.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="modal-eyebrow">SHARE AN EMPTY SEAT {demoMode || !signedIn ? "· DEMO MODE" : ""}</div>
      <h2 id="modal-title">Offer a ride.</h2>
      <p className="modal-intro">
        Share your private vehicle with a fellow VIT commuter. Uses {selectedLoc.name} coordinates ({selectedLoc.distKm} km to VIT).
      </p>
      <div className="form-row">
        <label className="form-label">
          Starting from
          <select value={locality} onChange={(event) => setLocality(event.target.value)}>
            {PUNE_LOCALITIES.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({item.distKm} km)
              </option>
            ))}
          </select>
        </label>
        <label className="form-label">
          Vehicle type
          <select
            value={vehicleType}
            onChange={(event) => {
              const type = event.target.value as "CAR" | "BIKE";
              setVehicleType(type);
              if (type === "BIKE") {
                setVehicleSeats("2");
                setSeats("1");
              } else if (Number(vehicleSeats) < 4) {
                setVehicleSeats("4");
              }
            }}
          >
            <option value="CAR">Car</option>
            <option value="BIKE">Bike / Scooter</option>
          </select>
        </label>
      </div>
      <div className="form-row">
        <label className="form-label">Departure time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
        <label className="form-label">Open seats<input required type="number" min="1" max={Math.max(1, Number(vehicleSeats) - 1)} value={seats} onChange={(event) => setSeats(event.target.value)} /></label>
      </div>
      <label className="form-label">Campus gate meeting window<input maxLength={80} value={gateSlot} onChange={(event) => setGateSlot(event.target.value)} placeholder="e.g. Gate 2 · 8:45 AM arrival" /></label>
      <div className="form-row">
        <label className="form-label">Vehicle make<input required value={make} onChange={(event) => setMake(event.target.value)} placeholder="e.g. Honda" /></label>
        <label className="form-label">Model<input required value={model} onChange={(event) => setModel(event.target.value)} placeholder="e.g. City" /></label>
      </div>
      <div className="form-row">
        <label className="form-label">Color<input required value={color} onChange={(event) => setColor(event.target.value)} placeholder="e.g. Silver" /></label>
        <label className="form-label">Plate number<input required value={plateNumber} onChange={(event) => setPlateNumber(event.target.value.toUpperCase())} placeholder="MH12 AB 1234" /></label>
      </div>
      <label className="form-label">
        Total vehicle seats
        <input
          required
          type="number"
          min="2"
          max="8"
          value={vehicleSeats}
          onChange={(event) => {
            setVehicleSeats(event.target.value);
            if (Number(seats) > Number(event.target.value) - 1) setSeats(String(Math.max(1, Number(event.target.value) - 1)));
          }}
        />
      </label>
      <label className="form-label">Notes (optional)<input maxLength={200} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="e.g. Waiting near bus stop for 5 mins" /></label>
      <label className="filter-toggle" style={{ marginTop: "12px" }}>
        <input type="checkbox" checked={femaleOnly} onChange={(event) => setFemaleOnly(event.target.checked)} />
        <span>Women-only ride</span>
      </label>
      {error && <p className="form-error">{error}</p>}
      <button disabled={loading} className="primary-button modal-submit" type="submit">
        {loading ? "Publishing…" : demoMode || !signedIn ? "Publish demo ride" : "Publish ride"} <ArrowRight size={15} />
      </button>
      <button type="button" className="modal-cancel" onClick={onClose}>Maybe later</button>
    </form>
  );
}

function ProfileModal({
  initial,
  demoMode,
  onClose,
  onSaved,
}: {
  initial: CommuteSummary;
  demoMode: boolean;
  onClose: () => void;
  onSaved: (profile: CommuteSummary, isLocal: boolean) => void;
}) {
  const [locality, setLocality] = useState(initial.locality || "Kothrud");
  const [departure, setDeparture] = useState(initial.departureTime || "08:15");
  const [returnTime, setReturnTime] = useState(initial.returnTime || "17:30");
  const [waitingPoint, setWaitingPoint] = useState("");
  const [cost, setCost] = useState("100");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    if (demoMode) {
      onSaved({ locality, departureTime: departure, returnTime }, true);
      setLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/commute-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locality, departureTime: departure, returnTime, waitingPoint, dailyCost: Number(cost), daysOfWeek: ["MON", "TUE", "WED", "THU", "FRI"] }),
      });
      if (response.status === 401) throw new Error("Sign in to save your commute profile.");
      if (!response.ok) throw new Error((await response.json()).error ?? "Could not save your profile.");
      onSaved({ locality, departureTime: departure, returnTime }, false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save your profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="modal-eyebrow">YOUR ROUTE, YOUR RHYTHM</div>
      <h2 id="modal-title">Set up your commute.</h2>
      <p className="modal-intro">A little detail helps us find the right ride.</p>
      <label className="form-label">
        Your Pune locality
        <select value={locality} onChange={(event) => setLocality(event.target.value)}>
          {PUNE_LOCALITIES.map((item) => (
            <option key={item.name} value={item.name}>{item.name}</option>
          ))}
        </select>
      </label>
      <div className="form-row">
        <label className="form-label">Campus arrival<input required type="time" value={departure} onChange={(event) => setDeparture(event.target.value)} /></label>
        <label className="form-label">Usual return<input required type="time" value={returnTime} onChange={(event) => setReturnTime(event.target.value)} /></label>
      </div>
      <label className="form-label">Preferred pickup point<input value={waitingPoint} onChange={(event) => setWaitingPoint(event.target.value)} placeholder="e.g. Kothrud bus stop" /></label>
      <label className="form-label">Daily commute cost (₹)<input required type="number" min="0" value={cost} onChange={(event) => setCost(event.target.value)} /></label>
      {error && <p className="form-error">{error}</p>}
      <button disabled={loading} className="primary-button modal-submit" type="submit">{loading ? "Saving…" : "Save my commute"} <ArrowRight size={15} /></button>
      <button type="button" className="modal-cancel" onClick={onClose}>Maybe later</button>
    </form>
  );
}

function AuthModal({ mode, setMode, onClose, onSignIn }: { mode: "login" | "register"; setMode: (mode: "login" | "register") => void; onClose: () => void; onSignIn: (fullName: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { name: fullName, email, password } : { email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not sign in.");
      onSignIn(data.user?.name ?? fullName ?? "VIT Commuter");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="modal-eyebrow">EXCLUSIVELY FOR VIT PUNE</div>
      <h2 id="modal-title">{mode === "register" ? "Your campus, closer." : "Welcome back."}</h2>
      <p className="modal-intro">Use your VIT Pune email. PostgreSQL must be running for account registration and login.</p>
      {mode === "register" && <label className="form-label">Full name<input required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" /></label>}
      <label className="form-label">VIT email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@vit.edu" /></label>
      <label className="form-label">Password<input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
      {error && <p className="form-error">{error}</p>}
      <button disabled={loading} className="primary-button modal-submit" type="submit">{loading ? "One moment…" : mode === "register" ? "Create your account" : "Sign in"} <ArrowRight size={15} /></button>
      <p className="auth-switch">{mode === "register" ? "Already part of VIT-Pool?" : "New to VIT-Pool?"} <button type="button" onClick={() => setMode(mode === "register" ? "login" : "register")}>{mode === "register" ? "Sign in" : "Create account"}</button></p>
      <button type="button" className="modal-cancel" onClick={onClose}>Close</button>
    </form>
  );
}
