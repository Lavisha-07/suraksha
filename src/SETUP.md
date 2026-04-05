# 🛡️ Suraksha — Full Setup & Deployment Guide

## 📁 Files to copy into your project

```
suraksha/
├── src/
│   ├── App.jsx          ← replace existing
│   ├── firebase.js      ← new file
│   ├── groq.js          ← new file
│   └── index.css        ← keep existing (with @import "tailwindcss")
├── .env                 ← create this (copy from .env.example)
├── .env.example         ← template
└── ...rest of vite project
```

---

## STEP 1 — Install new dependencies

```bash
cd suraksha
npm install firebase react-leaflet leaflet
```

---

## STEP 2 — Get your FREE Firebase config (5 min)

1. Go to **console.firebase.google.com**
2. Click **"Add Project"** → name it `suraksha` → Continue
3. Disable Google Analytics (not needed) → Create Project
4. Click **"</>  Web"** icon → Register app → name it `suraksha-web`
5. Copy the `firebaseConfig` object shown
6. Go to **Build → Firestore Database → Create Database**
   - Choose **"Start in test mode"** (allows read/write for 30 days)
   - Pick region: `asia-south1` (Mumbai, closest to Rajasthan)
   - Click Enable

---

## STEP 3 — Get your FREE Groq API key (2 min)

1. Go to **console.groq.com**
2. Sign up (free, no credit card)
3. Click **"API Keys"** → **"Create API Key"**
4. Copy the key (starts with `gsk_...`)

**Free tier:** 14,400 requests/day · llama3-70b model · Very fast

---

## STEP 4 — Create your .env file

In your `suraksha/` folder, create a file named `.env`:

```env
# Firebase (from Step 2)
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=suraksha-xyz.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=suraksha-xyz
VITE_FIREBASE_STORAGE_BUCKET=suraksha-xyz.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123

# Groq (from Step 3)
VITE_GROQ_API_KEY=gsk_your_key_here
```

> ⚠️ Never commit .env to GitHub! Add `.env` to your `.gitignore`

---

## STEP 5 — Run locally

```bash
npm run dev
```

Open **http://localhost:5173** — you should see:
- ✅ Sidebar on desktop, bottom nav on mobile
- ✅ Contacts load from Firebase
- ✅ Add/remove contacts saved to Firestore
- ✅ Sakhi AI chatbot powered by Groq (real responses!)
- ✅ Real map with actual road routing

---

## STEP 6 — Deploy to Vercel (free, 3 min)

### Option A: Via GitHub (recommended)

```bash
# In suraksha folder:
git init
git add .
git commit -m "feat: Suraksha women safety app"
```

1. Push to GitHub: **github.com/new** → create repo → follow instructions
2. Go to **vercel.com** → "Add New Project" → Import your GitHub repo
3. In Vercel project settings, add **Environment Variables**:
   - Add all 7 variables from your `.env` file
4. Click **Deploy**

Your app is live at: `https://suraksha-xyz.vercel.app` 🎉

### Option B: Vercel CLI (even faster)

```bash
npm install -g vercel
npm run build
vercel --prod
```

Follow the prompts — when asked about environment variables, add them one by one.

---

## STEP 7 — Fix Firebase Security Rules (before sharing publicly)

In Firebase Console → Firestore → Rules, replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /contacts/{contactId} {
      allow read, write: if true;  // For hackathon demo
      // For production: add auth rules here
    }
  }
}
```

---

## 🔧 Troubleshooting

| Problem | Fix |
|---|---|
| "Firebase not configured" toast | Check .env file has correct values, restart dev server |
| Groq API key error | Make sure key starts with `gsk_`, no extra spaces |
| Map not loading | Run `npm install react-leaflet leaflet` |
| Contacts not saving | Check Firestore is in "test mode" in Firebase console |
| Vercel deploy fails | Add all .env variables in Vercel project settings |

---

## 🏆 Hackathon Demo Tips

- Add 2-3 contacts first to show Firebase persistence (reload page — they stay!)
- Show the Groq chatbot: ask "I'm being followed" for a great AI response
- Demo the route finder: "Madar, Ajmer" → "Dargah Ajmer"
- Press the SOS button (hold 3 sec) to show the alert system
- On desktop, show the sidebar layout — looks professional!
