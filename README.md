# UniRide - University Transport Management System

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/uniride)
[![Platform](https://img.shields.io/badge/platform-Web%20%7C%20Windows%20(Electron)%20%7C%20Android%20(Capacitor)-green.svg)]()
[![License](https://img.shields.io/badge/license-MIT-purple.svg)]()

> A complete, production-ready, cross-platform University Transport Management System built with HTML5, CSS3, Vanilla ES6+ JavaScript, Node.js, Express.js REST API, Swagger/OpenAPI, Firebase, OpenStreetMap & Leaflet.js, OSRM, Chart.js, jsPDF, SheetJS, Electron.js, and Capacitor.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Layer"]
        Web["Responsive Web SPA (HTML5/ES6)"]
        Electron["Windows Desktop App (.exe)"]
        Capacitor["Android Mobile App (.apk)"]
    end

    subgraph CoreFrontend ["Modular Frontend (/frontend)"]
        i18n["Dynamic i18n Engine (English & বাংলা)"]
        LeafletMap["Leaflet.js + OSM Tiles + OSRM Polyline"]
        SeatLayout["Interactive 32-Seat Bus Layout"]
        CrowdBadge["Crowd Level Indicator (Green/Yellow/Red)"]
        AudioSynth["Web Audio Emergency Siren Synthesizer"]
        Charts["Chart.js Analytics Dashboards"]
        Exporters["jsPDF & SheetJS (xlsx) Exporters"]
    end

    subgraph BackendAPI ["Backend REST API (/backend)"]
        ExpressServer["Express.js Server (Port 5000)"]
        Swagger["Swagger/OpenAPI 3.0 Documentation"]
        LiveSim["Live GPS Telematics Simulator"]
        RBAC["Role-Based Access Control Middleware"]
    end

    subgraph CloudStorage ["Database & Cloud Services"]
        Firestore["Firebase Firestore (Structured Records)"]
        RTDB["Firebase Realtime Database (GPS & SOS)"]
        Storage["Firebase Storage (Lost & Found Photos)"]
        FCM["Firebase Cloud Messaging (FCM Push Alerts)"]
        CloudFunc["Firebase Cloud Functions (SOS & Delays)"]
    end

    ClientLayer --> CoreFrontend
    CoreFrontend --> ExpressServer
    ExpressServer --> Swagger
    ExpressServer --> LiveSim
    ExpressServer --> RBAC
    CoreFrontend <--> RTDB
    ExpressServer <--> Firestore
    ExpressServer <--> Storage
    ExpressServer --> CloudFunc
    CloudFunc --> FCM
```

---

## 🌟 16 Core Features Implemented

| # | Feature Name | Description | Key Technologies |
|---|--------------|-------------|------------------|
| **1** | **Account Management** | Registration, login, profile management for Students & Faculty with Firebase Auth integration & session tokens. | Firebase Auth, REST API |
| **2** | **Bus Booking** | Interactive visual 32-seat layout (Rows A-H, 2x2 with center aisle), live booking, collision prevention, digital pass with QR verification. | Vanilla JS Components, CSS Grid |
| **3** | **Trip & Schedule Management** | Full CRUD interface to schedule daily trips, assign buses, drivers, routes, departure/arrival times, and monitor status. | Express REST API, Modal Forms |
| **4** | **Transport Officer Dashboard** | Command center monitoring active buses, ongoing trips, bookings, crowd levels, and emergency ticker alert. | Live Telematics Stream, Stat Cards |
| **5** | **Driver & Helper Management** | Maintain Driver/Helper profiles, assign buses/routes, dedicated Driver View to start/end trips, report delays, and update crowd status. | Driver Console, REST API |
| **6** | **Route & Stop Management** | Organize transit corridors, create routes, and configure sequenced pickup/drop-off stops with GPS latitude/longitude. | REST API, GPS Offsets |
| **7** | **Live GPS Tracking** | Real-time bus movement on interactive Leaflet.js / OpenStreetMap, live vehicle rotation/pulse markers, and dynamic OSRM ETAs. | Leaflet.js, OSM, OSRM API |
| **8** | **Notifications** | Real-time alerts via FCM and in-app notifications for bus delays, route changes, or trip cancellations with unread counter. | In-App Drawer, FCM Payloads |
| **9** | **Analytics & Route Subscription** | Chart.js graphs for weekly ridership, bus seat occupancy rates, route popularity, rush hours, plus favorite route push subscriptions. | Chart.js, REST API |
| **10** | **Reports & Export** | One-click export of scheduled trip logs, passenger manifests, and fleet summaries into formatted PDF (`jsPDF`) and Excel (`SheetJS/xlsx`). | jsPDF, jspdf-autotable, SheetJS |
| **11** | **Security & RBAC** | Strict permissions for Student, Faculty, Driver/Helper, Transport Officer, and Super Admin with instant persona switcher for testing. | RBAC Engine, LocalStorage |
| **12** | **Installable Multi-Platform** | Ready-to-build Electron setup for Windows (`.exe`) and Capacitor configuration (`capacitor.config.json`) for Android (`.apk`). | Electron.js, Capacitor |
| **13** | **Lost & Found Module** | Community board to post lost or found belongings with photo uploads (Firebase Storage), tagged by Bus & Date, with filter & claim actions. | Photo Upload, Search Filter |
| **14** | **SOS / Emergency Alert** | Prominent SOS button triggering immediate high-priority emergency broadcast with live GPS, audible Web Audio siren, and strobe visual modal. | Web Audio API, Strobe Modal |
| **15** | **Bus Crowd Level Indicator** | Real-time visual color-coded crowd badge: Green (&lt;50%), Yellow (50%-85%), and Red (&gt;85%), synced with seat bookings and driver updates. | Dynamic Badge Engine |
| **16** | **Bangla / English Toggle** | Seamless navbar toggle switch powered by `en.json` and `bn.json` that dynamically translates the entire UI between English and বাংলা without page reload. | i18n JSON Localization Engine |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- `npm` (included with Node.js)

### 2. Install Dependencies
```bash
# Clone or navigate to the project directory
cd uniride

# Install production dependencies
npm install --production
```

### 3. Run the Full Application
```bash
# Start backend server & frontend static hosting
npm start
```
The server will start on:
- **Web Application:** `http://localhost:5000/`
- **Swagger OpenAPI Documentation:** `http://localhost:5000/api/docs`
- **API Health Check:** `http://localhost:5000/api/health`

---

## 🔑 Firebase Configuration Guide

UniRide works completely out-of-the-box with its built-in persistence engine, but is pre-wired to connect directly to your Firebase project:

### Client-Side Firebase Config:
Open [frontend/js/config/firebase-config.js](file:///C:/Users/ASUS/.gemini/antigravity/scratch/uniride/frontend/js/config/firebase-config.js) and replace the placeholders with your Firebase Web App credentials:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "uniride-app.firebaseapp.com",
  databaseURL: "https://uniride-app-default-rtdb.firebaseio.com",
  projectId: "uniride-app",
  storageBucket: "uniride-app.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

### Backend Firebase Admin Config:
Download your `serviceAccountKey.json` from **Firebase Console > Project Settings > Service Accounts** and place it in:
`backend/config/serviceAccountKey.json`.

---

## 💻 Cross-Platform Desktop & Mobile Packaging

### Windows Desktop App (Electron)
To run the Windows desktop application in development:
```bash
npm run electron:start
```
To package into a standalone Windows installer (`.exe`):
```bash
npm run electron:dist
```
The output executable will be generated in `dist-desktop/`.

### Android Mobile App (Capacitor)
1. Add Android platform to Capacitor:
```bash
npx cap add android
```
2. Sync the `/frontend` assets into Android:
```bash
npm run cap:sync
```
3. Open in Android Studio to build APK or run on emulator/physical device:
```bash
npm run cap:open:android
```

---

## 👥 Role-Based Access Control (RBAC) Matrix

UniRide features an **Instant Persona Switcher** in the top navigation bar. Click on the persona pill to instantly test any of the 5 roles:

| Role | Seat Booking | Faculty Row | Driver Controls | Schedule Trips | Route Manager | Resolve SOS | Reports Export |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Student** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Faculty** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Driver / Helper** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Transport Officer**| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Super Admin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 📄 REST API Endpoint Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user with role verification |
| `POST` | `/api/auth/register` | Register new student or faculty member |
| `GET` | `/api/trips` | Retrieve bus trips with dynamic crowd calculation |
| `POST` | `/api/trips` | Schedule new bus trip |
| `GET` | `/api/bookings` | View user bookings |
| `POST` | `/api/bookings` | Reserve a specific seat on a trip |
| `POST` | `/api/bookings/:id/cancel` | Cancel booking and release seat |
| `GET` | `/api/tracking/buses` | Real-time GPS bus positions, speed, next stop ETA |
| `POST` | `/api/tracking/update` | Driver GPS telemetry beacon ingest |
| `GET` | `/api/routes` | Transit routes with ordered GPS stops |
| `GET` | `/api/lostfound` | Community lost & found items with photo URLs |
| `POST` | `/api/lostfound` | Report lost or found item |
| `POST` | `/api/sos/broadcast` | Broadcast high-priority emergency SOS alert |
| `PUT` | `/api/sos/:id/resolve` | Resolve SOS alert with incident notes |
| `GET` | `/api/notifications` | In-app push notifications & delay alerts |
| `GET` | `/api/analytics/overview` | Aggregated datasets for Chart.js dashboards |
| `GET` | `/api/export/trip-logs` | Formatted trip logs for PDF & Excel export |

Interactive API testing and schema models are available at `/api/docs`.
