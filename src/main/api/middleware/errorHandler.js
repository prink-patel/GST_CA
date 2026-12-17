export const errorHandler = (err, req, res, next) => {

  // Prisma Errors
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: 'A company with this GSTIN or PAN already exists.'
    })
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: 'Company not found.'
    })
  }

  // Validation Errors
  if (err.type === 'validation') {
    return res.status(400).json({
      success: false,
      error: err.message
    })
  }

  // Generic
  return res.status(500).json({
    success: false,
    error: err.message || 'Internal server error.'
  })
}
