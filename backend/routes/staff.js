const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  db.query('SELECT * FROM staff', (err, results) => {
    if (err) {
      console.error('GET /staff error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

module.exports = router;
