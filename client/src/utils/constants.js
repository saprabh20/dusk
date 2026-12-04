export const STATUS_COLUMNS = [
  { id: 'todo', title: 'To Do', hint: 'Ideas waiting their turn', color: '#a99cff' },
  { id: 'in_progress', title: 'In Progress', hint: 'Hands on the work', color: '#5cc8ff' },
  { id: 'in_review', title: 'In Review', hint: 'A second pair of eyes', color: '#ffb454' },
  { id: 'done', title: 'Done', hint: 'Shipped and celebrated', color: '#4ade9b' },
];

export const PRIORITIES = [
  { id: 'high', title: 'High', color: '#ff6b8b' },
  { id: 'medium', title: 'Medium', color: '#ffb454' },
  { id: 'low', title: 'Low', color: '#4ade9b' },
];

export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((priority) => [priority.id, priority]));

export const SWATCHES = ['#8b7bff', '#ff5fa2', '#ff8a5b', '#ffb454', '#4ade9b', '#5cc8ff', '#e879f9', '#94a3b8'];

export const LIMITS = {
  title: 200,
  description: 5000,
  comment: 2000,
  name: 50,
};

// Only ever render colours we know are a safe #rrggbb value.
export const safeColor = (value, fallback = '#8b7bff') => (/^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback);
