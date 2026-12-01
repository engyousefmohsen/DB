function attachUser(req, _res, next) {
  req.user = {
    id: req.header('x-user-id') || 'u-customer-1',
    role: req.header('x-user-role') || 'customer'
  };
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { attachUser, requireAdmin };