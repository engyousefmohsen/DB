const express = require('express');
const { requireAdmin } = require('../middleware/auth');
const { createProduct, updateProduct, deleteProduct } = require('../controllers/adminController');
const router = express.Router();

router.post('/products', requireAdmin, createProduct);
router.put('/products/:id', requireAdmin, updateProduct);
router.delete('/products/:id', requireAdmin, deleteProduct);

module.exports = router;