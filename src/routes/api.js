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
router.post('/auth/resend', auth.resendCode);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', requireAuth, auth.me);

// Catalogue (public)
router.get('/products', catalog.listProducts);
router.get('/products/:id', catalog.getProduct);
router.get('/products/:id/reviews', catalog.listReviews);
router.post('/products/:id/reviews', requireAuth, catalog.saveReview);
router.get('/products/:id/review-eligibility', requireAuth, catalog.reviewEligibility);
router.get('/products/:id/similar', reco.similar);
router.get('/categories', catalog.listCategories);
router.get('/brands', catalog.listBrands);

// Recommendations (binary search tree + hash maps, see src/recommendation/)
router.get('/recommendations/sorted', reco.sorted);
router.get('/recommendations/for-you', requireAuth, reco.forYou);
router.get('/search-history', requireAuth, reco.getHistory);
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

// Admin (every route below requires a logged-in admin)
router.get('/admin/stats', requireAdmin, admin.stats);
router.get('/admin/products', requireAdmin, admin.listProducts);
router.post('/admin/products', requireAdmin, admin.createProduct);
router.put('/admin/products/:id', requireAdmin, admin.updateProduct);
router.delete('/admin/products/:id', requireAdmin, admin.deleteProduct);
router.post('/admin/categories', requireAdmin, admin.createCategory);
router.put('/admin/categories/:id', requireAdmin, admin.updateCategory);
router.delete('/admin/categories/:id', requireAdmin, admin.deleteCategory);
router.post('/admin/brands', requireAdmin, admin.createBrand);
router.put('/admin/brands/:id', requireAdmin, admin.updateBrand);
router.delete('/admin/brands/:id', requireAdmin, admin.deleteBrand);
router.get('/admin/orders', requireAdmin, admin.listOrders);
router.patch('/admin/orders/:id', requireAdmin, admin.updateOrderStatus);
router.get('/admin/special-requests', requireAdmin, admin.listSpecialRequests);
router.patch('/admin/special-requests/:id', requireAdmin, admin.updateSpecialRequest);
router.get('/admin/users', requireAdmin, admin.listUsers);
router.patch('/admin/users/:id', requireAdmin, admin.setUserRole);
// Image upload: the raw file is the request body (max 5 MB), stored in Supabase Storage.
router.post('/admin/upload', requireAdmin, express.raw({ type: Object.keys(admin.IMAGE_TYPES), limit: '5mb' }), admin.uploadImage);

module.exports = router;
