const BinarySearchTree = require('./BinarySearchTree');
const HashMap = require('./HashMap');

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'of', 'to', 'in', 'a', 'an', 'pcs', 'pack']);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9؀-ۿ]+/)          // letters, digits and Arabic letters
    .filter(t => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Builds the in-memory indexes once, then answers the three recommendation questions.
 *
 *   priceTree      BST of products ordered by price        -> "sort by price"
 *   ratingTree     BST of products ordered by rating       -> "sort by rating"
 *   byId           hash map  productId  -> product
 *   byCategory     hash map  categoryId -> [products]      -> "similar products"
 *   byBrand        hash map  brandId    -> [products]
 *   termIndex      hash map  word       -> [products]      -> matching search history to products
 */
class Recommender {
  /**
   * @param {Array} products  products as returned by mapProduct (id, name, price, rating, categoryId, brandId, stock...)
   * @param {Array} categories flat list { id, parentId, name }
   */
  constructor(products, categories = []) {
    this.byId = new HashMap();
    this.byCategory = new HashMap();
    this.byBrand = new HashMap();
    this.termIndex = new HashMap();
    this.categoryParent = new HashMap();     // categoryId -> parentId
    this.categoryChildren = new HashMap();   // categoryId -> [childIds]
    this.categoryName = new HashMap();

    // Same value -> ordered by id so two equal prices never compare as "equal".
    this.priceTree = new BinarySearchTree((a, b) => a.price - b.price || a.id - b.id);
    this.ratingTree = new BinarySearchTree((a, b) => (a.rating ?? 0) - (b.rating ?? 0) || a.id - b.id);

    for (const c of categories) {
      this.categoryParent.set(c.id, c.parentId);
      this.categoryName.set(c.id, c.name);
      if (c.parentId !== null) this.categoryChildren.update(c.parentId, ids => ids.concat(c.id), []);
    }

    for (const p of products) {
      this.byId.set(p.id, p);
      this.priceTree.insert(p);
      this.ratingTree.insert(p);
      if (p.categoryId !== null) this.byCategory.update(p.categoryId, list => (list.push(p), list), []);
      if (p.brandId !== null) this.byBrand.update(p.brandId, list => (list.push(p), list), []);
      for (const term of new Set(tokenize(`${p.name} ${p.sku} ${p.brand} ${p.category}`))) {
        this.termIndex.update(term, list => (list.push(p), list), []);
      }
    }
  }

  // ---- 1. Sorting (BST) ------------------------------------------------------
  /** @param {'price'|'rating'} by  @param {'asc'|'desc'} order */
  sorted(by, order = 'asc') {
    const tree = by === 'rating' ? this.ratingTree : this.priceTree;
    return order === 'desc' ? tree.reverseInOrder() : tree.inOrder();
  }

  topRated(limit = 8) {
    return this.ratingTree.reverseInOrder().filter(p => p.rating !== null && p.stock > 0).slice(0, limit);
  }

  // ---- 2. Similar products (hash map by category) ---------------------------
  similar(productId, limit = 4) {
    const base = this.byId.get(productId);
    if (!base) return [];

    // candidate -> how related its category is: same category 3, parent/sibling category 1.5
    const candidates = new HashMap();
    const add = (list, categoryWeight) => {
      for (const p of list || []) {
        if (p.id !== base.id && !candidates.has(p.id)) candidates.set(p.id, { p, categoryWeight });
      }
    };

    if (base.categoryId !== null) {
      add(this.byCategory.get(base.categoryId), 3);
      const parentId = this.categoryParent.get(base.categoryId);
      if (parentId !== undefined && parentId !== null) {
        add(this.byCategory.get(parentId), 1.5);
        for (const siblingId of this.categoryChildren.get(parentId) || []) add(this.byCategory.get(siblingId), 1.5);
      }
      for (const childId of this.categoryChildren.get(base.categoryId) || []) add(this.byCategory.get(childId), 2);
    }
    if (base.brandId !== null) add(this.byBrand.get(base.brandId), 0);

    const scored = candidates.values().map(({ p, categoryWeight }) => {
      const priceCloseness = 1 - Math.min(1, Math.abs(p.price - base.price) / Math.max(p.price, base.price, 1));
      const score =
        categoryWeight +
        (p.brandId !== null && p.brandId === base.brandId ? 1 : 0) +
        priceCloseness +
        (p.rating ?? 0) / 10 +
        (p.stock > 0 ? 1 : -2);
      return { p, score };
    });
    scored.sort((a, b) => b.score - a.score || a.p.id - b.p.id);
    return scored.slice(0, limit).map(s => s.p);
  }

  // ---- 3. Personalised suggestions (search history) -------------------------
  /**
   * @param {string[]} searches the user's recent searches, newest first
   * @returns {Array<{product, reason}>} best matches first (may be empty)
   */
  personalized(searches, limit = 8) {
    // word -> weight. Newer searches count more (each step back in time = 15% less).
    const wordWeight = new HashMap();
    searches.forEach((query, age) => {
      const weight = Math.pow(0.85, age);
      for (const word of new Set(tokenize(query))) {
        wordWeight.update(word, w => Math.max(w, weight), 0);
      }
    });
    if (wordWeight.size === 0) return [];

    // product -> { score, bestWord, bestWeight }   and   category -> affinity
    const productScore = new HashMap();
    const categoryAffinity = new HashMap();
    const termKeys = this.termIndex.keys();

    for (const [word, weight] of wordWeight.entries()) {
      // exact word, plus partial words people type ("esp" finds "esp32")
      const matchingTerms = termKeys.filter(t => t === word || (word.length >= 3 && t.startsWith(word)));
      const categoriesHit = new HashMap();     // each search word counts once per category, however many products match
      for (const term of matchingTerms) {
        const exact = term === word ? 1 : 0.6;
        for (const p of this.termIndex.get(term)) {
          const gain = weight * exact;
          productScore.update(p.id, s => ({
            score: s.score + gain,
            bestWord: gain > s.bestGain ? word : s.bestWord,
            bestGain: Math.max(gain, s.bestGain)
          }), { score: 0, bestWord: word, bestGain: 0 });
          if (p.categoryId !== null && !categoriesHit.has(p.categoryId)) {
            categoriesHit.set(p.categoryId, true);
            categoryAffinity.update(p.categoryId, a => a + weight, 0);
          }
        }
      }
    }
    if (productScore.size === 0) return [];

    // Products from categories the user keeps searching in also get a boost, even if the words did not match.
    const maxAffinity = Math.max(...categoryAffinity.values(), 1);
    const results = [];
    for (const p of this.byId.values()) {
      const direct = productScore.get(p.id);
      const affinity = p.categoryId !== null ? (categoryAffinity.get(p.categoryId) || 0) / maxAffinity : 0;
      const score = (direct ? direct.score : 0) + affinity * 0.5 + (p.rating ?? 0) / 20 + (p.stock > 0 ? 0.2 : -1);
      if (!direct && affinity === 0) continue;
      results.push({
        product: p,
        score,
        reason: direct
          ? `Because you searched "${direct.bestWord}"`
          : `Because you look at ${this.categoryName.get(p.categoryId) || 'this category'}`
      });
    }
    results.sort((a, b) => b.score - a.score || a.product.id - b.product.id);
    return results.slice(0, limit).map(({ product, reason }) => ({ product, reason }));
  }
}

module.exports = { Recommender, tokenize };
