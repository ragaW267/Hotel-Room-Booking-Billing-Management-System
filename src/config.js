const config = {
  BASE_URL: 'http://localhost:5000/api',
  
  TAX_RATES: {
    GST_10: 0.10,
    GST_18: 0.18,
  },

  ROOM_STATUS: {
    AVAILABLE: 'Available',
    OCCUPIED: 'Occupied',
    MAINTENANCE: 'Maintenance',
  },

  ROOM_TYPES: ['Single', 'Double', 'Suite', 'Deluxe', 'Presidential'],

  STAFF_ROLES: ['Receptionist', 'Manager', 'Housekeeping', 'Concierge', 'Bellboy'],
};

export default config;
