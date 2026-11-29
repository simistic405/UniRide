// frontend/js/components/sosModal.js
// Feature 14: Emergency SOS Alert Broadcast & Audio-Visual Alarm Modal

import { api } from '../api.js';
import { auth } from '../auth.js';
import { sound } from '../audio.js';

class SosModalController {
  constructor() {
    this.triggerBtn = document.getElementById('triggerSosBtn');
    this.triggerModal = document.getElementById('sosTriggerModal');
    this.alarmModal = document.getElementById('sosAlarmModal');

    this.busSelect = document.getElementById('sosBusSelect');
    this.landmarkInput = document.getElementById('sosLandmark');
    this.messageInput = document.getElementById('sosMessage');
    this.emergencyType = document.getElementById('sosEmergencyType');
    this.form = document.getElementById('sosBroadcastForm');

    // Alarm Modal elements
    this.alarmAlertCode = document.getElementById('alarmAlertCode');
    this.alarmBusNumber = document.getElementById('alarmBusNumber');
    this.alarmIncident = document.getElementById('alarmIncident');
    this.alarmLocation = document.getElementById('alarmLocation');
    this.alarmReporter = document.getElementById('alarmReporter');

    this.btnSilence = document.getElementById('btnSilenceSiren');
    this.btnResolve = document.getElementById('btnResolveSosAlert');

    this.currentActiveAlert = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.triggerBtn && this.triggerModal) {
      this.triggerBtn.addEventListener('click', async () => {
        await this.populateBuses();
        this.triggerModal.classList.add('active');
      });

      document.getElementById('btnCloseSosTriggerModal').addEventListener('click', () => {
        this.triggerModal.classList.remove('active');
      });
      document.getElementById('btnCancelSosModal').addEventListener('click', () => {
        this.triggerModal.classList.remove('active');
      });
    }

    if (this.form) {
      this.form.addEventListener('submit', (e) => this.handleBroadcast(e));
    }

    if (this.btnSilence) {
      this.btnSilence.addEventListener('click', () => {
        sound.stopSiren();
        this.btnSilence.innerText = '🔇 Siren Silenced';
      });
    }

    if (this.btnResolve) {
      this.btnResolve.addEventListener('click', () => this.handleResolve());
    }

    // Listen for custom trigger from dashboard
    window.addEventListener('uniride_open_sos_alarm', (e) => {
      if (e.detail && e.detail.alert) {
        this.openAlarmModal(e.detail.alert);
      }
    });

    this.initialized = true;
  }

  async populateBuses() {
    if (!this.busSelect) return;
    const res = await api.getLiveBuses();
    if (res.success && res.buses) {
      this.busSelect.innerHTML = res.buses.map(b => `<option value="${b.number}">${b.name} (${b.number})</option>`).join('');
    }
  }

  async handleBroadcast(e) {
    e.preventDefault();
    const user = auth.getUser();

    // Get current GPS location or default campus coordinates
    let lat = 23.7298;
    let lng = 90.3982;

    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 });
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch (err) {
        // Fallback campus coordinates
      }
    }

    const payload = {
      busNumber: this.busSelect.value,
      emergencyType: this.emergencyType.value,
      nearestLandmark: this.landmarkInput.value,
      message: this.messageInput.value,
      lat,
      lng,
      senderName: user.name,
      senderRole: user.role,
      senderPhone: user.phone
    };

    const res = await api.broadcastSos(payload);
    if (res.success && res.alert) {
      this.triggerModal.classList.remove('active');
      this.form.reset();
      this.openAlarmModal(res.alert);
    } else {
      alert(`Emergency Broadcast Error: ${res.message}`);
    }
  }

  openAlarmModal(alert) {
    this.currentActiveAlert = alert;
    if (this.alarmAlertCode) this.alarmAlertCode.innerText = alert.alertCode;
    if (this.alarmBusNumber) this.alarmBusNumber.innerText = alert.busNumber;
    if (this.alarmIncident) this.alarmIncident.innerText = alert.emergencyType;
    if (this.alarmLocation) this.alarmLocation.innerText = `${alert.nearestLandmark} (${alert.lat}, ${alert.lng})`;
    if (this.alarmReporter) this.alarmReporter.innerText = `${alert.senderName} (${alert.senderRole}) - ${alert.senderPhone}`;

    if (this.btnSilence) this.btnSilence.innerText = '🔇 Silence Siren';
    if (this.alarmModal) this.alarmModal.classList.add('active');

    // Trigger high-priority two-tone siren audio
    sound.startSiren();
  }

  async handleResolve() {
    if (!this.currentActiveAlert) return;
    const notes = prompt('Enter incident resolution notes:', 'Emergency team responded, commuter safe.');
    if (notes) {
      sound.stopSiren();
      const user = auth.getUser();
      await api.resolveSos(this.currentActiveAlert.id, {
        resolvedBy: user.name,
        resolutionNotes: notes
      });

      if (this.alarmModal) this.alarmModal.classList.remove('active');
      alert('SOS Emergency incident resolved and cleared from command board.');
      this.currentActiveAlert = null;
    }
  }
}

export const sosModal = new SosModalController();
