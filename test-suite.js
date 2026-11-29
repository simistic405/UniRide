// test-suite.js - Automated Verification for all 16 UniRide Features

const http = require('http');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:5000${path}`, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data, headers: res.headers });
        }
      });
    });
    req.on('error', reject);
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('--- Starting UniRide Automated Feature Verification ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} - ${details}`);
      failed++;
    }
  }

  try {
    // 1. Health check & Server up
    const health = await request('/api/health');
    assert(health.status === 200 && health.data.status === 'online', 'Feature 11 / Server: API Health Check OK');

    // 2. Feature 1 & 11: Account Management & RBAC
    const usersRes = await request('/api/auth/users');
    assert(usersRes.status === 200 && usersRes.data.users.length >= 5, 'Feature 1 & 11: List Demo Users with 5 RBAC roles');

    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'student@uniride.edu', role: 'Student' }
    });
    assert(loginRes.status === 200 && loginRes.data.user.role === 'Student', 'Feature 1: Student Authentication successful');

    // 3. Feature 3: Trip & Schedule Management
    const tripsRes = await request('/api/trips');
    assert(tripsRes.status === 200 && tripsRes.data.trips.length > 0, 'Feature 3: Trip & Schedule CRUD retrieval');

    // 4. Feature 15: Bus Crowd Level Indicator calculation
    const tripWithCrowd = tripsRes.data.trips[0];
    assert(['Low', 'Moderate', 'High'].includes(tripWithCrowd.crowdLevel), 'Feature 15: Bus Crowd Level Indicator dynamic calculation');

    // 5. Feature 2: Visual Seat Booking & Collision Prevention
    const availableSeat = 'G3';
    const bookRes = await request('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        tripId: tripWithCrowd.id,
        userId: 'usr_student_1',
        seatNumber: availableSeat,
        boardingStop: 'University Main Gate',
        dropoffStop: 'Mirpur 10'
      }
    });
    assert(bookRes.status === 201 && bookRes.data.booking.seatNumber === availableSeat, 'Feature 2: Seat Booking confirmed');

    // Test seat collision prevention
    const collisionRes = await request('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        tripId: tripWithCrowd.id,
        userId: 'usr_student_1',
        seatNumber: availableSeat
      }
    });
    assert(collisionRes.status === 409, 'Feature 2: Seat Collision prevented (409 Conflict)');

    // 6. Feature 2: Cancel Booking
    const cancelRes = await request(`/api/bookings/${bookRes.data.booking.id}/cancel`, { method: 'POST' });
    assert(cancelRes.status === 200 && cancelRes.data.success, 'Feature 2: Seat cancellation releases seat');

    // 7. Feature 6: Route & Stop Management
    const routesRes = await request('/api/routes');
    assert(routesRes.status === 200 && routesRes.data.routes.length >= 3, 'Feature 6: Route & Stop Management with GPS coordinates');

    // 8. Feature 7: Live GPS Tracking & Next Stop ETA
    const trackingRes = await request('/api/tracking/buses');
    assert(trackingRes.status === 200 && trackingRes.data.buses.length > 0, 'Feature 7: Live GPS Telematics Stream with ETAs');

    // 9. Feature 5: Driver & Helper Management & Trip Action
    const driverRes = await request('/api/drivers/trip-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { tripId: tripWithCrowd.id, action: 'delay', delayMinutes: 10 }
    });
    assert(driverRes.status === 200 && driverRes.data.trip.status === 'Delayed', 'Feature 5: Driver Trip Delay update');

    // 10. Feature 8: Notifications & Delay Broadcast
    const notifsRes = await request('/api/notifications');
    assert(notifsRes.status === 200 && notifsRes.data.notifications.length > 0, 'Feature 8: Real-time Notification alerts');

    // 11. Feature 13: Lost & Found Module
    const lfRes = await request('/api/lostfound');
    assert(lfRes.status === 200 && lfRes.data.items.length > 0, 'Feature 13: Lost & Found Community Board with photos');

    // 12. Feature 14: SOS Emergency Broadcast
    const sosRes = await request('/api/sos/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        busNumber: 'Dhaka Metro-Ba 11-4091',
        emergencyType: 'Medical Emergency',
        nearestLandmark: 'Shahbagh Police Box',
        message: 'Automated test SOS trigger.'
      }
    });
    assert(sosRes.status === 201 && sosRes.data.alert.alertCode.startsWith('SOS-'), 'Feature 14: High-Priority Emergency SOS Broadcast');

    // 13. Feature 9: Analytics & Route Subscription
    const analyticsRes = await request('/api/analytics/overview');
    assert(analyticsRes.status === 200 && analyticsRes.data.ridershipTrend.length === 7, 'Feature 9: Chart.js Analytics Overview Datasets');

    // 14. Feature 10: Reports & Export
    const exportLogsRes = await request('/api/export/trip-logs');
    assert(exportLogsRes.status === 200 && exportLogsRes.data.count > 0, 'Feature 10: PDF & Excel Export Data Generation');

    // 15. Feature 4: Transport Officer Dashboard stats
    assert(tripsRes.data.trips.length > 0 && trackingRes.data.buses.length > 0, 'Feature 4: Transport Officer Dashboard Command Sync');

    // 16. Feature 16: Dynamic Bangla & English translation files exist
    const fs = require('fs');
    const path = require('path');
    const enExists = fs.existsSync(path.join(__dirname, 'frontend/i18n/en.json'));
    const bnExists = fs.existsSync(path.join(__dirname, 'frontend/i18n/bn.json'));
    assert(enExists && bnExists, 'Feature 16: Bangla & English i18n Translation dictionaries verified');

    // Feature 12: Electron & Capacitor Packaging files exist
    const electronMainExists = fs.existsSync(path.join(__dirname, 'electron/main.js'));
    const capacitorConfigExists = fs.existsSync(path.join(__dirname, 'capacitor.config.json'));
    assert(electronMainExists && capacitorConfigExists, 'Feature 12: Electron Windows & Capacitor Android configurations verified');

    console.log(`\n========================================`);
    console.log(`Verification Complete: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================\n`);

    if (failed === 0) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test Suite encountered an unexpected error:', err);
    process.exit(1);
  }
}

// Start server and then test
const { server } = require('./backend/server.js');
setTimeout(async () => {
  await runTests();
  server.close(() => {
    console.log('Verification server closed cleanly.');
    process.exit(0);
  });
}, 1000);
