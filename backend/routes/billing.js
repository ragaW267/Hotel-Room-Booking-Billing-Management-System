const express = require('express');
const router = express.Router();
const db = require('../db');

function getNextInvoiceNo(callback) {
  db.query(
    "SELECT invoice_no FROM invoice ORDER BY invoice_no DESC LIMIT 1",
    (err, results) => {
      if (err) return callback(err);
      if (results.length === 0) return callback(null, 'INV001');
      const last = results[0].invoice_no;
      const num = parseInt(last.replace(/\D/g, ''), 10) + 1;
      callback(null, 'INV' + String(num).padStart(3, '0'));
    }
  );
}

router.get('/', (req, res) => {
  const { field, value } = req.query;

  let sql = `
    SELECT 
      inv.invoice_no, inv.booking_id, inv.total_amount, inv.tax,
      b.guest_id, b.room_id, b.check_in_date, b.check_out_date,
      i.name AS guest_name,
      gb.booking_name AS group_name
    FROM invoice inv
    JOIN booking b ON inv.booking_id = b.booking_id
    LEFT JOIN individual i ON b.guest_id = i.guest_id
    LEFT JOIN group_booking gb ON b.guest_id = gb.guest_id
  `;

  const conditions = [];
  const params = [];

  if (field && value) {
    switch (field) {
      case 'invoice_no':
        conditions.push('inv.invoice_no LIKE ?');
        params.push(`%${value}%`);
        break;
      case 'guest':
        conditions.push('(i.name LIKE ? OR gb.booking_name LIKE ?)');
        params.push(`%${value}%`, `%${value}%`);
        break;
      case 'booking_id':
        conditions.push('inv.booking_id LIKE ?');
        params.push(`%${value}%`);
        break;
    }
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('GET /billing error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

router.post('/', (req, res) => {
  const { booking_id, total_amount, tax } = req.body;

  getNextInvoiceNo((err, invoiceNo) => {
    if (err) {
      console.error('POST /billing ID gen error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO invoice (invoice_no, booking_id, total_amount, tax) VALUES (?, ?, ?, ?)',
      [invoiceNo, booking_id, total_amount, tax],
      (err2) => {
        if (err2) {
          console.error('POST /billing error:', err2.message);
          return res.status(500).json({ error: err2.message });
        }
        res.status(201).json({
          invoice_no: invoiceNo,
          booking_id, total_amount, tax,
        });
      }
    );
  });
});

module.exports = router;
