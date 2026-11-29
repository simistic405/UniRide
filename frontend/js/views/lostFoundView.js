// frontend/js/views/lostFoundView.js
import { api } from '../api.js';
import { auth } from '../auth.js';

class LostFoundViewController {
  constructor() {
    this.grid = document.getElementById('lostFoundCardsGrid');
    this.searchInput = document.getElementById('lfSearchInput');
    this.filterType = document.getElementById('lfFilterType');
    this.filterStatus = document.getElementById('lfFilterStatus');

    this.btnOpenModal = document.getElementById('btnOpenPostLostFound');
    this.modal = document.getElementById('postLostFoundModal');
    this.busSelect = document.getElementById('lfBusSelect');
    this.tripDateInput = document.getElementById('lfTripDate');

    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.btnOpenModal && this.modal) {
      this.btnOpenModal.addEventListener('click', async () => {
        await this.populateBusDropdown();
        if (this.tripDateInput) {
          this.tripDateInput.value = new Date().toISOString().split('T')[0];
        }
        this.modal.classList.add('active');
      });

      document.getElementById('btnCloseLostFoundModal').addEventListener('click', () => this.modal.classList.remove('active'));
      document.getElementById('btnCancelLostFoundModal').addEventListener('click', () => this.modal.classList.remove('active'));
    }

    if (this.searchInput) {
      this.searchInput.addEventListener('input', () => this.loadItems());
    }
    if (this.filterType) {
      this.filterType.addEventListener('change', () => this.loadItems());
    }
    if (this.filterStatus) {
      this.filterStatus.addEventListener('change', () => this.loadItems());
    }

    const form = document.getElementById('postLostFoundForm');
    if (form) {
      form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    await this.loadItems();
    this.initialized = true;
  }

  async populateBusDropdown() {
    if (!this.busSelect) return;
    const res = await api.getLiveBuses();
    if (res.success && res.buses) {
      this.busSelect.innerHTML = res.buses.map(b => `<option value="${b.number}">${b.name} (${b.number})</option>`).join('');
    }
  }

  async loadItems() {
    if (!this.grid) return;
    const search = this.searchInput ? this.searchInput.value : '';
    const type = this.filterType ? this.filterType.value : '';
    const status = this.filterStatus ? this.filterStatus.value : '';

    let query = [];
    if (search) query.push(`search=${encodeURIComponent(search)}`);
    if (type) query.push(`type=${encodeURIComponent(type)}`);
    if (status) query.push(`status=${encodeURIComponent(status)}`);

    const res = await api.getLostFound(query.join('&'));
    if (!res.success || !res.items) return;

    this.grid.innerHTML = '';
    if (res.items.length === 0) {
      this.grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎒</div>
          <p>No matching belongings found on the board.</p>
        </div>
      `;
      return;
    }

    res.items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'lostfound-card';

      const statusBadge = `<span class="lostfound-badge ${item.status.toLowerCase()}">${item.status}</span>`;
      const isClaimed = item.status === 'Claimed';

      card.innerHTML = `
        <img src="${item.photoUrl}" alt="${item.title}" class="lostfound-photo" onerror="this.src='https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80'">
        <div class="lostfound-body">
          ${statusBadge}
          <h4 style="font-size: 1.05rem; font-weight: 800; color: #1e3a8a; margin-bottom: 0.35rem;">${item.title}</h4>
          <p style="font-size: 0.825rem; color: #475569; margin-bottom: 0.75rem; flex: 1;">${item.description}</p>
          
          <div style="font-size: 0.75rem; color: #64748b; display: flex; flex-direction: column; gap: 0.2rem; margin-bottom: 0.85rem; border-top: 1px dashed #e2e8f0; padding-top: 0.5rem;">
            <div><b>Bus:</b> ${item.busNumber}</div>
            <div><b>Date:</b> ${item.tripDate}</div>
            <div><b>Location:</b> ${item.seatLocation || 'Cabin'}</div>
            <div><b>Reported By:</b> ${item.reportedByName} (${item.reportedByPhone})</div>
          </div>

          ${!isClaimed ? `<button class="btn btn-secondary btn-sm" data-claim-id="${item.id}" style="width: 100%;">Verify & Claim</button>` : `<span style="font-size: 0.75rem; color: #15803d; font-weight: 700; text-align: center;">✓ Returned to Owner</span>`}
        </div>
      `;

      const claimBtn = card.querySelector(`[data-claim-id="${item.id}"]`);
      if (claimBtn) {
        claimBtn.addEventListener('click', async () => {
          const notes = prompt('Enter Student/Faculty verification ID to claim this item:', 'Verified with Student ID');
          if (notes) {
            const user = auth.getUser();
            await api.claimItem(item.id, { claimedBy: user.name, notes });
            alert('Item marked as Claimed & Returned.');
            this.loadItems();
          }
        });
      }

      this.grid.appendChild(card);
    });
  }

  async handleSubmit(e) {
    e.preventDefault();
    const type = document.getElementById('lfItemType').value;
    const title = document.getElementById('lfTitle').value;
    const category = document.getElementById('lfCategory').value;
    const busNumber = document.getElementById('lfBusSelect').value;
    const tripDate = document.getElementById('lfTripDate').value;
    const seatLocation = document.getElementById('lfSeatLocation').value;
    const description = document.getElementById('lfDescription').value;
    const fileInput = document.getElementById('lfPhotoFile');

    const user = auth.getUser();

    let photoUrl = '';
    // Read local image as DataURL (Base64) to simulate Firebase Storage upload
    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      photoUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (evt) => resolve(evt.target.result);
        reader.readAsDataURL(file);
      });
    }

    const payload = {
      type,
      title,
      category,
      busNumber,
      tripDate,
      seatLocation,
      description,
      photoUrl,
      reportedByName: user.name,
      reportedByPhone: user.phone,
      reportedByEmail: user.email
    };

    const res = await api.createLostFound(payload);
    if (res.success) {
      alert('Belonging posted to the community Lost & Found board!');
      this.modal.classList.remove('active');
      e.target.reset();
      this.loadItems();
    } else {
      alert(`Error: ${res.message}`);
    }
  }
}

export const lostFoundView = new LostFoundViewController();
