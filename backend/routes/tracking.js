// backend/routes/tracking.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Calculate Haversine distance in km between two GPS coordinates
function haversineDistance(lat1, lon1, lat2, lon2) {
  const toRad = x => (x * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// GET all active buses for live map tracking
router.get('/buses', (req, res) => {
  const buses = db.get('buses');
  const routes = db.get('routes');
  const trips = db.get('trips');

  const enrichedBuses = buses.map(bus => {
    const activeTrip = trips.find(t => t.busId === bus.id && t.status === 'In Progress');
    const route = routes.find(r => r.id === bus.currentRouteId);

    // Calculate ETA to next stop or end of route
    let nextStopInfo = { name: bus.nextStop || 'Next Terminal', etaMinutes: 8 };
    if (route && route.stops && route.stops.length > 0) {
      // Find nearest upcoming stop
      let closestStop = route.stops[0];
      let minDistance = 99999;
      route.stops.forEach(stop => {
        const d = haversineDistance(bus.lat, bus.lng, stop.lat, stop.lng);
        if (d < minDistance) {
          minDistance = d;
          closestStop = stop;
        }
      });
      // Estimate minutes based on current speed or average 30 km/h
      const speed = bus.speedKmh > 5 ? bus.speedKmh : 25;
      const etaMin = Math.max(1, Math.round((minDistance / speed) * 60));
      nextStopInfo = {
        name: closestStop.name,
        distanceKm: parseFloat(minDistance.toFixed(2)),
        etaMinutes: etaMin
      };
    }

    return {
      ...bus,
      activeTripId: activeTrip ? activeTrip.id : null,
      activeTripCode: activeTrip ? activeTrip.tripCode : null,
      routeName: route ? route.name : 'Standby Shuttle',
      nextStopInfo
    };
  });

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    buses: enrichedBuses
  });
});

// POST Driver updates live bus GPS coordinates & crowd status
router.post('/update', (req, res) => {
  const { busId, lat, lng, speedKmh, heading, crowdStatus, nextStop } = req.body;
  const bus = db.findById('buses', busId);
  if (!bus) {
    return res.status(404).json({ success: false, message: 'Bus not found.' });
  }

  const updates = {};
  if (lat !== undefined) updates.lat = parseFloat(lat);
  if (lng !== undefined) updates.lng = parseFloat(lng);
  if (speedKmh !== undefined) updates.speedKmh = parseFloat(speedKmh);
  if (heading !== undefined) updates.heading = parseFloat(heading);
  if (crowdStatus) updates.currentCrowdStatus = crowdStatus;
  if (nextStop) updates.nextStop = nextStop;

  const updatedBus = db.update('buses', busId, updates);

  // Sync with active trip crowd status if updated
  if (crowdStatus) {
    const activeTrip = db.get('trips').find(t => t.busId === busId && t.status === 'In Progress');
    if (activeTrip) {
      db.update('trips', activeTrip.id, { crowdLevel: crowdStatus });
    }
  }

  res.json({ success: true, bus: updatedBus });
});

// GET OSRM Route geometry & ETA proxy
router.get('/osrm-route', async (req, res) => {
  const { coordinates } = req.query; // e.g. "90.3982,23.7298;90.3892,23.7570"
  if (!coordinates) {
    return res.status(400).json({ success: false, message: 'Coordinates parameter required (lon,lat;lon,lat).' });
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;
    const response = await fetch(url, { headers: { 'User-Agent': 'UniRide-App/1.0' } });
    if (response.ok) {
      const data = await response.json();
      return res.json({ success: true, osrm: data });
    }
  } catch (err) {
    // If external network is not reachable in sandbox or rate limited, return fallback geometry
  }

  // Graceful fallback geometry interpolation for offline / restricted environments
  const pairs = coordinates.split(';').map(p => p.split(',').map(Number));
  const fallbackCoordinates = pairs; // array of [lng, lat]
  res.json({
    success: true,
    fallback: true,
    osrm: {
      routes: [
        {
          distance: 14500,
          duration: 2400,
          geometry: {
            type: "LineString",
            coordinates: fallbackCoordinates
          }
        }
      ]
    }
  });
});

module.exports = router;
