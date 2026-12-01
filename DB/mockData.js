const mockDb = {
  users: [
    { id: 'u-customer-1', name: 'Demo Customer', email: 'customer@example.com', password: '123', role: 'customer' },
    { id: 'u-admin-1', name: 'Store Admin', email: 'admin@example.com', password: '123', role: 'admin' }
  ],
  products: [
    { id: 'p-1', name: 'Fresh Milk 1L', description: 'Pasteurized whole milk', price: 42, category: 'dairy', stock: 25, image_url: '' },
    { id: 'p-2', name: 'White Bread Loaf', description: 'Soft daily bakery loaf', price: 18, category: 'bakery', stock: 40, image_url: '' },
    { id: 'p-3', name: 'Basmati Rice 1kg', description: 'Long-grain white rice', price: 65, category: 'pantry', stock: 30, image_url: '' }
  ],
  cartItems: [],
  orders: []
};

module.exports = mockDb;