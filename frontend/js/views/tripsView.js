// frontend/js/views/tripsView.js
import { api } from '../api.js';
import { createCrowdBadge } from '../components/crowdBadge.js';

class TripsViewController {
  constructor() {
    this.tableBody = document.getElementById('tripsManagementTableBody');
    this.btnNewTrip = document.getElementById('btnNewTripModal');
    this.addTripModal = document.getElementById('addTripModal');
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnNewTrip && this.addTripModal) {
      this.btnNewTrip.addEventListener('click', () => {
        this.addTripModal.classList.add('active');
      });
    }

    await this.loadTrips();
    this.initialized = true;
  }

  async loadTrips() {
    if (!this.tableBody) return;
    const res = await api.getTrips();
    if (!res.success || !res.trips) return;

    this.tableBody.innerHTML = '';
    res.trips.forEach(trip => {
      const tr = document.createElement('tr');
      const crowdBadge = createCrowdBadge(trip.crowdLevel, trip.occupancyPercentage);

      tr.innerHTML = `
        <td><strong>${trip.tripCode}</strong><br/><small style="color: #64748b;">${trip.tripDate}</small></td>
        <td>${trip.busNumber}</td>
        <td>${trip.routeName}</td>
        <td>${trip.driverName}</td>
        <td>${trip.departureTime}</td>
        <td>${trip.arrivalTime}</td>
        <td>${crowdBadge}</td>
        <td><span style="font-weight: 700;">${trip.status}</span></td>
        <td>
          <div style="display: flex; gap: 0.35rem;">
            <button class="btn btn-secondary btn-sm" data-trip-edit="${trip.id}">Status</button>
            <button class="btn btn-secondary btn-sm" style="color: #dc2626;" data-trip-del="${trip.id}">Delete</button>
          </div>
        </td>
      `;

      const editBtn = tr.querySelector(`[data-trip-edit="${trip.id}"]`);
      if (editBtn) {
        editBtn.addEventListener('click', async () => {
          const newStatus = prompt(`Update status for ${trip.tripCode}:`, trip.status);
          if (newStatus && newStatus !== trip.status) {
            await api.updateTrip(trip.id, { status: newStatus });
            this.loadTrips();
          }
        });
      }

      const delBtn = tr.querySelector(`[data-trip-del="${trip.id}"]`);
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          if (confirm(`Remove trip ${trip.tripCode} from schedule?`)) {
            await api.deleteTrip(trip.id);
            this.loadTrips();
          }
        });
      }

      this.tableBody.appendChild(tr);
    });
  }
}

export const tripsView = new TripsViewController();
