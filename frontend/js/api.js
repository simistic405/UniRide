// frontend/js/api.js
// UniRide Centralized REST API Client

const BASE_URL = window.location.origin.includes('localhost') || window.location.origin.includes('127.0.0.1')
  ? `${window.location.origin}/api`
  : '/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('uniride_token') || '';
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('uniride_token', token);
  }

  getHeaders(extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const opts = {
      ...options,
      headers: this.getHeaders(options.headers)
    };
    try {
      const res = await fetch(url, opts);
      const data = await res.json();
      return data;
    } catch (err) {
      console.warn(`[API] Error on ${endpoint}:`, err);
      return { success: false, message: err.message };
    }
  }

  // Auth & RBAC
  getUsers() { return this.request('/auth/users'); }
  login(email, role) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, role }) }); }
  register(userData) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }); }

  // Trips
  getTrips(params = '') { return this.request(`/trips${params ? '?' + params : ''}`); }
  getTrip(id) { return this.request(`/trips/${id}`); }
  createTrip(trip) { return this.request('/trips', { method: 'POST', body: JSON.stringify(trip) }); }
  updateTrip(id, trip) { return this.request(`/trips/${id}`, { method: 'PUT', body: JSON.stringify(trip) }); }
  deleteTrip(id) { return this.request(`/trips/${id}`, { method: 'DELETE' }); }

  // Bookings
  getBookings(params = '') { return this.request(`/bookings${params ? '?' + params : ''}`); }
  createBooking(booking) { return this.request('/bookings', { method: 'POST', body: JSON.stringify(booking) }); }
  cancelBooking(id) { return this.request(`/bookings/${id}/cancel`, { method: 'POST' }); }

  // Routes & Stops
  getRoutes() { return this.request('/routes'); }
  getRoute(id) { return this.request(`/routes/${id}`); }
  createRoute(route) { return this.request('/routes', { method: 'POST', body: JSON.stringify(route) }); }
  addStop(routeId, stop) { return this.request(`/routes/${routeId}/stops`, { method: 'POST', body: JSON.stringify(stop) }); }

  // Drivers & Crew
  getDrivers() { return this.request('/drivers'); }
  createDriver(driver) { return this.request('/drivers/drivers', { method: 'POST', body: JSON.stringify(driver) }); }
  assignCrew(data) { return this.request('/drivers/assign', { method: 'PUT', body: JSON.stringify(data) }); }
  tripAction(data) { return this.request('/drivers/trip-action', { method: 'POST', body: JSON.stringify(data) }); }

  // Live GPS Tracking
  getLiveBuses() { return this.request('/tracking/buses'); }
  updateBusGps(data) { return this.request('/tracking/update', { method: 'POST', body: JSON.stringify(data) }); }
  getOsrmRoute(coords) { return this.request(`/tracking/osrm-route?coordinates=${encodeURIComponent(coords)}`); }

  // Lost & Found
  getLostFound(params = '') { return this.request(`/lostfound${params ? '?' + params : ''}`); }
  createLostFound(item) { return this.request('/lostfound', { method: 'POST', body: JSON.stringify(item) }); }
  claimItem(id, notes) { return this.request(`/lostfound/${id}/claim`, { method: 'PUT', body: JSON.stringify(notes) }); }

  // SOS Emergency
  getSosAlerts(status = '') { return this.request(`/sos${status ? '?status=' + status : ''}`); }
  broadcastSos(data) { return this.request('/sos/broadcast', { method: 'POST', body: JSON.stringify(data) }); }
  resolveSos(id, data) { return this.request(`/sos/${id}/resolve`, { method: 'PUT', body: JSON.stringify(data) }); }

  // Notifications
  getNotifications(params = '') { return this.request(`/notifications${params ? '?' + params : ''}`); }
  broadcastNotification(data) { return this.request('/notifications/broadcast', { method: 'POST', body: JSON.stringify(data) }); }
  markNotificationRead(id) { return this.request(`/notifications/${id}/read`, { method: 'PUT' }); }
  markAllNotificationsRead() { return this.request('/notifications/read-all', { method: 'PUT' }); }

  // Analytics & Subscriptions
  getAnalyticsOverview() { return this.request('/analytics/overview'); }
  getSubscriptions(userId) { return this.request(`/analytics/subscriptions/${userId}`); }
  toggleSubscription(userId, routeId) { return this.request('/analytics/subscribe', { method: 'POST', body: JSON.stringify({ userId, routeId }) }); }

  // Exports
  getTripLogsExport() { return this.request('/export/trip-logs'); }
  getPassengerManifestExport() { return this.request('/export/passenger-manifest'); }
  getFleetSummaryExport() { return this.request('/export/fleet-summary'); }
}

export const api = new ApiService();
