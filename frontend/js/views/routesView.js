// frontend/js/views/routesView.js
import { api } from '../api.js';

class RoutesViewController {
  constructor() {
    this.container = document.getElementById('routesListContainer');
    this.btnAddRoute = document.getElementById('btnOpenNewRouteModal');
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnAddRoute) {
      this.btnAddRoute.addEventListener('click', () => this.handleAddNewRoutePrompt());
    }

    await this.loadRoutes();
    this.initialized = true;
  }

  async loadRoutes() {
    if (!this.container) return;
    const res = await api.getRoutes();
    if (!res.success || !res.routes) return;

    this.container.innerHTML = '';
    res.routes.forEach(route => {
      const card = document.createElement('div');
      card.className = 'card';
      card.style.margin = '0';

      const stopsList = (route.stops || []).map((s, idx) => `
        <li style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px dotted #e2e8f0; font-size: 0.85rem;">
          <span><b>${idx + 1}.</b> ${s.name} <small style="color: #64748b;">(${s.lat}, ${s.lng})</small></span>
          <span style="color: #2563eb; font-weight: 600;">+${s.etaOffsetMin}m</span>
        </li>
      `).join('');

      card.innerHTML = `
        <div class="card-header">
          <div>
            <h4 style="font-size: 1.1rem; font-weight: 800; color: #1e3a8a;">${route.name}</h4>
            <span style="font-size: 0.75rem; background: #e0e7ff; color: #3730a3; padding: 2px 6px; border-radius: 4px; font-weight: 700;">${route.code}</span>
          </div>
          <button class="btn btn-secondary btn-sm" data-add-stop="${route.id}">+ Add GPS Stop</button>
        </div>

        <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 0.75rem;">${route.description}</p>
        <div style="font-size: 0.85rem; margin-bottom: 1rem; display: flex; gap: 1rem;">
          <div><b>Distance:</b> ${route.distanceKm} km</div>
          <div><b>Est. Duration:</b> ${route.estimatedMinutes} mins</div>
        </div>

        <h5 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 0.5rem;">Ordered Transit Stops (${(route.stops || []).length}):</h5>
        <ul style="list-style: none; margin-bottom: 0.5rem;">
          ${stopsList}
        </ul>
      `;

      const addStopBtn = card.querySelector(`[data-add-stop="${route.id}"]`);
      if (addStopBtn) {
        addStopBtn.addEventListener('click', async () => {
          const stopName = prompt('Enter stop name (e.g. Asad Gate Footover Bridge):');
          if (!stopName) return;
          const lat = prompt('Enter Stop Latitude:', '23.7600');
          const lng = prompt('Enter Stop Longitude:', '90.3800');
          const eta = prompt('Enter ETA offset from terminal (minutes):', '20');

          if (stopName && lat && lng) {
            await api.addStop(route.id, { name: stopName, lat: parseFloat(lat), lng: parseFloat(lng), etaOffsetMin: parseInt(eta) });
            this.loadRoutes();
          }
        });
      }

      this.container.appendChild(card);
    });
  }

  async handleAddNewRoutePrompt() {
    const name = prompt('Enter Route Name (e.g. Route 4: Campus - Gazipur Bypass):');
    if (!name) return;
    const code = prompt('Enter Route Code (e.g. R4-GAZIPUR):', 'R4-EXPRESS');
    const distanceKm = prompt('Distance in KM:', '28.5');
    const estimatedMinutes = prompt('Estimated Trip Duration in Minutes:', '65');

    if (name && code) {
      await api.createRoute({ name, code, distanceKm, estimatedMinutes });
      this.loadRoutes();
    }
  }
}

export const routesView = new RoutesViewController();
