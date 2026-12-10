const express = require('express');
const { requireAuth, optionalAuth, requireAdmin } = require('../middleware/auth');
const appConfig = require('../config/app');

const auth = require('../controllers/authController');
const catalog = require('../controllers/catalogController');
const cart = require('../controllers/cartController');
const orders = require('../controllers/orderController');
const admin = require('../controllers/adminController');
const contact = require('../controllers/contactController');
const reco = require('../controllers/recommendationController');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ ok: true }));
router.get('/config', (_req, res) => res.json({ shippingFee: appConfig.shippingFee, store: appConfig.store }));

// Auth
router.post('/auth/signup', auth.signup);
router.post('/auth/verify', auth.verify);
router.post('/auth/login', auth.login);
router.get('/auth/me', requireAuth, auth.me);

// Catalogue (public)
router.get('/products', catalog.listProducts);
router.get('/products/:id', catalog.getProduct);
router.get('/products/:id/reviews', catalog.listReviews);
router.post('/products/:id/reviews', requireAuth, catalog.saveReview);
router.get('/products/:id/similar', reco.similar);
router.get('/categories', catalog.listCategories);
router.get('/brands', catalog.listBrands);

// Recommendations (binary search tree + hash maps, see src/recommendation/)
router.get('/recommendations/sorted', reco.sorted);
router.get('/recommendations/for-you', requireAuth, reco.forYou);
router.post('/search-history', requireAuth, reco.recordSearch);
router.delete('/search-history', requireAuth, reco.clearHistory);

// Cart (logged-in users)
router.get('/cart', requireAuth, cart.getCart);
router.post('/cart/items', requireAuth, cart.addItem);
router.patch('/cart/items/:productId', requireAuth, cart.updateItem);
router.delete('/cart/items/:productId', requireAuth, cart.removeItem);

// Orders (logged-in users)
router.post('/orders/checkout', requireAuth, orders.checkout);
router.get('/orders', requireAuth, orders.listMyOrders);
router.get('/orders/:id', requireAuth, orders.getOrder);

// Contact form (guests allowed)
router.post('/contact', optionalAuth, contact.createRequest);

// Admin
router.get('/admin/products', requireAdmin, admin.listProducts);
router.post('/admin/products', requireAdmin, admin.createProduct);
router.put('/admin/products/:id', requireAdmin, admin.updateProduct);
router.delete('/admin/products/:id', requireAdmin, admin.deleteProduct);
router.get('/admin/orders', requireAdmin, admin.listOrders);
router.patch('/admin/orders/:id', requireAdmin, admin.updateOrderStatus);
router.get('/admin/special-requests', requireAdmin, admin.listSpecialRequests);
router.patch('/admin/special-requests/:id', requireAdmin, admin.updateSpecialRequest);

module.exports = router;
