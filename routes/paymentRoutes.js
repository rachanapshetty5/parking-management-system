const express = require('express');
const router = express.Router();
const pool = require('../db');

// Vehicles currently parked
router.get('/active', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        pr.record_id,
        v.vehicle_id,
        v.vehicle_number,
        o.name AS owner_name,
        s.slot_number,
        pr.entry_time
      FROM parking_records pr
      JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
      JOIN owners o ON o.owner_id = v.owner_id
      JOIN parking_slots s ON s.slot_id = pr.slot_id
      WHERE pr.exit_time IS NULL
      ORDER BY pr.record_id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching active vehicles:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Payment history
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.payment_id,
        p.amount,
        p.method,
        p.payment_time,
        v.vehicle_number,
        o.name AS owner_name,
        s.slot_number
      FROM payments p
      JOIN parking_records pr ON pr.payment_id = p.payment_id
      JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
      JOIN owners o ON o.owner_id = v.owner_id
      JOIN parking_slots s ON s.slot_id = pr.slot_id
      ORDER BY p.payment_id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Get Payments Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;