// backend/routes/trips.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Helper to compute crowd level based on occupancy percentage
function calculateCrowdLevel(bookedCount, totalSeats = 32) {
  const percentage = (bookedCount / totalSeats) * 100;
  if (percentage < 50) return 'Low';       // Green
  if (percentage <= 85) return 'Moderate'; // Yellow
  return 'High';                           // Red
}

// GET all trips (with optional filters)
router.get('/', (req, res) => {
  const { routeId, date, status } = req.query;
  let trips = db.get('trips');

  if (routeId) {
    trips = trips.filter(t => t.routeId === routeId);
  }
  if (date) {
    trips = trips.filter(t => t.tripDate === date);
  }
  if (status) {
    trips = trips.filter(t => t.status.toLowerCase() === status.toLowerCase());
  }

  // Update dynamic crowd level
  trips = trips.map(t => {
    const booked = t.bookedSeats ? t.bookedSeats.length : 0;
    return {
      ...t,
      bookedCount: booked,
      occupancyPercentage: Math.round((booked / (t.totalSeats || 32)) * 100),
      crowdLevel: calculateCrowdLevel(booked, t.totalSeats || 32)
    };
  });

  res.json({ success: true, count: trips.length, trips });
});

// GET single trip by ID with detailed seat breakdown
router.get('/:id', (req, res) => {
  const trip = db.findById('trips', req.params.id);
  if (!trip) {
    return res.status(404).json({ success: false, message: 'Trip not found.' });
  }

  const booked = trip.bookedSeats || [];
  const total = trip.totalSeats || 32;

  // Find assigned bus and route coordinates
  const bus = db.findById('buses', trip.busId);
  const route = db.findById('routes', trip.routeId);

  res.json({
    success: true,
    trip: {
      ...trip,
      bookedCount: booked.length,
      availableSeats: total - booked.length,
      occupancyPercentage: Math.round((booked.length / total) * 100),
      crowdLevel: calculateCrowdLevel(booked.length, total),
      busDetails: bus,
      routeDetails: route
    }
  });
});

// POST Create new trip
router.post('/', (req, res) => {
  const { busId, routeId, driverId, departureTime, arrivalTime, tripDate, notes } = req.body;

  if (!busId || !routeId || !departureTime || !tripDate) {
    return res.status(400).json({ success: false, message: 'Bus, Route, Departure Time, and Trip Date are required.' });
  }

  const bus = db.findById('buses', busId);
  const route = db.findById('routes', routeId);
  const driver = driverId ? db.findById('drivers', driverId) : null;

  const newTrip = {
    id: `trip_${Date.now()}`,
    tripCode: `TRIP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    busId,
    busNumber: bus ? bus.number : 'Bus Unassigned',
    routeId,
    routeName: route ? route.name : 'Route Unassigned',
    driverId: driverId || 'drv_unassigned',
    driverName: driver ? driver.name : 'Driver Unassigned',
    departureTime,
    arrivalTime: arrivalTime || 'Pending',
    tripDate,
    status: 'Scheduled',
    totalSeats: bus ? bus.totalSeats : 32,
    bookedSeats: [],
    crowdLevel: 'Low',
    notes: notes || 'Daily Academic Route'
  };

  db.insert('trips', newTrip);
  res.status(201).json({ success: true, message: 'Trip scheduled successfully.', trip: newTrip });
});

// PUT Update trip
router.put('/:id', (req, res) => {
  const trip = db.findById('trips', req.params.id);
  if (!trip) {
    return res.status(404).json({ success: false, message: 'Trip not found.' });
  }

  const updates = req.body;
  if (updates.bookedSeats) {
    updates.crowdLevel = calculateCrowdLevel(updates.bookedSeats.length, trip.totalSeats || 32);
  }

  const updated = db.update('trips', req.params.id, updates);
  res.json({ success: true, message: 'Trip updated.', trip: updated });
});

// DELETE trip
router.delete('/:id', (req, res) => {
  const deleted = db.delete('trips', req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Trip not found.' });
  }
  res.json({ success: true, message: 'Trip removed from schedule.' });
});

module.exports = router;
