const express = require('express');
const router = express.Router();
const pool = require('../db');

const RATE_PER_HOUR = Number(process.env.RATE_PER_HOUR) || 20;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Available slots
router.get('/available-slots', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM parking_slots WHERE is_available = true ORDER BY slot_id'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Available slots error:', err);
    res.status(500).json({ message: 'Server error while fetching slots' });
  }
});

// Park a vehicle
router.post('/park', async (req, res) => {
  const vehicle_id = parseInt(req.body.vehicle_id, 10);
  const slot_id = parseInt(req.body.slot_id, 10);

  if (!vehicle_id || !slot_id) {
    return res.status(400).json({ message: 'vehicle_id and slot_id are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const vehicle = await client.query('SELECT vehicle_id FROM vehicles WHERE vehicle_id = $1', [vehicle_id]);
    if (vehicle.rows.length === 0) throw httpError(404, 'Vehicle not found');

    const already = await client.query(
      'SELECT 1 FROM parking_records WHERE vehicle_id = $1 AND exit_time IS NULL',
      [vehicle_id]
    );
    if (already.rows.length > 0) throw httpError(400, 'This vehicle is already parked');

    // FOR UPDATE locks the slot row, so two requests cannot take it at the same time
    const slot = await client.query('SELECT * FROM parking_slots WHERE slot_id = $1 FOR UPDATE', [slot_id]);
    if (slot.rows.length === 0) throw httpError(404, 'Slot not found');
    if (!slot.rows[0].is_available) throw httpError(400, 'Slot is already occupied');

    const record = await client.query(
      'INSERT INTO parking_records (vehicle_id, slot_id, entry_time) VALUES ($1, $2, NOW()) RETURNING *',
      [vehicle_id, slot_id]
    );
    await client.query('UPDATE parking_slots SET is_available = false WHERE slot_id = $1', [slot_id]);

    await client.query('COMMIT');
    res.status(201).json({ message: 'Vehicle parked successfully!', record: record.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error('Park error:', err);
    res.status(500).json({ message: 'Server error while parking vehicle' });
  } finally {
    client.release();
  }
});

// Exit a vehicle, calculate the bill and free the slot
router.post('/exit', async (req, res) => {
  const vehicle_id = parseInt(req.body.vehicle_id, 10);
  if (!vehicle_id) return res.status(400).json({ message: 'vehicle_id is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const found = await client.query(
      `SELECT pr.record_id, pr.slot_id, v.vehicle_number, s.slot_number
       FROM parking_records pr
       JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
       JOIN parking_slots s ON s.slot_id = pr.slot_id
       WHERE pr.vehicle_id = $1 AND pr.exit_time IS NULL
       ORDER BY pr.record_id DESC
       LIMIT 1
       FOR UPDATE OF pr`,
      [vehicle_id]
    );
    if (found.rows.length === 0) throw httpError(404, 'Vehicle is not currently parked');
    const record = found.rows[0];

    // Hours are rounded up, minimum 1 hour
    const calc = await client.query(
      `SELECT GREATEST(1, CEIL(EXTRACT(EPOCH FROM (NOW() - entry_time)) / 3600))::int AS hours
       FROM parking_records WHERE record_id = $1`,
      [record.record_id]
    );
    const hours = calc.rows[0].hours;
    const amount = hours * RATE_PER_HOUR;

    const payment = await client.query(
      `INSERT INTO payments (record_id, amount, method, payment_time)
       VALUES ($1, $2, 'Cash', NOW())
       RETURNING payment_id`,
      [record.record_id, amount]
    );
    const payment_id = payment.rows[0].payment_id;

    await client.query(
      `UPDATE parking_records
       SET exit_time = NOW(), total_hours = $1, total_amount = $2, payment_id = $3
       WHERE record_id = $4`,
      [hours, amount, payment_id, record.record_id]
    );
    await client.query('UPDATE parking_slots SET is_available = true WHERE slot_id = $1', [record.slot_id]);

    await client.query('COMMIT');
    res.json({
      message: 'Vehicle exited successfully!',
      payment_id,
      vehicle_number: record.vehicle_number,
      slot_number: record.slot_number,
      total_hours: hours,
      total_amount: amount,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error('Exit error:', err);
    res.status(500).json({ message: 'Server error while exiting vehicle' });
  } finally {
    client.release();
  }
});

module.exports = router;