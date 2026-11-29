// backend/server.js
// UniRide - University Transport Management System REST API Server

const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');

const db = require('./config/db');

// Import Route Handlers
const authRoutes = require('./routes/auth');
const tripsRoutes = require('./routes/trips');
const bookingsRoutes = require('./routes/bookings');
const routesRoutes = require('./routes/routes');
const driversRoutes = require('./routes/drivers');
const trackingRoutes = require('./routes/tracking');
const lostfoundRoutes = require('./routes/lostfound');
const sosRoutes = require('./routes/sos');
const notificationsRoutes = require('./routes/notifications');
const analyticsRoutes = require('./routes/analytics');
const exportRoutes = require('./routes/export');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Swagger OpenAPI documentation
const swaggerDocument = require('./swagger.json');
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: "UniRide API Documentation",
  customCss: ".swagger-ui .topbar { display: none } body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }"
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/routes', routesRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/lostfound', lostfoundRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/export', exportRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    appName: 'UniRide - University Transport Management System',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    swaggerDocs: '/api/docs'
  });
});

// Serve frontend static assets
const frontendPath = path.join(__dirname, '../frontend');
if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

// Background Live GPS Simulation Service
// Smoothly nudges active buses along their route paths for realistic real-time demonstration
setInterval(() => {
  try {
    const buses = db.get('buses');
    const routes = db.get('routes');
    if (!buses || buses.length === 0) return;

    buses.forEach(bus => {
      if (bus.status === 'Active' || bus.status === 'On Trip') {
        const route = routes.find(r => r.id === bus.currentRouteId);
        if (route && route.stops && route.stops.length > 1) {
          // Subtle GPS delta simulation (~20-40 meters step)
          const deltaLat = (Math.random() - 0.48) * 0.0006;
          const deltaLng = (Math.random() - 0.48) * 0.0006;
          bus.lat = parseFloat((bus.lat + deltaLat).toFixed(6));
          bus.lng = parseFloat((bus.lng + deltaLng).toFixed(6));
          bus.speedKmh = Math.floor(25 + Math.random() * 20);
        }
      }
    });

    db.set('buses', buses);
  } catch (err) {
    // Silent catch for simulation loop
  }
}, 4000);

// Start HTTP Server
const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`UniRide Server running at: http://localhost:${PORT}`);
  console.log(`Swagger OpenAPI Specs:     http://localhost:${PORT}/api/docs`);
  console.log(`Frontend Web Application:  http://localhost:${PORT}/`);
  console.log(`=======================================================`);
});

module.exports = { app, server };
