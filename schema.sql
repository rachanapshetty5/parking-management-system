CREATE TABLE IF NOT EXISTS owners (
    owner_id SERIAL PRIMARY KEY,
    name     VARCHAR(100) NOT NULL,
    phone    VARCHAR(20),
    email    VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id     SERIAL PRIMARY KEY,
    owner_id       INTEGER NOT NULL REFERENCES owners(owner_id),
    vehicle_number VARCHAR(20) NOT NULL UNIQUE,
    type           VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS parking_slots (
    slot_id      SERIAL PRIMARY KEY,
    slot_number  VARCHAR(10) NOT NULL UNIQUE,
    is_available BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS payments (
    payment_id   SERIAL PRIMARY KEY,
    record_id    INTEGER,
    amount       NUMERIC(10,2) NOT NULL,
    method       VARCHAR(20) DEFAULT 'Cash',
    payment_time TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parking_records (
    record_id    SERIAL PRIMARY KEY,
    vehicle_id   INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
    slot_id      INTEGER NOT NULL REFERENCES parking_slots(slot_id),
    entry_time   TIMESTAMP NOT NULL DEFAULT NOW(),
    exit_time    TIMESTAMP,
    total_hours  INTEGER,
    total_amount NUMERIC(10,2),
    payment_id   INTEGER REFERENCES payments(payment_id)
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_record_fk') THEN
    ALTER TABLE payments
      ADD CONSTRAINT payments_record_fk
      FOREIGN KEY (record_id) REFERENCES parking_records(record_id);
  END IF;
END $$;