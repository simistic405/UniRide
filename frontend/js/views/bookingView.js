// frontend/js/views/bookingView.js
import { api } from '../api.js';
import { auth } from '../auth.js';
import { SeatLayoutComponent } from '../components/seatLayout.js';
import { createCrowdBadge } from '../components/crowdBadge.js';
import { sound } from '../audio.js';

class BookingViewController {
  constructor() {
    this.tripSelect = document.getElementById('bookingTripSelect');
    this.crowdBadgeContainer = document.getElementById('bookingTripCrowdBadge');
    this.selectedSeatLabel = document.getElementById('selectedSeatLabel');
    this.confirmBtn = document.getElementById('btnConfirmSeatBooking');
    this.ticketsContainer = document.getElementById('myTicketsContainer');

    this.seatLayout = null;
    this.currentTripId = null;
    this.selectedSeat = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    this.seatLayout = new SeatLayoutComponent('busSeatMatrix', (seat) => {
      this.selectedSeat = seat;
      this.selectedSeatLabel.innerText = seat || 'None';
      this.confirmBtn.disabled = !seat;
    });

    if (this.tripSelect) {
      this.tripSelect.addEventListener('change', (e) => {
        this.loadTripDetails(e.target.value);
      });
    }

    if (this.confirmBtn) {
      this.confirmBtn.addEventListener('click', () => this.handleConfirmBooking());
    }

    await this.loadTripsDropdown();
    await this.loadMyTickets();

    this.initialized = true;
  }

  async loadTripsDropdown() {
    const res = await api.getTrips();
    if (!res.success || !res.trips) return;

    this.tripSelect.innerHTML = '';
    res.trips.forEach((t, idx) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.innerText = `${t.tripCode} | ${t.routeName} (${t.departureTime})`;
      if (idx === 0) opt.selected = true;
      this.tripSelect.appendChild(opt);
    });

    if (res.trips.length > 0) {
      this.loadTripDetails(res.trips[0].id);
    }
  }

  async loadTripDetails(tripId) {
    this.currentTripId = tripId;
    this.selectedSeat = null;
    this.selectedSeatLabel.innerText = 'None';
    this.confirmBtn.disabled = true;

    const res = await api.getTrip(tripId);
    if (!res.success || !res.trip) return;

    const trip = res.trip;
    // Update crowd badge
    this.crowdBadgeContainer.innerHTML = createCrowdBadge(trip.crowdLevel, trip.occupancyPercentage);

    // Render seats
    this.seatLayout.render(trip.bookedSeats || [], trip);
  }

  async handleConfirmBooking() {
    if (!this.currentTripId || !this.selectedSeat) return;

    const user = auth.getUser();
    if (!user) {
      alert('Please select an active user persona first.');
      return;
    }

    const payload = {
      tripId: this.currentTripId,
      userId: user.id,
      seatNumber: this.selectedSeat,
      boardingStop: 'University Campus Main Gate',
      dropoffStop: 'End Destination'
    };

    const res = await api.createBooking(payload);
    if (res.success) {
      sound.playNotificationChime();
      alert(`🎉 Boarding Pass Confirmed! Seat ${this.selectedSeat} is reserved.`);
      this.loadTripDetails(this.currentTripId);
      this.loadMyTickets();
    } else {
      alert(`Booking failed: ${res.message}`);
    }
  }

  async loadMyTickets() {
    if (!this.ticketsContainer) return;
    const user = auth.getUser();
    if (!user) return;

    const res = await api.getBookings(`userId=${user.id}`);
    if (!res.success || !res.bookings || res.bookings.length === 0) {
      this.ticketsContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
          <div style="font-size: 2rem; margin-bottom: 0.5rem;">🎟️</div>
          <p>No active boarding passes found for ${user.name}.</p>
          <small>Select a trip on the left and choose a seat to book.</small>
        </div>
      `;
      return;
    }

    this.ticketsContainer.innerHTML = '';
    res.bookings.forEach(bkg => {
      const isCancelled = bkg.status === 'Cancelled';
      const ticketEl = document.createElement('div');
      ticketEl.className = 'ticket-pass';
      if (isCancelled) {
        ticketEl.style.opacity = '0.6';
        ticketEl.style.filter = 'grayscale(1)';
      }

      ticketEl.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
          <div>
            <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.85;">Digital University Boarding Pass</div>
            <h4 style="font-size: 1.15rem; font-weight: 800;">${bkg.routeName}</h4>
          </div>
          <span style="background: rgba(255,255,255,0.2); padding: 3px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: 700;">
            ${bkg.status}
          </span>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; font-size: 0.85rem; margin-bottom: 1rem; border-top: 1px dashed rgba(255,255,255,0.3); border-bottom: 1px dashed rgba(255,255,255,0.3); padding: 0.75rem 0;">
          <div><b>Seat:</b> <span style="font-size: 1.1rem; color: #fde047;">${bkg.seatNumber}</span></div>
          <div><b>Bus:</b> ${bkg.busNumber}</div>
          <div><b>Passenger:</b> ${bkg.userName}</div>
          <div><b>Pass Code:</b> ${bkg.bookingCode}</div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="font-size: 0.75rem; opacity: 0.9;">
            QR: <code>${bkg.qrCode}</code>
          </div>
          ${!isCancelled ? `<button class="btn btn-secondary btn-sm" style="background: #ffffff; color: #dc2626; border: none;" data-cancel-id="${bkg.id}">Cancel Seat</button>` : '<span style="font-size: 0.8rem;">Seat Released</span>'}
        </div>
      `;

      const cancelBtn = ticketEl.querySelector('[data-cancel-id]');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', async () => {
          if (confirm(`Are you sure you want to cancel your reservation for Seat ${bkg.seatNumber}?`)) {
            const cancelRes = await api.cancelBooking(bkg.id);
            if (cancelRes.success) {
              alert('Reservation cancelled and seat freed.');
              this.loadMyTickets();
              if (this.currentTripId) this.loadTripDetails(this.currentTripId);
            }
          }
        });
      }

      this.ticketsContainer.appendChild(ticketEl);
    });
  }
}

export const bookingView = new BookingViewController();
