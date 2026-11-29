// backend/routes/export.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET trip logs for PDF & Excel export
router.get('/trip-logs', (req, res) => {
  const trips = db.get('trips');
  const buses = db.get('buses');
  const routes = db.get('routes');

  const exportData = trips.map(t => {
    const bus = buses.find(b => b.id === t.busId);
    const route = routes.find(r => r.id === t.routeId);
    const booked = t.bookedSeats ? t.bookedSeats.length : 0;
    const total = t.totalSeats || 32;

    return {
      "Trip Code": t.tripCode,
      "Trip Date": t.tripDate,
      "Route Name": t.routeName,
      "Bus Number": t.busNumber,
      "Driver Name": t.driverName,
      "Departure Time": t.departureTime,
      "Arrival Time": t.arrivalTime,
      "Status": t.status,
      "Booked Seats": booked,
      "Total Seats": total,
      "Occupancy Rate": `${Math.round((booked / total) * 100)}%`,
      "Crowd Level": t.crowdLevel
    };
  });

  res.json({ success: true, count: exportData.length, data: exportData });
});

// GET passenger manifests for export
router.get('/passenger-manifest', (req, res) => {
  const bookings = db.get('bookings');
  const exportData = bookings.map(b => ({
    "Booking Code": b.bookingCode,
    "Passenger Name": b.userName,
    "Role": b.userRole,
    "Email": b.userEmail,
    "Bus Number": b.busNumber,
    "Route": b.routeName,
    "Seat Number": b.seatNumber,
    "Boarding Stop": b.boardingStop,
    "Drop-off Stop": b.dropoffStop,
    "Booking Date": b.bookingDate,
    "Status": b.status
  }));

  res.json({ success: true, count: exportData.length, data: exportData });
});

// GET fleet summary
router.get('/fleet-summary', (req, res) => {
  const buses = db.get('buses');
  const drivers = db.get('drivers');
  const helpers = db.get('helpers');

  const exportData = buses.map(b => {
    const driver = drivers.find(d => d.id === b.assignedDriverId);
    const helper = helpers.find(h => h.id === b.assignedHelperId);
    return {
      "Bus Number": b.number,
      "Bus Name": b.name,
      "Model": b.model,
      "Total Seats": b.totalSeats,
      "Assigned Driver": driver ? driver.name : 'Unassigned',
      "Assigned Helper": helper ? helper.name : 'Unassigned',
      "Status": b.status,
      "Current Crowd": b.currentCrowdStatus,
      "Next Stop": b.nextStop
    };
  });

  res.json({ success: true, count: exportData.length, data: exportData });
});

module.exports = router;
