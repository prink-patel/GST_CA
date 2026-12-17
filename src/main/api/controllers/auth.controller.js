import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../../database/client.js'

const JWT_SECRET = process.env.JWT_SECRET || 'gst-desktop-app-secret-key-2024'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

// SIGNUP
export const signup = async (req, res, next) => {
  try {
    const { username, firstName, lastName, email, phoneNumber, password } = req.body

    // Validate required fields
    if (!username || !username.trim()) {
      return res.status(400).json({ success: false, error: 'Username is required.' })
    }
    if (!firstName || !firstName.trim()) {
      return res.status(400).json({ success: false, error: 'First name is required.' })
    }
    if (!lastName || !lastName.trim()) {
      return res.status(400).json({ success: false, error: 'Last name is required.' })
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email is required.' })
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' })
    }

    // Check if username or email already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username.trim().toLowerCase() },
          { email: email.trim().toLowerCase() }
        ]
      }
    })

    if (existingUser) {
      if (existingUser.username === username.trim().toLowerCase()) {
        return res.status(400).json({ success: false, error: 'Username already exists.' })
      }
      return res.status(400).json({ success: false, error: 'Email already exists.' })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    // Create user
    const user = await prisma.user.create({
      data: {
        username: username.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber ? phoneNumber.trim() : null,
        password: hashedPassword,
        status: 'active'
      }
    })

    // Generate token
    const token = generateToken(user.id)

    // Return user data (without password) and token
    const { password: _, ...userWithoutPassword } = user

    return res.status(201).json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      }
    })
  } catch (err) {
    next(err)
  }
}

// SIGNIN
export const signin = async (req, res, next) => {
  try {
    const { email, password } = req.body

    // Validate required fields
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email is required.' })
    }
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password is required.' })
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() }
    })

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' })
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(401).json({ success: false, error: 'Account is not active.' })
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' })
    }

    // Generate token
    const token = generateToken(user.id)

    // Return user data (without password) and token
    const { password: _, ...userWithoutPassword } = user

    return res.status(200).json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      }
    })
  } catch (err) {
    next(err)
  }
}

// GET CURRENT USER
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId }
    })

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' })
    }

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user

    return res.status(200).json({
      success: true,
      data: userWithoutPassword
    })
  } catch (err) {
    next(err)
  }
}

// UPDATE PROFILE
export const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phoneNumber } = req.body

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        firstName: firstName?.trim() || undefined,
        lastName: lastName?.trim() || undefined,
        phoneNumber: phoneNumber ? phoneNumber.trim() : undefined
      }
    })

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user

    return res.status(200).json({
      success: true,
      data: userWithoutPassword
    })
  } catch (err) {
    next(err)
  }
}

// CHANGE PASSWORD
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword) {
      return res.status(400).json({ success: false, error: 'Current password is required.' })
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters.' })
    }

    // Get current user
    const user = await prisma.user.findUnique({
      where: { id: req.userId }
    })

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password)
    if (!isValidPassword) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect.' })
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(newPassword, salt)

    // Update password
    await prisma.user.update({
      where: { id: req.userId },
      data: { password: hashedPassword }
    })

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.'
    })
  } catch (err) {
    next(err)
  }
}
