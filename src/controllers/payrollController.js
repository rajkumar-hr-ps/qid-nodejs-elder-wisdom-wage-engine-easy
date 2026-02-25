const payrollService = require('../services/payrollService');
const { SENIOR_MINIMUM_WAGE, WISDOM_BONUS_RATE, OVERTIME_THRESHOLD, ROUNDING_INCREMENT } = require('../utils/rounding');

let workers = [
  { id: 1, worker_name: 'Margaret Thompson', hourly_rate: 18.00 },
  { id: 2, worker_name: 'Robert Chen', hourly_rate: 19.50 },
  { id: 3, worker_name: 'Dorothy Williams', hourly_rate: 17.25 },
  { id: 4, worker_name: 'James Patterson', hourly_rate: 20.00 },
  { id: 5, worker_name: 'Helen Garcia', hourly_rate: 16.50 },
  { id: 6, worker_name: 'Walter Brooks', hourly_rate: 21.75 },
  { id: 7, worker_name: 'Betty Johnson', hourly_rate: 18.50 },
  { id: 8, worker_name: 'Frank Miller', hourly_rate: 22.00 },
  { id: 9, worker_name: 'Ruth Davis', hourly_rate: 17.00 },
  { id: 10, worker_name: 'George Wilson', hourly_rate: 19.00 },
  { id: 11, worker_name: 'Patricia Moore', hourly_rate: 16.75 },
  { id: 12, worker_name: 'Edward Taylor', hourly_rate: 23.50 }
];
let nextId = 13;

const calculate = (req, res) => {
  const { worker_name, hourly_rate, hours_worked } = req.body;

  const payStub = payrollService.calculatePay(worker_name, hourly_rate, hours_worked);

  return res.status(201).json({ data: payStub });
};

const batch = (req, res) => {
  const { entries } = req.body;

  const payStubs = [];
  let totalGrossPay = 0;

  for (const entry of entries) {
    const stub = payrollService.calculatePay(entry.worker_name, entry.hourly_rate, entry.hours_worked);
    payStubs.push(stub);
    totalGrossPay += (stub.base_pay + stub.bonus_pay);
  }

  const roundedTotal = Math.round(totalGrossPay * 100) / 100;

  const summary = {
    worker_count: payStubs.length,
    total_gross_pay: roundedTotal
  };

  return res.status(201).json({
    data: {
      pay_stubs: payStubs,
      summary: summary
    }
  });
};

const getPolicy = (req, res) => {
  return res.status(200).json({
    data: {
      senior_minimum_wage: SENIOR_MINIMUM_WAGE,
      wisdom_bonus_rate: WISDOM_BONUS_RATE,
      overtime_threshold: OVERTIME_THRESHOLD,
      rounding_increment: ROUNDING_INCREMENT
    }
  });
};

const getWorkers = (req, res) => {
  return res.status(200).json({ data: workers });
};

const addWorker = (req, res) => {
  const { worker_name, hourly_rate } = req.body;

  const newWorker = {
    id: nextId++,
    worker_name: worker_name,
    hourly_rate: hourly_rate
  };

  workers.push(newWorker);

  return res.status(201).json({ data: newWorker });
};

module.exports = {
  calculate,
  batch,
  getPolicy,
  getWorkers,
  addWorker
};
