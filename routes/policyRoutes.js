const express = require('express')
const router = express.Router()
const { protect, adminOnly } = require('../middleware/auth')
const {
  createPolicy, getAllPolicies, getPolicyById,
  updatePolicy, deletePolicy, exportToExcel, getStats, getExpiringPolicies
} = require('../controllers/policyController')

router.get('/stats', protect, getStats)
router.get('/expiring', protect, getExpiringPolicies)
router.get('/export/excel', protect, adminOnly, exportToExcel)  // admin only

router.post('/', protect, createPolicy)
router.get('/', protect, getAllPolicies)
router.get('/:id', protect, getPolicyById)
router.put('/:id', protect, adminOnly, updatePolicy)            // admin only
router.delete('/:id', protect, adminOnly, deletePolicy)         // admin only

module.exports = router
