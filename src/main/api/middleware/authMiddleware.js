import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'gst-desktop-app-secret-key-2024'

export const authMiddleware = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.'
      })
    }

    const token = authHeader.split(' ')[1]

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET)

    // Add userId to request object
    req.userId = decoded.userId

    next()
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token.'
      })
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired. Please sign in again.'
      })
    }
    return res.status(500).json({
      success: false,
      error: 'Authentication failed.'
    })
  }
}
