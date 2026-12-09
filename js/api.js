const SUPABASE_CONFIG = {
  MOCK_MODE: true, // غيّرها إلى false بمجرد إضافة مفاتيح Supabase
  URL: 'https://YOUR_PROJECT_ID.supabase.co',
  ANON_KEY: 'YOUR_SUPABASE_ANON_KEY'
};

const supabaseClient = (!SUPABASE_CONFIG.MOCK_MODE && window.supabase)
  ? window.supabase.createClient(SUPABASE_CONFIG.URL, SUPABASE_CONFIG.ANON_KEY)
  : null;

const API = {
  async fetchProducts() {
    if (SUPABASE_CONFIG.MOCK_MODE || !supabaseClient) {
      return PRODUCTS;
    }
    const { data, error } = await supabaseClient
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase fetchProducts error:', error);
      return PRODUCTS;
    }

    // توحيد أسماء الحقول من snake_case إلى camelCase
    return data.map(row => ({
      id: row.id,
      sku: row.sku,
      name: row.name,
      category: row.category,
      brand: row.brand,
      price: Number(row.price),
      oldPrice: row.old_price ? Number(row.old_price) : null,
      badge: row.badge || 'New',
      badgeColor: row.badge_color || 'blue',
      rating: Number(row.rating || 4.8),
      popular: Boolean(row.popular),
      isNew: Boolean(row.is_new),
      iconType: row.icon_type || 'board',
      imageUrl: row.image_url || null,
      shortDesc: row.short_desc || '',
      specs: Array.isArray(row.specs) ? row.specs : []
    }));
  },

  async validateCoupon(code) {
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanCode) return { valid: false, discountRate: 0 };

    if (SUPABASE_CONFIG.MOCK_MODE || !supabaseClient) {
      if (cleanCode === 'MAKER10' || cleanCode === 'MEGA10') {
        return { valid: true, discountRate: 0.10 };
      }
      return { valid: false, discountRate: 0 };
    }

    const { data, error } = await supabaseClient
      .from('coupons')
      .select('discount_rate')
      .eq('code', cleanCode)
      .eq('is_active', true)
      .single();

    if (error || !data) return { valid: false, discountRate: 0 };
    return { valid: true, discountRate: Number(data.discount_rate) };
  },

  async submitOrder(orderData) {
    const orderNum = 'MT-' + Math.floor(100000 + Math.random() * 900000);
    if (SUPABASE_CONFIG.MOCK_MODE || !supabaseClient) {
      return { success: true, orderNumber: orderNum };
    }

    const { error } = await supabaseClient.from('orders').insert([{
      order_number: orderNum,
      customer_name: orderData.shippingInfo.name,
      customer_phone: orderData.shippingInfo.phone,
      customer_email: orderData.shippingInfo.email,
      shipping_method: orderData.shippingMethod,
      shipping_address: orderData.shippingAddress,
      payment_method: orderData.paymentMethod,
      items: orderData.items,
      subtotal: orderData.subtotal,
      discount: orderData.discount,
      shipping_fee: orderData.shippingFee,
      total: orderData.total
    }]);

    if (error) throw error;
    return { success: true, orderNumber: orderNum };
  },

  async login(email, password) {
    if (SUPABASE_CONFIG.MOCK_MODE || !supabaseClient) {
      return { user: { email } };
    }
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signup(name, phone, email, password) {
    if (SUPABASE_CONFIG.MOCK_MODE || !supabaseClient) {
      return { user: { email } };
    }
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: name, phone } }
    });
    if (error) throw error;
    return data;
  }
};
