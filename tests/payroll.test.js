const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/index');
const {
  SENIOR_MINIMUM_WAGE,
  OVERTIME_THRESHOLD,
  WISDOM_BONUS_RATE,
  roundToNickel,
  randomFloat,
  randomInt,
  randomName,
  calculateExpectedPay
} = require('./helpers/testUtils');

describe('Elder-Care Payroll API', function () {

  describe('REQ-001: Wisdom Bonus Threshold', function () {
    it('should apply wisdom bonus only to hours exceeding the 20-hour overtime threshold', async function () {
      const hourlyRate = randomFloat(17.00, 25.00);
      const overtimeExtra = randomFloat(1, 15);
      const hoursWorked = OVERTIME_THRESHOLD + overtimeExtra;
      const workerName = randomName();

      const expected = calculateExpectedPay(hourlyRate, hoursWorked);

      const res = await request(app)
        .post('/payroll/calculate')
        .send({
          worker_name: workerName,
          hourly_rate: hourlyRate,
          hours_worked: hoursWorked
        });

      expect(res.status).to.equal(201);
      const stub = res.body.data;

      expect(stub.regular_hours).to.equal(OVERTIME_THRESHOLD);
      expect(stub.overtime_hours).to.be.closeTo(overtimeExtra, 0.001);
      expect(stub.base_pay).to.be.closeTo(expected.base_pay, 0.01);
      expect(stub.bonus_pay).to.be.closeTo(expected.bonus_pay, 0.01);
      expect(stub.wisdom_bonus_applied).to.equal(true);

      // Verify bonus is NOT applied to all hours:
      // If bonus were applied to all hours, bonus_pay would be hoursWorked * hourlyRate * 1.15
      // The correct bonus_pay is only for overtime hours
      const incorrectBonusAllHours = Math.round(hoursWorked * hourlyRate * (1 + WISDOM_BONUS_RATE) * 100) / 100;
      expect(stub.gross_pay).to.not.equal(roundToNickel(incorrectBonusAllHours));

      // Verify the base_pay is exactly regular_hours * hourly_rate (no bonus)
      const expectedBasePay = Math.round(OVERTIME_THRESHOLD * hourlyRate * 100) / 100;
      expect(stub.base_pay).to.be.closeTo(expectedBasePay, 0.01);

      // Verify bonus_pay uses the 1.15x multiplier on overtime hours only
      const expectedBonusPay = Math.round(overtimeExtra * hourlyRate * (1 + WISDOM_BONUS_RATE) * 100) / 100;
      expect(stub.bonus_pay).to.be.closeTo(expectedBonusPay, 0.01);

      expect(stub.gross_pay).to.equal(expected.gross_pay);
    });
  });

  describe('REQ-002: Senior Minimum Wage Validation', function () {
    it('should reject hourly rates below the senior minimum wage of 16.50', async function () {
      const belowMinRate = randomFloat(5.00, 16.49);
      const workerName = randomName();
      const hoursWorked = randomFloat(1, 40);

      const res = await request(app)
        .post('/payroll/calculate')
        .send({
          worker_name: workerName,
          hourly_rate: belowMinRate,
          hours_worked: hoursWorked
        });

      expect(res.status).to.equal(400);
      expect(res.body).to.have.property('error');
      expect(res.body).to.have.property('errors');
      expect(res.body.errors).to.be.an('array').with.length.greaterThan(0);

      const rateError = res.body.errors.find(e => e.field === 'hourly_rate');
      expect(rateError).to.exist;
      expect(rateError.message).to.be.a('string');
      expect(rateError.message.toLowerCase()).to.include('minimum');
      expect(rateError.message).to.include(SENIOR_MINIMUM_WAGE.toFixed(2));
    });
  });

  describe('REQ-003: Nickel Rounding', function () {
    it('should round gross pay to the nearest nickel using standard rounding', async function () {
      // Choose values that produce a gross requiring nickel rounding.
      // We try a few random combos and pick one that has a non-nickel raw gross.
      let hourlyRate, hoursWorked, rawGross;
      let attempts = 0;
      do {
        hourlyRate = randomFloat(16.50, 30.00);
        hoursWorked = randomFloat(1, 20);
        rawGross = hoursWorked * hourlyRate;
        attempts++;
      } while (Math.abs(rawGross - roundToNickel(rawGross)) < 0.001 && attempts < 50);

      // If we couldn't find a non-nickel value, force one
      if (Math.abs(rawGross - roundToNickel(rawGross)) < 0.001) {
        hourlyRate = 17.23;
        hoursWorked = 3;
        rawGross = hourlyRate * hoursWorked;
      }

      const workerName = randomName();
      const expectedGross = roundToNickel(rawGross);

      // Verify our test data actually requires rounding
      const truncatedToNickel = Math.floor(rawGross / 0.05) * 0.05;
      const truncatedRounded = Math.round(truncatedToNickel * 100) / 100;

      const res = await request(app)
        .post('/payroll/calculate')
        .send({
          worker_name: workerName,
          hourly_rate: hourlyRate,
          hours_worked: hoursWorked
        });

      expect(res.status).to.equal(201);
      const stub = res.body.data;

      // Verify gross_pay is rounded to nearest nickel
      expect(stub.gross_pay).to.equal(expectedGross);

      // Verify it's a valid nickel amount (divisible by 0.05)
      const nickelRemainder = Math.round(stub.gross_pay * 100) % 5;
      expect(nickelRemainder).to.equal(0);
    });
  });

  describe('REQ-004: Batch Total Summation', function () {
    it('should correctly sum batch total from individually rounded gross pay values', async function () {
      const workerCount = randomInt(3, 6);
      const entries = [];

      for (let i = 0; i < workerCount; i++) {
        entries.push({
          worker_name: randomName(),
          hourly_rate: randomFloat(16.50, 28.00),
          hours_worked: randomFloat(5, 40)
        });
      }

      // Calculate expected individual gross pays (each nickel-rounded)
      const expectedIndividualGross = entries.map(e => {
        return calculateExpectedPay(e.hourly_rate, e.hours_worked).gross_pay;
      });

      const expectedTotal = Math.round(
        expectedIndividualGross.reduce((sum, gp) => sum + gp, 0) * 100
      ) / 100;

      const res = await request(app)
        .post('/payroll/batch')
        .send({ entries });

      expect(res.status).to.equal(201);
      const data = res.body.data;

      expect(data).to.have.property('pay_stubs');
      expect(data).to.have.property('summary');
      expect(data.pay_stubs).to.be.an('array').with.lengthOf(workerCount);
      expect(data.summary.worker_count).to.equal(workerCount);

      // Verify each individual pay stub has nickel-rounded gross_pay
      for (let i = 0; i < workerCount; i++) {
        const stub = data.pay_stubs[i];
        expect(stub.gross_pay).to.equal(expectedIndividualGross[i]);

        const nickelRemainder = Math.round(stub.gross_pay * 100) % 5;
        expect(nickelRemainder).to.equal(0);
      }

      // Verify total_gross_pay equals sum of individually rounded values
      expect(data.summary.total_gross_pay).to.be.closeTo(expectedTotal, 0.01);

      // Verify the total is the sum of the actual returned stubs' gross_pay
      const actualSum = Math.round(
        data.pay_stubs.reduce((sum, s) => sum + s.gross_pay, 0) * 100
      ) / 100;
      expect(data.summary.total_gross_pay).to.be.closeTo(actualSum, 0.01);
    });
  });

});
