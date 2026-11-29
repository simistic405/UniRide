// backend/routes/sos.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all active or history SOS alerts
router.get('/', (req, res) => {
  const { status } = req.query;
  let alerts = db.get('sosAlerts');
  if (status) {
    alerts = alerts.filter(a => a.status.toLowerCase() === status.toLowerCase());
  }
  res.json({ success: true, count: alerts.length, alerts });
});

// POST Trigger high-priority emergency SOS alert
router.post('/broadcast', (req, res) => {
  const {
    busNumber,
    routeId,
    senderName,
    senderRole,
    senderPhone,
    lat,
    lng,
    nearestLandmark,
    emergencyType,
    message
  } = req.body;

  const alertCode = `SOS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newAlert = {
    id: `sos_${Date.now()}`,
    alertCode,
    busNumber: busNumber || 'Campus Transit Bus',
    routeId: routeId || 'route_general',
    senderName: senderName || 'Campus Commuter',
    senderRole: senderRole || 'Passenger',
    senderPhone: senderPhone || '+880 1700-000000',
    lat: lat !== undefined ? parseFloat(lat) : 23.7298,
    lng: lng !== undefined ? parseFloat(lng) : 90.3982,
    nearestLandmark: nearestLandmark || 'Near University Campus Perimeter',
    emergencyType: emergencyType || 'Critical Safety / Medical Incident',
    message: message || 'Urgent assistance requested via UniRide Emergency SOS broadcast button.',
    severity: 'CRITICAL',
    status: 'ACTIVE',
    timestamp: new Date().toISOString()
  };

  db.insert('sosAlerts', newAlert);

  // Auto-record high priority push notification
  db.insert('notifications', {
    id: `notif_${Date.now()}`,
    title: `🚨 EMERGENCY SOS: ${newAlert.busNumber}`,
    message: `${newAlert.emergencyType} reported near ${newAlert.nearestLandmark}. Transport command alerted.`,
    category: 'Emergency',
    targetRoute: routeId || 'all',
    timestamp: new Date().toISOString(),
    read: false
  });

  res.status(201).json({
    success: true,
    message: 'EMERGENCY SOS ALERT BROADCASTED. Command center and campus security notified with live GPS.',
    alert: newAlert
  });
});

// PUT Resolve SOS emergency alert
router.put('/:id/resolve', (req, res) => {
  const alert = db.findById('sosAlerts', req.params.id);
  if (!alert) {
    return res.status(404).json({ success: false, message: 'Alert not found.' });
  }

  const { resolvedBy, resolutionNotes } = req.body;
  const updated = db.update('sosAlerts', alert.id, {
    status: 'RESOLVED',
    resolvedAt: new Date().toISOString(),
    resolvedBy: resolvedBy || 'Transport Officer On Duty',
    resolutionNotes: resolutionNotes || 'Assistance dispatched and incident safely resolved.'
  });

  res.json({ success: true, message: 'SOS Alert marked as RESOLVED.', alert: updated });
});

module.exports = router;
