// frontend/js/views/trackingView.js
import { api } from '../api.js';
import { uniMap } from '../map.js';

class TrackingViewController {
  constructor() {
    this.routeSelect = document.getElementById('trackingRouteFilter');
    this.cardsContainer = document.getElementById('liveTrackingBusCards');
    this.centerCampusBtn = document.getElementById('btnCenterCampus');
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.centerCampusBtn) {
      this.centerCampusBtn.addEventListener('click', () => uniMap.centerCampus());
    }

    if (this.routeSelect) {
      this.routeSelect.addEventListener('change', (e) => {
        uniMap.loadRoutesAndStops(e.target.value);
      });
    }

    // Populate routes dropdown
    const routesRes = await api.getRoutes();
    if (routesRes.success && routesRes.routes) {
      this.routeSelect.innerHTML = '<option value="all">All University Routes</option>';
      routesRes.routes.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r.id;
        opt.innerText = r.name;
        this.routeSelect.appendChild(opt);
      });
    }

    // Listen for live bus updates from map stream
    window.addEventListener('uniride_buses_updated', (e) => {
      this.renderBusCards(e.detail.buses);
    });

    this.initialized = true;
  }

  renderBusCards(buses) {
    if (!this.cardsContainer || !buses) return;
    this.cardsContainer.innerHTML = '';

    buses.forEach(bus => {
      const crowdClass = (bus.currentCrowdStatus || 'low').toLowerCase();
      const card = document.createElement('div');
      card.className = 'card';
      card.style.margin = '0';
      card.style.padding = '1rem';

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
          <div>
            <h5 style="font-size: 0.95rem; font-weight: 800; color: #1e3a8a;">${bus.name}</h5>
            <small style="color: #64748b;">${bus.number}</small>
          </div>
          <span class="crowd-badge ${crowdClass}">${bus.currentCrowdStatus}</span>
        </div>
        <div style="font-size: 0.8rem; display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem;">
          <div><b>Route:</b> ${bus.routeName}</div>
          <div><b>Speed:</b> ${bus.speedKmh || 30} km/h</div>
          <div><b>Next Stop:</b> ${bus.nextStopInfo ? bus.nextStopInfo.name : 'Terminal'}</div>
          <div><b>Estimated ETA:</b> <span style="color: #2563eb; font-weight: 700;">${bus.nextStopInfo ? bus.nextStopInfo.etaMinutes : 6} min</span></div>
        </div>
        <button class="btn btn-secondary btn-sm" style="width: 100%;" data-bus-id="${bus.id}">
          🔍 Focus on Map
        </button>
      `;

      const focusBtn = card.querySelector('button');
      focusBtn.addEventListener('click', () => {
        uniMap.focusBus(bus.id);
      });

      this.cardsContainer.appendChild(card);
    });
  }
}

export const trackingView = new TrackingViewController();
