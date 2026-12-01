require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { attachUser } = require('./middleware/auth');
const { hasSupabaseConfig } = require('./config/supabase');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(attachUser);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: hasSupabaseConfig ? 'supabase' : 'mock' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT} (${hasSupabaseConfig ? 'Supabase connected' : 'Mock DB mode'})`);
});