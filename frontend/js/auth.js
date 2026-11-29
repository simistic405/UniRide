// frontend/js/auth.js
// Authentication & Role-Based Access Control (RBAC) Module

import { api } from './api.js';

class AuthManager {
  constructor() {
    this.currentUser = this.loadUser();
  }

  loadUser() {
    try {
      const stored = localStorage.getItem('uniride_user');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {}

    // Default seed persona: Student
    const defaultUser = {
      id: "usr_student_1",
      name: "Tanvir Ahmed",
      email: "student@uniride.edu",
      role: "Student",
      department: "Electrical & Electronic Engineering",
      idNumber: "STU-2022-8812",
      phone: "+880 1515-667788"
    };
    this.saveUser(defaultUser);
    return defaultUser;
  }

  saveUser(user) {
    this.currentUser = user;
    localStorage.setItem('uniride_user', JSON.stringify(user));
  }

  getUser() {
    return this.currentUser;
  }

  getRole() {
    return this.currentUser ? this.currentUser.role : 'Guest';
  }

  hasPermission(action) {
    const role = this.getRole();
    switch (action) {
      case 'MANAGE_TRIPS':
      case 'MANAGE_ROUTES':
      case 'MANAGE_CREW':
      case 'RESOLVE_SOS':
      case 'BROADCAST_ALERTS':
        return ['Transport Officer', 'Super Admin'].includes(role);

      case 'DRIVER_CONSOLE':
        return ['Driver', 'Super Admin'].includes(role);

      case 'BOOK_FACULTY_SEATS':
        return ['Faculty', 'Super Admin'].includes(role);

      case 'BOOK_SEATS':
        return ['Student', 'Faculty', 'Super Admin'].includes(role);

      case 'VIEW_ANALYTICS':
      case 'VIEW_TRACKING':
      case 'VIEW_LOST_FOUND':
      case 'SEND_SOS':
        return true; // All authenticated campus roles

      default:
        return false;
    }
  }

  async switchRole(roleName) {
    // Look up matching demo user from backend or create role profile
    const usersRes = await api.getUsers();
    if (usersRes.success && usersRes.users) {
      const match = usersRes.users.find(u => u.role.toLowerCase() === roleName.toLowerCase());
      if (match) {
        this.saveUser(match);
        window.dispatchEvent(new CustomEvent('uniride_auth_changed', { detail: { user: match } }));
        return match;
      }
    }

    // Fallback switch
    const updated = {
      ...this.currentUser,
      role: roleName,
      name: `${roleName} User`,
      idNumber: `${roleName.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
    };
    this.saveUser(updated);
    window.dispatchEvent(new CustomEvent('uniride_auth_changed', { detail: { user: updated } }));
    return updated;
  }

  logout() {
    localStorage.removeItem('uniride_user');
    localStorage.removeItem('uniride_token');
    window.location.reload();
  }
}

export const auth = new AuthManager();
