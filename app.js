const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
  res.send('🚗 Parking Management System API is running!');
});

app.use('/api/parking', require('./routes/parkRoutes'));
app.use('/api/owners', require('./routes/ownerRoutes'));
app.use('/api/vehicles', require('./routes/vehicleRoutes'));
app.use('/api/slots', require('./routes/slotRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

module.exports = app;