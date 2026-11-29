// frontend/js/views/dashboardView.js
import { api } from '../api.js';
import { createCrowdBadge } from '../components/crowdBadge.js';
import { sound } from '../audio.js';

class DashboardViewController {
  constructor() {
    this.statActiveBuses = document.getElementById('statActiveBuses');
    this.statOngoingTrips = document.getElementById('statOngoingTrips');
    this.statTotalBookings = document.getElementById('statTotalBookings');
    this.statActiveSos = document.getElementById('statActiveSos');
    this.tripsTableBody = document.getElementById('dashboardTripsTableBody');

    this.sosBanner = document.getElementById('dashboardSosBanner');
    this.sosTitle = document.getElementById('dashboardSosTitle');
    this.sosDetails = document.getElementById('dashboardSosDetails');
    this.btnViewSos = document.getElementById('btnDashboardViewSos');

    this.btnOpenAddTrip = document.getElementById('btnOpenAddTrip');
    this.btnOpenBroadcastAlert = document.getElementById('btnOpenBroadcastAlert');

    this.addTripModal = document.getElementById('addTripModal');
    this.broadcastModal = document.getElementById('broadcastAlertModal');

    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnOpenAddTrip && this.addTripModal) {
      this.btnOpenAddTrip.addEventListener('click', () => {
        this.populateTripModalDropdowns();
        this.addTripModal.classList.add('active');
      });
      document.getElementById('btnCloseTripModal').addEventListener('click', () => this.addTripModal.classList.remove('active'));
      document.getElementById('btnCancelTripModal').addEventListener('click', () => this.addTripModal.classList.remove('active'));
    }

    if (this.btnOpenBroadcastAlert && this.broadcastModal) {
      this.btnOpenBroadcastAlert.addEventListener('click', () => {
        this.populateBroadcastRoutes();
        this.broadcastModal.classList.add('active');
      });
      document.getElementById('btnCloseBroadcastModal').addEventListener('click', () => this.broadcastModal.classList.remove('active'));
      document.getElementById('btnCancelBroadcastModal').addEventListener('click', () => this.broadcastModal.classList.remove('active'));
    }

    // Trip form submit
    const tripForm = document.getElementById('scheduleTripForm');
    if (tripForm) {
      tripForm.addEventListener('submit', (e) => this.handleCreateTrip(e));
    }

    // Broadcast form submit
    const alertForm = document.getElementById('broadcastAlertForm');
    if (alertForm) {
      alertForm.addEventListener('submit', (e) => this.handleBroadcastAlert(e));
    }

    await this.refresh();
    setInterval(() => this.refresh(), 4000);

    this.initialized = true;
  }

  async refresh() {
    try {
      const [tripsRes, busesRes, sosRes, bookingsRes] = await Promise.all([
        api.getTrips(),
        api.getLiveBuses(),
        api.getSosAlerts('ACTIVE'),
        api.getBookings()
      ]);

      if (tripsRes.success && tripsRes.trips) {
        this.renderTripsTable(tripsRes.trips);
        if (this.statOngoingTrips) {
          this.statOngoingTrips.innerText = tripsRes.trips.filter(t => t.status === 'In Progress').length;
        }
      }

      if (busesRes.success && busesRes.buses && this.statActiveBuses) {
        this.statActiveBuses.innerText = busesRes.buses.length;
      }

      if (bookingsRes.success && bookingsRes.bookings && this.statTotalBookings) {
        this.statTotalBookings.innerText = bookingsRes.bookings.filter(b => b.status === 'Confirmed').length;
      }

      if (sosRes.success && sosRes.alerts) {
        if (this.statActiveSos) {
          this.statActiveSos.innerText = sosRes.alerts.length;
        }
        this.updateSosBanner(sosRes.alerts);
      }
    } catch (e) {
      console.warn('[Dashboard] Refresh error:', e);
    }
  }

  updateSosBanner(activeAlerts) {
    if (!this.sosBanner) return;
    if (activeAlerts && activeAlerts.length > 0) {
      const topAlert = activeAlerts[0];
      this.sosBanner.style.display = 'flex';
      this.sosTitle.innerText = `EMERGENCY SOS: ${topAlert.busNumber} (${topAlert.emergencyType})`;
      this.sosDetails.innerText = `${topAlert.message} | Landmark: ${topAlert.nearestLandmark} | Reported by: ${topAlert.senderName}`;
      this.btnViewSos.onclick = () => {
        window.dispatchEvent(new CustomEvent('uniride_open_sos_alarm', { detail: { alert: topAlert } }));
      };
    } else {
      this.sosBanner.style.display = 'none';
    }
  }

  renderTripsTable(trips) {
    if (!this.tripsTableBody) return;
    this.tripsTableBody.innerHTML = '';

    trips.forEach(trip => {
      const tr = document.createElement('tr');
      const crowdBadge = createCrowdBadge(trip.crowdLevel, trip.occupancyPercentage);

      let statusColor = '#3b82f6';
      if (trip.status === 'Completed') statusColor = '#10b981';
      if (trip.status === 'Delayed') statusColor = '#f59e0b';
      if (trip.status === 'Cancelled') statusColor = '#ef4444';

      tr.innerHTML = `
        <td><strong>${trip.busNumber}</strong><br/><small style="color: #64748b;">${trip.tripCode}</small></td>
        <td>${trip.routeName}</td>
        <td>${trip.driverName}</td>
        <td>${trip.departureTime}</td>
        <td>${crowdBadge}</td>
        <td><span style="color: ${statusColor}; font-weight: 700;">● ${trip.status}</span></td>
        <td>
          <button class="btn btn-secondary btn-sm" data-trip-action="edit" data-id="${trip.id}">Update</button>
        </td>
      `;

      const editBtn = tr.querySelector('[data-trip-action="edit"]');
      if (editBtn) {
        editBtn.addEventListener('click', async () => {
          const newStatus = prompt(`Update status for ${trip.tripCode} (Scheduled, In Progress, Completed, Delayed, Cancelled):`, trip.status);
          if (newStatus && newStatus !== trip.status) {
            await api.updateTrip(trip.id, { status: newStatus });
            this.refresh();
          }
        });
      }

      this.tripsTableBody.appendChild(tr);
    });
  }

  async populateTripModalDropdowns() {
    const [busesRes, routesRes, driversRes] = await Promise.all([
      api.getLiveBuses(),
      api.getRoutes(),
      api.getDrivers()
    ]);

    const busSelect = document.getElementById('newTripBusId');
    const routeSelect = document.getElementById('newTripRouteId');
    const driverSelect = document.getElementById('newTripDriverId');

    if (busSelect && busesRes.buses) {
      busSelect.innerHTML = busesRes.buses.map(b => `<option value="${b.id}">${b.name} (${b.number})</option>`).join('');
    }
    if (routeSelect && routesRes.routes) {
      routeSelect.innerHTML = routesRes.routes.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
    }
    if (driverSelect && driversRes.drivers) {
      driverSelect.innerHTML = driversRes.drivers.map(d => `<option value="${d.id}">${d.name} (${d.phone})</option>`).join('');
    }

    const dateInput = document.getElementById('newTripDate');
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }
  }

  async handleCreateTrip(e) {
    e.preventDefault();
    const busId = document.getElementById('newTripBusId').value;
    const routeId = document.getElementById('newTripRouteId').value;
    const driverId = document.getElementById('newTripDriverId').value;
    const departureTime = document.getElementById('newTripDeparture').value;
    const arrivalTime = document.getElementById('newTripArrival').value;
    const tripDate = document.getElementById('newTripDate').value;

    const res = await api.createTrip({ busId, routeId, driverId, departureTime, arrivalTime, tripDate });
    if (res.success) {
      alert('Trip scheduled successfully!');
      this.addTripModal.classList.remove('active');
      this.refresh();
    } else {
      alert(`Error: ${res.message}`);
    }
  }

  async populateBroadcastRoutes() {
    const routeSelect = document.getElementById('alertTargetRoute');
    if (!routeSelect) return;
    const res = await api.getRoutes();
    if (res.success && res.routes) {
      routeSelect.innerHTML = '<option value="all">All University Routes (Broadcast)</option>';
      res.routes.forEach(r => {
        routeSelect.innerHTML += `<option value="${r.id}">${r.name}</option>`;
      });
    }
  }

  async handleBroadcastAlert(e) {
    e.preventDefault();
    const category = document.getElementById('alertCategory').value;
    const targetRoute = document.getElementById('alertTargetRoute').value;
    const title = document.getElementById('alertTitle').value;
    const message = document.getElementById('alertMessage').value;

    const res = await api.broadcastNotification({ category, targetRoute, title, message });
    if (res.success) {
      sound.playNotificationChime();
      alert('FCM Push Notification and In-App Alert dispatched to commuters!');
      this.broadcastModal.classList.remove('active');
      e.target.reset();
    } else {
      alert(`Broadcast failed: ${res.message}`);
    }
  }
}

export const dashboardView = new DashboardViewController();
