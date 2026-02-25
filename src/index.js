const express = require('express');
const cors = require('cors');
const payrollRoutes = require('./routes/payrollRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/payroll', payrollRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Resource not found' });
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  res.status(statusCode).json({ error: message });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Elder-care payroll API running on port ${PORT}`);
  });
}

module.exports = app;
