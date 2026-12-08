const express = require('express');
const router = express.Router();
const pool = require('../db');

// All slots
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM parking_slots ORDER BY slot_id ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching slots' });
  }
});

// Available slots
router.get('/available-slots', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM parking_slots WHERE is_available = true ORDER BY slot_id ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching available slots' });
  }
});

// Add slot
router.post('/', async (req, res) => {
  const slot_number = String(req.body.slot_number || '').trim();
  if (!slot_number) return res.status(400).json({ error: 'Slot number is required' });
  if (slot_number.length > 10) {
    return res.status(400).json({ error: 'Slot number is too long (max 10 characters)' });
  }
  try {
    await pool.query(
      'INSERT INTO parking_slots (slot_number, is_available) VALUES ($1, true)',
      [slot_number]
    );
    res.status(201).json({ message: 'Slot added successfully' });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'This slot number already exists' });
    console.error(err);
    res.status(500).json({ error: 'Error adding slot' });
  }
});

// Update slot status
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { is_available } = req.body;
  if (typeof is_available !== 'boolean') {
    return res.status(400).json({ error: 'is_available must be true or false' });
  }
  try {
    await pool.query('UPDATE parking_slots SET is_available = $1 WHERE slot_id = $2', [is_available, id]);
    res.json({ message: 'Slot updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error updating slot' });
  }
});

// Delete slot
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM parking_slots WHERE slot_id = $1', [id]);
    res.json({ message: 'Slot deleted successfully' });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Cannot delete this slot: it has parking history.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Error deleting slot' });
  }
});

module.exports = router;