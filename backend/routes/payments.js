const express = require('express');
const router = express.Router();
const db = require('../db');

function getNextPaymentId(callback) {
  db.query(
    "SELECT payment_id FROM payment ORDER BY payment_id DESC LIMIT 1",
    (err, results) => {
      if (err) return callback(err);
      if (results.length === 0) return callback(null, 'P001');
      const last = results[0].payment_id;
      const num = parseInt(last.replace(/\D/g, ''), 10) + 1;
      callback(null, 'P' + String(num).padStart(3, '0'));
    }
  );
}

router.get('/', (req, res) => {
  const { field, value } = req.query;

  let sql = `
    SELECT
      p.payment_id,
      p.guest_id,
      p.invoice_no,
      p.booking_id,
      p.payment_date,
      p.amount,
      inv.total_amount,
      inv.tax,
      i.name AS guest_name,
      gb.booking_name AS group_name
    FROM payment p
    JOIN invoice inv ON p.invoice_no = inv.invoice_no AND p.booking_id = inv.booking_id
    LEFT JOIN individual i ON p.guest_id = i.guest_id
    LEFT JOIN group_booking gb ON p.guest_id = gb.guest_id
  `;

  const conditions = [];
  const params = [];

  if (field && value) {
    switch (field) {
      case 'payment_id':
        conditions.push('p.payment_id LIKE ?');
        params.push(`%${value}%`);
        break;
      case 'guest':
        conditions.push('(i.name LIKE ? OR gb.booking_name LIKE ?)');
        params.push(`%${value}%`, `%${value}%`);
        break;
      case 'invoice_no':
        conditions.push('p.invoice_no LIKE ?');
        params.push(`%${value}%`);
        break;
      case 'booking_id':
        conditions.push('p.booking_id LIKE ?');
        params.push(`%${value}%`);
        break;
      case 'date':
        conditions.push('DATE(p.payment_date) = ?');
        params.push(value);
        break;
    }
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('GET /payments error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

router.post('/', (req, res) => {
  const { guest_id, invoice_no, booking_id, payment_date, amount } = req.body;

  getNextPaymentId((err, paymentId) => {
    if (err) {
      console.error('POST /payments ID gen error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO payment (payment_id, guest_id, invoice_no, booking_id, payment_date, amount) VALUES (?, ?, ?, ?, ?, ?)',
      [paymentId, guest_id, invoice_no, booking_id, payment_date, amount],
      (err2) => {
        if (err2) {
          console.error('POST /payments error:', err2.message);
          return res.status(500).json({ error: err2.message });
        }
        res.status(201).json({
          payment_id: paymentId,
          guest_id, invoice_no, booking_id, payment_date, amount,
        });
      }
    );
  });
});

module.exports = router;
