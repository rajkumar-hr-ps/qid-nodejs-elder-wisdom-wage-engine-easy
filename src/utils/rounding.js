const SENIOR_MINIMUM_WAGE = 16.50;
const WISDOM_BONUS_RATE = 0.15;
const OVERTIME_THRESHOLD = 20;
const ROUNDING_INCREMENT = 0.05;

const roundToNickel = (amount) => {
  const nickels = amount / ROUNDING_INCREMENT;
  const rounded = Math.round(nickels);
  return Math.round(rounded * ROUNDING_INCREMENT * 100) / 100;
};

const roundToCents = (amount) => {
  return Math.round(amount * 100) / 100;
};

const formatCurrency = (amount) => {
  return `$${amount.toFixed(2)}`;
};

const isValidMonetaryAmount = (value) => {
  if (typeof value !== 'number' || isNaN(value)) {
    return false;
  }
  if (value < 0) {
    return false;
  }
  const decimalStr = value.toString();
  const decimalParts = decimalStr.split('.');
  if (decimalParts.length === 2 && decimalParts[1].length > 2) {
    return false;
  }
  return true;
};

module.exports = {
  SENIOR_MINIMUM_WAGE,
  WISDOM_BONUS_RATE,
  OVERTIME_THRESHOLD,
  ROUNDING_INCREMENT,
  roundToNickel,
  roundToCents,
  formatCurrency,
  isValidMonetaryAmount
};
