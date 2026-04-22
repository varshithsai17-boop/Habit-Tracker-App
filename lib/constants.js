export const TRACKER_TYPES = {
  FITNESS: 'fitness',
  NOFAP: 'nofap',
  DIET: 'diet',
  GMAT: 'gmat',
};

export const TRACKER_CONFIG = {
  fitness: {
    name: 'Fitness',
    icon: 'dumbbell.fill',
    iconBg: 'var(--fitness-color)',
    ringColor: '#007AFF',
    ringColorDark: '#0A84FF',
    color: 'var(--fitness-color)',
    path: '/fitness',
  },
  nofap: {
    name: 'No Fap',
    icon: 'brain.fill',
    iconBg: 'var(--nofap-color)',
    ringColor: '#AF52DE',
    ringColorDark: '#BF5AF2',
    color: 'var(--nofap-color)',
    path: '/nofap',
  },
  diet: {
    name: 'Diet',
    icon: 'fork.knife.fill',
    iconBg: 'var(--diet-color)',
    ringColor: '#34C759',
    ringColorDark: '#30D158',
    color: 'var(--diet-color)',
    path: '/diet',
  },
  gmat: {
    name: 'GMAT',
    icon: 'book.fill',
    iconBg: 'var(--gmat-color)',
    ringColor: '#FF9500',
    ringColorDark: '#FF9F0A',
    color: 'var(--gmat-color)',
    path: '/gmat',
  },
};

export const GOAL_PERIODS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
];

export const METRIC_TYPES = [
  { value: 'count', label: 'Count' },
  { value: 'hours', label: 'Hours' },
  { value: 'streak', label: 'Streak (days)' },
  { value: 'consistency', label: 'Consistency (%)' },
  { value: 'macro', label: 'Macro target' },
  { value: 'water', label: 'Water (ml)' },
];

export const AI_TONES = [
  { value: 'normal', label: 'Normal', description: 'Balanced feedback with encouragement' },
  { value: 'strict', label: 'Strict', description: 'Direct, no sugar-coating' },
  { value: 'brutal', label: 'Brutal', description: 'Harsh, confrontational feedback' },
];

export const MEAL_TYPES = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
  { value: 'other', label: 'Other' },
];

export const DEFAULT_POINTS_RULES = [
  { rule_name: 'Fitness: Log workout day', tracker_type: 'fitness', event_type: 'daily_log', points: 10, description: 'Log at least one workout' },
  { rule_name: 'Fitness: Extra workout', tracker_type: 'fitness', event_type: 'extra_workout', points: 5, description: 'Each additional workout type in a day' },
  { rule_name: 'Fitness: Weekly consistency', tracker_type: 'fitness', event_type: 'weekly_consistency', points: 25, description: '5+ workout days in a week' },
  { rule_name: 'No Fap: Clean day', tracker_type: 'nofap', event_type: 'clean_day', points: 15, description: 'Zero count for the day' },
  { rule_name: 'No Fap: Relapse penalty', tracker_type: 'nofap', event_type: 'relapse', points: -5, description: 'Per count above zero' },
  { rule_name: 'Diet: Log meals', tracker_type: 'diet', event_type: 'daily_log', points: 10, description: 'Log at least one meal' },
  { rule_name: 'Diet: Water goal', tracker_type: 'diet', event_type: 'water_goal', points: 5, description: 'Hit 3L water target' },
  { rule_name: 'GMAT: Study session', tracker_type: 'gmat', event_type: 'study_session', points: 5, description: 'Per hour studied (rounded)' },
  { rule_name: 'Overall: All trackers filled', tracker_type: 'overall', event_type: 'all_filled', points: 20, description: 'All 4 trackers logged in one day' },
  { rule_name: 'Overall: Goal completed', tracker_type: 'overall', event_type: 'goal_complete', points: 50, description: 'Complete any goal' },
  { rule_name: 'Overall: 7-day streak', tracker_type: 'overall', event_type: 'streak_7', points: 30, description: '7 consecutive days all filled' },
  { rule_name: 'Overall: 30-day streak', tracker_type: 'overall', event_type: 'streak_30', points: 100, description: '30 consecutive days all filled' },
];
