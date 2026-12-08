const request = require('supertest');
const app = require('../app');
const pool = require('../db');

beforeEach(async () => {
  if (pool.options.database !== 'parking_test_db') {
    throw new Error(`Refusing to run tests against ${pool.options.database}`);
  }
  await pool.query(
    'TRUNCATE payments, parking_records, vehicles, owners, parking_slots RESTART IDENTITY CASCADE'
  );
});

afterAll(async () => {
  await pool.end();
});

// ---------- helpers ----------
async function createOwner(name = 'Test Owner') {
  const { rows } = await pool.query(
    "INSERT INTO owners (name, phone, email) VALUES ($1, '9876543210', 't@example.com') RETURNING *",
    [name]
  );
  return rows[0];
}

async function createVehicle(ownerId, number = 'KA19AB1234') {
  const { rows } = await pool.query(
    "INSERT INTO vehicles (owner_id, vehicle_number, type) VALUES ($1, $2, 'Car') RETURNING *",
    [ownerId, number]
  );
  return rows[0];
}

async function createSlot(number = 'A1') {
  const { rows } = await pool.query(
    'INSERT INTO parking_slots (slot_number) VALUES ($1) RETURNING *',
    [number]
  );
  return rows[0];
}

const park = (vehicle_id, slot_id) =>
  request(app).post('/api/parking/park').send({ vehicle_id, slot_id });

const exitVehicle = (vehicle_id) =>
  request(app).post('/api/parking/exit').send({ vehicle_id });

// ---------- owners ----------
describe('Owners API', () => {
  test('creates an owner and lists it', async () => {
    const res = await request(app)
      .post('/api/owners')
      .send({ name: 'Asha', phone: '9876543210', email: 'asha@example.com' });
    expect(res.status).toBe(200);

    const list = await request(app).get('/api/owners');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe('Asha');
  });

  test('rejects an owner with an empty name', async () => {
    const res = await request(app).post('/api/owners').send({ name: '   ', phone: '9876543210' });
    expect(res.status).toBe(400);
  });

  test('cannot delete an owner who still has vehicles', async () => {
    const owner = await createOwner();
    await createVehicle(owner.owner_id);
    const res = await request(app).delete(`/api/owners/${owner.owner_id}`);
    expect(res.status).toBe(400);
  });
});

// ---------- vehicles ----------
describe('Vehicles API', () => {
  test('adds a vehicle for an existing owner', async () => {
    const owner = await createOwner();
    const res = await request(app)
      .post('/api/vehicles')
      .send({ owner_id: owner.owner_id, vehicle_number: 'KA01AB1234', type: 'Car' });
    expect(res.status).toBe(200);
    expect(res.body.vehicle.vehicle_number).toBe('KA01AB1234');
  });

  test('returns 404 for an unknown owner', async () => {
    const res = await request(app)
      .post('/api/vehicles')
      .send({ owner_id: 999, vehicle_number: 'KA01AB1234', type: 'Car' });
    expect(res.status).toBe(404);
  });

  test('rejects a duplicate vehicle number', async () => {
    const owner = await createOwner();
    await createVehicle(owner.owner_id, 'KA01AB1234');
    const res = await request(app)
      .post('/api/vehicles')
      .send({ owner_id: owner.owner_id, vehicle_number: 'KA01AB1234', type: 'Car' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already exists/);
  });

  test('cannot delete a vehicle that has parking history', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const slot = await createSlot();
    await park(vehicle.vehicle_id, slot.slot_id);
    const res = await request(app).delete(`/api/vehicles/${vehicle.vehicle_id}`);
    expect(res.status).toBe(400);
  });
});

// ---------- slots ----------
describe('Slots API', () => {
  test('adds a slot', async () => {
    const res = await request(app).post('/api/slots').send({ slot_number: 'B1' });
    expect(res.status).toBe(201);
  });

  test('rejects a duplicate slot number', async () => {
    await createSlot('B1');
    const res = await request(app).post('/api/slots').send({ slot_number: 'B1' });
    expect(res.status).toBe(400);
  });

  test('rejects an empty slot number', async () => {
    const res = await request(app).post('/api/slots').send({ slot_number: '  ' });
    expect(res.status).toBe(400);
  });

  test('rejects a slot number longer than 10 characters', async () => {
    const res = await request(app).post('/api/slots').send({ slot_number: 'ABCDEFGHIJK' });
    expect(res.status).toBe(400);
  });

  test('rejects a non-boolean availability update', async () => {
    const slot = await createSlot();
    const res = await request(app).put(`/api/slots/${slot.slot_id}`).send({ is_available: 'yes' });
    expect(res.status).toBe(400);
  });
});

// ---------- parking ----------
describe('Parking: park', () => {
  test('parks a vehicle and marks the slot occupied', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const slot = await createSlot();

    const res = await park(vehicle.vehicle_id, slot.slot_id);
    expect(res.status).toBe(201);

    const slots = await request(app).get('/api/slots');
    expect(slots.body[0].is_available).toBe(false);
  });

  test('requires vehicle_id and slot_id', async () => {
    const res = await request(app).post('/api/parking/park').send({});
    expect(res.status).toBe(400);
  });

  test('returns 404 for a slot that does not exist', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const res = await park(vehicle.vehicle_id, 999);
    expect(res.status).toBe(404);
  });

  test('rejects parking in an occupied slot', async () => {
    const owner = await createOwner();
    const v1 = await createVehicle(owner.owner_id, 'KA01AA0001');
    const v2 = await createVehicle(owner.owner_id, 'KA01AA0002');
    const slot = await createSlot();

    await park(v1.vehicle_id, slot.slot_id);
    const res = await park(v2.vehicle_id, slot.slot_id);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/occupied/);
  });

  test('rejects parking a vehicle that is already parked', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const s1 = await createSlot('A1');
    const s2 = await createSlot('A2');

    await park(vehicle.vehicle_id, s1.slot_id);
    const res = await park(vehicle.vehicle_id, s2.slot_id);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already parked/);
  });

  test('never double-books a slot when two requests arrive at the same time', async () => {
    const owner = await createOwner();
    const v1 = await createVehicle(owner.owner_id, 'KA01AA0001');
    const v2 = await createVehicle(owner.owner_id, 'KA01AA0002');
    const slot = await createSlot();

    const [a, b] = await Promise.all([
      park(v1.vehicle_id, slot.slot_id),
      park(v2.vehicle_id, slot.slot_id),
    ]);
    expect([a.status, b.status].sort()).toEqual([201, 400]);
  });
});

describe('Parking: exit and billing', () => {
  test('returns 404 when the vehicle is not parked', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const res = await exitVehicle(vehicle.vehicle_id);
    expect(res.status).toBe(404);
  });

  test('charges a minimum of 1 hour', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const slot = await createSlot();
    await park(vehicle.vehicle_id, slot.slot_id);

    const res = await exitVehicle(vehicle.vehicle_id);
    expect(res.status).toBe(200);
    expect(res.body.total_hours).toBe(1);
    expect(res.body.total_amount).toBe(20);
  });

  test('bills 3 hours for 2.5 hours parked, frees the slot and records the payment', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const slot = await createSlot();
    await park(vehicle.vehicle_id, slot.slot_id);
    await pool.query("UPDATE parking_records SET entry_time = NOW() - INTERVAL '150 minutes'");

    const res = await exitVehicle(vehicle.vehicle_id);
    expect(res.status).toBe(200);
    expect(res.body.total_hours).toBe(3);
    expect(res.body.total_amount).toBe(60);

    const slots = await request(app).get('/api/slots');
    expect(slots.body[0].is_available).toBe(true);

    const payments = await request(app).get('/api/payments');
    expect(payments.body).toHaveLength(1);
    expect(Number(payments.body[0].amount)).toBe(60);
  });
});

// ---------- dashboard ----------
describe('Dashboard API', () => {
  test('reports slot counts, parked vehicles and revenue', async () => {
    const owner = await createOwner();
    const vehicle = await createVehicle(owner.owner_id);
    const s1 = await createSlot('A1');
    await createSlot('A2');
    await park(vehicle.vehicle_id, s1.slot_id);

    let res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.slots).toEqual({ total: 2, free: 1, occupied: 1 });
    expect(res.body.currentlyParked).toHaveLength(1);

    await exitVehicle(vehicle.vehicle_id);

    res = await request(app).get('/api/dashboard');
    expect(res.body.slots.occupied).toBe(0);
    expect(res.body.currentlyParked).toHaveLength(0);
    expect(res.body.today.revenue).toBe(20);
    expect(res.body.today.payments).toBe(1);
    expect(res.body.weeklyRevenue).toHaveLength(7);
  });
});