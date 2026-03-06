const mongoose = require('mongoose')

const policySchema = new mongoose.Schema(
  {
    customerName: { type: String, required: [true, 'Customer name is required'], trim: true },
    number: { type: String, required: [true, 'Contact number is required'], trim: true },
    registrationNumber: { type: String, required: [true, 'Registration number is required'], trim: true, uppercase: true },
    policyNumber: { type: String, required: [true, 'Policy number is required'], trim: true, unique: true },
    policyStartDate: { type: Date, required: [true, 'Start date is required'] },
    policyEndDate: { type: Date, required: [true, 'End date is required'] },
    vehicleType: {
      type: String, required: true,
      enum: { values: ['TW', 'CAR', 'GCV', 'PCV', 'MISC'], message: 'Invalid vehicle type' },
    },
    premium: { type: Number, required: true, min: 0 },
    // Month/year tracking for monthly Excel grouping
    entryMonth: { type: Number }, // 1-12
    entryYear: { type: Number },
  },
  { timestamps: true }
)

// Auto-set entryMonth and entryYear before saving
policySchema.pre('save', function (next) {
  const now = new Date()
  this.entryMonth = now.getMonth() + 1
  this.entryYear = now.getFullYear()
  next()
})

policySchema.index({ policyNumber: 1 })
policySchema.index({ registrationNumber: 1 })
policySchema.index({ entryMonth: 1, entryYear: 1 })
policySchema.index({ policyEndDate: 1 })

module.exports = mongoose.model('Policy', policySchema)
