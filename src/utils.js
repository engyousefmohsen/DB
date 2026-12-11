// Turns a products row (with embedded brand/category/reviews) into the shape the frontend uses.
const NEW_DAYS = 30;

function mapProduct(row) {
  const ratings = (row.reviews || []).map((r) => r.rating);
  const reviewCount = ratings.length;
  const rating = reviewCount ? Math.round((ratings.reduce((a, b) => a + b, 0) / reviewCount) * 10) / 10 : null;
  return {
    id: row.product_id,
    sku: row.sku,
    name: row.name_en,
    nameAr: row.name_ar,
    description: row.description || '',
    price: Number(row.price),
    stock: row.stock_qty,
    imageUrl: row.image_url,
    isActive: row.is_active,
    categoryId: row.category_id,
    category: row.category?.name_en ?? null,
    brandId: row.brand_id,
    brand: row.brand?.name ?? null,
    rating,
    reviewCount,
    isNew: Date.now() - new Date(row.created_at).getTime() < NEW_DAYS * 86400000
  };
}

const PRODUCT_SELECT =
  '*, brand:brands(name), category:categories(name_en), reviews(rating)';

// Positive integer from a URL param / body field, or null.
function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

module.exports = { mapProduct, PRODUCT_SELECT, toId };
