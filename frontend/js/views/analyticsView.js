// frontend/js/views/analyticsView.js
import { api } from '../api.js';
import { auth } from '../auth.js';
import { analyticsCharts } from '../components/analyticsCharts.js';
import { reportExporter } from '../components/reportExporter.js';

class AnalyticsViewController {
  constructor() {
    this.btnExportPdf = document.getElementById('btnExportPdf');
    this.btnExportExcel = document.getElementById('btnExportExcel');
    this.subPillsContainer = document.getElementById('routeSubscriptionToggles');
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnExportPdf) {
      this.btnExportPdf.addEventListener('click', () => reportExporter.exportPdf());
    }
    if (this.btnExportExcel) {
      this.btnExportExcel.addEventListener('click', () => reportExporter.exportExcel());
    }

    await this.loadAnalytics();
    await this.loadRouteSubscriptions();

    this.initialized = true;
  }

  async loadAnalytics() {
    const res = await api.getAnalyticsOverview();
    if (res.success) {
      analyticsCharts.renderAll(res);
    }
  }

  async loadRouteSubscriptions() {
    if (!this.subPillsContainer) return;
    const user = auth.getUser();
    if (!user) return;

    const [routesRes, subsRes] = await Promise.all([
      api.getRoutes(),
      api.getSubscriptions(user.id)
    ]);

    if (!routesRes.success || !routesRes.routes) return;
    const activeSubRouteIds = (subsRes.subscriptions || []).map(s => s.routeId);

    this.subPillsContainer.innerHTML = '';
    routesRes.routes.forEach(route => {
      const isSub = activeSubRouteIds.includes(route.id);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `btn btn-sm ${isSub ? 'btn-success' : 'btn-secondary'}`;
      pill.innerHTML = `${isSub ? '✓ Subscribed:' : '+ Subscribe:'} <strong>${route.code}</strong>`;

      pill.addEventListener('click', async () => {
        const toggleRes = await api.toggleSubscription(user.id, route.id);
        if (toggleRes.success) {
          alert(`${toggleRes.message} for ${route.name}`);
          this.loadRouteSubscriptions();
        }
      });

      this.subPillsContainer.appendChild(pill);
    });
  }
}

export const analyticsView = new AnalyticsViewController();
