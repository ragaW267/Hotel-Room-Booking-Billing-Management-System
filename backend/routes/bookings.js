const express = require('express');
const router = express.Router();
const db = require('../db');

function getNextBookingId(callback) {
  db.query(
    "SELECT booking_id FROM booking ORDER BY booking_id DESC LIMIT 1",
    (err, results) => {
      if (err) return callback(err);
      if (results.length === 0) return callback(null, 'B001');
      const last = results[0].booking_id;
      const num = parseInt(last.replace(/\D/g, ''), 10) + 1;
      callback(null, 'B' + String(num).padStart(3, '0'));
    }
  );
}

function syncRoomStatus(callback) {
  const sqlOccupied = `
    UPDATE room r
    JOIN booking b ON r.room_id = b.room_id
    SET r.status = 'Occupied'
    WHERE CURDATE() >= DATE(b.check_in_date) AND CURDATE() <= DATE(b.check_out_date)
  `;

  const sqlMaintenance = `
    UPDATE room r
    JOIN booking b ON r.room_id = b.room_id
    SET r.status = 'Maintenance'
    WHERE CURDATE() > DATE(b.check_out_date)
      AND r.room_id NOT IN (
        SELECT b2.room_id FROM booking b2
        WHERE CURDATE() >= DATE(b2.check_in_date) AND CURDATE() <= DATE(b2.check_out_date)
      )
  `;

  const sqlAvailable = `
    UPDATE room r
    SET r.status = 'Available'
    WHERE r.room_id NOT IN (
        SELECT b.room_id FROM booking b
        WHERE CURDATE() >= DATE(b.check_in_date) AND CURDATE() <= DATE(b.check_out_date)
      )
      AND r.room_id NOT IN (
        SELECT b.room_id FROM booking b
        WHERE CURDATE() > DATE(b.check_out_date)
          AND b.room_id NOT IN (
            SELECT b2.room_id FROM booking b2
            WHERE CURDATE() >= DATE(b2.check_in_date) AND CURDATE() <= DATE(b2.check_out_date)
          )
      )
  `;

  db.query(sqlOccupied, (err1) => {
    if (err1) {
      console.error('syncRoomStatus — Occupied step error:', err1.message);
      return callback(err1);
    }
    db.query(sqlMaintenance, (err2) => {
      if (err2) {
        console.error('syncRoomStatus — Maintenance step error:', err2.message);
        return callback(err2);
      }
      db.query(sqlAvailable, (err3) => {
        if (err3) {
          console.error('syncRoomStatus — Available step error:', err3.message);
          return callback(err3);
        }
        callback(null);
      });
    });
  });
}

router.syncRoomStatus = syncRoomStatus;

router.get('/', (req, res) => {
  syncRoomStatus((syncErr) => {
    if (syncErr) {
      console.error('GET /bookings sync error:', syncErr.message);
    }

    const { field, value } = req.query;

    let sql = `
      SELECT 
        b.booking_id, b.guest_id, b.room_id, b.staff_id,
        b.check_in_date, b.check_out_date,
        r.room_no, r.room_type, r.price_per_day,
        s.staff_name, s.role,
        i.name AS guest_name,
        gb.booking_name AS group_name
      FROM booking b
      JOIN room r ON b.room_id = r.room_id
      JOIN staff s ON b.staff_id = s.staff_id
      LEFT JOIN individual i ON b.guest_id = i.guest_id
      LEFT JOIN group_booking gb ON b.guest_id = gb.guest_id
    `;

    const conditions = [];
    const params = [];

    if (field && value) {
      switch (field) {
        case 'booking_id':
          conditions.push('b.booking_id LIKE ?');
          params.push(`%${value}%`);
          break;
        case 'guest':
          conditions.push('(i.name LIKE ? OR gb.booking_name LIKE ?)');
          params.push(`%${value}%`, `%${value}%`);
          break;
        case 'room':
          conditions.push('(r.room_no LIKE ? OR r.room_type LIKE ?)');
          params.push(`%${value}%`, `%${value}%`);
          break;
        case 'check_in':
          conditions.push('DATE(b.check_in_date) = ?');
          params.push(value);
          break;
        case 'check_out':
          conditions.push('DATE(b.check_out_date) = ?');
          params.push(value);
          break;
      }
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    db.query(sql, params, (err, results) => {
      if (err) {
        console.error('GET /bookings error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json(results);
    });
  });
});

router.get('/:id', (req, res) => {
  const sql = `
    SELECT 
      b.booking_id, b.guest_id, b.room_id, b.staff_id,
      b.check_in_date, b.check_out_date,
      r.room_no, r.room_type, r.price_per_day,
      s.staff_name, s.role,
      i.name AS guest_name,
      gb.booking_name AS group_name
    FROM booking b
    JOIN room r ON b.room_id = r.room_id
    JOIN staff s ON b.staff_id = s.staff_id
    LEFT JOIN individual i ON b.guest_id = i.guest_id
    LEFT JOIN group_booking gb ON b.guest_id = gb.guest_id
    WHERE b.booking_id = ?
  `;

  db.query(sql, [req.params.id], (err, results) => {
    if (err) {
      console.error('GET /bookings/:id error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(results[0]);
  });
});

router.post('/', (req, res) => {
  const { guest_id, room_id, staff_id, check_in_date, check_out_date } = req.body;

  getNextBookingId((err, bookingId) => {
    if (err) {
      console.error('POST /bookings ID gen error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO booking (booking_id, guest_id, room_id, staff_id, check_in_date, check_out_date) VALUES (?, ?, ?, ?, ?, ?)',
      [bookingId, guest_id, room_id, staff_id, check_in_date, check_out_date],
      (err2) => {
        if (err2) {
          console.error('POST /bookings error:', err2.message);
          return res.status(500).json({ error: err2.message });
        }

        syncRoomStatus((syncErr) => {
          if (syncErr) console.error('POST /bookings sync error:', syncErr.message);

          res.status(201).json({
            booking_id: bookingId,
            guest_id, room_id, staff_id, check_in_date, check_out_date,
          });
        });
      }
    );
  });
});

router.delete('/:id', (req, res) => {
  db.query('DELETE FROM booking WHERE booking_id = ?', [req.params.id], (err) => {
    if (err) {
      console.error('DELETE /bookings/:id error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    syncRoomStatus((syncErr) => {
      if (syncErr) console.error('DELETE /bookings sync error:', syncErr.message);
      res.json({ success: true });
    });
  });
});

module.exports = router;
