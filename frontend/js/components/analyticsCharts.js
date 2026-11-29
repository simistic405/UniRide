// frontend/js/components/analyticsCharts.js
// Feature 9: Chart.js Visualizations for Mobility Analytics

class AnalyticsChartsManager {
  constructor() {
    this.ridershipChart = null;
    this.occupancyChart = null;
    this.popularityChart = null;
    this.rushHoursChart = null;
  }

  renderAll(data) {
    if (!data) return;
    this.renderRidershipChart(data.ridershipTrend);
    this.renderOccupancyChart(data.busOccupancy);
    this.renderPopularityChart(data.routePopularity);
    this.renderRushHoursChart(data.peakHours);
  }

  renderRidershipChart(ridershipTrend = []) {
    const canvas = document.getElementById('ridershipChartCanvas');
    if (!canvas || !window.Chart) return;

    if (this.ridershipChart) this.ridershipChart.destroy();

    const labels = ridershipTrend.map(d => d.day);
    const studentsData = ridershipTrend.map(d => d.students);
    const facultyData = ridershipTrend.map(d => d.faculty);

    this.ridershipChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Students',
            data: studentsData,
            backgroundColor: '#3b82f6',
            borderRadius: 6
          },
          {
            label: 'Faculty & Staff',
            data: facultyData,
            backgroundColor: '#10b981',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, beginAtZero: true }
        }
      }
    });
  }

  renderOccupancyChart(busOccupancy = []) {
    const canvas = document.getElementById('occupancyChartCanvas');
    if (!canvas || !window.Chart) return;

    if (this.occupancyChart) this.occupancyChart.destroy();

    const labels = busOccupancy.map(b => b.busName.replace('Campus ', ''));
    const rates = busOccupancy.map(b => b.occupancyPercentage);
    const bgColors = busOccupancy.map(b => {
      if (b.occupancyPercentage > 85) return '#ef4444'; // Red
      if (b.occupancyPercentage >= 50) return '#f59e0b'; // Yellow
      return '#22c55e'; // Green
    });

    this.occupancyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Occupancy Rate (%)',
            data: rates,
            backgroundColor: bgColors,
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `Occupancy: ${ctx.raw}% (${busOccupancy[ctx.dataIndex].bookedSeats}/${busOccupancy[ctx.dataIndex].totalSeats} seats)`
            }
          }
        },
        scales: {
          x: { max: 100, beginAtZero: true }
        }
      }
    });
  }

  renderPopularityChart(routePopularity = []) {
    const canvas = document.getElementById('routePopularityChartCanvas');
    if (!canvas || !window.Chart) return;

    if (this.popularityChart) this.popularityChart.destroy();

    const labels = routePopularity.map(r => r.routeCode);
    const passengers = routePopularity.map(r => r.estimatedWeeklyPassengers);

    this.popularityChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: passengers,
            backgroundColor: ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'],
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  renderRushHoursChart(peakHours = []) {
    const canvas = document.getElementById('rushHoursChartCanvas');
    if (!canvas || !window.Chart) return;

    if (this.rushHoursChart) this.rushHoursChart.destroy();

    const labels = peakHours.map(p => p.hour);
    const counts = peakHours.map(p => p.riders);

    this.rushHoursChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Hourly Commuters',
            data: counts,
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#6366f1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }
}

export const analyticsCharts = new AnalyticsChartsManager();
