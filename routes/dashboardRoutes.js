const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async (req, res) => {
  try {
    const [slots, today, weekly, parked, recent] = await Promise.all([
      pool.query(`
        SELECT COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE is_available)::int AS free
        FROM parking_slots
      `),
      pool.query(`
        SELECT COALESCE(SUM(amount), 0)::float AS revenue,
               COUNT(*)::int AS payments
        FROM payments
        WHERE payment_time::date = CURRENT_DATE
      `),
      pool.query(`
        SELECT to_char(d, 'DD Mon') AS day,
               COALESCE(SUM(p.amount), 0)::float AS revenue
        FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS d
        LEFT JOIN payments p ON p.payment_time::date = d::date
        GROUP BY d
        ORDER BY d
      `),
      pool.query(`
        SELECT pr.record_id, v.vehicle_number, o.name AS owner_name,
               s.slot_number, pr.entry_time
        FROM parking_records pr
        JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
        JOIN owners o ON o.owner_id = v.owner_id
        JOIN parking_slots s ON s.slot_id = pr.slot_id
        WHERE pr.exit_time IS NULL
        ORDER BY pr.entry_time DESC
      `),
      pool.query(`
        SELECT p.payment_id, p.amount::float AS amount, p.payment_time,
               v.vehicle_number, s.slot_number
        FROM payments p
        JOIN parking_records pr ON pr.payment_id = p.payment_id
        JOIN vehicles v ON v.vehicle_id = pr.vehicle_id
        JOIN parking_slots s ON s.slot_id = pr.slot_id
        ORDER BY p.payment_id DESC
        LIMIT 5
      `),
    ]);

    const total = slots.rows[0].total;
    const free = slots.rows[0].free;

    res.json({
      slots: { total, free, occupied: total - free },
      today: today.rows[0],
      weeklyRevenue: weekly.rows,
      currentlyParked: parked.rows,
      recentPayments: recent.rows,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Server error while loading dashboard' });
  }
});

module.exports = router;