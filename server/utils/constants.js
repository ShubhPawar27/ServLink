const ROLES = {
  USER: 'user',
  PROVIDER: 'provider',
  ADMIN: 'admin',
};

const BOOKING_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

const BOOKING_STATUS_TRANSITIONS = {
  [BOOKING_STATUS.PENDING]: [BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.CANCELLED],
  [BOOKING_STATUS.ACCEPTED]: [BOOKING_STATUS.IN_PROGRESS, BOOKING_STATUS.CANCELLED],
  [BOOKING_STATUS.IN_PROGRESS]: [BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED],
  [BOOKING_STATUS.COMPLETED]: [],
  [BOOKING_STATUS.CANCELLED]: [],
};

const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Painting',
  'Carpentry',
  'AC Repair',
  'Pest Control',
  'Appliance Repair',
  'Gardening',
  'Moving & Packing',
];

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const RANKING_WEIGHTS = {
  RATING: 0.35,
  COMPLETION_RATE: 0.25,
  RESPONSE_SCORE: 0.20,
  DISTANCE_SCORE: 0.10,
  AVAILABILITY_SCORE: 0.10,
};

module.exports = {
  ROLES,
  BOOKING_STATUS,
  BOOKING_STATUS_TRANSITIONS,
  SERVICE_CATEGORIES,
  DAYS_OF_WEEK,
  RANKING_WEIGHTS,
};
