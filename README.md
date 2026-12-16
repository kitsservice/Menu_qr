# Café QR Menu + WhatsApp Ordering (Firebase Edition)

A mobile-first digital café menu built with **React + Vite (JavaScript)**, **Tailwind CSS**, **Lucide Icons**, **Firebase (Firestore + Auth + Hosting)**, and **WhatsApp `wa.me` ordering**.

- **Customer Menu (`/`)**: Scanned via a single permanent QR code. Guests browse categorized items, filter Veg/Specials, customize drink sizes/milk options, and send a formatted order directly to your café's WhatsApp. Updates from `/admin` appear in **real time** via Firestore `onSnapshot`.
- **Daily Admin Panel (`/admin`)**: Update today's menu every day—toggle *In Stock / Sold Out*, feature *Today's Specials*, add/edit items & photos, manage categories, update your WhatsApp number/Wi-Fi password, and download your print-ready QR code.

---

## 1. Run Locally (Instant Demo Mode)

```bash
npm install
npm run dev
```

Without a `.env` file, the app runs in **Local Demo Mode** (changes in `/admin` save to `localStorage` and appear live on `/`).

---

## 2. Connect Free Firebase Backend (Spark Plan — No Credit Card)

1. Create a free project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Firestore Database** (Production mode) → open **Rules** tab and paste the rules from `firebase/firestore.rules` → **Publish**.
3. Enable **Authentication → Sign-in method → Email/Password** → go to **Users → Add user** and create your admin email + password.
4. Go to **Project Settings → Your apps → Add Web App (`</>`)** to get your Firebase config.
5. Copy `.env.example` to `.env` and paste your values:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   *(For 100% card-free photo uploads on Spark, either paste image URLs directly or optionally add `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` in `.env`.)*
6. Restart `npm run dev`, open `/admin`, sign in, and click **Load Sample Café Menu** (or add your own items).
7. Go to **Café & WhatsApp** tab and set your café's WhatsApp number (with country code, e.g. `919876543210`).

---

## 3. Deploy Free & Print Your QR Code

Deploy either to **Firebase Hosting** (`npm run build` then `firebase deploy` using `firebase.json`) or **Vercel** (`vercel.json` is already configured).

Then open `https://your-domain.com/admin` → **Print QR Code** tab, download the **PNG** or **SVG**, and place it on your counter/standee.
