// frontend/js/components/crowdBadge.js
// Feature 15: Bus Crowd Level Indicator Badges

export function createCrowdBadge(level = 'Low', percentage = null) {
  const normalized = (level || 'Low').toLowerCase();
  let badgeClass = 'low';
  let label = 'Low Crowd (<50%)';

  if (normalized === 'moderate' || (percentage !== null && percentage >= 50 && percentage <= 85)) {
    badgeClass = 'moderate';
    label = percentage !== null ? `Moderate (${percentage}%)` : 'Moderate (50%-85%)';
  } else if (normalized === 'high' || (percentage !== null && percentage > 85)) {
    badgeClass = 'high';
    label = percentage !== null ? `High / Full (${percentage}%)` : 'High / Full (>85%)';
  } else {
    badgeClass = 'low';
    label = percentage !== null ? `Low Crowd (${percentage}%)` : 'Low Crowd (<50%)';
  }

  return `<span class="crowd-badge ${badgeClass}">${label}</span>`;
}
