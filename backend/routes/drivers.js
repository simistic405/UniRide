// backend/routes/drivers.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all drivers and helpers
router.get('/', (req, res) => {
  const drivers = db.get('drivers');
  const helpers = db.get('helpers');
  res.json({ success: true, drivers, helpers });
});

// POST Create new driver
router.post('/drivers', (req, res) => {
  const { name, phone, license, experienceYears, assignedBusId } = req.body;
  if (!name || !phone || !license) {
    return res.status(400).json({ success: false, message: 'Name, phone, and license are required.' });
  }

  const newDriver = {
    id: `drv_${Date.now()}`,
    name,
    phone,
    license,
    experienceYears: parseInt(experienceYears) || 5,
    assignedBusId: assignedBusId || null,
    status: 'Available'
  };

  db.insert('drivers', newDriver);
  res.status(201).json({ success: true, message: 'Driver registered.', driver: newDriver });
});

// POST Create new helper
router.post('/helpers', (req, res) => {
  const { name, phone, assignedBusId } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ success: false, message: 'Name and phone are required.' });
  }

  const newHelper = {
    id: `hlp_${Date.now()}`,
    name,
    phone,
    assignedBusId: assignedBusId || null
  };

  db.insert('helpers', newHelper);
  res.status(201).json({ success: true, message: 'Helper registered.', helper: newHelper });
});

// PUT Assign driver/helper to bus
router.put('/assign', (req, res) => {
  const { busId, driverId, helperId } = req.body;
  const bus = db.findById('buses', busId);
  if (!bus) {
    return res.status(404).json({ success: false, message: 'Bus not found.' });
  }

  const updates = {};
  if (driverId) {
    updates.assignedDriverId = driverId;
    db.update('drivers', driverId, { assignedBusId: busId, status: 'Assigned' });
  }
  if (helperId) {
    updates.assignedHelperId = helperId;
    db.update('helpers', helperId, { assignedBusId: busId });
  }

  const updatedBus = db.update('buses', busId, updates);
  res.json({ success: true, message: 'Crew assigned to bus successfully.', bus: updatedBus });
});

// Driver actions for dedicated Driver View: Start Trip, End Trip, Set Delay, Crowd status
router.post('/trip-action', (req, res) => {
  const { tripId, action, crowdLevel, delayMinutes } = req.body;
  const trip = db.findById('trips', tripId);
  if (!trip) {
    return res.status(404).json({ success: false, message: 'Trip not found.' });
  }

  let tripUpdates = {};
  let notifMessage = '';

  if (action === 'start') {
    tripUpdates.status = 'In Progress';
    if (trip.busId) {
      db.update('buses', trip.busId, { status: 'On Trip' });
    }
    notifMessage = `Trip ${trip.tripCode} on ${trip.routeName} has started its journey.`;
  } else if (action === 'end') {
    tripUpdates.status = 'Completed';
    if (trip.busId) {
      db.update('buses', trip.busId, { status: 'Idle', currentPassengerCount: 0, currentCrowdStatus: 'Low' });
    }
    notifMessage = `Trip ${trip.tripCode} on ${trip.routeName} has reached the terminal safely.`;
  } else if (action === 'delay') {
    tripUpdates.status = 'Delayed';
    notifMessage = `Trip ${trip.tripCode} (${trip.routeName}) is delayed by approx ${delayMinutes || 15} minutes.`;
  }

  if (crowdLevel) {
    tripUpdates.crowdLevel = crowdLevel;
    if (trip.busId) {
      db.update('buses', trip.busId, { currentCrowdStatus: crowdLevel });
    }
  }

  const updatedTrip = db.update('trips', tripId, tripUpdates);

  // Auto-dispatch notification for students/faculty
  if (notifMessage) {
    db.insert('notifications', {
      id: `notif_${Date.now()}`,
      title: `Driver Update: ${trip.busNumber}`,
      message: notifMessage,
      category: action === 'delay' ? 'Delay' : 'Trip Update',
      targetRoute: trip.routeId,
      timestamp: new Date().toISOString(),
      read: false
    });
  }

  res.json({
    success: true,
    message: `Trip action '${action}' processed.`,
    trip: updatedTrip
  });
});

module.exports = router;
