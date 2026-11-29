// frontend/js/map.js
// Leaflet.js Map Controller with OpenStreetMap Tiles, OSRM Routing & Real-Time GPS Tracking

import { api } from './api.js';

class UniRideMap {
  constructor() {
    this.map = null;
    this.busMarkers = {};     // busId -> L.marker
    this.routePolylines = []; // array of L.polyline
    this.stopMarkers = [];    // array of L.marker
    this.campusCoords = [23.7298, 90.3982]; // University Main Gate Terminal
    this.initialized = false;
  }

  init(containerId = 'leafletMap') {
    if (this.initialized && this.map) {
      setTimeout(() => this.map.invalidateSize(), 200);
      return;
    }

    const container = document.getElementById(containerId);
    if (!container) return;

    // Create Leaflet Map
    this.map = L.map(containerId, {
      center: this.campusCoords,
      zoom: 13,
      zoomControl: true
    });

    // OpenStreetMap Standard Tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | UniRide'
    }).addTo(this.map);

    this.initialized = true;
    this.loadRoutesAndStops();
    this.startLiveTrackingStream();
  }

  centerCampus() {
    if (this.map) {
      this.map.flyTo(this.campusCoords, 14, { duration: 1 });
    }
  }

  async loadRoutesAndStops(selectedRouteId = 'all') {
    if (!this.map) return;

    // Clear existing route lines and stop markers
    this.routePolylines.forEach(line => this.map.removeLayer(line));
    this.routePolylines = [];
    this.stopMarkers.forEach(stop => this.map.removeLayer(stop));
    this.stopMarkers = [];

    const routesRes = await api.getRoutes();
    if (!routesRes.success || !routesRes.routes) return;

    const routeColors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];

    routesRes.routes.forEach((route, idx) => {
      if (selectedRouteId !== 'all' && route.id !== selectedRouteId) return;

      const color = routeColors[idx % routeColors.length];
      const stopLatLngs = [];

      if (route.stops && route.stops.length > 0) {
        route.stops.forEach((stop, sIdx) => {
          stopLatLngs.push([stop.lat, stop.lng]);

          // Create Stop Marker
          const stopIcon = L.divIcon({
            className: 'stop-pin',
            html: `<div style="background: #ffffff; border: 2px solid ${color}; color: #0f172a; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; box-shadow: 0 2px 6px rgba(0,0,0,0.2);">${sIdx + 1}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });

          const stopMarker = L.marker([stop.lat, stop.lng], { icon: stopIcon }).addTo(this.map);
          stopMarker.bindPopup(`
            <div style="font-family: system-ui; padding: 4px;">
              <strong style="color: ${color};">${route.name}</strong><br/>
              <b>Stop ${stop.sequence}:</b> ${stop.name}<br/>
              <small>ETA Offset: +${stop.etaOffsetMin} min from terminal</small>
            </div>
          `);
          this.stopMarkers.push(stopMarker);
        });

        // Fetch OSRM or draw smooth polyline between stops
        const polyline = L.polyline(stopLatLngs, {
          color: color,
          weight: 5,
          opacity: 0.75,
          dashArray: '8, 6'
        }).addTo(this.map);

        this.routePolylines.push(polyline);
      }
    });
  }

  // Live Bus GPS Telematics Update
  updateBusMarkers(buses) {
    if (!this.map || !buses) return;

    buses.forEach(bus => {
      const crowdClass = (bus.currentCrowdStatus || 'low').toLowerCase();
      const crowdColor = crowdClass === 'high' ? '#dc2626' : crowdClass === 'moderate' ? '#d97706' : '#16a34a';

      const customHtml = `
        <div class="bus-custom-marker pulse" style="background: ${crowdColor}; border-color: #fff;" title="${bus.number}">
          🚌
        </div>
      `;

      const busIcon = L.divIcon({
        className: 'bus-pin-wrapper',
        html: customHtml,
        iconSize: [38, 38],
        iconAnchor: [19, 19]
      });

      const popupContent = `
        <div style="font-family: system-ui; min-width: 200px; padding: 6px;">
          <h4 style="margin: 0 0 4px; font-size: 14px; color: #1e3a8a;">${bus.name}</h4>
          <div style="font-size: 12px; margin-bottom: 4px;"><b>Reg:</b> ${bus.number}</div>
          <div style="font-size: 12px; margin-bottom: 4px;"><b>Route:</b> ${bus.routeName || 'Campus Transit'}</div>
          <div style="font-size: 12px; margin-bottom: 4px;"><b>Speed:</b> ${bus.speedKmh || 30} km/h</div>
          <div style="font-size: 12px; margin-bottom: 4px;"><b>Next Stop:</b> ${bus.nextStopInfo ? bus.nextStopInfo.name : 'Terminal'}</div>
          <div style="font-size: 12px; margin-bottom: 6px;"><b>ETA:</b> <span style="color: #2563eb; font-weight: 700;">${bus.nextStopInfo ? bus.nextStopInfo.etaMinutes : 5} mins</span></div>
          <div class="crowd-badge ${crowdClass}" style="font-size: 10px;">${bus.currentCrowdStatus} Crowd</div>
        </div>
      `;

      if (this.busMarkers[bus.id]) {
        // Move existing marker smoothly
        this.busMarkers[bus.id].setLatLng([bus.lat, bus.lng]);
        this.busMarkers[bus.id].setIcon(busIcon);
        this.busMarkers[bus.id].setPopupContent(popupContent);
      } else {
        // Create new marker
        const marker = L.marker([bus.lat, bus.lng], { icon: busIcon }).addTo(this.map);
        marker.bindPopup(popupContent);
        this.busMarkers[bus.id] = marker;
      }
    });
  }

  focusBus(busId) {
    if (this.busMarkers[busId]) {
      const latLng = this.busMarkers[busId].getLatLng();
      this.map.flyTo(latLng, 16, { duration: 1.2 });
      this.busMarkers[busId].openPopup();
    }
  }

  startLiveTrackingStream() {
    const fetchPositions = async () => {
      const res = await api.getLiveBuses();
      if (res.success && res.buses) {
        this.updateBusMarkers(res.buses);
        window.dispatchEvent(new CustomEvent('uniride_buses_updated', { detail: { buses: res.buses } }));
      }
    };

    fetchPositions();
    this.trackingInterval = setInterval(fetchPositions, 3500);
  }
}

export const uniMap = new UniRideMap();
