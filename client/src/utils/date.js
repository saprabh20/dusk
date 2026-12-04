import { differenceInCalendarDays, format, formatDistanceToNowStrict, isToday, isTomorrow, parseISO } from 'date-fns';

// Due dates are plain YYYY-MM-DD values. parseISO reads them as *local* midnight;
// `new Date('2026-12-03')` would read UTC midnight and show the wrong day west of UTC.
const toDate = (value) => (typeof value === 'string' ? parseISO(value) : new Date(value));

export const todayKey = () => format(new Date(), 'yyyy-MM-dd');

export const formatRelativeTime = (value) => {
  if (!value) return 'just now';
  return formatDistanceToNowStrict(new Date(value), { addSuffix: true });
};

export const formatDateLabel = (value) => {
  if (!value) return 'No due date';
  const date = toDate(value);
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'MMM d');
};

export const daysUntil = (value) => (value ? differenceInCalendarDays(toDate(value), new Date()) : null);

export const getDueDateState = (value, status) => {
  if (!value) return { label: 'No date', tone: 'text-mist-500', isOverdue: false };
  if (status === 'done') return { label: formatDateLabel(value), tone: 'text-mist-400', isOverdue: false };

  const diff = daysUntil(value);
  if (diff < 0) return { label: `${formatDateLabel(value)} · overdue`, tone: 'text-rose-300', isOverdue: true };
  if (diff <= 2) return { label: formatDateLabel(value), tone: 'text-amber-200', isOverdue: false };
  return { label: formatDateLabel(value), tone: 'text-mist-300', isOverdue: false };
};
