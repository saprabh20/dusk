import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isPast,
  isToday,
  parseISO,
} from 'date-fns';

export const formatRelativeTime = (value) => {
  if (!value) return 'just now';
  return formatDistanceToNowStrict(new Date(value), { addSuffix: true });
};

export const formatDateLabel = (value) => {
  if (!value) return 'No due date';

  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  if (isToday(date)) return 'Today';
  return format(date, 'MMM d');
};

export const getDueDateState = (value) => {
  if (!value) {
    return {
      label: 'No due date',
      tone: 'text-slate-400 bg-slate-100',
      isOverdue: false,
    };
  }

  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  const diffDays = differenceInCalendarDays(date, new Date());

  if (isPast(date) && !isToday(date)) {
    return { label: 'Overdue', tone: 'text-rose-700 bg-rose-50', isOverdue: true };
  }

  if (diffDays <= 2) {
    return { label: diffDays === 0 ? 'Due today' : 'Due soon', tone: 'text-amber-700 bg-amber-50', isOverdue: false };
  }

  return { label: formatDateLabel(date), tone: 'text-slate-600 bg-slate-100', isOverdue: false };
};

