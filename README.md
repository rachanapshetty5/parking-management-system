# Smart Parking Management System

![CI](https://github.com/rachanapshetty5/parking-management-system/actions/workflows/ci.yml/badge.svg)

A full-stack web app to manage a parking lot: register owners and vehicles, park and exit vehicles, bill automatically, and see live statistics on a dashboard.

## Screenshots

![Dashboard](docs/dashboard.png)
![Slots](docs/slots.png)
![Payments](docs/payments.png)

## Features

- Dashboard with free and occupied slots, today's revenue, a 7-day revenue chart, currently parked vehicles and recent payments (SQL `COUNT`, `SUM`, `GROUP BY` and joins)
- Slot grid: click a free slot to park a vehicle, click an occupied slot to exit and bill
- Owners and vehicles management with search, edit and delete
- Automatic billing: hours are rounded up, minimum 1 hour, rate set with `RATE_PER_HOUR`
- Payment history with search and pagination
- Park and exit run inside database transactions with a row lock, so a slot can never be double-booked
- Input validation and clear error messages

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Recharts
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Testing:** Jest, Supertest
- **CI:** GitHub Actions

## Run it locally

You need Node.js and PostgreSQL installed.

1. Clone the project and install packages:

```bash
git clone https://github.com/rachanapshetty5/parking-management-system.git
cd parking-management-system
npm install
cd client
npm install
cd ..
```

2. Create a database called `parking_db` in PostgreSQL.
3. Copy `.env.example` to a new file named `.env` and put your PostgreSQL password in it.
4. Create the tables:

```bash
npm run db:setup
```

5. Start the backend:

```bash
npm start
```

6. In a second terminal, start the frontend:

```bash
cd client
npm run dev
```

Open the link that Vite prints (usually http://localhost:5173), add some slots on the Slots page, and start parking.

## Tests

The tests use a separate database called `parking_test_db`, so they never touch your real data.

```bash
npm run db:test:setup
npm test
```

22 API tests cover owners, vehicles, slots, parking, billing, validation, concurrent parking and the dashboard. They run automatically on every push with GitHub Actions.

## Bugs found and fixed while testing

- A slot could be double-booked when two requests arrived at the same time (fixed with a transaction and a row lock)
- The same vehicle could be parked twice
- Parking in a slot that does not exist crashed the request
- Blank owner names and empty slot numbers were accepted
- Deleting an owner or slot that still had records gave a vague server error

## Project structure

```
app.js, server.js   Express app and server start
routes/             API routes
schema.sql          Database tables
tests/              Jest and Supertest tests
client/             React frontend
```