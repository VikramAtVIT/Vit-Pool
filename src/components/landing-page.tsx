"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { THEME_KEY, normalizeTheme, writeThemeCookie, type SiteTheme } from "@/lib/theme";
import {
  ArrowRight,
  CarFront,
  ChevronRight,
  Leaf,
  MapPin,
  Menu,
  Moon,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
  Zap,
} from "lucide-react";

const STATS = [
  { value: "68%", label: "travel alone" },
  { value: "₹100", label: "average daily cost" },
  { value: "20 min", label: "lost to waiting" },
];

const FEATURES = [
  {
    icon: CarFront,
    eyebrow: "SMART RIDES",
    title: "Find a seat in minutes",
    text: "Match with trusted VIT commuters by locality, schedule, vehicle, and open seats.",
    accent: "green",
  },
  {
    icon: Users,
    eyebrow: "CAB SHARING",
    title: "Split the ride, not the fun",
    text: "Broadcast Uber, Ola, auto, or Rapido trips and see fare splits and fellow riders live.",
    accent: "amber",
  },
  {
    icon: ShieldCheck,
    eyebrow: "TRAVEL SAFE",
    title: "Stay connected all the way",
    text: "Use trusted contacts, location sharing, check-ins, SOS logs, and ride coordination.",
    accent: "blue",
  },
];

export default function LandingPage({
  initialTheme = "dark",
}: {
  initialTheme?: SiteTheme;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<SiteTheme>(initialTheme);

  useEffect(() => {
    setMounted(true);
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const serverTheme = normalizeTheme(document.documentElement.getAttribute("data-theme"));
    const nextTheme =
      savedTheme === "light" || savedTheme === "dark" ? savedTheme : serverTheme || initialTheme;
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    document.documentElement.style.colorScheme = nextTheme;
    writeThemeCookie(nextTheme);
  }, [initialTheme]);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    window.localStorage.setItem(THEME_KEY, nextTheme);
    writeThemeCookie(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    document.documentElement.style.colorScheme = nextTheme;
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveFeature((current) => (current + 1) % FEATURES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className={`landing-shell landing-${theme} ${mounted ? "landing-mounted" : ""}`}>
      <div className="landing-particles" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => (
          <span
            key={index}
            className={`landing-particle particle-${(index % 6) + 1}`}
            style={{
              "--particle-delay": `${(index % 9) * -0.7}s`,
              "--particle-duration": `${8 + (index % 7)}s`,
            } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="landing-morph landing-morph-one" aria-hidden="true" />
      <div className="landing-morph landing-morph-two" aria-hidden="true" />
      <nav className="landing-nav" aria-label="Main navigation">
        <Link className="landing-brand" href="/" aria-label="VIT-Pool home">
          <span className="landing-brand-mark"><CarFront size={21} strokeWidth={2.5} /></span>
          <span>vit<span>pool</span><b>.</b></span>
        </Link>

        <button
          className="landing-menu-button"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className={`landing-nav-links ${menuOpen ? "landing-nav-open" : ""}`}>
          <button
            type="button"
            className="landing-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#impact" onClick={() => setMenuOpen(false)}>Campus impact</a>
          <a href="#safety" onClick={() => setMenuOpen(false)}>Safety</a>
          <Link className="landing-nav-login" href="/dashboard">Dashboard</Link>
          <Link className="landing-nav-cta" href="/dashboard" onClick={() => setMenuOpen(false)}>
            Find a ride <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-orbit landing-orbit-one" />
        <div className="landing-orbit landing-orbit-two" />

        <div className="landing-hero-copy">
          <div className="landing-kicker">
            <span><Sparkles size={13} /></span>
            THE VIT PUNE COMMUTE NETWORK
          </div>
          <h1 id="landing-title">
            Less traffic.<br />
            More <span>together.</span>
          </h1>
          <p>
            Share the road to Bibwewadi with trusted VIT students. Find a ride,
            split a cab, stay connected, and make every commute count.
          </p>

          <div className="landing-actions">
            <Link className="landing-primary" href="/dashboard">
              Start your commute <ArrowRight size={17} />
            </Link>
            <a className="landing-secondary" href="#features">
              <span><Play size={12} fill="currentColor" /></span>
              Explore features
            </a>
          </div>

          <div className="landing-proof">
            <div className="landing-proof-avatars" aria-hidden="true">
              <span>AK</span><span>AD</span><span>RM</span><span>SS</span>
            </div>
            <div>
              <strong>Built for your campus</strong>
              <small>Students · staff · trusted commutes</small>
            </div>
          </div>
        </div>

        <div className="landing-visual" aria-label="Animated Pune to VIT commute illustration">
          <div className="landing-map-grid" />
          <div className="landing-route-path">
            <svg viewBox="0 0 620 430" role="img" aria-label="Route from Pune to VIT Pune">
              <path className="route-shadow" d="M72 328 C135 300 158 242 220 252 C278 262 286 178 362 186 C430 194 448 118 548 94" />
              <path className="route-main" d="M72 328 C135 300 158 242 220 252 C278 262 286 178 362 186 C430 194 448 118 548 94" />
              <path className="route-dashed" d="M72 328 C135 300 158 242 220 252 C278 262 286 178 362 186 C430 194 448 118 548 94" />
            </svg>
          </div>

          <div className="landing-location-card location-card-start">
            <span className="location-dot dot-start" />
            <div><small>STARTING FROM</small><strong>Kothrud, Pune</strong></div>
          </div>

          <div className="landing-location-card location-card-end">
            <span className="location-dot dot-end"><ShieldCheck size={12} /></span>
            <div><small>VIT CAMPUS</small><strong>Bibwewadi</strong></div>
          </div>

          <div className="landing-car-float">
            <div className="landing-car-glow" />
            <div className="landing-car-icon"><CarFront size={34} strokeWidth={2.2} /></div>
            <div className="landing-car-meta">
              <small>NEXT MATCH</small>
              <strong>8:15 AM</strong>
            </div>
          </div>

          <div className="landing-seat-card">
            <div className="seat-card-icon"><Users size={17} /></div>
            <div><strong>2 seats open</strong><small>Matched to your route</small></div>
            <span className="seat-card-badge">98%</span>
          </div>

          <div className="landing-map-label label-one">BANER</div>
          <div className="landing-map-label label-two">KARVE NAGAR</div>
          <div className="landing-map-label label-three">HADAPSAR</div>
          <div className="landing-map-label label-four">SWARGATE</div>
        </div>
      </section>

      <section className="landing-stat-strip" id="impact" aria-label="Campus commute impact">
        <div className="stat-strip-heading">
          <span className="stat-strip-icon"><Leaf size={18} /></span>
          <div><small>THE COMMUTE TODAY</small><strong>Small changes. Real impact.</strong></div>
        </div>
        {STATS.map((stat) => (
          <div className="landing-stat" key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <div>
            <span className="landing-section-kicker">ONE CAMPUS. ONE NETWORK.</span>
            <h2>Everything your commute needs.</h2>
          </div>
          <p>Move beyond scattered groups and one-off cab posts. VIT-Pool brings matching, sharing, and safety together.</p>
        </div>

        <div className="landing-feature-grid">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article
                className={`landing-feature-card feature-${feature.accent} ${activeFeature === index ? "feature-active" : ""}`}
                key={feature.title}
                onMouseEnter={() => setActiveFeature(index)}
              >
                <div className="feature-card-top">
                  <span className="feature-card-icon"><Icon size={21} /></span>
                  <span className="feature-card-number">0{index + 1}</span>
                </div>
                <span className="feature-card-eyebrow">{feature.eyebrow}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <Link href={index === 1 ? "/cab-share" : index === 2 ? "/safety" : "/dashboard"}>
                  Explore <ChevronRight size={14} />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-safety" id="safety">
        <div className="safety-visual">
          <div className="safety-radar radar-one" />
          <div className="safety-radar radar-two" />
          <div className="safety-center"><ShieldCheck size={34} /></div>
          <div className="safety-node node-one"><MapPin size={14} /></div>
          <div className="safety-node node-two"><Users size={14} /></div>
          <div className="safety-node node-three"><Zap size={14} /></div>
        </div>
        <div className="safety-copy">
          <span className="landing-section-kicker">SAFETY THAT TRAVELS WITH YOU</span>
          <h2>A little more peace of mind.</h2>
          <p>Share a location, log a check-in, keep trusted contacts close, and reach emergency numbers without losing time.</p>
          <div className="safety-points">
            <span><ShieldCheck size={15} /> Trusted-campus community</span>
            <span><MapPin size={15} /> GPS location links</span>
            <span><Zap size={15} /> SOS and check-in history</span>
          </div>
          <Link className="landing-safety-button" href="/safety">
            Open safety center <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <Link className="landing-brand" href="/">
          <span className="landing-brand-mark"><CarFront size={19} /></span>
          <span>vit<span>pool</span><b>.</b></span>
        </Link>
        <p>Made for the VIT Pune community · Bibwewadi campus</p>
        <Link href="/dashboard">Enter dashboard <ArrowRight size={13} /></Link>
      </footer>
    </main>
  );
}
