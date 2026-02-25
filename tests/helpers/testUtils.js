const SENIOR_MINIMUM_WAGE = 16.50;
const WISDOM_BONUS_RATE = 0.15;
const OVERTIME_THRESHOLD = 20;
const ROUNDING_INCREMENT = 0.05;

const roundToNickel = (amount) => {
  const nickels = amount / ROUNDING_INCREMENT;
  const rounded = Math.round(nickels);
  return Math.round(rounded * ROUNDING_INCREMENT * 100) / 100;
};

const randomFloat = (min, max) => {
  return Math.round((min + Math.random() * (max - min)) * 100) / 100;
};

const randomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const randomName = () => {
  const firstNames = ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank', 'Grace', 'Hank', 'Iris', 'Jack', 'Karen', 'Leo', 'Mona', 'Nate', 'Olivia', 'Pete'];
  const lastNames = ['Smith', 'Jones', 'Brown', 'Clark', 'Adams', 'Baker', 'Davis', 'Evans', 'Fisher', 'Grant', 'Hall', 'King', 'Lane', 'Mason', 'Nash', 'Owen'];
  const first = firstNames[randomInt(0, firstNames.length - 1)];
  const last = lastNames[randomInt(0, lastNames.length - 1)];
  const suffix = randomInt(100, 999);
  return `${first} ${last}-${suffix}`;
};

const calculateExpectedPay = (hourlyRate, hoursWorked) => {
  const regularHours = Math.min(hoursWorked, OVERTIME_THRESHOLD);
  const overtimeHours = Math.max(hoursWorked - OVERTIME_THRESHOLD, 0);
  const basePay = regularHours * hourlyRate;
  const bonusPay = overtimeHours * hourlyRate * (1 + WISDOM_BONUS_RATE);
  const rawGross = basePay + bonusPay;
  const grossPay = roundToNickel(rawGross);
  return {
    regular_hours: regularHours,
    overtime_hours: overtimeHours,
    base_pay: Math.round(basePay * 100) / 100,
    bonus_pay: Math.round(bonusPay * 100) / 100,
    gross_pay: grossPay,
    wisdom_bonus_applied: overtimeHours > 0
  };
};

module.exports = {
  SENIOR_MINIMUM_WAGE,
  WISDOM_BONUS_RATE,
  OVERTIME_THRESHOLD,
  ROUNDING_INCREMENT,
  roundToNickel,
  randomFloat,
  randomInt,
  randomName,
  calculateExpectedPay
};
