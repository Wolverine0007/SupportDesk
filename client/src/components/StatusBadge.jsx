const STATUS_LABELS = {
  open: 'Open',
  'in-progress': 'In Progress',
  resolved: 'Resolved',
};

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function StatusBadge({ status }) {
  const safe = status || 'open';
  return (
    <span className={`sd-badge sd-badge-${safe}`}>
      {STATUS_LABELS[safe] || safe}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const safe = priority || 'medium';
  return (
    <span className={`sd-badge sd-badge-${safe}`}>
      {PRIORITY_LABELS[safe] || safe}
    </span>
  );
}

export default StatusBadge;
