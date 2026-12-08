const express = require('express');
const router = express.Router();
const pool = require('../db');

// Get all owners
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM owners ORDER BY owner_id');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add new owner
router.post('/', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const { phone, email } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (name.length > 100) return res.status(400).json({ message: 'Name is too long' });
    await pool.query(
      'INSERT INTO owners (name, phone, email) VALUES ($1, $2, $3)',
      [name, phone, email]
    );
    res.json({ message: 'Owner added successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete owner
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM owners WHERE owner_id = $1', [id]);
    res.json({ message: 'Owner deleted successfully!' });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ message: 'Cannot delete this owner: they still have vehicles.' });
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update owner
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email } = req.body;
    await pool.query(
      'UPDATE owners SET name = $1, phone = $2, email = $3 WHERE owner_id = $4',
      [name, phone, email, id]
    );
    res.json({ message: 'Owner updated successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;