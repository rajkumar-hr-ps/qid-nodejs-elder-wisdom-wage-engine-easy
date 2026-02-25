const { roundToNickel, OVERTIME_THRESHOLD, WISDOM_BONUS_RATE } = require('../utils/rounding');

const calculatePay = (workerName, hourlyRate, hoursWorked) => {
  const regularHours = Math.min(hoursWorked, OVERTIME_THRESHOLD);
  const overtimeHours = Math.max(hoursWorked - OVERTIME_THRESHOLD, 0);

  const basePay = regularHours * hourlyRate;
  const bonusPay = overtimeHours * hourlyRate * (1 + WISDOM_BONUS_RATE);

  const rawGross = basePay + bonusPay;
  const grossPay = roundToNickel(rawGross);

  const payStub = {
    worker_name: workerName,
    hourly_rate: hourlyRate,
    hours_worked: hoursWorked,
    regular_hours: regularHours,
    overtime_hours: overtimeHours,
    base_pay: Math.round(basePay * 100) / 100,
    bonus_pay: Math.round(bonusPay * 100) / 100,
    gross_pay: grossPay,
    wisdom_bonus_applied: overtimeHours > 0,
    pay_period: getCurrentPayPeriod()
  };

  return payStub;
};

const getCurrentPayPeriod = () => {
  const now = new Date();
  const startOfWeek = new Date(now);
  const dayOfWeek = now.getDay();
  const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  startOfWeek.setDate(now.getDate() - diff);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const formatDate = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  return {
    start: formatDate(startOfWeek),
    end: formatDate(endOfWeek)
  };
};

module.exports = {
  calculatePay
};
