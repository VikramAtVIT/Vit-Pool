"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { Check, MapPin, MessageCircle, Send, ShieldCheck } from "lucide-react";

type RideMessage = {
  id: string;
  content: string;
  createdAt: string;
  sender: { id: string; name: string };
};

type RideLivePanelProps = {
  rideId: string;
  isDriver: boolean;
  initialStatus: string;
};

export default function RideLivePanel({ rideId, isDriver, initialStatus }: RideLivePanelProps) {
  const [messages, setMessages] = useState<RideMessage[]>([]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [locationShared, setLocationShared] = useState(false);
  const [error, setError] = useState("");
  const socketRef = useRef<Socket | null>(null);
  const locationWatch = useRef<number | null>(null);

  useEffect(() => {
    const socket = io({ withCredentials: true });
    socketRef.current = socket;
    socket.on("connect", () => {
      socket.emit("ride:join", { rideId }, (result: { error?: string; status?: string; messages?: RideMessage[] }) => {
        if (result.error) setError(result.error);
        else {
          setStatus(result.status ?? initialStatus);
          setMessages(result.messages ?? []);
        }
      });
    });
    socket.on("connect_error", () => setError("Live coordination needs an active VIT-Pool session."));
    socket.on("ride:message", (incoming: RideMessage) => {
      setMessages((current) => current.some((item) => item.id === incoming.id) ? current : [...current, incoming]);
    });
    socket.on("ride:status", (update: { status: string }) => setStatus(update.status));
    socket.on("ride:location", (location: { lat: number; lng: number; updatedAt: string }) => {
      setError("");
      setLocationShared(true);
      setLastLocation(`${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
    });
    return () => {
      if (locationWatch.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(locationWatch.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [initialStatus, rideId]);

  const [lastLocation, setLastLocation] = useState("");

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = message.trim();
    if (!content || !socketRef.current?.connected) {
      setError("Connect to the live ride before sending a message.");
      return;
    }
    socketRef.current.emit("ride:message", { rideId, content }, (result: { error?: string }) => {
      if (result.error) setError(result.error);
      else {
        setMessage("");
        setError("");
      }
    });
  }

  function startRide() {
    socketRef.current?.emit("ride:start", { rideId }, (result: { error?: string }) => {
      if (result.error) setError(result.error);
      else setError("");
    });
  }

  function shareLocation() {
    if (!navigator.geolocation) {
      setError("Location sharing is not available in this browser.");
      return;
    }
    if (locationWatch.current !== null) {
      navigator.geolocation.clearWatch(locationWatch.current);
      locationWatch.current = null;
      setLocationShared(false);
      return;
    }
    locationWatch.current = navigator.geolocation.watchPosition(
      (position) => {
        socketRef.current?.emit("ride:location", {
          rideId,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }, (result: { error?: string }) => {
          if (result.error) setError(result.error);
          else setError("");
        });
      },
      () => setError("Location permission was denied. You can still use ride chat."),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    );
    setLocationShared(true);
  }

  return (
    <div className="live-ride-panel">
      <div className="live-ride-heading"><span><MessageCircle size={14} /> Ride coordination</span><span className={`trip-status status-${status.toLowerCase()}`}>{status === "ACTIVE" ? "ON THE WAY" : status}</span></div>
      {isDriver && status === "OPEN" && <button className="live-action" onClick={startRide}><Check size={13} /> Start trip</button>}
      {isDriver && status === "ACTIVE" && <button className={`live-action ${locationShared ? "location-on" : ""}`} onClick={shareLocation}><MapPin size={13} /> {locationShared ? "Stop sharing location" : "Share live location"}</button>}
      {!isDriver && lastLocation && <a className="live-location-link" href={`https://www.openstreetmap.org/?mlat=${lastLocation.split(", ")[0]}&mlon=${lastLocation.split(", ")[1]}#map=16/${lastLocation.replace(", ", "/")}`} target="_blank" rel="noreferrer"><MapPin size={12} /> Driver location · {lastLocation}</a>}
      <div className="live-message-list">{messages.length === 0 ? <span className="live-empty"><ShieldCheck size={13} /> Coordinate with VIT email community members here.</span> : messages.map((item) => <div key={item.id} className="live-message"><b>{item.sender.name}</b><span>{item.content}</span></div>)}</div>
      <form className="live-message-form" onSubmit={sendMessage}><input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} placeholder="Message your fellow riders…" aria-label="Message your fellow riders" /><button aria-label="Send message" type="submit"><Send size={14} /></button></form>
      {error && <p className="live-error" role="status">{error}</p>}
    </div>
  );
}
