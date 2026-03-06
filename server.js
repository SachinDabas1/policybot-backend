require('dotenv').config()
const express = require('express')
const cors = require('cors')
const connectDB = require('./config/db')
const { seedAdmin } = require('./controllers/authController')
const authRoutes = require('./routes/authRoutes')
const policyRoutes = require('./routes/policyRoutes')

const app = express()

connectDB().then(() => seedAdmin())

app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:5173',
  ],
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api/auth', authRoutes)
app.use('/api/policies', policyRoutes)

app.get('/', (req, res) => {
  res.json({ status: '✅ PolicyBot API is running', version: '2.0.0' })
})

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }))
app.use((err, req, res, next) => res.status(500).json({ success: false, message: 'Internal server error' }))

const PORT = process.env.PORT || 5002
app.listen(PORT, () => {
  console.log(`🚀 PolicyBot API running on port ${PORT}`)
})

module.exports = app
