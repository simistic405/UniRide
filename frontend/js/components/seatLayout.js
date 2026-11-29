// frontend/js/components/seatLayout.js
// Feature 2: Interactive 32-Seat Bus Layout Component

import { auth } from '../auth.js';

export class SeatLayoutComponent {
  constructor(containerId, onSeatSelected) {
    this.container = document.getElementById(containerId);
    this.onSeatSelected = onSeatSelected;
    this.selectedSeat = null;
    this.bookedSeats = [];
  }

  render(bookedSeats = [], currentTrip = null) {
    if (!this.container) return;
    this.bookedSeats = bookedSeats || [];
    this.selectedSeat = null;
    this.container.innerHTML = '';

    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const userRole = auth.getRole();

    rows.forEach(rowLetter => {
      const rowEl = document.createElement('div');
      rowEl.className = 'seat-row';

      // Left 2 seats
      const seat1 = this.createSeatBtn(`${rowLetter}1`, rowLetter, userRole);
      const seat2 = this.createSeatBtn(`${rowLetter}2`, rowLetter, userRole);

      // Center Aisle
      const aisle = document.createElement('div');
      aisle.className = 'seat-aisle';
      aisle.innerText = rowLetter;

      // Right 2 seats
      const seat3 = this.createSeatBtn(`${rowLetter}3`, rowLetter, userRole);
      const seat4 = this.createSeatBtn(`${rowLetter}4`, rowLetter, userRole);

      rowEl.appendChild(seat1);
      rowEl.appendChild(seat2);
      rowEl.appendChild(aisle);
      rowEl.appendChild(seat3);
      rowEl.appendChild(seat4);

      this.container.appendChild(rowEl);
    });
  }

  createSeatBtn(seatCode, rowLetter, userRole) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seat-btn';
    btn.innerText = seatCode;
    btn.setAttribute('data-seat', seatCode);

    const isBooked = this.bookedSeats.includes(seatCode);
    const isFacultyRow = rowLetter === 'A';

    if (isFacultyRow) {
      btn.classList.add('faculty');
      btn.title = "Reserved for Faculty & Distinguished Members";
    }

    if (isBooked) {
      btn.classList.add('booked');
      btn.disabled = true;
      btn.title = `Seat ${seatCode} is already booked`;
    } else {
      btn.addEventListener('click', () => {
        // Enforce faculty row rule
        if (isFacultyRow && userRole === 'Student') {
          alert('Note: Row A is designated as Faculty Reserved. As a Student, please select Rows B through H.');
          return;
        }

        // Toggle selection
        const previous = this.container.querySelector('.seat-btn.selected');
        if (previous) {
          previous.classList.remove('selected');
        }

        if (this.selectedSeat === seatCode) {
          this.selectedSeat = null;
          if (this.onSeatSelected) this.onSeatSelected(null);
        } else {
          this.selectedSeat = seatCode;
          btn.classList.add('selected');
          if (this.onSeatSelected) this.onSeatSelected(seatCode);
        }
      });
    }

    return btn;
  }
}
