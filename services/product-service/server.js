require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { body, validationResult } = require('express-validator')
const { PrismaClient } = require('@prisma/client')
const { authMiddleware } = require('./middleware/auth')

const prisma = new PrismaClient()
const app = express()
const PORT = process.env.PRODUCT_SERVICE_PORT || 3002

app.use(cors())
app.use(express.json())

app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({
      service: 'Product Service',
      status: 'running',
      database: 'connected'
    })
  } catch (error) {
    res.json({
      service: 'Product Service',
      status: 'running',
      database: 'disconnected'
    })
  }
})

app.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, search } = req.query
    let where = {}

    if (category) where.category = category
    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive'
      }
    }
    if (minPrice || maxPrice) {
      where.price = {}
      if (minPrice) where.price.gte = parseFloat(minPrice)
      if (maxPrice) where.price.lte = parseFloat(maxPrice)
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    })
    res.json({ products, count: products.length })
  } catch (error) {
    console.error('Get products error:', error)
    res.status(500).json({ error: 'Failed to fetch products' })
  }
})

app.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id }
    })
    if (!product) {
      return res.status(404).json({ error: 'Product not found' })
    }
    res.json({ product })
  } catch (error) {
    console.error('Get product error:', error)
    res.status(500).json({ error: 'Failed to fetch product' })
  }
})

app.post(
  '/',
  authMiddleware,
  [
    body('name').notEmpty().trim(),
    body('description').notEmpty().trim(),
    body('price').isNumeric().isFloat({ min: 0 }),
    body('category').notEmpty().trim(),
    body('stock').isNumeric().isInt({ min: 0 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const { name, description, price, category, stock, imageUrl } = req.body

      const product = await prisma.product.create({
        data: {
          name,
          description,
          price,
          category,
          stock,
          imageUrl,
          createdBy: req.user.userId
        }
      })

      res.status(201).json({
        message: 'Product created successfully',
        product
      })
    } catch (error) {
      console.error('Create product error:', error)
      res.status(500).json({ error: 'Failed to create product' })
    }
  }
)

app.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body

    const product = await prisma.product.findUnique({
      where: { id: req.params.id }
    })

    if (!product) {
      return res.status(404).json({ error: 'Product not found' })
    }

    const updateData = {}
    if (name) updateData.name = name
    if (description) updateData.description = description
    if (price !== undefined) updateData.price = price
    if (category) updateData.category = category
    if (stock !== undefined) updateData.stock = stock
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl

    const updatedProduct = await prisma.product.update({
      where: { id: req.params.id },
      data: updateData
    })

    res.json({
      message: 'Product updated successfully',
      product: updatedProduct
    })
  } catch (error) {
    console.error('Update product error:', error)
    res.status(500).json({ error: 'Failed to update product' })
  }
})

app.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const product = await prisma.product.delete({
      where: { id: req.params.id }
    })

    res.json({
      message: 'Product deleted successfully',
      product
    })
  } catch (error) {
    console.error('Delete product error:', error)
    res.status(500).json({ error: 'Failed to delete product' })
  }
})

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Internal server error' })
})

const server = app.listen(PORT, () => {
  console.log(`📦 Product Service running on port ${PORT}`)
})

process.on('SIGTERM', async () => {
  await prisma.$disconnect()
  server.close()
})
