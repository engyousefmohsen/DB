// Store-wide settings shared with the frontend through GET /api/config.
module.exports = {
  shippingFee: Number(process.env.SHIPPING_FEE ?? 60),
  store: {
    governorate: 'Alexandria',
    city: 'Elibrahymia',
    street: '158 Elhourya St. (store pickup)',
    phone: '16688'
  }
};
