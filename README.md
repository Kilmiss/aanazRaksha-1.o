# HarvestGuard

HarvestGuard is a farmer-friendly, English-only post-harvest web application designed to help farmers protect stored grain, compare nearby mandi prices, locate the nearest grain dealers on an interactive map, book farm transport, monitor live weather alerts, and track payments and notes across devices.

---

## What's New

### Interactive Nearest Grain Dealer & Mandi Locator Map (Selling Page)
- **Live Google Maps Integration:** Built into the **Mandi Prices / Selling** page using `@vis.gl/react-google-maps`, Maps JavaScript API (`AdvancedMarker` and `InfoWindow`), Places API (New), and the Routes API.
- **Location-Based Nearest Dealer Ranking:** Uses your current GPS location (**Use My Location**) or any village, town, or district you search to find nearby grain mandis, crop merchants, and APMC/farmer cooperatives ranked from closest to farthest (in km).
- **Crop & Dealer Filtering:** Dynamically searches dealers based on your selected crop (Wheat, Paddy/Rice, Mustard, Maize, Chickpea) and category (**Grain Mandis & Dealers**, **Crop Buyers & Merchants**, or **APMC & Cooperatives**).
- **Live Driving Routes & Directions:** Tap **Show Route** or **Route to Nearest** to draw the driving path directly on the map with estimated road distance and travel duration, or open turn-by-turn directions in Google Maps.

---

## Core Features

- **Nearby Mandis & Today's Prices (Selling Page):** Compare verified buyer rates per quintal, lock today's rate, and explore the nearest grain dealers on the interactive map.
- **Safe Grain Storage:** Browse cooperative warehouses and shared silos with an automatic weight calculator (showing equivalent kg weight at 50 kg per bag) and save storage reservations.
- **Farm Transport Booking:** Estimate trip costs by distance for Tractor Trolleys, Mini Trucks, and Shared Village Loads and save bookings.
- **Crop Drying & Protection Guide:** Check crop-specific sun-drying times and safe moisture targets alongside live weather conditions and an interactive pest/moisture protection checklist.
- **Live Weather Alerts (Header Icon):** Tap the weather alert icon on the welcome header to view live temperature, humidity, wind speed, post-harvest rain/humidity warnings, and a 3-day forecast powered by the Open-Meteo Forecast & Geocoding APIs (with GPS and village lookup).
- **Personalized Farmer Profile Menu:**
  - **Details & UPI:** Edit personal/farm details, upload a custom profile photo, and store/copy your UPI Payment ID.
  - **Payment Ledger:** Record grain sales, filter Paid vs. Pending amounts, and mark buyer payouts as received.
  - **Online Transactions:** Review incoming payouts and outgoing UPI/bank payments in one place.
  - **Billing & Notes:** Keep track of pending bills and desired farm purchases/goals.
- **Cloud Database & Google Sign-In:** Backed by Firebase Firestore and Firebase Authentication so your profile, payment ledger, online transactions, notes, storage bookings, mandi rate locks, transport bookings, and protection checklist sync across devices (with local fallback before sign-in).
- **Voice Navigation:** Top-bar English Web Speech API assistant for hands-free navigation to Storage, Mandi prices, Nearest Dealer map, Transport, Drying, Payments, or Profile.

---

## Environment Variables

Copy `.env.example` and configure the required keys for local development:

- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps Platform API key with **Maps JavaScript API**, **Places API (New)**, and **Routes API** enabled (restrict by HTTP referrer and API before production deployment).
- Firebase configuration is loaded from `firebase-applet-config.json`.

---

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite development server
npm run build    # Build production bundle
npm run lint     # Run TypeScript type checks
```
