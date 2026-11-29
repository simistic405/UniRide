// backend/config/db.js
// UniRide Central In-Memory & Persistent Data Store
// Supports both zero-config local persistence and Firebase sync

const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'db-store.json');

// Initial seed data with authentic university routes and coordinates
const initialData = {
  users: [
    {
      id: "usr_admin_1",
      name: "Tariqul Islam",
      email: "admin@uniride.edu",
      role: "Super Admin",
      department: "Central Administration",
      idNumber: "ADM-9001",
      phone: "+880 1711-000001"
    },
    {
      id: "usr_officer_1",
      name: "Nazmul Hassan",
      email: "officer@uniride.edu",
      role: "Transport Officer",
      department: "Transport Operations Wing",
      idNumber: "TO-402",
      phone: "+880 1819-223344"
    },
    {
      id: "usr_driver_1",
      name: "Rafiqul Islam",
      email: "driver.rafiq@uniride.edu",
      role: "Driver",
      department: "Transport Fleet",
      idNumber: "DRV-108",
      phone: "+880 1912-345678",
      licenseNumber: "DL-DH-89210",
      assignedBusId: "bus_101",
      assignedRouteId: "route_1"
    },
    {
      id: "usr_faculty_1",
      name: "Dr. Farhana Rahman",
      email: "farhana.cse@uniride.edu",
      role: "Faculty",
      department: "Computer Science & Engineering",
      idNumber: "FAC-3012",
      phone: "+880 1712-987654"
    },
    {
      id: "usr_student_1",
      name: "Tanvir Ahmed",
      email: "student@uniride.edu",
      role: "Student",
      department: "Electrical & Electronic Engineering",
      idNumber: "STU-2022-8812",
      phone: "+880 1515-667788"
    }
  ],
  routes: [
    {
      id: "route_1",
      name: "Route 1: Campus Main - Mirpur 10",
      code: "R1-MIRPUR",
      description: "Direct express via Farmgate, Agargaon, and Kazipara",
      distanceKm: 14.8,
      estimatedMinutes: 45,
      activeBusesCount: 2,
      stops: [
        { id: "s1_1", name: "University Main Gate (Terminal)", lat: 23.7298, lng: 90.3982, sequence: 1, etaOffsetMin: 0 },
        { id: "s1_2", name: "Shahbagh Intersection", lat: 23.7385, lng: 90.3957, sequence: 2, etaOffsetMin: 8 },
        { id: "s1_3", name: "Farmgate Bus Terminal", lat: 23.7570, lng: 90.3892, sequence: 3, etaOffsetMin: 18 },
        { id: "s1_4", name: "Agargaon Metro Station", lat: 23.7785, lng: 90.3795, sequence: 4, etaOffsetMin: 28 },
        { id: "s1_5", name: "Shewrapara Footover Bridge", lat: 23.7925, lng: 90.3725, sequence: 5, etaOffsetMin: 36 },
        { id: "s1_6", name: "Mirpur 10 Circle (Terminal)", lat: 23.8070, lng: 90.3686, sequence: 6, etaOffsetMin: 45 }
      ]
    },
    {
      id: "route_2",
      name: "Route 2: Campus Main - Uttara Sector 7",
      code: "R2-UTTARA",
      description: "North Express via Mohakhali, Banani, and Airport Road",
      distanceKm: 22.4,
      estimatedMinutes: 60,
      activeBusesCount: 1,
      stops: [
        { id: "s2_1", name: "University Main Gate (Terminal)", lat: 23.7298, lng: 90.3982, sequence: 1, etaOffsetMin: 0 },
        { id: "s2_2", name: "Kakrail Mosque Point", lat: 23.7420, lng: 90.4075, sequence: 2, etaOffsetMin: 10 },
        { id: "s2_3", name: "Mohakhali Flyover", lat: 23.7778, lng: 90.4038, sequence: 3, etaOffsetMin: 24 },
        { id: "s2_4", name: "Banani 11 Gate", lat: 23.7937, lng: 90.4045, sequence: 4, etaOffsetMin: 34 },
        { id: "s2_5", name: "Hazrat Shahjalal Airport", lat: 23.8512, lng: 90.4072, sequence: 5, etaOffsetMin: 48 },
        { id: "s2_6", name: "Uttara Sector 7 Rabindra Sarani", lat: 23.8682, lng: 90.3989, sequence: 6, etaOffsetMin: 60 }
      ]
    },
    {
      id: "route_3",
      name: "Route 3: Campus Main - Dhanmondi 27",
      code: "R3-DHANMONDI",
      description: "South-West Shuttle via Katabon, Science Lab, and Kalabagan",
      distanceKm: 8.5,
      estimatedMinutes: 30,
      activeBusesCount: 1,
      stops: [
        { id: "s3_1", name: "University Main Gate (Terminal)", lat: 23.7298, lng: 90.3982, sequence: 1, etaOffsetMin: 0 },
        { id: "s3_2", name: "Katabon Intersection", lat: 23.7380, lng: 90.3880, sequence: 2, etaOffsetMin: 7 },
        { id: "s3_3", name: "Science Lab Pedestrian Bridge", lat: 23.7395, lng: 90.3815, sequence: 3, etaOffsetMin: 14 },
        { id: "s3_4", name: "Kalabagan 1st Lane", lat: 23.7485, lng: 90.3790, sequence: 4, etaOffsetMin: 22 },
        { id: "s3_5", name: "Dhanmondi 27 Old (Midas Center)", lat: 23.7545, lng: 90.3735, sequence: 5, etaOffsetMin: 30 }
      ]
    }
  ],
  buses: [
    {
      id: "bus_101",
      number: "Dhaka Metro-Ba 11-4091",
      name: "Campus Red Express 01",
      totalSeats: 32,
      model: "Hino AK1J Air Suspension",
      status: "Active",
      currentCrowdStatus: "Moderate", // Low, Moderate, High
      currentPassengerCount: 22,
      assignedDriverId: "drv_1",
      assignedHelperId: "hlp_1",
      currentRouteId: "route_1",
      lat: 23.7570,
      lng: 90.3892,
      speedKmh: 34,
      heading: 320,
      nextStop: "Agargaon Metro Station"
    },
    {
      id: "bus_102",
      number: "Dhaka Metro-Ba 11-4092",
      name: "Campus Blue Shuttle 02",
      totalSeats: 32,
      model: "Isuzu Front-Engine Bus",
      status: "Active",
      currentCrowdStatus: "Low",
      currentPassengerCount: 11,
      assignedDriverId: "drv_2",
      assignedHelperId: "hlp_2",
      currentRouteId: "route_2",
      lat: 23.7778,
      lng: 90.4038,
      speedKmh: 42,
      heading: 15,
      nextStop: "Banani 11 Gate"
    },
    {
      id: "bus_103",
      number: "Dhaka Metro-Ba 11-4093",
      name: "Campus Green Shuttle 03",
      totalSeats: 32,
      model: "Ashok Leyland Falcon",
      status: "Active",
      currentCrowdStatus: "High",
      currentPassengerCount: 29,
      assignedDriverId: "drv_3",
      assignedHelperId: "hlp_3",
      currentRouteId: "route_3",
      lat: 23.7395,
      lng: 90.3815,
      speedKmh: 18,
      heading: 265,
      nextStop: "Kalabagan 1st Lane"
    }
  ],
  drivers: [
    {
      id: "drv_1",
      name: "Rafiqul Islam",
      phone: "+880 1912-345678",
      license: "DL-DH-89210",
      experienceYears: 12,
      assignedBusId: "bus_101",
      status: "On Trip"
    },
    {
      id: "drv_2",
      name: "Abdur Rashid",
      phone: "+880 1815-554433",
      license: "DL-DH-65432",
      experienceYears: 8,
      assignedBusId: "bus_102",
      status: "On Trip"
    },
    {
      id: "drv_3",
      name: "Kabir Hossain",
      phone: "+880 1718-998877",
      license: "DL-DH-44332",
      experienceYears: 15,
      assignedBusId: "bus_103",
      status: "On Trip"
    }
  ],
  helpers: [
    { id: "hlp_1", name: "Dulal Mia", phone: "+880 1611-112233", assignedBusId: "bus_101" },
    { id: "hlp_2", name: "Suman Barua", phone: "+880 1611-445566", assignedBusId: "bus_102" },
    { id: "hlp_3", name: "Biplob Sen", phone: "+880 1611-778899", assignedBusId: "bus_103" }
  ],
  trips: [
    {
      id: "trip_1001",
      tripCode: "TRIP-2026-101",
      busId: "bus_101",
      busNumber: "Dhaka Metro-Ba 11-4091",
      routeId: "route_1",
      routeName: "Route 1: Campus Main - Mirpur 10",
      driverId: "drv_1",
      driverName: "Rafiqul Islam",
      departureTime: "08:15 AM",
      arrivalTime: "09:00 AM",
      tripDate: "2026-11-30",
      status: "In Progress", // Scheduled, In Progress, Completed, Delayed, Cancelled
      totalSeats: 32,
      bookedSeats: ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2", "E1", "E2", "F1", "F2", "G1", "G2", "H1", "H2", "I1", "I2", "J1", "J2", "K1", "K2"],
      crowdLevel: "Moderate", // Green <50%, Yellow 50%-85%, Red >85%
      notes: "Morning Rush Hour Express"
    },
    {
      id: "trip_1002",
      tripCode: "TRIP-2026-102",
      busId: "bus_102",
      busNumber: "Dhaka Metro-Ba 11-4092",
      routeId: "route_2",
      routeName: "Route 2: Campus Main - Uttara Sector 7",
      driverId: "drv_2",
      driverName: "Abdur Rashid",
      departureTime: "08:30 AM",
      arrivalTime: "09:30 AM",
      tripDate: "2026-11-30",
      status: "In Progress",
      totalSeats: 32,
      bookedSeats: ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "H1", "I1", "J1", "K1"],
      crowdLevel: "Low",
      notes: "Standard Morning Trip"
    },
    {
      id: "trip_1003",
      tripCode: "TRIP-2026-103",
      busId: "bus_103",
      busNumber: "Dhaka Metro-Ba 11-4093",
      routeId: "route_3",
      routeName: "Route 3: Campus Main - Dhanmondi 27",
      driverId: "drv_3",
      driverName: "Kabir Hossain",
      departureTime: "08:45 AM",
      arrivalTime: "09:15 AM",
      tripDate: "2026-11-30",
      status: "In Progress",
      totalSeats: 32,
      bookedSeats: ["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4", "D1", "D2", "D3", "D4", "E1", "E2", "E3", "E4", "F1", "F2", "F3", "F4", "G1", "G2", "G3", "G4", "H1"],
      crowdLevel: "High",
      notes: "High demand humanities & science faculty corridor"
    },
    {
      id: "trip_1004",
      tripCode: "TRIP-2026-104",
      busId: "bus_101",
      busNumber: "Dhaka Metro-Ba 11-4091",
      routeId: "route_1",
      routeName: "Route 1: Campus Main - Mirpur 10",
      driverId: "drv_1",
      driverName: "Rafiqul Islam",
      departureTime: "01:30 PM",
      arrivalTime: "02:15 PM",
      tripDate: "2026-11-30",
      status: "Scheduled",
      totalSeats: 32,
      bookedSeats: ["A1", "A2", "B1"],
      crowdLevel: "Low",
      notes: "Afternoon Return Trip"
    }
  ],
  bookings: [
    {
      id: "bkg_201",
      bookingCode: "UNR-BKG-9812",
      tripId: "trip_1001",
      userId: "usr_student_1",
      userName: "Tanvir Ahmed",
      userEmail: "student@uniride.edu",
      userRole: "Student",
      busNumber: "Dhaka Metro-Ba 11-4091",
      routeName: "Route 1: Campus Main - Mirpur 10",
      seatNumber: "B1",
      boardingStop: "Shahbagh Intersection",
      dropoffStop: "Mirpur 10 Circle",
      bookingDate: "2026-11-29T18:30:00Z",
      status: "Confirmed",
      qrCode: "UNR-2026-T1001-B1-STU"
    },
    {
      id: "bkg_202",
      bookingCode: "UNR-BKG-9813",
      tripId: "trip_1001",
      userId: "usr_faculty_1",
      userName: "Dr. Farhana Rahman",
      userEmail: "farhana.cse@uniride.edu",
      userRole: "Faculty",
      busNumber: "Dhaka Metro-Ba 11-4091",
      routeName: "Route 1: Campus Main - Mirpur 10",
      seatNumber: "A1",
      boardingStop: "University Main Gate",
      dropoffStop: "Agargaon Metro Station",
      bookingDate: "2026-11-29T19:00:00Z",
      status: "Confirmed",
      qrCode: "UNR-2026-T1001-A1-FAC"
    }
  ],
  lostFound: [
    {
      id: "lf_301",
      title: "Scientific Calculator Casio fx-991EX",
      type: "Lost",
      category: "Electronics",
      busNumber: "Dhaka Metro-Ba 11-4091",
      tripDate: "2026-11-29",
      seatLocation: "Near seat C2 or overhead rack",
      description: "Black casing with a university CSE department sticker on the back cover.",
      photoUrl: "https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=400&q=80",
      reportedByName: "Tanvir Ahmed",
      reportedByPhone: "+880 1515-667788",
      reportedByEmail: "student@uniride.edu",
      status: "Lost", // Lost, Found, Claimed
      createdAt: "2026-11-29T14:20:00Z"
    },
    {
      id: "lf_302",
      title: "Navy Blue University ID Card & Lanyard",
      type: "Found",
      category: "Document",
      busNumber: "Dhaka Metro-Ba 11-4092",
      tripDate: "2026-11-29",
      seatLocation: "Seat B2 footrest",
      description: "Student ID belonging to Economics Dept. Handed over to Driver Abdur Rashid.",
      photoUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=400&q=80",
      reportedByName: "Abdur Rashid (Driver)",
      reportedByPhone: "+880 1815-554433",
      reportedByEmail: "driver.rashid@uniride.edu",
      status: "Found",
      createdAt: "2026-11-29T16:45:00Z"
    },
    {
      id: "lf_303",
      title: "Stainless Steel Thermal Water Bottle (Milton)",
      type: "Found",
      category: "Personal Item",
      busNumber: "Dhaka Metro-Ba 11-4093",
      tripDate: "2026-11-28",
      seatLocation: "Window seat E1",
      description: "Silver 750ml bottle with a few minor dents.",
      photoUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=400&q=80",
      reportedByName: "Biplob Sen (Helper)",
      reportedByPhone: "+880 1611-778899",
      reportedByEmail: "biplob@uniride.edu",
      status: "Claimed",
      createdAt: "2026-11-28T11:10:00Z"
    }
  ],
  sosAlerts: [
    {
      id: "sos_501",
      alertCode: "SOS-2026-EMERGENCY-01",
      busNumber: "Dhaka Metro-Ba 11-4093",
      routeId: "route_3",
      senderName: "Kabir Hossain (Driver)",
      senderRole: "Driver",
      senderPhone: "+880 1718-998877",
      lat: 23.7395,
      lng: 90.3815,
      nearestLandmark: "Science Lab Pedestrian Bridge",
      emergencyType: "Medical Emergency",
      message: "Student feeling dizzy and experiencing breathing difficulty. Requesting rapid medical team at Science Lab.",
      severity: "CRITICAL",
      status: "ACTIVE", // ACTIVE, RESOLVED
      timestamp: "2026-11-29T21:10:00Z"
    }
  ],
  notifications: [
    {
      id: "notif_601",
      title: "Route 1 Slight Delay Alert",
      message: "Due to heavy metro corridor traffic near Farmgate, Bus 11-4091 is delayed by approx 12 minutes.",
      category: "Delay",
      targetRoute: "route_1",
      timestamp: "2026-11-29T22:00:00Z",
      read: false
    },
    {
      id: "notif_602",
      title: "Winter Semester Extended Schedule",
      message: "Additional evening return shuttle trips have been scheduled starting 5:30 PM on all main routes.",
      category: "General",
      targetRoute: "all",
      timestamp: "2026-11-29T20:30:00Z",
      read: false
    }
  ],
  routeSubscriptions: [
    { userId: "usr_student_1", routeId: "route_1", subscribedAt: "2026-11-20" },
    { userId: "usr_faculty_1", routeId: "route_2", subscribedAt: "2026-11-22" }
  ]
};

class DataStore {
  constructor() {
    this.data = this.loadData();
  }

  loadData() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn("Could not read db-store.json, initializing default seed.", e.message);
    }
    this.saveData(initialData);
    return JSON.parse(JSON.stringify(initialData));
  }

  saveData(dataToSave) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave || this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error("Failed to write db-store.json", e.message);
    }
  }

  get(collection) {
    return this.data[collection] || [];
  }

  set(collection, items) {
    this.data[collection] = items;
    this.saveData();
  }

  findById(collection, id) {
    const list = this.get(collection);
    return list.find(item => item.id === id);
  }

  insert(collection, item) {
    if (!this.data[collection]) {
      this.data[collection] = [];
    }
    this.data[collection].unshift(item);
    this.saveData();
    return item;
  }

  update(collection, id, updates) {
    const list = this.get(collection);
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      this.data[collection][index] = { ...this.data[collection][index], ...updates };
      this.saveData();
      return this.data[collection][index];
    }
    return null;
  }

  delete(collection, id) {
    const list = this.get(collection);
    const initialLen = list.length;
    this.data[collection] = list.filter(item => item.id !== id);
    if (this.data[collection].length !== initialLen) {
      this.saveData();
      return true;
    }
    return false;
  }
}

const db = new DataStore();
module.exports = db;
