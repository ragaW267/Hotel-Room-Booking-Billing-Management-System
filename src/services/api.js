import axios from 'axios';
import config from '../config';

const api = axios.create({
  baseURL: config.BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const guestAPI = {
  getAll: (params = {}) => api.get('/guests', { params }),
  getById: (id) => api.get(`/guests/${id}`),
  create: (guestData) => api.post('/guests', guestData),
  update: (id, guestData) => api.put(`/guests/${id}`, guestData),
  delete: (id) => api.delete(`/guests/${id}`),
  search: ({ type, field, value } = {}) => {
    const params = {};
    if (type && type !== 'all') params.type = type;
    if (field && value) { params.field = field; params.value = value; }
    return api.get('/guests', { params });
  },
};

export const roomAPI = {
  getAll: (params = {}) => api.get('/rooms', { params }),
  getById: (id) => api.get(`/rooms/${id}`),
  create: (roomData) => api.post('/rooms', roomData),
  update: (id, roomData) => api.put(`/rooms/${id}`, roomData),
  updateStatus: (id, status) => api.put(`/rooms/${id}/status`, { status }),
  delete: (id) => api.delete(`/rooms/${id}`),
  search: ({ type, status, field, value } = {}) => {
    const params = {};
    if (type && type !== 'all') params.type = type;
    if (status && status !== 'all') params.status = status;
    if (field && value) { params.field = field; params.value = value; }
    return api.get('/rooms', { params });
  },
};

export const staffAPI = {
  getAll: () => api.get('/staff'),
};

export const bookingAPI = {
  getAll: (params = {}) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  create: (bookingData) => api.post('/bookings', bookingData),
  delete: (id) => api.delete(`/bookings/${id}`),
  search: ({ field, value } = {}) => {
    const params = {};
    if (field && value) { params.field = field; params.value = value; }
    return api.get('/bookings', { params });
  },
};

export const invoiceAPI = {
  getAll: (params = {}) => api.get('/invoices', { params }),
  getByBookingId: (bookingId) => api.get(`/invoices?booking_id=${bookingId}`),
  create: (invoiceData) => api.post('/invoices', invoiceData),
  search: ({ field, value } = {}) => {
    const params = {};
    if (field && value) { params.field = field; params.value = value; }
    return api.get('/invoices', { params });
  },
};

export const paymentAPI = {
  getAll: (params = {}) => api.get('/payments', { params }),
  getByInvoice: (invoiceNo) => api.get(`/payments?invoice_no=${invoiceNo}`),
  create: (paymentData) => api.post('/payments', paymentData),
  search: ({ field, value } = {}) => {
    const params = {};
    if (field && value) { params.field = field; params.value = value; }
    return api.get('/payments', { params });
  },
};

export default api;
