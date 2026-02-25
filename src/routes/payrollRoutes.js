const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payrollController');
const { validateBatchInput, validateWorkerInput } = require('../validators/payrollValidator');

router.post('/calculate', payrollController.calculate);

router.post('/batch', validateBatchInput, payrollController.batch);

router.get('/policy', payrollController.getPolicy);

router.get('/workers', payrollController.getWorkers);

router.post('/workers', validateWorkerInput, payrollController.addWorker);

module.exports = router;
