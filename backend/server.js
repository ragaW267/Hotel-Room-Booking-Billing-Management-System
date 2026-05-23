const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

const guestsRouter = require('./routes/guests');
const roomsRouter = require('./routes/rooms');
const bookingsRouter = require('./routes/bookings');
const billingRouter = require('./routes/billing');
const paymentsRouter = require('./routes/payments');
const staffRouter = require('./routes/staff');

app.use('/api/guests', guestsRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/billing', billingRouter);
app.use('/api/invoices', billingRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/staff', staffRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Hotel Management API is running' });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🏨 Hotel Management Server running on http://localhost:${PORT}`);
});
