import express from 'express'
import { changePassword, getCurrentUser, signin, signup, updateProfile } from '../controllers/auth.controller.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public routes
router.post('/signup', signup)
router.post('/signin', signin)

// Protected routes (require authentication)
router.get('/me', authMiddleware, getCurrentUser)
router.put('/profile', authMiddleware, updateProfile)
router.put('/change-password', authMiddleware, changePassword)

export default router
