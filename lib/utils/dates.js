import { format, subDays, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, differenceInDays, isToday, isSameDay, parseISO } from 'date-fns';

export { format, subDays, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, differenceInDays, isToday, isSameDay, parseISO };

export function formatDate(date) {
  return format(new Date(date), 'yyyy-MM-dd');
}

export function formatDisplayDate(date) {
  return format(new Date(date), 'MMM d, yyyy');
}

export function formatShortDate(date) {
  return format(new Date(date), 'MMM d');
}

export function formatDayName(date) {
  return format(new Date(date), 'EEE');
}

export function formatDayNumber(date) {
  return format(new Date(date), 'd');
}

export function getWeekDays(date) {
  const start = startOfWeek(new Date(date), { weekStartsOn: 1 });
  const end = endOfWeek(new Date(date), { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

export function getDateRange(preset) {
  const today = new Date();
  switch (preset) {
    case '7d':
      return { start: subDays(today, 6), end: today };
    case '30d':
      return { start: subDays(today, 29), end: today };
    case '90d':
      return { start: subDays(today, 89), end: today };
    case 'thisWeek':
      return { start: startOfWeek(today, { weekStartsOn: 1 }), end: today };
    case 'thisMonth':
      return { start: startOfMonth(today), end: today };
    default:
      return { start: subDays(today, 6), end: today };
  }
}

export function getDaysRemaining(endDate) {
  return Math.max(0, differenceInDays(new Date(endDate), new Date()));
}
