# Solution Guide — Senior Staffing Payroll Calculator

## Challenge Summary

| ID       | Type | File                              | Test                                                              | Description                                                              |
|----------|------|-----------------------------------|-------------------------------------------------------------------|--------------------------------------------------------------------------|
| CHAL-001 | Bug  | `src/services/payrollService.js`  | should apply wisdom bonus only to hours exceeding the 20-hour overtime threshold | Wisdom bonus applied to all hours instead of overtime only |
| CHAL-002 | Bug  | `src/routes/payrollRoutes.js`     | should reject hourly rates below the senior minimum wage of 16.50 | Minimum wage validation middleware not wired into calculate endpoint  |
| CHAL-003 | Bug  | `src/utils/rounding.js`           | should round gross pay to the nearest nickel using standard rounding | Nickel rounding uses truncation instead of standard rounding     |
| CHAL-004 | Bug  | `src/controllers/payrollController.js` | should correctly sum batch total from individually rounded gross pay values | Batch total sums unrounded values instead of rounded ones  |

## Detailed Fix Descriptions

### CHAL-001: Overtime Bonus Applied to All Hours (Service Layer)

**File:** `src/services/payrollService.js`

**Problem:** The payroll calculation applies the wisdom bonus multiplier (1.15x) to ALL hours worked instead of only the overtime hours exceeding the 20-hour threshold. Additionally, the base pay uses total hours instead of capping at the regular hours threshold, causing both `base_pay` and `bonus_pay` to be computed incorrectly.

**Buggy Code:**
```javascript
const basePay = hoursWorked * hourlyRate;
const overtimeHours = Math.max(hoursWorked - OVERTIME_THRESHOLD, 0);
const bonusPay = hoursWorked * hourlyRate * (1 + WISDOM_BONUS_RATE);
```

**Correct Code:**
```javascript
const regularHours = Math.min(hoursWorked, OVERTIME_THRESHOLD);
const overtimeHours = Math.max(hoursWorked - OVERTIME_THRESHOLD, 0);

const basePay = regularHours * hourlyRate;
const bonusPay = overtimeHours * hourlyRate * (1 + WISDOM_BONUS_RATE);
```

**Fix:** 
1. Introduce `regularHours = Math.min(hoursWorked, OVERTIME_THRESHOLD)` to cap regular hours at the 20-hour threshold
2. Update `basePay` to use `regularHours` instead of `hoursWorked`
3. Update `bonusPay` to use `overtimeHours` instead of `hoursWorked` (the overtime hours already exist in the code, but are not used in the bonus calculation)

**Why This Matters:** The overtime threshold is a business rule that splits compensation into two tiers. Regular hours (up to 20) are paid at the base rate, while overtime hours (beyond 20) are paid at 1.15x. The buggy code pays all hours at the base rate for `basePay` and then applies the bonus multiplier to all hours again for `bonusPay`, resulting in double-counting and incorrect total compensation.

---

### CHAL-002: Minimum Wage Validation Not Wired (Route Layer)

**File:** `src/routes/payrollRoutes.js`

**Problem:** The `/payroll/calculate` route does not use the `validateCalculateInput` middleware, so requests with hourly rates below the senior minimum wage ($16.50) are not rejected and instead pass directly to the controller for processing.

**Buggy Code:**
```javascript
const { validateBatchInput, validateWorkerInput } = require('../validators/payrollValidator');

router.post('/calculate', payrollController.calculate);
```

**Correct Code:**
```javascript
const { validateCalculateInput, validateBatchInput, validateWorkerInput } = require('../validators/payrollValidator');

router.post('/calculate', validateCalculateInput, payrollController.calculate);
```

**Fix:**
1. Import `validateCalculateInput` from the validators module (it is already exported but not imported)
2. Add `validateCalculateInput` as middleware in the route definition before `payrollController.calculate`

**Why This Matters:** Express middleware is executed in order before the route handler. By omitting the validation middleware, the route skips the input validation step entirely. The validator function exists and is correct, but it is never invoked. This is a common integration bug where a validation layer is implemented but not connected to the request pipeline.

---

### CHAL-003: Truncation Instead of Rounding (Utility Layer)

**File:** `src/utils/rounding.js`

**Problem:** The `roundToNickel` function uses `Math.floor` instead of `Math.round` when computing the nickel-rounded value, causing it to always truncate down to the nearest $0.05 instead of rounding to the nearest $0.05.

**Buggy Code:**
```javascript
const rounded = Math.floor(nickels);
```

**Correct Code:**
```javascript
const rounded = Math.round(nickels);
```

**Fix:** Replace `Math.floor` with `Math.round` in the rounding calculation.

**Why This Matters:** `Math.floor` always rounds down (toward negative infinity), while `Math.round` rounds to the nearest integer. For example:
- `Math.floor(2.4)` = 2 (truncates to $0.10)
- `Math.round(2.4)` = 2 (rounds to $0.10)
- `Math.floor(2.5)` = 2 (truncates to $0.10)
- `Math.round(2.5)` = 3 (rounds to $0.15)

The bug only manifests when the fractional nickel portion is >= 0.5, causing systematic underpayment. The function name says "round" but the implementation truncates, creating a semantic mismatch between intent and behavior.

---

### CHAL-004: Batch Total Uses Unrounded Values (Controller Layer)

**File:** `src/controllers/payrollController.js`

**Problem:** The batch endpoint sums the raw `base_pay + bonus_pay` (pre-rounding components) instead of the nickel-rounded `gross_pay` from each pay stub. This causes the batch total to diverge from the sum of the displayed individual rounded amounts.

**Buggy Code:**
```javascript
totalGrossPay += (stub.base_pay + stub.bonus_pay);
```

**Correct Code:**
```javascript
totalGrossPay += stub.gross_pay;
```

**Fix:** Sum the `gross_pay` field from each pay stub instead of reconstructing the total from the unrounded components.

**Why This Matters:** The pay stub object contains:
- `base_pay`: raw base compensation (not rounded)
- `bonus_pay`: raw bonus compensation (not rounded)
- `gross_pay`: the nickel-rounded total displayed on the stub

When the batch endpoint sums `base_pay + bonus_pay`, it accumulates the unrounded cent-level values. But the displayed `gross_pay` on each stub is nickel-rounded. Due to rounding, the sum of unrounded values will not equal the sum of rounded values:
- Stub 1: base_pay=100.01, bonus_pay=15.02 → gross_pay=115.00 (rounded)
- Stub 2: base_pay=100.01, bonus_pay=15.02 → gross_pay=115.00 (rounded)
- Buggy total: 100.01+15.02+100.01+15.02 = 230.06
- Correct total: 115.00+115.00 = 230.00

This is a data flow bug where the controller accumulates from the wrong source, breaking the invariant that the batch total should equal the sum of displayed individual amounts.

---

## Grading Criteria

| Criterion                  | Weight | Description                                                    |
|---------------------------|--------|----------------------------------------------------------------|
| Test: Overtime bonus logic | 25%    | Wisdom bonus correctly applied only to hours beyond 20         |
| Test: Minimum wage check   | 25%    | Requests below $16.50/hr rejected with 400 status              |
| Test: Nickel rounding      | 25%    | Gross pay rounded to nearest $0.05 (not truncated)             |
| Test: Batch total accuracy | 25%    | Batch total equals sum of individually rounded gross pay values |

## Evaluation Notes

- Each bug is localized to a single function in a distinct file, allowing independent fixes
- Candidates must demonstrate ability to trace data flow across architectural layers:
  - **CHAL-001:** Service layer business logic (understanding overtime thresholds)
  - **CHAL-002:** Route layer middleware integration (understanding Express request pipeline)
  - **CHAL-003:** Utility layer mathematical precision (understanding rounding vs truncation)
  - **CHAL-004:** Controller layer data aggregation (understanding which values to accumulate)
- The AI assistant can help candidates understand the architecture, data flow, and test expectations but should not reveal specific bug locations or fixes
- Strong candidates will use test failure messages as diagnostic tools, reading assertions to pinpoint which layer contains each bug and what the expected behavior should be
- Candidates should verify fixes by running the test suite and confirming all tests pass
