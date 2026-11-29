// frontend/js/views/driverView.js
import { api } from '../api.js';
import { sound } from '../audio.js';

class DriverViewController {
  constructor() {
    this.busNameEl = document.getElementById('driverBusName');
    this.routeNameEl = document.getElementById('driverRouteName');
    this.tripStatusEl = document.getElementById('driverCurrentTripStatus');
    this.crowdBadge = document.getElementById('driverConsoleCrowdBadge');

    this.btnStart = document.getElementById('btnDriverStartTrip');
    this.btnEnd = document.getElementById('btnDriverEndTrip');
    this.btnDelay = document.getElementById('btnDriverReportDelay');

    this.btnCrowdLow = document.getElementById('btnSetCrowdLow');
    this.btnCrowdMod = document.getElementById('btnSetCrowdMod');
    this.btnCrowdHigh = document.getElementById('btnSetCrowdHigh');

    this.activeTripId = 'trip_1001';
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnStart) {
      this.btnStart.addEventListener('click', () => this.handleAction('start'));
    }
    if (this.btnEnd) {
      this.btnEnd.addEventListener('click', () => this.handleAction('end'));
    }
    if (this.btnDelay) {
      this.btnDelay.addEventListener('click', () => this.handleDelay());
    }

    if (this.btnCrowdLow) {
      this.btnCrowdLow.addEventListener('click', () => this.updateCrowd('Low'));
    }
    if (this.btnCrowdMod) {
      this.btnCrowdMod.addEventListener('click', () => this.updateCrowd('Moderate'));
    }
    if (this.btnCrowdHigh) {
      this.btnCrowdHigh.addEventListener('click', () => this.updateCrowd('High'));
    }

    await this.refresh();
    this.initialized = true;
  }

  async refresh() {
    const res = await api.getTrip(this.activeTripId);
    if (res.success && res.trip) {
      const trip = res.trip;
      if (this.tripStatusEl) this.tripStatusEl.innerText = trip.status;
      if (this.busNameEl) this.busNameEl.innerText = `${trip.busNumber} (${trip.busDetails ? trip.busDetails.name : 'Express'})`;
      if (this.routeNameEl) this.routeNameEl.innerText = trip.routeName;

      if (this.crowdBadge) {
        this.crowdBadge.className = `crowd-badge ${(trip.crowdLevel || 'low').toLowerCase()}`;
        this.crowdBadge.innerText = `${(trip.crowdLevel || 'LOW').toUpperCase()} CROWD`;
      }
    }
  }

  async handleAction(action) {
    const res = await api.tripAction({ tripId: this.activeTripId, action });
    if (res.success) {
      sound.playNotificationChime();
      alert(`Trip action '${action.toUpperCase()}' applied successfully! Commuters notified.`);
      this.refresh();
    }
  }

  async handleDelay() {
    const minutes = prompt('Enter estimated traffic delay in minutes:', '15');
    if (minutes) {
      const res = await api.tripAction({ tripId: this.activeTripId, action: 'delay', delayMinutes: parseInt(minutes) });
      if (res.success) {
        sound.playNotificationChime();
        alert(`Delay alert of ${minutes} minutes dispatched via FCM & In-App notification.`);
        this.refresh();
      }
    }
  }

  async updateCrowd(crowdLevel) {
    const res = await api.tripAction({ tripId: this.activeTripId, crowdLevel });
    if (res.success) {
      alert(`Visual Crowd Level updated to: ${crowdLevel}`);
      this.refresh();
    }
  }
}

export const driverView = new DriverViewController();
