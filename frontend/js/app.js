// frontend/js/app.js
// UniRide Main Application Orchestrator

import { i18n } from './i18n.js';
import { api } from './api.js';
import { auth } from './auth.js';
import { uniMap } from './map.js';
import { trackingView } from './views/trackingView.js';
import { bookingView } from './views/bookingView.js';
import { dashboardView } from './views/dashboardView.js';
import { tripsView } from './views/tripsView.js';
import { driverView } from './views/driverView.js';
import { routesView } from './views/routesView.js';
import { lostFoundView } from './views/lostFoundView.js';
import { analyticsView } from './views/analyticsView.js';
import { sosModal } from './components/sosModal.js';

class UniRideApp {
  constructor() {
    this.currentView = 'dashboard';
    this.navLinks = document.querySelectorAll('.nav-link');
    this.sections = document.querySelectorAll('.view-section');

    this.roleSelectorBtn = document.getElementById('roleSelectorBtn');
    this.roleModal = document.getElementById('roleSwitchModal');
    this.demoUsersList = document.getElementById('demoUsersList');

    this.notifBellBtn = document.getElementById('notifBellBtn');
    this.notifDrawer = document.getElementById('notificationsDrawerModal');
    this.notifBadgeCount = document.getElementById('notifBadgeCount');
    this.notifsContainer = document.getElementById('notificationsListContainer');

    this.langToggleBtn = document.getElementById('langToggleBtn');
  }

  async init() {
    console.log('[UniRide] Bootstrapping Application Architecture...');

    // 1. Initialize Localization Engine (English & Bangla)
    await i18n.init();
    if (this.langToggleBtn) {
      this.langToggleBtn.addEventListener('click', () => {
        i18n.toggleLanguage();
      });
    }

    // 2. Initialize Navigation Router
    this.initNavigation();

    // 3. Initialize Persona / Role Management & Switcher
    this.initRoleManager();

    // 4. Initialize Notification Center
    this.initNotifications();

    // 5. Initialize SOS Emergency Subsystem
    await sosModal.init();

    // 6. Initialize Individual View Controllers
    await dashboardView.init();
    await trackingView.init();
    await bookingView.init();
    await tripsView.init();
    await driverView.init();
    await routesView.init();
    await lostFoundView.init();
    await analyticsView.init();

    // Update active role UI elements
    this.updateUserBadge();

    // Listen to auth changes
    window.addEventListener('uniride_auth_changed', () => {
      this.updateUserBadge();
      bookingView.loadMyTickets();
      analyticsView.loadRouteSubscriptions();
    });

    console.log('[UniRide] System Ready.');
  }

  initNavigation() {
    this.navLinks.forEach(link => {
      link.addEventListener('click', () => {
        const targetView = link.getAttribute('data-view');
        this.switchView(targetView);
      });
    });
  }

  switchView(viewName) {
    this.currentView = viewName;

    // Update nav links
    this.navLinks.forEach(link => {
      if (link.getAttribute('data-view') === viewName) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Update view sections
    this.sections.forEach(sec => {
      if (sec.id === `view-${viewName}`) {
        sec.classList.add('active');
      } else {
        sec.classList.remove('active');
      }
    });

    // Trigger map resize if switching to tracking
    if (viewName === 'tracking') {
      setTimeout(() => {
        uniMap.init();
      }, 150);
    }

    // Refresh specific view data on tab switch
    if (viewName === 'booking') {
      bookingView.loadTripsDropdown();
      bookingView.loadMyTickets();
    } else if (viewName === 'analytics') {
      analyticsView.loadAnalytics();
      analyticsView.loadRouteSubscriptions();
    } else if (viewName === 'lostfound') {
      lostFoundView.loadItems();
    } else if (viewName === 'driver') {
      driverView.refresh();
    } else if (viewName === 'trips') {
      tripsView.loadTrips();
    } else if (viewName === 'dashboard') {
      dashboardView.refresh();
    }
  }

  initRoleManager() {
    if (this.roleSelectorBtn && this.roleModal) {
      this.roleSelectorBtn.addEventListener('click', async () => {
        await this.populateDemoUsers();
        this.roleModal.classList.add('active');
      });

      document.getElementById('btnCloseRoleModal').addEventListener('click', () => {
        this.roleModal.classList.remove('active');
      });
    }
  }

  async populateDemoUsers() {
    if (!this.demoUsersList) return;
    const res = await api.getUsers();
    if (!res.success || !res.users) return;

    this.demoUsersList.innerHTML = '';
    res.users.forEach(u => {
      const isCurrent = u.id === auth.getUser().id;
      const card = document.createElement('div');
      card.style.cssText = `
        padding: 0.75rem 1rem;
        border: 1px solid ${isCurrent ? '#3b82f6' : '#e2e8f0'};
        background: ${isCurrent ? '#eff6ff' : '#ffffff'};
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.15s ease;
      `;

      card.innerHTML = `
        <div>
          <strong style="color: #1e3a8a;">${u.name}</strong>
          <div style="font-size: 0.8rem; color: #64748b;">${u.role} | ${u.department} (${u.idNumber})</div>
        </div>
        <span class="badge" style="background: #2563eb; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem;">
          ${isCurrent ? 'Current' : 'Select'}
        </span>
      `;

      card.addEventListener('click', () => {
        auth.saveUser(u);
        window.dispatchEvent(new CustomEvent('uniride_auth_changed', { detail: { user: u } }));
        this.roleModal.classList.remove('active');
      });

      this.demoUsersList.appendChild(card);
    });
  }

  updateUserBadge() {
    const user = auth.getUser();
    const nameEl = document.getElementById('activeUserName');
    const badgeEl = document.getElementById('activeUserRoleBadge');

    if (nameEl) nameEl.innerText = user.name;
    if (badgeEl) badgeEl.innerText = user.role;
  }

  initNotifications() {
    if (this.notifBellBtn && this.notifDrawer) {
      this.notifBellBtn.addEventListener('click', async () => {
        await this.loadNotificationsList();
        this.notifDrawer.classList.add('active');
      });

      document.getElementById('btnCloseNotifsDrawer').addEventListener('click', () => {
        this.notifDrawer.classList.remove('active');
      });

      document.getElementById('btnMarkAllNotifsRead').addEventListener('click', async () => {
        await api.markAllNotificationsRead();
        await this.loadNotificationsList();
      });
    }

    this.checkUnreadNotifications();
    setInterval(() => this.checkUnreadNotifications(), 6000);
  }

  async checkUnreadNotifications() {
    const res = await api.getNotifications();
    if (res.success && this.notifBadgeCount) {
      this.notifBadgeCount.innerText = res.unreadCount;
      this.notifBadgeCount.style.display = res.unreadCount > 0 ? 'flex' : 'none';
    }
  }

  async loadNotificationsList() {
    if (!this.notifsContainer) return;
    const res = await api.getNotifications();
    if (!res.success || !res.notifications) return;

    this.notifsContainer.innerHTML = '';
    if (res.notifications.length === 0) {
      this.notifsContainer.innerHTML = '<p style="text-align: center; color: #64748b; padding: 1.5rem;">No notifications.</p>';
      return;
    }

    res.notifications.forEach(n => {
      const item = document.createElement('div');
      item.style.cssText = `
        padding: 0.75rem 1rem;
        background: ${n.read ? '#f8fafc' : '#eff6ff'};
        border-left: 4px solid ${n.category === 'Emergency' ? '#dc2626' : n.category === 'Delay' ? '#f59e0b' : '#3b82f6'};
        border-radius: 6px;
        font-size: 0.85rem;
      `;

      item.innerHTML = `
        <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
          <strong style="color: #0f172a;">${n.title}</strong>
          <small style="color: #94a3b8;">${new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
        </div>
        <p style="color: #475569; margin: 0;">${n.message}</p>
      `;

      this.notifsContainer.appendChild(item);
    });

    if (this.notifBadgeCount) {
      this.notifBadgeCount.innerText = res.unreadCount;
      this.notifBadgeCount.style.display = res.unreadCount > 0 ? 'flex' : 'none';
    }
  }
}

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new UniRideApp();
  app.init();
});
