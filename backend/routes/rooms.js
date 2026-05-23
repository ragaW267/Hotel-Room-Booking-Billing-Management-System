const express = require('express');
const router = express.Router();
const db = require('../db');

function getSyncRoomStatus() {
  return require('./bookings').syncRoomStatus;
}

function getNextRoomId(callback) {
  db.query(
    "SELECT room_id FROM room ORDER BY room_id DESC LIMIT 1",
    (err, results) => {
      if (err) return callback(err);
      if (results.length === 0) return callback(null, 'R001');
      const last = results[0].room_id;
      const num = parseInt(last.replace(/\D/g, ''), 10) + 1;
      callback(null, 'R' + String(num).padStart(3, '0'));
    }
  );
}

router.get('/', (req, res) => {
  const syncRoomStatus = getSyncRoomStatus();

  syncRoomStatus((syncErr) => {
    if (syncErr) {
      console.error('GET /rooms sync error:', syncErr.message);
    }

    const { type, status, field, value } = req.query;

    let sql = 'SELECT * FROM room';
    const conditions = [];
    const params = [];

    if (type) {
      conditions.push('room_type = ?');
      params.push(type);
    }

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (field && value) {
      if (field === 'room_no') {
        conditions.push('room_no LIKE ?');
        params.push(`%${value}%`);
      } else if (field === 'room_id') {
        conditions.push('room_id LIKE ?');
        params.push(`%${value}%`);
      }
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    db.query(sql, params, (err, results) => {
      if (err) {
        console.error('GET /rooms error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json(results);
    });
  });
});

router.get('/:id', (req, res) => {
  db.query('SELECT * FROM room WHERE room_id = ?', [req.params.id], (err, results) => {
    if (err) {
      console.error('GET /rooms/:id error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }
    res.json(results[0]);
  });
});

router.post('/', (req, res) => {
  const { room_no, room_type, status, price_per_day } = req.body;

  getNextRoomId((err, roomId) => {
    if (err) {
      console.error('POST /rooms ID gen error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO room (room_id, room_no, room_type, status, price_per_day) VALUES (?, ?, ?, ?, ?)',
      [roomId, room_no, room_type, status || 'Available', price_per_day],
      (err2) => {
        if (err2) {
          console.error('POST /rooms error:', err2.message);
          return res.status(500).json({ error: err2.message });
        }
        res.status(201).json({
          room_id: roomId,
          room_no,
          room_type,
          status: status || 'Available',
          price_per_day,
        });
      }
    );
  });
});

router.put('/:id', (req, res) => {
  const { room_no, room_type, status, price_per_day } = req.body;

  db.query(
    'UPDATE room SET room_no = ?, room_type = ?, status = ?, price_per_day = ? WHERE room_id = ?',
    [room_no, room_type, status, price_per_day, req.params.id],
    (err) => {
      if (err) {
        console.error('PUT /rooms/:id error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json({ room_id: req.params.id, room_no, room_type, status, price_per_day });
    }
  );
});

router.put('/:id/status', (req, res) => {
  const { status } = req.body;
  const roomId = req.params.id;

  if (!['Available', 'Maintenance'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Only "Available" or "Maintenance" allowed.' });
  }

  db.query('SELECT status FROM room WHERE room_id = ?', [roomId], (err, results) => {
    if (err) {
      console.error('PUT /rooms/:id/status error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (results[0].status === 'Occupied') {
      return res.status(403).json({ error: 'Cannot change status of an occupied room. Guest must check out first.' });
    }

    db.query('UPDATE room SET status = ? WHERE room_id = ?', [status, roomId], (err2) => {
      if (err2) {
        console.error('PUT /rooms/:id/status update error:', err2.message);
        return res.status(500).json({ error: err2.message });
      }
      res.json({ room_id: roomId, status });
    });
  });
});

router.delete('/:id', (req, res) => {
  db.query('DELETE FROM room WHERE room_id = ?', [req.params.id], (err) => {
    if (err) {
      console.error('DELETE /rooms/:id error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true });
  });
});

module.exports = router;
