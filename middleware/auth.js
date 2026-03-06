const jwt = require('jsonwebtoken')

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer '))
      return res.status(401).json({ success: false, message: 'Not authorized. Please login.' })
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.admin = decoded
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalid or expired. Please login again.' })
  }
}

const adminOnly = (req, res, next) => {
  if (req.admin?.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Admin access required' })
  next()
}

module.exports = { protect, adminOnly }
