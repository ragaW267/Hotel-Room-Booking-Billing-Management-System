const express = require('express');
const router = express.Router();
const db = require('../db');

function getNextGuestId(callback) {
  db.query(
    "SELECT guest_id FROM guest ORDER BY guest_id DESC LIMIT 1",
    (err, results) => {
      if (err) return callback(err);
      if (results.length === 0) return callback(null, 'G001');
      const last = results[0].guest_id;
      const num = parseInt(last.replace(/\D/g, ''), 10) + 1;
      callback(null, 'G' + String(num).padStart(3, '0'));
    }
  );
}

router.get('/', (req, res) => {
  const { type, field, value } = req.query;

  let sql = `
    SELECT 
      g.guest_id, g.phone, g.email,
      i.name, i.id_proof,
      gb.booking_name, gb.booking_person_id, gb.no_of_people
    FROM guest g
    LEFT JOIN individual i ON g.guest_id = i.guest_id
    LEFT JOIN group_booking gb ON g.guest_id = gb.guest_id
  `;

  const conditions = [];
  const params = [];

  if (type === 'individual') {
    conditions.push('i.name IS NOT NULL');
  } else if (type === 'group') {
    conditions.push('gb.booking_name IS NOT NULL');
  }

  if (field && value) {
    if (field === 'name') {
      conditions.push('(i.name LIKE ? OR gb.booking_name LIKE ?)');
      params.push(`%${value}%`, `%${value}%`);
    } else if (field === 'guest_id') {
      conditions.push('g.guest_id LIKE ?');
      params.push(`%${value}%`);
    }
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('GET /guests error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    const guests = results.map((row) => ({
      ...row,
      type: row.name ? 'individual' : 'group',
    }));

    res.json(guests);
  });
});

router.get('/:id', (req, res) => {
  const sql = `
    SELECT 
      g.guest_id, g.phone, g.email,
      i.name, i.id_proof,
      gb.booking_name, gb.booking_person_id, gb.no_of_people
    FROM guest g
    LEFT JOIN individual i ON g.guest_id = i.guest_id
    LEFT JOIN group_booking gb ON g.guest_id = gb.guest_id
    WHERE g.guest_id = ?
  `;

  db.query(sql, [req.params.id], (err, results) => {
    if (err) {
      console.error('GET /guests/:id error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ error: 'Guest not found' });
    }

    const row = results[0];
    res.json({
      ...row,
      type: row.name ? 'individual' : 'group',
    });
  });
});

router.post('/', (req, res) => {
  const { phone, email, type, name, id_proof, booking_name, booking_person_id, no_of_people } = req.body;

  getNextGuestId((err, guestId) => {
    if (err) {
      console.error('POST /guests ID gen error:', err.message);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO guest (guest_id, phone, email) VALUES (?, ?, ?)',
      [guestId, phone, email],
      (err2) => {
        if (err2) {
          console.error('POST /guests error:', err2.message);
          return res.status(500).json({ error: err2.message });
        }

        if (type === 'individual') {
          db.query(
            'INSERT INTO individual (guest_id, name, id_proof) VALUES (?, ?, ?)',
            [guestId, name, id_proof],
            (err3) => {
              if (err3) {
                console.error('POST /guests individual error:', err3.message);
                return res.status(500).json({ error: err3.message });
              }
              res.status(201).json({ guest_id: guestId, phone, email, type, name, id_proof });
            }
          );
        } else {
          db.query(
            'INSERT INTO group_booking (guest_id, booking_name, booking_person_id, no_of_people) VALUES (?, ?, ?, ?)',
            [guestId, booking_name, booking_person_id, no_of_people],
            (err3) => {
              if (err3) {
                console.error('POST /guests group error:', err3.message);
                return res.status(500).json({ error: err3.message });
              }
              res.status(201).json({ guest_id: guestId, phone, email, type, booking_name, booking_person_id, no_of_people });
            }
          );
        }
      }
    );
  });
});

router.delete('/:id', (req, res) => {
  const guestId = req.params.id;

  db.query('DELETE FROM individual WHERE guest_id = ?', [guestId], () => {
    db.query('DELETE FROM group_booking WHERE guest_id = ?', [guestId], () => {
      db.query('DELETE FROM guest WHERE guest_id = ?', [guestId], (err) => {
        if (err) {
          console.error('DELETE /guests/:id error:', err.message);
          return res.status(500).json({ error: err.message });
        }
        res.json({ success: true });
      });
    });
  });
});

module.exports = router;
