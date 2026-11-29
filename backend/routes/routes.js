// backend/routes/routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all routes with stops
router.get('/', (req, res) => {
  const routes = db.get('routes');
  res.json({ success: true, count: routes.length, routes });
});

// GET single route
router.get('/:id', (req, res) => {
  const route = db.findById('routes', req.params.id);
  if (!route) {
    return res.status(404).json({ success: false, message: 'Route not found.' });
  }
  res.json({ success: true, route });
});

// POST Create new route
router.post('/', (req, res) => {
  const { name, code, description, distanceKm, estimatedMinutes, stops } = req.body;
  if (!name || !code) {
    return res.status(400).json({ success: false, message: 'Route name and code are required.' });
  }

  const newRoute = {
    id: `route_${Date.now()}`,
    name,
    code,
    description: description || 'University Transit Corridor',
    distanceKm: parseFloat(distanceKm) || 12.0,
    estimatedMinutes: parseInt(estimatedMinutes) || 40,
    activeBusesCount: 0,
    stops: stops && Array.isArray(stops) ? stops : [
      { id: `stop_${Date.now()}_1`, name: 'Campus Main Gate', lat: 23.7298, lng: 90.3982, sequence: 1, etaOffsetMin: 0 },
      { id: `stop_${Date.now()}_2`, name: 'City Center Terminal', lat: 23.7570, lng: 90.3892, sequence: 2, etaOffsetMin: 25 }
    ]
  };

  db.insert('routes', newRoute);
  res.status(201).json({ success: true, message: 'Route created successfully.', route: newRoute });
});

// PUT Update route and stops
router.put('/:id', (req, res) => {
  const route = db.findById('routes', req.params.id);
  if (!route) {
    return res.status(404).json({ success: false, message: 'Route not found.' });
  }

  const updated = db.update('routes', req.params.id, req.body);
  res.json({ success: true, message: 'Route updated.', route: updated });
});

// DELETE route
router.delete('/:id', (req, res) => {
  const deleted = db.delete('routes', req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Route not found.' });
  }
  res.json({ success: true, message: 'Route removed.' });
});

// POST Add or update stop in route
router.post('/:id/stops', (req, res) => {
  const route = db.findById('routes', req.params.id);
  if (!route) {
    return res.status(404).json({ success: false, message: 'Route not found.' });
  }

  const { name, lat, lng, etaOffsetMin } = req.body;
  if (!name || lat === undefined || lng === undefined) {
    return res.status(400).json({ success: false, message: 'Stop name, lat, and lng are required.' });
  }

  const stops = route.stops || [];
  const newStop = {
    id: `stop_${Date.now()}`,
    name,
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    sequence: stops.length + 1,
    etaOffsetMin: parseInt(etaOffsetMin) || (stops.length * 8)
  };

  stops.push(newStop);
  db.update('routes', route.id, { stops });

  res.status(201).json({ success: true, message: 'Stop added to route.', stop: newStop, route });
});

module.exports = router;
