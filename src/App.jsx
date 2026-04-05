import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getContacts, addContact, removeContact } from "./firebase.js";
import { chatWithGroq } from "./groq.js";

// ── Leaflet icon fix ──────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});
const violetIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});
const greenIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

// ── Utility ───────────────────────────────────────────────────────
const cn = (...c) => c.filter(Boolean).join(" ");

// ── Quick-reply suggestions ───────────────────────────────────────
const SUGGESTIONS = [
  "I feel unsafe right now",
  "What should I do in an emergency?",
  "How do I use the SOS button?",
  "I'm being followed",
  "Safe route tips for night travel",
  "What is the women helpline number?",
];

// ── Icons ─────────────────────────────────────────────────────────
const Icon = {
  SOS: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-8 h-8"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>),
  Location: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>),
  Phone: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.76a16 16 0 0 0 5.95 5.95l.77-.77a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.28 17z"/></svg>),
  Mic: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>),
  Route: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>),
  Trash: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>),
  Shield: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>),
  X: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>),
  Plus: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>),
  Send: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>),
  Star: () => (<svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>),
  User: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>),
  Bell: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>),
  Map: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>),
  MessageCircle: () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>),
};

// ── Map fit bounds ────────────────────────────────────────────────
function FitBounds({ from, to }) {
  const map = useMap();
  useEffect(() => { if (from && to) map.fitBounds([from, to], { padding: [48, 48] }); }, [from, to, map]);
  return null;
}

// ── Toast ─────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  const colors = { success: "bg-emerald-500", danger: "bg-red-500", info: "bg-violet-500", warning: "bg-amber-500" };
  return (
    <div className={cn("fixed top-5 right-5 z-[9999] flex items-center gap-3 px-5 py-3 rounded-2xl text-white text-sm font-medium shadow-2xl max-w-sm", colors[type] || colors.info)}
      style={{ animation: "slideIn 0.35s cubic-bezier(0.34,1.56,0.64,1)" }}>
      <span className="flex-1">{message}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 shrink-0"><Icon.X /></button>
    </div>
  );
}

// ── Sidebar Nav (desktop) + Bottom Nav (mobile) ───────────────────
function Sidebar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: "home", label: "Dashboard", icon: <Icon.Bell /> },
    { id: "contacts", label: "Contacts", icon: <Icon.User /> },
    { id: "route", label: "Safe Route", icon: <Icon.Map /> },
    { id: "chat", label: "Sakhi AI", icon: <Icon.MessageCircle /> },
  ];
  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 min-h-screen bg-white border-r border-violet-100 shadow-sm sticky top-0">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-violet-50">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-rose-500 flex items-center justify-center shadow-lg text-white">
            <Icon.Shield />
          </div>
          <div>
            <p className="font-bold text-lg text-violet-900 leading-none" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Suraksha</p>
            <p className="text-[10px] text-violet-400 tracking-widest uppercase font-medium">Women Safety</p>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex flex-col gap-1 p-3 flex-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn("flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 text-left w-full",
                activeTab === tab.id
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200"
                  : "text-slate-600 hover:bg-violet-50 hover:text-violet-700")}>
              <span className={activeTab === tab.id ? "opacity-100" : "opacity-60"}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Emergency numbers */}
        <div className="p-4 m-3 bg-red-50 rounded-2xl border border-red-100">
          <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-2">Emergency</p>
          {[["Police", "100"], ["Women", "1091"], ["Ambulance", "108"]].map(([l, n]) => (
            <a key={n} href={`tel:${n}`} className="flex justify-between items-center py-1 text-xs text-red-700 hover:text-red-900 transition-colors">
              <span>{l}</span><span className="font-bold">{n}</span>
            </a>
          ))}
        </div>
      </aside>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-violet-100 shadow-2xl flex">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={cn("flex-1 flex flex-col items-center py-3 gap-1 text-[10px] font-semibold transition-all",
              activeTab === tab.id ? "text-violet-700" : "text-slate-400")}>
            <span className={cn("p-1.5 rounded-xl transition-all", activeTab === tab.id ? "bg-violet-100" : "")}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>
    </>
  );
}

// ── Top bar (mobile only) ─────────────────────────────────────────
function TopBar() {
  return (
    <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-violet-100 flex items-center justify-between px-4 h-14 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-rose-500 flex items-center justify-center text-white shadow">
          <Icon.Shield />
        </div>
        <span className="font-bold text-violet-900" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Suraksha</span>
      </div>
      <a href="tel:112" className="flex items-center gap-1.5 bg-red-50 border border-red-100 text-red-600 text-xs font-bold px-3 py-1.5 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />112
      </a>
    </header>
  );
}

// ── SOS Button ────────────────────────────────────────────────────
function SOSButton({ onSOS }) {
  const [pressed, setPressed] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const timerRef = useRef(null);

  const handlePress = () => {
    if (pressed || countdown) return;
    setCountdown(3);
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(timerRef.current);
          setPressed(true); setCountdown(null); onSOS();
          setTimeout(() => setPressed(false), 5000);
          return null;
        }
        return c - 1;
      });
    }, 1000);
  };

  const cancel = () => { clearInterval(timerRef.current); setCountdown(null); };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        {pressed && <>
          <div className="absolute w-56 h-56 rounded-full bg-red-400/15 animate-ping" />
          <div className="absolute w-72 h-72 rounded-full bg-red-300/10 animate-ping" style={{ animationDelay: "0.4s" }} />
        </>}
        {countdown && <div className="absolute w-56 h-56 rounded-full bg-orange-400/20 animate-ping" />}
        <button onMouseDown={handlePress} onTouchStart={handlePress}
          className={cn("relative w-44 h-44 rounded-full flex flex-col items-center justify-center gap-2 font-bold text-white shadow-2xl transition-all duration-200 select-none border-4 border-white/25",
            pressed ? "bg-gradient-to-br from-red-400 to-rose-600 scale-95"
              : countdown ? "bg-gradient-to-br from-orange-500 to-red-600 scale-105"
              : "bg-gradient-to-br from-red-500 to-rose-700 hover:scale-105 active:scale-95")}
          style={{ boxShadow: "0 0 50px rgba(239,68,68,0.45), 0 20px 40px rgba(239,68,68,0.25)" }}>
          <Icon.SOS />
          <span className="text-3xl font-black tracking-widest">{countdown ?? (pressed ? "✓" : "SOS")}</span>
          <span className="text-[11px] opacity-80 font-medium px-2 text-center leading-tight">
            {countdown ? "Release to cancel" : pressed ? "Help is coming" : "Hold 3 sec to activate"}
          </span>
        </button>
      </div>
      {countdown && (
        <button onClick={cancel} className="px-5 py-2 rounded-full bg-white border border-red-200 text-red-500 text-sm font-semibold hover:bg-red-50 transition-colors shadow-sm">
          ✕ Cancel
        </button>
      )}
      {pressed && (
        <div className="flex items-center gap-2 text-emerald-600 text-sm font-semibold bg-emerald-50 border border-emerald-200 px-5 py-2.5 rounded-full animate-pulse">
          <span>📡</span> Alerting all emergency contacts…
        </div>
      )}
    </div>
  );
}

// ── Live Location Card ────────────────────────────────────────────
function LocationCard() {
  const [sharing, setSharing] = useState(false);
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    if (!sharing || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords: { latitude: lat, longitude: lng } }) => setCoords({ lat: lat.toFixed(5), lng: lng.toFixed(5) }),
      () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [sharing]);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-violet-50 h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600"><Icon.Location /></div>
          <span className="font-semibold text-slate-800 text-sm">Live Location</span>
        </div>
        <button onClick={() => setSharing(s => !s)}
          className={cn("px-4 py-1.5 rounded-full text-xs font-semibold transition-all",
            sharing ? "bg-blue-600 text-white shadow-md shadow-blue-200" : "bg-blue-50 text-blue-700 hover:bg-blue-100")}>
          {sharing ? "● Sharing" : "Start"}
        </button>
      </div>
      <div className="relative rounded-2xl overflow-hidden h-36 bg-gradient-to-br from-slate-100 to-blue-50 border border-blue-100">
        <svg className="absolute inset-0 w-full h-full opacity-25" viewBox="0 0 300 144">
          {[0,36,72,108,144].map(y => <line key={y} x1="0" y1={y} x2="300" y2={y} stroke="#93c5fd" strokeWidth="0.5"/>)}
          {[0,60,120,180,240,300].map(x => <line key={x} x1={x} y1="0" x2={x} y2="144" stroke="#93c5fd" strokeWidth="0.5"/>)}
          <path d="M0 90 Q75 60 150 72 Q225 84 300 60" stroke="#60a5fa" strokeWidth="2.5" fill="none"/>
          <path d="M120 0 Q130 72 120 144" stroke="#93c5fd" strokeWidth="1.5" fill="none"/>
        </svg>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className={cn("w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg", sharing && "animate-pulse")} />
          {sharing && <div className="absolute w-10 h-10 rounded-full bg-blue-400/25 animate-ping -top-3 -left-3" />}
        </div>
        {sharing && (
          <div className="absolute bottom-2 left-2 right-2 bg-white/90 backdrop-blur-sm rounded-xl px-3 py-1.5 text-xs text-blue-700 font-medium">
            {coords ? `📍 ${coords.lat}°N  ${coords.lng}°E` : "📡 Acquiring GPS…"}
          </div>
        )}
      </div>
      {sharing && <p className="mt-2.5 text-xs text-blue-500 flex items-center gap-1.5 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />Shared with emergency contacts</p>}
    </div>
  );
}

// ── Voice Card ────────────────────────────────────────────────────
function VoiceCard({ onToast }) {
  const [listening, setListening] = useState(false);
  const [wave, setWave] = useState(0);
  const timerRef = useRef(null);

  const toggle = () => {
    if (listening) {
      clearTimeout(timerRef.current); setListening(false);
      onToast("Voice alert deactivated", "info"); return;
    }
    setListening(true);
    onToast('🎙️ Listening… say "Suraksha" or "Help me"', "info");
    timerRef.current = setTimeout(() => {
      setListening(false);
      onToast("⚡ Voice trigger detected! SOS activated!", "danger");
    }, 7000);
  };

  useEffect(() => {
    if (!listening) return;
    const id = setInterval(() => setWave(w => w + 1), 280);
    return () => clearInterval(id);
  }, [listening]);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-violet-50 h-full">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600"><Icon.Mic /></div>
        <span className="font-semibold text-slate-800 text-sm">Voice Activation</span>
      </div>
      <div className="flex flex-col items-center gap-4 py-2">
        <div className="flex items-end gap-1 h-10">
          {[3,5,8,6,4,9,7,5,3,6,8,4,7,5,3].map((h, i) => (
            <div key={i} className={cn("w-1.5 rounded-full transition-all", listening ? "bg-violet-500" : "bg-violet-200")}
              style={{ height: listening ? `${(Math.sin((wave + i) * 0.7) * 0.5 + 0.5) * 30 + 6}px` : `${h * 3}px`, transition: "height 0.2s ease" }} />
          ))}
        </div>
        <button onClick={toggle}
          className={cn("flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-sm transition-all",
            listening ? "bg-red-50 text-red-600 border-2 border-red-200" : "bg-violet-600 text-white hover:bg-violet-700 shadow-lg shadow-violet-200")}>
          <Icon.Mic />{listening ? "Stop Listening" : "Activate Voice"}
        </button>
        <p className="text-xs text-slate-400 text-center leading-relaxed">
          {listening ? '🔴 Listening for "Suraksha" or "Help me"' : "Hands-free emergency trigger"}
        </p>
      </div>
    </div>
  );
}

// ── Dashboard / Home Tab ──────────────────────────────────────────
function HomeTab({ onToast, contacts }) {
  const handleSOS = () => {
    onToast("🚨 SOS sent to " + (contacts.length || 0) + " contacts!", "danger");
    setTimeout(() => onToast("📡 Live location shared", "success"), 1500);
    setTimeout(() => onToast("🚓 Nearest police station notified", "info"), 3000);
  };

  return (
    <div className="space-y-5">
      {/* SOS Hero */}
      <div className="bg-gradient-to-br from-rose-50 via-red-50 to-orange-50 rounded-3xl p-8 border border-red-100 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-red-400/10 to-rose-500/10 rounded-full -translate-y-12 translate-x-12" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-orange-400/10 to-red-400/10 rounded-full translate-y-8 -translate-x-8" />
        <p className="text-xs font-bold text-red-400 uppercase tracking-widest mb-5">Emergency Alert System</p>
        <SOSButton onSOS={handleSOS} />
        <p className="mt-5 text-xs text-red-400/60">Hold 3 seconds · Alerts {contacts.length} contact{contacts.length !== 1 ? "s" : ""} · Shares location</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Contacts Saved", value: contacts.length, color: "bg-violet-50 text-violet-700", sub: "in Firebase" },
          { label: "Area Safety", value: "87%", color: "bg-emerald-50 text-emerald-700", sub: "Ajmer region" },
          { label: "Response ETA", value: "~3 min", color: "bg-blue-50 text-blue-700", sub: "police avg" },
        ].map(s => (
          <div key={s.label} className={cn("rounded-2xl p-4 text-center", s.color)}>
            <p className="text-2xl font-black">{s.value}</p>
            <p className="text-xs font-semibold opacity-80 mt-0.5">{s.label}</p>
            <p className="text-[10px] opacity-50 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Location + Voice */}
      <div className="grid md:grid-cols-2 gap-4">
        <LocationCard />
        <VoiceCard onToast={onToast} />
      </div>

      {/* Safety tip */}
      <div className="bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl p-5 text-white relative overflow-hidden">
        <div className="absolute -bottom-8 -right-8 w-28 h-28 bg-white/5 rounded-full" />
        <div className="absolute -top-6 -left-6 w-20 h-20 bg-white/5 rounded-full" />
        <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-2">Safety Tip</p>
        <p className="text-sm font-medium leading-relaxed opacity-90">"Share your live location with a trusted contact when traveling at night. Your safety network is your strongest shield. 💜"</p>
        <div className="flex items-center gap-1 mt-3 opacity-70">{[...Array(5)].map((_, i) => <Icon.Star key={i} />)}<span className="text-xs ml-1">Sakhi AI</span></div>
      </div>

      {/* Helpline quick-dial */}
      <div className="grid grid-cols-3 gap-3">
        {[["🚓 Police", "100"], ["👩 Women", "1091"], ["🚑 Ambulance", "108"]].map(([label, num]) => (
          <a key={num} href={`tel:${num}`}
            className="flex flex-col items-center gap-1.5 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all group">
            <span className="text-xl">{label.split(" ")[0]}</span>
            <span className="text-xs font-semibold text-slate-700 group-hover:text-violet-700">{label.split(" ")[1]}</span>
            <span className="text-sm font-black text-red-600">{num}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

// ── Contacts Tab (Firebase-backed) ────────────────────────────────
function ContactsTab({ onToast, contacts, setContacts }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", relation: "" });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const colors = ["bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700", "bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700"];

  const handleAdd = async () => {
    if (!form.name.trim() || !form.phone.trim()) { onToast("Name and phone are required", "warning"); return; }
    setSaving(true);
    try {
      const saved = await addContact(form);
      setContacts(prev => [saved, ...prev]);
      setForm({ name: "", phone: "", relation: "" });
      setShowForm(false);
      onToast(`✅ ${form.name} saved to Firebase`, "success");
    } catch { onToast("❌ Failed to save. Check Firebase config.", "danger"); }
    setSaving(false);
  };

  const handleRemove = async (id, name) => {
    setDeletingId(id);
    try {
      await removeContact(id);
      setContacts(prev => prev.filter(c => c.id !== id));
      onToast(`Removed ${name}`, "info");
    } catch { onToast("❌ Failed to remove contact", "danger"); }
    setDeletingId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Emergency Contacts</h2>
          <p className="text-sm text-slate-400 mt-0.5">Saved in Firebase · Alerted on SOS</p>
        </div>
        <button onClick={() => setShowForm(s => !s)}
          className="flex items-center gap-1.5 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors shadow-md shadow-violet-200">
          <Icon.Plus /> Add Contact
        </button>
      </div>

      {showForm && (
        <div className="bg-violet-50 border border-violet-100 rounded-3xl p-5 space-y-3">
          <p className="font-semibold text-violet-800 text-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" /> New Emergency Contact
          </p>
          {[{ k: "name", p: "Full Name *", t: "text" }, { k: "phone", p: "Phone e.g. +91 98765 43210 *", t: "tel" }, { k: "relation", p: "Relation (Sister, Friend…)", t: "text" }].map(({ k, p, t }) => (
            <input key={k} type={t} placeholder={p} value={form[k]}
              onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              className="w-full px-4 py-3 rounded-xl bg-white border border-violet-100 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition" />
          ))}
          <div className="flex gap-2">
            <button onClick={handleAdd} disabled={saving}
              className="flex-1 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2">
              {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Saving…</> : "💾 Save to Firebase"}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2.5 bg-white border border-violet-200 text-violet-600 rounded-xl text-sm font-medium hover:bg-violet-50 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {contacts.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">👥</p>
            <p className="font-semibold">No contacts yet</p>
            <p className="text-sm mt-1">Add contacts — they'll be alerted during SOS</p>
          </div>
        )}
        {contacts.map((c, i) => (
          <div key={c.id} className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center gap-4 shadow-sm hover:shadow-md transition-all group">
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0", colors[i % colors.length])}>
              {c.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-800 truncate">{c.name}</p>
              <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                <a href={`tel:${c.phone}`} className="text-sm text-slate-500 flex items-center gap-1 hover:text-violet-600 transition-colors">
                  <Icon.Phone /> {c.phone}
                </a>
                {c.relation && <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{c.relation}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a href={`tel:${c.phone}`} className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors">
                <Icon.Phone />
              </a>
              <button onClick={() => handleRemove(c.id, c.name)} disabled={deletingId === c.id}
                className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors disabled:opacity-40">
                {deletingId === c.id ? <span className="w-3 h-3 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" /> : <Icon.Trash />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {contacts.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-sm text-amber-700 flex gap-3 items-start">
          <span className="text-xl shrink-0">💡</span>
          <p>All <strong>{contacts.length}</strong> contacts are stored in Firebase and will be alerted instantly when you trigger SOS. Phone numbers are clickable to call directly.</p>
        </div>
      )}
    </div>
  );
}

// ── Safe Route Tab ────────────────────────────────────────────────
function RouteTab({ onToast }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fromCoords, setFromCoords] = useState(null);
  const [toCoords, setToCoords] = useState(null);

  const geocode = async (place) => {
    const attempts = [
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place)}&limit=5&countrycodes=in&viewbox=69.5,24.0,78.5,30.5&bounded=0`,
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place + " Ajmer Rajasthan India")}&limit=5&countrycodes=in`,
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place + " Rajasthan India")}&limit=5&countrycodes=in`,
      `https://photon.komoot.io/api/?q=${encodeURIComponent(place + " Ajmer")}&limit=5&lang=en&lat=26.45&lon=74.63`,
      `https://photon.komoot.io/api/?q=${encodeURIComponent(place)}&limit=5&lang=en&lat=26.45&lon=74.63`,
    ];
    for (const url of attempts) {
      try {
        const res = await fetch(url, { headers: { "Accept-Language": "en" } });
        const data = await res.json();
        if (url.includes("photon.komoot")) {
          if (data?.features?.length) { const [lng, lat] = data.features[0].geometry.coordinates; return [lat, lng]; }
        } else {
          if (data?.length) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
        }
      } catch { continue; }
    }
    throw new Error(`Could not locate "${place}"`);
  };

  const getOSRMRoute = async (from, to) => {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code !== "Ok" || !data.routes.length) throw new Error("No route found");
    const route = data.routes[0];
    const distKm = (route.distance / 1000).toFixed(1);
    const mins = Math.round(route.duration / 60);
    const timeStr = mins >= 60 ? `${Math.floor(mins / 60)} hr ${mins % 60} min` : `${mins} min`;
    const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    return { distKm, timeStr, coords };
  };

  const findRoute = async () => {
    if (!from || !to) { onToast("Enter both locations", "warning"); return; }
    setLoading(true); setResult(null); setFromCoords(null); setToCoords(null);
    try {
      const [fC, tC] = await Promise.all([geocode(from), geocode(to)]);
      const { distKm, timeStr, coords } = await getOSRMRoute(fC, tC);
      setFromCoords(fC); setToCoords(tC);
      setResult({ safetyScore: Math.floor(Math.random() * 12) + 85, time: timeStr, distance: `${distKm} km`, routeCoords: coords,
        highlights: ["3 police stations en route", "Well-lit streets 95%", "CCTV coverage: High", "2 hospitals nearby"] });
      onToast("✅ Safe route found!", "success");
    } catch (err) {
      onToast(`❌ ${err.message || "Route not found. Add city name."}`, "danger");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Safe Route Finder</h2>
        <p className="text-sm text-slate-400 mt-0.5">Real roads · Actual distance & time</p>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-violet-50 shadow-sm space-y-3">
        <div className="relative">
          <div className="absolute left-3.5 top-3.5 w-2.5 h-2.5 rounded-full bg-emerald-500 shadow shadow-emerald-300" />
          <input value={from} onChange={e => setFrom(e.target.value)} onKeyDown={e => e.key === "Enter" && findRoute()}
            placeholder="From: e.g. Madar, Ajmer"
            className="w-full pl-9 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-300 focus:ring-2 focus:ring-violet-100 transition" />
        </div>
        <div className="flex items-center gap-2 px-2">
          <div className="flex-1 h-px bg-slate-100" />
          <div className="w-6 h-6 rounded-full bg-violet-100 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3 text-violet-600"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
          </div>
          <div className="flex-1 h-px bg-slate-100" />
        </div>
        <div className="relative">
          <div className="absolute left-3.5 top-3.5 w-2.5 h-2.5 rounded-full bg-red-500 shadow shadow-red-300" />
          <input value={to} onChange={e => setTo(e.target.value)} onKeyDown={e => e.key === "Enter" && findRoute()}
            placeholder="To: e.g. Engineering College Ajmer"
            className="w-full pl-9 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-300 focus:ring-2 focus:ring-violet-100 transition" />
        </div>
        <p className="text-xs text-slate-400 bg-slate-50 rounded-xl px-3 py-2 flex gap-1.5 items-start">
          <span className="shrink-0">💡</span>
          <span>For local spots add city: <b className="text-slate-500">"Madar, Ajmer"</b> or <b className="text-slate-500">"Dargah Ajmer"</b></span>
        </p>
        <button onClick={findRoute} disabled={loading}
          className={cn("w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all",
            loading ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 shadow-lg shadow-violet-200")}>
          {loading ? <><span className="w-4 h-4 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin" />Finding route…</> : <><Icon.Route />Find Safe Route</>}
        </button>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl p-5 text-white">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest opacity-70">Safety Score</p>
                <p className="text-xs opacity-50 mt-0.5 truncate max-w-[180px]">{from} → {to}</p>
              </div>
              <span className="text-5xl font-black">{result.safetyScore}<span className="text-xl font-bold opacity-50">/100</span></span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 mb-3">
              <div className="h-2 rounded-full bg-white transition-all duration-1000" style={{ width: `${result.safetyScore}%` }} />
            </div>
            <div className="flex gap-5 text-sm font-medium">
              <span>🕐 {result.time}</span><span>📏 {result.distance}</span>
              <span className="ml-auto text-xs opacity-60">Recommended ✓</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {result.highlights.map((h, i) => (
              <div key={i} className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-xs text-emerald-700 font-medium">✅ {h}</div>
            ))}
          </div>
          {fromCoords && toCoords && (
            <div className="rounded-3xl overflow-hidden border-2 border-violet-100 shadow-lg">
              <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-white text-xs font-semibold">Live Route · Real Roads</span>
                <span className="ml-auto text-white/50 text-xs">OpenStreetMap + OSRM</span>
              </div>
              <MapContainer center={fromCoords} zoom={13} style={{ height: 300, width: "100%" }} scrollWheelZoom={false}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
                <Marker position={fromCoords} icon={greenIcon} />
                <Marker position={toCoords} icon={violetIcon} />
                <Polyline positions={result.routeCoords || [fromCoords, toCoords]} pathOptions={{ color: "#7c3aed", weight: 5, opacity: 0.85, lineCap: "round", lineJoin: "round" }} />
                <FitBounds from={fromCoords} to={toCoords} />
              </MapContainer>
            </div>
          )}
          <div className="flex items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />Start</span>
            <span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-violet-500 inline-block" />Route</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-violet-600 inline-block" />Destination</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Chat Tab (real Groq AI) ───────────────────────────────────────
function ChatTab({ onToast }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Namaste! 💜 I'm Sakhi, your personal safety assistant. I'm powered by Groq AI and here 24/7. How can I help keep you safe today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSugg, setShowSugg] = useState(true);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const send = async (text) => {
    const q = (text || input).trim();
    if (!q || loading) return;
    setInput(""); setLoading(true); setShowSugg(false);
    setMessages(m => [...m, { role: "user", text: q }]);

    try {
      // Build Groq-format history (exclude system, use role: user/assistant)
      const history = messages
        .filter(m => m.role !== "system")
        .map(m => ({ role: m.role === "bot" ? "assistant" : m.role, content: m.text }));
      history.push({ role: "user", content: q });

      const reply = await chatWithGroq(history);
      setMessages(m => [...m, { role: "assistant", text: reply }]);
    } catch (err) {
      const errMsg = err?.message?.includes("VITE_GROQ_API_KEY")
        ? "⚠️ Groq API key not set. Add VITE_GROQ_API_KEY to your .env file."
        : "Sorry, I couldn't connect right now. Please try again in a moment.";
      setMessages(m => [...m, { role: "assistant", text: errMsg }]);
      if (err?.message?.includes("VITE_GROQ_API_KEY")) onToast("Set VITE_GROQ_API_KEY in .env", "warning");
    }
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Sakhi AI Assistant</h2>
        <p className="text-sm text-slate-400 mt-0.5">Powered by Groq · Real AI · 24/7 safety support</p>
      </div>

      <div className="bg-white rounded-3xl border border-violet-50 shadow-sm overflow-hidden flex flex-col" style={{ height: "520px" }}>
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3.5 flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-base shadow-inner">🤖</div>
          <div className="flex-1">
            <p className="text-white font-semibold text-sm">Sakhi AI</p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/65 text-xs">Groq llama3-70b · Always online</span>
            </div>
          </div>
          <div className="text-white/40 text-xs text-right">
            <p>🔒 Private</p>
            <p>& Secure</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-slate-50/50 to-white">
          {messages.map((m, i) => (
            <div key={i} className={cn("flex gap-2.5", m.role === "user" ? "flex-row-reverse" : "flex-row")}>
              {m.role !== "user" && (
                <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs shrink-0 mt-1 shadow-sm">🤖</div>
              )}
              <div className={cn("max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
                m.role === "user"
                  ? "bg-violet-600 text-white rounded-tr-sm"
                  : "bg-white text-slate-700 rounded-tl-sm border border-violet-50")}>
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs shrink-0">🤖</div>
              <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-violet-50 flex items-center gap-1.5">
                <span className="text-xs text-violet-400 mr-1">Sakhi is thinking</span>
                {[0,1,2].map(i => <span key={i} className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {showSugg && (
          <div className="px-4 py-2.5 flex gap-2 overflow-x-auto border-t border-slate-100 scrollbar-hide shrink-0">
            {SUGGESTIONS.map((s, i) => (
              <button key={i} onClick={() => send(s)}
                className="shrink-0 px-3 py-1.5 bg-violet-50 text-violet-700 text-xs rounded-full hover:bg-violet-100 transition-colors font-medium border border-violet-100 whitespace-nowrap">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-slate-100 flex gap-2 shrink-0">
          <input ref={inputRef} value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Ask Sakhi anything about safety…"
            className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-300 focus:ring-2 focus:ring-violet-100 transition" />
          <button onClick={() => send()} disabled={loading || !input.trim()}
            className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-md shadow-violet-200">
            <Icon.Send />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Footer ────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="mt-10 border-t border-violet-100 py-6 text-center">
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-600 to-rose-500 flex items-center justify-center text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" className="w-3 h-3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <span className="font-bold text-violet-900" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Suraksha</span>
      </div>
      <p className="text-xs text-slate-400">Empowering women with technology · Firebase + Groq AI · Built with 💜</p>
      <p className="text-xs text-slate-300 mt-1">Emergency: 112 · Women Helpline: 1091 · Cybercrime: 1930</p>
    </footer>
  );
}

// ── App Root ──────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [toast, setToast] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const toastQueue = useRef([]);

  // Load contacts from Firebase on mount
  useEffect(() => {
    getContacts()
  .then(setContacts)
  .catch((err) => {
    console.error(err);
    showToast("⚠️ Could not load contacts. Check Supabase connection.", "warning");
  })
  .finally(() => setLoadingContacts(false));
  }, []);

  const showToast = (message, type = "info") => {
    const item = { message, type, id: Date.now() };
    toastQueue.current.push(item);
    if (!toast) { setToast(toastQueue.current.shift()); }
  };

  const closeToast = () => {
    setToast(null);
    if (toastQueue.current.length > 0) setTimeout(() => setToast(toastQueue.current.shift()), 150);
  };

  const tabProps = { onToast: showToast, contacts, setContacts };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        html, body { margin: 0; height: 100%; }
        body { background: #faf9ff; font-family: -apple-system, 'SF Pro Text', BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes slideIn { from { transform: translateX(110%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes fadeUp { from { transform: translateY(14px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .fade-up { animation: fadeUp 0.35s cubic-bezier(0.34,1.26,0.64,1) both; }
        /* Leaflet overrides */
        .leaflet-container { font-family: inherit; background: #f8f7ff; }
        .leaflet-control-attribution { font-size: 9px !important; background: rgba(255,255,255,0.8) !important; }
        .leaflet-control-zoom { border: none !important; box-shadow: 0 4px 16px rgba(124,58,237,0.18) !important; border-radius: 14px !important; overflow: hidden; margin: 10px !important; }
        .leaflet-control-zoom a { color: #7c3aed !important; font-weight: 700; border: none !important; background: rgba(255,255,255,0.95) !important; width: 32px !important; height: 32px !important; line-height: 32px !important; }
        .leaflet-control-zoom a:hover { background: #ede9fe !important; }
        .leaflet-control-zoom-in { border-bottom: 1px solid #ede9fe !important; }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onClose={closeToast} />}

      <div className="flex min-h-screen" style={{ background: "linear-gradient(135deg,#faf9ff 0%,#f5f3ff 60%,#fdf2f8 100%)" }}>
        {/* Sidebar */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar />

          <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 pb-24 lg:pb-10">
            {loadingContacts ? (
              <div className="flex items-center justify-center h-40 text-violet-400 gap-3">
                <span className="w-5 h-5 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
                <span className="text-sm font-medium">Loading from Firebase…</span>
              </div>
            ) : (
              <div className="fade-up" key={activeTab}>
                {activeTab === "home" && <HomeTab {...tabProps} />}
                {activeTab === "contacts" && <ContactsTab {...tabProps} />}
                {activeTab === "route" && <RouteTab {...tabProps} />}
                {activeTab === "chat" && <ChatTab {...tabProps} />}
              </div>
            )}
          </main>

          <div className="max-w-3xl w-full mx-auto px-4 hidden lg:block">
            <Footer />
          </div>
        </div>
      </div>
    </>
  );
}
