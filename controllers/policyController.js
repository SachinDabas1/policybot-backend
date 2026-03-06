const Policy = require('../models/Policy')
const { appendToGoogleSheet } = require('../config/googleSheets')
const XLSX = require('xlsx')

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']

// ─── CREATE POLICY ────────────────────────────────────────────────────────────
const createPolicy = async (req, res) => {
  try {
    const { customerName, number, registrationNumber, policyNumber, policyStartDate, policyEndDate, vehicleType, premium } = req.body

    // Enforce: policy start date must be in current month
    const startDate = new Date(policyStartDate)
    const now = new Date()
    if (startDate.getMonth() !== now.getMonth() || startDate.getFullYear() !== now.getFullYear()) {
      return res.status(400).json({ success: false, message: `Policy start date must be in the current month (${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()})` })
    }

    const existing = await Policy.findOne({ policyNumber })
    if (existing) return res.status(409).json({ success: false, message: 'Policy number already exists' })

    const policy = await Policy.create({ customerName, number, registrationNumber, policyNumber, policyStartDate, policyEndDate, vehicleType, premium })

    appendToGoogleSheet(policy).catch(err => console.error('Sheet sync failed:', err))

    return res.status(201).json({ success: true, message: 'Policy saved successfully', data: policy })
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message)
      return res.status(400).json({ success: false, message: messages[0] })
    }
    console.error('createPolicy error:', error)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── GET ALL POLICIES ─────────────────────────────────────────────────────────
const getAllPolicies = async (req, res) => {
  try {
    const { page = 1, limit = 20, vehicleType, search, sortBy = 'createdAt', order = 'desc', month, year } = req.query
    const filter = {}
    if (vehicleType) filter.vehicleType = vehicleType
    if (month) filter.entryMonth = Number(month)
    if (year) filter.entryYear = Number(year)
    if (search) {
      filter.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { policyNumber: { $regex: search, $options: 'i' } },
        { registrationNumber: { $regex: search, $options: 'i' } },
        { number: { $regex: search, $options: 'i' } },
      ]
    }
    const total = await Policy.countDocuments(filter)
    const policies = await Policy.find(filter)
      .sort({ [sortBy]: order === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
    return res.status(200).json({ success: true, total, page: Number(page), totalPages: Math.ceil(total / limit), data: policies })
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── GET SINGLE POLICY ────────────────────────────────────────────────────────
const getPolicyById = async (req, res) => {
  try {
    const policy = await Policy.findById(req.params.id)
    if (!policy) return res.status(404).json({ success: false, message: 'Policy not found' })
    return res.status(200).json({ success: true, data: policy })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── UPDATE POLICY (admin only — no delete allowed for users) ─────────────────
const updatePolicy = async (req, res) => {
  try {
    const policy = await Policy.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!policy) return res.status(404).json({ success: false, message: 'Policy not found' })
    return res.status(200).json({ success: true, message: 'Policy updated', data: policy })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── DELETE (admin only) ─────────────────────────────────────────────────────
const deletePolicy = async (req, res) => {
  try {
    const policy = await Policy.findByIdAndDelete(req.params.id)
    if (!policy) return res.status(404).json({ success: false, message: 'Policy not found' })
    return res.status(200).json({ success: true, message: 'Policy deleted' })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── EXPIRING SOON (within 15 days) ──────────────────────────────────────────
const getExpiringPolicies = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0)
    const in15 = new Date(today); in15.setDate(today.getDate() + 15)
    const policies = await Policy.find({
      policyEndDate: { $gte: today, $lte: in15 }
    }).sort({ policyEndDate: 1 })
    return res.status(200).json({ success: true, count: policies.length, data: policies })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── EXPORT TO EXCEL (month-wise) ─────────────────────────────────────────────
const exportToExcel = async (req, res) => {
  try {
    const now = new Date()
    const month = Number(req.query.month) || (now.getMonth() + 1)
    const year = Number(req.query.year) || now.getFullYear()
    const vehicleType = req.query.vehicleType

    const filter = { entryMonth: month, entryYear: year }
    if (vehicleType) filter.vehicleType = vehicleType

    const policies = await Policy.find(filter).sort({ createdAt: -1 })
    if (policies.length === 0) return res.status(404).json({ success: false, message: 'No data to export for this month' })

    const formatDate = d => d ? new Date(d).toLocaleDateString('en-IN') : ''

    const excelData = policies.map((p, i) => ({
      'S.No': i + 1,
      'Customer Name': p.customerName,
      'Contact Number': p.number,
      'Registration No.': p.registrationNumber,
      'Policy Number': p.policyNumber,
      'Policy Start Date': formatDate(p.policyStartDate),
      'Policy End Date': formatDate(p.policyEndDate),
      'Vehicle Type': p.vehicleType,
      'Premium (₹)': p.premium,
      'Date Added': formatDate(p.createdAt),
    }))

    const workbook = XLSX.utils.book_new()
    const worksheet = XLSX.utils.json_to_sheet(excelData)
    worksheet['!cols'] = [
      {wch:6},{wch:25},{wch:15},{wch:18},{wch:18},{wch:16},{wch:16},{wch:14},{wch:14},{wch:15}
    ]
    XLSX.utils.book_append_sheet(workbook, worksheet, `${MONTH_NAMES[month-1]} ${year}`)

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const filename = `policies_${MONTH_NAMES[month-1]}_${year}.xlsx`

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    return res.send(buffer)
  } catch (error) {
    console.error('exportToExcel error:', error)
    return res.status(500).json({ success: false, message: 'Export failed' })
  }
}

// ─── STATS ────────────────────────────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()

    const totalPolicies = await Policy.countDocuments()
    const thisMonthCount = await Policy.countDocuments({ entryMonth: currentMonth, entryYear: currentYear })
    const totalPremiumAgg = await Policy.aggregate([{ $group: { _id: null, total: { $sum: '$premium' } } }])
    const thisMonthPremiumAgg = await Policy.aggregate([
      { $match: { entryMonth: currentMonth, entryYear: currentYear } },
      { $group: { _id: null, total: { $sum: '$premium' } } }
    ])
    const byVehicleType = await Policy.aggregate([
      { $group: { _id: '$vehicleType', count: { $sum: 1 }, totalPremium: { $sum: '$premium' } } },
      { $sort: { count: -1 } }
    ])

    const today = new Date(); today.setHours(0,0,0,0)
    const in15 = new Date(today); in15.setDate(today.getDate() + 15)
    const expiringSoon = await Policy.countDocuments({ policyEndDate: { $gte: today, $lte: in15 } })

    // Monthly breakdown for last 6 months
    const monthlyData = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const m = d.getMonth() + 1; const y = d.getFullYear()
      const count = await Policy.countDocuments({ entryMonth: m, entryYear: y })
      const premAgg = await Policy.aggregate([
        { $match: { entryMonth: m, entryYear: y } },
        { $group: { _id: null, total: { $sum: '$premium' } } }
      ])
      monthlyData.push({ month: MONTH_NAMES[m-1].slice(0,3), year: y, count, premium: premAgg[0]?.total || 0 })
    }

    return res.status(200).json({
      success: true,
      data: {
        totalPolicies, thisMonthCount,
        totalPremium: totalPremiumAgg[0]?.total || 0,
        thisMonthPremium: thisMonthPremiumAgg[0]?.total || 0,
        byVehicleType, expiringSoon, monthlyData,
        currentMonth, currentYear,
        currentMonthName: MONTH_NAMES[currentMonth - 1],
      }
    })
  } catch (error) {
    console.error('getStats error:', error)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

module.exports = { createPolicy, getAllPolicies, getPolicyById, updatePolicy, deletePolicy, exportToExcel, getStats, getExpiringPolicies }
