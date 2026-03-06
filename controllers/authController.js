const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')

const seedAdmin = async () => {
  try {
    const existing = await Admin.findOne({ email: process.env.ADMIN_EMAIL })
    if (!existing) {
      await Admin.create({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        name: 'Sachin Dabas',
        role: 'admin',
      })
      console.log('✅ Admin account created')
    } else {
      // Ensure existing account is admin role
      if (existing.role !== 'admin') {
        existing.role = 'admin'
        await existing.save()
      }
      console.log('✅ Admin account exists')
    }
  } catch (err) {
    console.error('❌ Admin seed error:', err.message)
  }
}

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required' })

    const user = await Admin.findOne({ email: email.toLowerCase().trim() })
    if (!user)
      return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const isMatch = await user.comparePassword(password)
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' })

    const token = jwt.sign(
      { id: user._id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    return res.status(200).json({
      success: true,
      token,
      user: { email: user.email, name: user.name, role: user.role },
    })
  } catch (err) {
    console.error('Login error:', err)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// GET /api/auth/me
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: { email: req.admin.email, name: req.admin.name, role: req.admin.role },
  })
}

// POST /api/auth/users — admin only: create a new user
const createUser = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email and password are required' })

    const existing = await Admin.findOne({ email: email.toLowerCase().trim() })
    if (existing)
      return res.status(409).json({ success: false, message: 'Email already registered' })

    const user = await Admin.create({ name, email, password, role: 'user' })
    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    })
  } catch (err) {
    console.error('createUser error:', err)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// GET /api/auth/users — admin only: list all users
const getUsers = async (req, res) => {
  try {
    const users = await Admin.find({}, '-password').sort({ createdAt: -1 })
    return res.status(200).json({ success: true, data: users })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

// DELETE /api/auth/users/:id — admin only
const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.admin.id)
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' })
    await Admin.findByIdAndDelete(req.params.id)
    return res.status(200).json({ success: true, message: 'User deleted' })
  } catch {
    return res.status(500).json({ success: false, message: 'Server error' })
  }
}

module.exports = { login, getMe, seedAdmin, createUser, getUsers, deleteUser }
