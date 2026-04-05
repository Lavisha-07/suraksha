import { useState, useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// ─── Utility: cn ────────────────────────────────────────────────
const cn = (...classes) => classes.filter(Boolean).join(" ");

// ─── Dummy Data ──────────────────────────────────────────────────
const SAFETY_TIPS = [
  { q: "I feel unsafe walking alone", a: "Stay in well-lit areas, share your live location with a trusted contact, and keep the SOS button ready. Trust your instincts — if something feels wrong, it probably is." },
  { q: "What should I do in an emergency?", a: "Press the SOS button immediately to alert your emergency contacts. Move to a crowded public space, call 112 (India), and try to stay calm." },
  { q: "How do I add emergency contacts?", a: "Go to the Emergency Contacts section, tap '+ Add Contact', and enter their name and phone number. They'll be notified instantly when you trigger an SOS." },
  { q: "What is safe route?", a: "Safe Route analyzes paths with the most police stations, hospitals, and public spaces nearby — reducing your exposure to isolated or high-risk areas." },
  { q: "Can I use voice activation?", a: "Yes! Tap 'Activate Voice Alert' and say your trigger phrase. Suraksha listens for your keyword and can automatically trigger an SOS alert." },
  { q: "I'm being followed", a: "Do NOT go home. Head to the nearest crowded public place — a mall, hospital, or police station. Trigger SOS immediately and call 112. Your safety is the priority." },
];

const DEFAULT_CONTACTS = [
  { id: 1, name: "Rahul Salvi", phone: "+91 98765 43210", relation: "Brother" },
  { id: 2, name: "Rajesh Prajapat", phone: "+91 87654 32109", relation: "Friend" },
];

// ─── Icons (inline SVG) ───────────────────────────────────────────
const Icon = {
  SOS: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-8 h-8">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  Location: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  Phone: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.76a16 16 0 0 0 5.95 5.95l.77-.77a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21.28 17z"/>
    </svg>
  ),
  Mic: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  ),
  Route: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/>
      <circle cx="18" cy="5" r="3"/>
    </svg>
  ),
  Chat: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  ),
  Shield: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  X: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  Send: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  Star: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
};

// ─── Toast Notification ───────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  const colors = {
    success: "bg-emerald-500",
    danger: "bg-red-500",
    info: "bg-violet-500",
    warning: "bg-amber-500",
  };

  return (
    <div
      className={cn(
        "fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl text-white text-sm font-medium shadow-2xl",
        "animate-[slideIn_0.3s_ease-out]",
        colors[type] || colors.info
      )}
      style={{ animation: "slideIn 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}
    >
      <span>{message}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100 transition-opacity">
        <Icon.X />
      </button>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────
function Navbar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: "home", label: "Home" },
    { id: "contacts", label: "Contacts" },
    { id: "route", label: "Safe Route" },
    { id: "chat", label: "AI Help" },
  ];

  return (
    <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-violet-100 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-rose-500 flex items-center justify-center shadow-lg shadow-violet-200">
            <Icon.Shield />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight text-violet-900" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              Suraksha
            </span>
            <span className="hidden sm:block text-[10px] text-violet-400 font-medium tracking-widest uppercase -mt-1">Women Safety</span>
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:flex items-center gap-1 bg-violet-50 rounded-2xl p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-4 py-1.5 rounded-xl text-sm font-medium transition-all duration-200",
                activeTab === tab.id
                  ? "bg-white text-violet-700 shadow-sm shadow-violet-100"
                  : "text-violet-500 hover:text-violet-700"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Emergency Badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-red-50 border border-red-100 text-red-600 text-xs font-semibold px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            112 Emergency
          </div>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="md:hidden flex overflow-x-auto gap-1 px-4 pb-3 pt-1 scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all",
              activeTab === tab.id
                ? "bg-violet-600 text-white shadow-md shadow-violet-200"
                : "bg-violet-50 text-violet-600"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

// ─── SOS Button ───────────────────────────────────────────────────
function SOSButton({ onSOS }) {
  const [pressed, setPressed] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const timerRef = useRef(null);

  const handlePress = () => {
    if (pressed) return;
    setCountdown(3);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current);
          setPressed(true);
          setCountdown(null);
          onSOS();
          setTimeout(() => setPressed(false), 4000);
          return null;
        }
        return c - 1;
      });
    }, 1000);
  };

  const handleCancel = () => {
    clearInterval(timerRef.current);
    setCountdown(null);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Pulse rings */}
      <div className="relative flex items-center justify-center">
        {pressed && (
          <>
            <div className="absolute w-52 h-52 rounded-full bg-red-400/20 animate-ping" />
            <div className="absolute w-64 h-64 rounded-full bg-red-300/10 animate-ping" style={{ animationDelay: "0.3s" }} />
          </>
        )}
        {countdown && (
          <div className="absolute w-52 h-52 rounded-full bg-red-400/20 animate-ping" />
        )}

        <button
          onMouseDown={handlePress}
          onTouchStart={handlePress}
          className={cn(
            "relative w-44 h-44 rounded-full flex flex-col items-center justify-center gap-2",
            "font-bold text-white text-xl tracking-wide",
            "shadow-2xl transition-all duration-200 select-none",
            pressed
              ? "bg-gradient-to-br from-red-400 to-rose-600 scale-95 shadow-red-300"
              : countdown
              ? "bg-gradient-to-br from-orange-500 to-red-600 scale-100"
              : "bg-gradient-to-br from-red-500 to-rose-700 hover:scale-105 active:scale-95 shadow-red-300",
            "border-4 border-white/20"
          )}
          style={{
            boxShadow: pressed
              ? "0 0 60px rgba(239,68,68,0.7), 0 20px 40px rgba(239,68,68,0.3)"
              : "0 0 40px rgba(239,68,68,0.4), 0 20px 40px rgba(239,68,68,0.2)",
          }}
        >
          <Icon.SOS />
          <span className="text-2xl font-black tracking-widest">
            {countdown ? countdown : pressed ? "SENT ✓" : "SOS"}
          </span>
          <span className="text-xs opacity-80 font-medium">
            {countdown ? "Release to cancel" : pressed ? "Help is on the way" : "Hold to activate"}
          </span>
        </button>
      </div>

      {countdown && (
        <button
          onClick={handleCancel}
          className="px-6 py-2 rounded-full bg-white border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors"
        >
          Cancel SOS
        </button>
      )}

      {pressed && (
        <div className="flex items-center gap-2 text-emerald-600 font-medium text-sm bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-full animate-bounce">
          <span>📡</span> Sharing live location with 2 contacts
        </div>
      )}
    </div>
  );
}

// ─── Live Location Card ───────────────────────────────────────────

function LocationCard() {
  const [sharing, setSharing] = useState(false);
  const [coords, setCoords] = useState({
    lat: null,
    lng: null,
    area: "Fetching location..."
  });

  // Get live location continuously
  useEffect(() => {
    let watchId;

    if (sharing) {
      if (!navigator.geolocation) {
        alert("Geolocation not supported");
        return;
      }

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;

          setCoords({
            lat: latitude.toFixed(5) + "°",
            lng: longitude.toFixed(5) + "°",
            area: "Your Current Location"
          });
        },
        (error) => {
          console.error(error);
          alert("Location access denied or error");
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 5000
        }
      );
    }

    // Stop tracking when sharing OFF
    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [sharing]);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-violet-50">
      <div className="flex justify-between mb-4">
        <span className="font-semibold">Live Location</span>

        <button
          onClick={() => setSharing(!sharing)}
          className={`px-4 py-1.5 rounded-full text-xs ${
            sharing ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-700"
          }`}
        >
          {sharing ? "● Sharing..." : "Start Sharing"}
        </button>
      </div>

      <div className="h-40 flex items-center justify-center bg-blue-50 rounded-xl">
        {sharing ? (
          <p className="text-sm text-blue-700 text-center">
            📍 {coords.area} <br />
            {coords.lat}, {coords.lng}
          </p>
        ) : (
          <p className="text-gray-400 text-sm">Location not sharing</p>
        )}
      </div>

      {sharing && (
        <p className="mt-3 text-xs text-blue-500">
          Sharing live location...
        </p>
      )}
    </div>
  );
}

// ─── Voice Activation Card ────────────────────────────────────────
function VoiceCard({ onToast }) {
  const [listening, setListening] = useState(false);
  const [wave, setWave] = useState(0);

  const toggleListening = () => {
    if (listening) {
      setListening(false);
      onToast("Voice alert deactivated", "info");
    } else {
      setListening(true);
      onToast("🎙️ Listening for voice trigger...", "info");
      let t = setInterval(() => setWave(w => w + 1), 300);
      setTimeout(() => {
        clearInterval(t);
        setListening(false);
        onToast("⚡ Voice trigger detected! SOS activated!", "danger");
      }, 6000);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-violet-50">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600">
          <Icon.Mic />
        </div>
        <span className="font-semibold text-slate-800">Voice Activation</span>
      </div>

      <div className="flex flex-col items-center gap-4 py-3">
        {/* Waveform animation */}
        <div className="flex items-end gap-1 h-10">
          {[3,5,8,6,4,9,7,5,3,6,8,4,7,5,3].map((h, i) => (
            <div
              key={i}
              className={cn("w-1.5 rounded-full transition-all duration-200", listening ? "bg-violet-500" : "bg-violet-200")}
              style={{
                height: listening ? `${(Math.sin((wave + i) * 0.7) * 0.5 + 0.5) * 32 + 4}px` : `${h * 3}px`,
                transition: "height 0.2s ease",
              }}
            />
          ))}
        </div>

        <button
          onClick={toggleListening}
          className={cn(
            "flex items-center gap-2.5 px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300",
            listening
              ? "bg-red-50 text-red-600 border-2 border-red-200 hover:bg-red-100"
              : "bg-violet-600 text-white hover:bg-violet-700 shadow-lg shadow-violet-200"
          )}
        >
          <Icon.Mic />
          {listening ? "Stop Listening" : "Activate Voice Alert"}
        </button>

        <p className="text-xs text-slate-400 text-center">
          {listening
            ? '🔴 Say "Help me" or "Suraksha" to trigger SOS'
            : "Tap to activate hands-free emergency trigger"}
        </p>
      </div>
    </div>
  );
}

// ─── Home Tab ─────────────────────────────────────────────────────
function HomeTab({ onToast }) {
  const handleSOS = () => {
    onToast("🚨 SOS Sent to 2 Emergency Contacts!", "danger");
    setTimeout(() => onToast("📡 Live location shared successfully", "success"), 1500);
    setTimeout(() => onToast("🚓 Nearest police station notified", "info"), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Hero SOS */}
      <div className="bg-gradient-to-br from-rose-50 via-red-50 to-orange-50 rounded-3xl p-8 border border-red-100 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-red-400/10 to-rose-500/10 rounded-full -translate-y-10 translate-x-10" />
        <p className="text-sm font-medium text-red-400 uppercase tracking-widest mb-6">Emergency Alert System</p>
        <SOSButton onSOS={handleSOS} />
        <p className="mt-6 text-xs text-red-400/70">
          Press and hold for 3 seconds · Alerts 2 contacts · Shares location
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Contacts", value: "2", color: "bg-violet-50 text-violet-700" },
          { label: "Area Safety", value: "87%", color: "bg-emerald-50 text-emerald-700" },
          { label: "Response", value: "~3 min", color: "bg-blue-50 text-blue-700" },
        ].map((s) => (
          <div key={s.label} className={cn("rounded-2xl p-3 text-center", s.color)}>
            <p className="text-xl font-black">{s.value}</p>
            <p className="text-xs font-medium opacity-70">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Location + Voice row */}
      <div className="grid md:grid-cols-2 gap-4">
        <LocationCard />
        <VoiceCard onToast={onToast} />
      </div>

      {/* Quick tips */}
      <div className="bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl p-5 text-white relative overflow-hidden">
        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-white/5 rounded-full" />
        <div className="absolute -top-4 -left-4 w-16 h-16 bg-white/5 rounded-full" />
        <p className="text-xs font-semibold uppercase tracking-widest opacity-70 mb-3">Safety Tip of the Day</p>
        <p className="text-sm font-medium leading-relaxed opacity-90">
          "Share your live location with a trusted contact whenever traveling late at night. Your safety network is your strongest shield. 💜"
        </p>
        <div className="flex items-center gap-1 mt-3">
          {[...Array(5)].map((_, i) => <Icon.Star key={i} />)}
          <span className="text-xs opacity-60 ml-1">Suraksha AI Tip</span>
        </div>
      </div>
    </div>
  );
}

// ─── Contacts Tab ─────────────────────────────────────────────────
function ContactsTab({ onToast }) {
  const [contacts, setContacts] = useState(DEFAULT_CONTACTS);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", relation: "" });

  const addContact = () => {
    if (!form.name || !form.phone) {
      onToast("Please fill in name and phone", "warning");
      return;
    }
    setContacts([...contacts, { id: Date.now(), ...form }]);
    setForm({ name: "", phone: "", relation: "" });
    setShowForm(false);
    onToast(`✅ ${form.name} added as emergency contact`, "success");
  };

  const removeContact = (id) => {
    const c = contacts.find(x => x.id === id);
    setContacts(contacts.filter(x => x.id !== id));
    onToast(`Removed ${c.name} from contacts`, "info");
  };

  const colors = ["bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700", "bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700"];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
            Emergency Contacts
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">Who to alert in case of danger</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors shadow-md shadow-violet-200"
        >
          <Icon.Plus /> Add Contact
        </button>
      </div>

      {/* Add Contact Form */}
      {showForm && (
        <div className="bg-violet-50 border border-violet-100 rounded-3xl p-5 space-y-3">
          <p className="font-semibold text-violet-800 text-sm">New Emergency Contact</p>
          {[
            { key: "name", placeholder: "Full Name *", type: "text" },
            { key: "phone", placeholder: "Phone Number *", type: "tel" },
            { key: "relation", placeholder: "Relation (e.g. Sister, Friend)", type: "text" },
          ].map(({ key, placeholder, type }) => (
            <input
              key={key}
              type={type}
              placeholder={placeholder}
              value={form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-violet-100 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition"
            />
          ))}
          <div className="flex gap-2">
            <button onClick={addContact} className="flex-1 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors">
              Save Contact
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2.5 bg-white border border-violet-200 text-violet-600 rounded-xl text-sm font-medium hover:bg-violet-50 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Contacts List */}
      <div className="space-y-3">
        {contacts.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <p className="text-3xl mb-2">👥</p>
            <p className="font-medium">No emergency contacts yet</p>
            <p className="text-sm">Add contacts to alert in emergencies</p>
          </div>
        )}
        {contacts.map((c, i) => (
          <div key={c.id} className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold", colors[i % colors.length])}>
              {c.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-800 truncate">{c.name}</p>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-sm text-slate-500 flex items-center gap-1">
                  <Icon.Phone /> {c.phone}
                </span>
                {c.relation && (
                  <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{c.relation}</span>
                )}
              </div>
            </div>
            <button
              onClick={() => removeContact(c.id)}
              className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors"
            >
              <Icon.Trash />
            </button>
          </div>
        ))}
      </div>

      {contacts.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-sm text-amber-700 flex gap-3">
          <span className="text-lg">💡</span>
          <p>All {contacts.length} contacts will receive your location and SOS alert when you press the emergency button.</p>
        </div>
      )}
    </div>
  );
}

// ─── Safe Route Tab ───────────────────────────────────────────────
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function RouteTab({ onToast }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fromCoords, setFromCoords] = useState(null);
  const [toCoords, setToCoords] = useState(null);

  // Convert place → coordinates
  const getCoords = async (place) => {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${place}`
    );
    const data = await res.json();
    if (!data.length) throw new Error("Location not found");

    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  };

  const findRoute = async () => {
    if (!from || !to) {
      onToast("Please enter both source and destination", "warning");
      return;
    }

    setLoading(true);

    try {
      const fromC = await getCoords(from);
      const toC = await getCoords(to);

      setFromCoords(fromC);
      setToCoords(toC);

      setResult({
        time: "Approx route",
        distance: "Live map route",
        safetyScore: Math.floor(Math.random() * 20) + 80,
        highlights: [
          "Nearby public places",
          "Well-lit roads",
          "Safer path suggested",
        ],
        route: `${from} → ${to}`,
      });

      onToast("🗺️ Route displayed on map!", "success");
    } catch (err) {
      console.error(err);
      onToast("Location not found", "danger");
    }

    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">
        Safe Route Finder
      </h2>

      {/* Input */}
      <div className="bg-white rounded-3xl p-5 space-y-3 shadow-sm">
        <input
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          placeholder="From location"
          className="w-full p-3 rounded-xl bg-slate-50 border"
        />
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="To destination"
          className="w-full p-3 rounded-xl bg-slate-50 border"
        />

        <button
          onClick={findRoute}
          className="w-full py-3 bg-violet-600 text-white rounded-xl"
        >
          {loading ? "Loading..." : "Find Safe Route"}
        </button>
      </div>

      {/* Result */}
      {result && (
        <div className="space-y-4">
          <div className="bg-green-500 text-white p-4 rounded-2xl">
            Safety Score: {result.safetyScore}/100
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm">
            <p><b>Time:</b> {result.time}</p>
            <p><b>Distance:</b> {result.distance}</p>
            <p className="text-sm text-gray-500 mt-1">{result.route}</p>
          </div>

          {/* 🔥 REAL MAP */}
          {fromCoords && toCoords && (
            <MapContainer
              center={fromCoords}
              zoom={13}
              style={{ height: "250px", borderRadius: "16px" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

              <Marker position={fromCoords} />
              <Marker position={toCoords} />

              <Polyline positions={[fromCoords, toCoords]} color="purple" />
            </MapContainer>
          )}
        </div>
      )}
    </div>
  );
}

// ─── AI Chat Tab ──────────────────────────────────────────────────
function ChatTab() {
  const [messages, setMessages] = useState([
    { role: "bot", text: "Hi! I'm Sakhi, your Suraksha AI assistant. 💜 How can I help keep you safe today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const bottomRef = useRef(null);

  const getResponse = (q) => {
    const lower = q.toLowerCase();
    for (const tip of SAFETY_TIPS) {
      if (lower.split(" ").some(word => tip.q.toLowerCase().includes(word) && word.length > 3)) {
        return tip.a;
      }
    }
    return "I'm here to help you stay safe. You can ask me about emergency procedures, safe routes, or how to use Suraksha's features. Remember: your safety always comes first. 💜";
  };

  const send = (text) => {
    const q = text || input.trim();
    if (!q) return;
    const userMsg = { role: "user", text: q };
    setMessages(m => [...m, userMsg]);
    setInput("");
    setLoading(true);
    setShowSuggestions(false);
    setTimeout(() => {
      setMessages(m => [...m, { role: "bot", text: getResponse(q) }]);
      setLoading(false);
    }, 900 + Math.random() * 600);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          Ask Sakhi AI
        </h2>
        <p className="text-sm text-slate-400 mt-0.5">Your personal safety guide, available 24/7</p>
      </div>

      {/* Chat window */}
      <div className="bg-white rounded-3xl border border-violet-50 shadow-sm overflow-hidden flex flex-col" style={{ height: "420px" }}>
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">🤖</div>
          <div>
            <p className="text-white font-semibold text-sm">Sakhi AI</p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/70 text-xs">Always here for you</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
          {messages.map((m, i) => (
            <div key={i} className={cn("flex gap-2", m.role === "user" ? "flex-row-reverse" : "flex-row")}>
              {m.role === "bot" && (
                <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs shrink-0 mt-1">🤖</div>
              )}
              <div className={cn(
                "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                m.role === "user"
                  ? "bg-violet-600 text-white rounded-tr-sm"
                  : "bg-white text-slate-700 rounded-tl-sm shadow-sm border border-violet-50"
              )}>
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2">
              <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs shrink-0">🤖</div>
              <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-violet-50 flex items-center gap-1">
                {[0,1,2].map(i => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {showSuggestions && (
          <div className="px-4 py-2 flex gap-2 overflow-x-auto border-t border-slate-100 scrollbar-hide">
            {SAFETY_TIPS.slice(0, 4).map((tip, i) => (
              <button
                key={i}
                onClick={() => send(tip.q)}
                className="shrink-0 px-3 py-1.5 bg-violet-50 text-violet-700 text-xs rounded-full hover:bg-violet-100 transition-colors font-medium border border-violet-100 whitespace-nowrap"
              >
                {tip.q}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-slate-100 flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Ask about safety tips..."
            className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-violet-300 focus:ring-2 focus:ring-violet-100 transition"
          />
          <button
            onClick={() => send()}
            className="w-10 h-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center hover:bg-violet-700 transition-colors shadow-md shadow-violet-200"
          >
            <Icon.Send />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Footer ───────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="mt-12 border-t border-violet-100 py-8 text-center">
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-600 to-rose-500 flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" className="w-3 h-3">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <span className="font-bold text-violet-900" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Suraksha</span>
      </div>
      <p className="text-xs text-slate-400">Empowering women with technology · Built with 💜 for safety</p>
      <p className="text-xs text-slate-300 mt-1">Emergency: 112 · Women Helpline: 1091 · Cybercrime: 1930</p>
    </footer>
  );
}

// ─── App ──────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [toast, setToast] = useState(null);
  const toastQueue = useRef([]);

  const showToast = (message, type = "info") => {
    toastQueue.current.push({ message, type, id: Date.now() });
    if (!toast) {
      const next = toastQueue.current.shift();
      setToast(next);
    }
  };

  const closeToast = () => {
    setToast(null);
    if (toastQueue.current.length > 0) {
      setTimeout(() => {
        const next = toastQueue.current.shift();
        setToast(next);
      }, 200);
    }
  };

  const tabs = { home: HomeTab, contacts: ContactsTab, route: RouteTab, chat: ChatTab };
  const ActiveTab = tabs[activeTab];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background: #faf9ff; font-family: -apple-system, 'SF Pro Text', BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes slideIn {
          from { transform: translateX(120%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeUp {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .fade-up { animation: fadeUp 0.4s cubic-bezier(0.34,1.26,0.64,1) both; }
      `}</style>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={closeToast} />
      )}

      <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #faf9ff 0%, #f3f0ff 50%, #fdf2f8 100%)" }}>
        <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

        <main className="max-w-2xl mx-auto px-4 py-6">
          <div className="fade-up" key={activeTab}>
            <ActiveTab onToast={showToast} />
          </div>
        </main>

        <div className="max-w-2xl mx-auto px-4">
          <Footer />
        </div>
      </div>
    </>
  );
}
