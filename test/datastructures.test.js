const test = require('node:test');
const assert = require('node:assert/strict');
const BinarySearchTree = require('../src/recommendation/BinarySearchTree');
const HashMap = require('../src/recommendation/HashMap');
const { Recommender, tokenize } = require('../src/recommendation/Recommender');

// ---------- BST ----------
test('BST in-order is sorted, reverse is descending', () => {
  const t = new BinarySearchTree((a, b) => a - b);
  [50, 20, 70, 10, 30, 60, 80, 20].forEach(n => t.insert(n));
  assert.deepEqual(t.inOrder(), [10, 20, 20, 30, 50, 60, 70, 80]);
  assert.deepEqual(t.reverseInOrder(), [80, 70, 60, 50, 30, 20, 20, 10]);
  assert.equal(t.size, 8);
  assert.deepEqual(t.inOrder(3), [10, 20, 20]);
});

test('BST matches Array.sort on 5000 random numbers', () => {
  const nums = Array.from({ length: 5000 }, () => Math.floor(Math.random() * 1000));
  const t = new BinarySearchTree((a, b) => a - b);
  nums.forEach(n => t.insert(n));
  assert.deepEqual(t.inOrder(), [...nums].sort((a, b) => a - b));
  assert.ok(t.height() < 60, `height ${t.height()} should be near log2(n) for random data`);
});

test('BST survives sorted input of 20000 items (iterative, no stack overflow)', () => {
  const t = new BinarySearchTree((a, b) => a - b);
  for (let i = 0; i < 20000; i++) t.insert(i);
  assert.equal(t.inOrder().length, 20000);
  assert.equal(t.height(), 20000);   // degenerate: documented worst case
});

test('empty BST', () => {
  const t = new BinarySearchTree((a, b) => a - b);
  assert.deepEqual(t.inOrder(), []);
  assert.equal(t.height(), 0);
});

// ---------- HashMap ----------
test('HashMap set/get/has/delete/overwrite', () => {
  const m = new HashMap();
  m.set('a', 1).set('b', 2).set('a', 3);
  assert.equal(m.get('a'), 3);
  assert.equal(m.size, 2);
  assert.ok(m.has('b'));
  assert.equal(m.get('zzz'), undefined);
  assert.ok(m.delete('a'));
  assert.ok(!m.delete('a'));
  assert.equal(m.size, 1);
});

test('HashMap numeric and string keys are the same key', () => {
  const m = new HashMap();
  m.set(7, 'x');
  assert.equal(m.get('7'), 'x');
});

test('HashMap grows and keeps 10000 entries (collisions + resize)', () => {
  const m = new HashMap(2);
  for (let i = 0; i < 10000; i++) m.set('key' + i, i);
  assert.equal(m.size, 10000);
  assert.ok(m.buckets.length >= 10000 / 0.75);
  for (let i = 0; i < 10000; i += 997) assert.equal(m.get('key' + i), i);
  assert.equal(m.keys().length, 10000);
  for (let i = 0; i < 10000; i += 2) m.delete('key' + i);
  assert.equal(m.size, 5000);
  assert.equal(m.get('key2'), undefined);
  assert.equal(m.get('key3'), 3);
});

test('HashMap forced collisions (everything in one bucket) still works', () => {
  const m = new HashMap(1);
  m.buckets.length = 1;
  m._resize = () => {};     // never grow: all keys chain in one bucket
  for (let i = 0; i < 50; i++) m.set('k' + i, i);
  assert.equal(m.get('k49'), 49);
  m.delete('k25');
  assert.equal(m.has('k25'), false);
  assert.equal(m.size, 49);
});

test('HashMap.update starts from the initial value', () => {
  const m = new HashMap();
  m.update('c', n => n + 1, 0).update('c', n => n + 1, 0);
  assert.equal(m.get('c'), 2);
});

// ---------- Recommender ----------
const categories = [
  { id: 1, parentId: null, name: 'Dev Boards' },
  { id: 2, parentId: 1, name: 'ESP32' },
  { id: 3, parentId: 1, name: 'Arduino' },
  { id: 4, parentId: null, name: 'Tools' }
];
let nextId = 0;
const P = (o) => ({ id: ++nextId, sku: '', description: '', stock: 10, rating: null, brandId: null, brand: null, isNew: false, ...o });
const products = [
  P({ name: 'ESP32 Board 30 pin', price: 325, categoryId: 2, category: 'ESP32', brandId: 1, brand: 'Espressif', rating: 4.5 }),   // 1
  P({ name: 'ESP32 Board Type-C', price: 340, categoryId: 2, category: 'ESP32', brandId: 1, brand: 'Espressif', rating: 3 }),     // 2
  P({ name: 'ESP8266 NodeMCU', price: 150, categoryId: 2, category: 'ESP32', brandId: 1, brand: 'Espressif' }),                 // 3
  P({ name: 'Arduino Uno R3', price: 340, categoryId: 3, category: 'Arduino', brandId: 2, brand: 'Arduino', rating: 5 }),       // 4
  P({ name: 'Soldering iron', price: 900, categoryId: 4, category: 'Tools', brandId: 3, brand: 'Proskit', rating: 4 }),         // 5
  P({ name: 'Multimeter UT803', price: 7500, categoryId: 4, category: 'Tools', brandId: 4, brand: 'UNI-T', stock: 0 }),         // 6
  P({ name: 'Mystery part', price: 10, categoryId: null, category: null })                                                      // 7
];
const reco = new Recommender(products, categories);

test('sorted by price asc/desc uses the tree', () => {
  assert.deepEqual(reco.sorted('price', 'asc').map(p => p.price), [10, 150, 325, 340, 340, 900, 7500]);
  assert.deepEqual(reco.sorted('price', 'desc').map(p => p.price), [7500, 900, 340, 340, 325, 150, 10]);
});

test('sorted by rating puts unrated products last when descending', () => {
  const ids = reco.sorted('rating', 'desc').map(p => p.id);
  assert.deepEqual(ids.slice(0, 4), [4, 1, 5, 2]);
  assert.equal(reco.sorted('rating', 'desc').length, 7);
});

test('similar: same category first, never itself, fills from sibling category', () => {
  const s = reco.similar(1, 4).map(p => p.id);
  assert.ok(!s.includes(1));
  assert.deepEqual(s.slice(0, 2), [2, 3]);       // other ESP32 products
  assert.ok(s.includes(4));                       // Arduino = sibling category fills the rest
  assert.ok(!s.includes(5));                      // Tools is unrelated
});

test('similar: product with no category, unknown id', () => {
  assert.deepEqual(reco.similar(7), []);
  assert.deepEqual(reco.similar(999), []);
});

test('similar: prefers in-stock items', () => {
  const s = reco.similar(5, 4).map(p => p.id);
  assert.deepEqual(s, [6]);
});

test('tokenize', () => {
  assert.deepEqual(tokenize('ESP32 & the Arduino-Uno, 5V'), ['esp32', 'arduino', 'uno', '5v']);
});

test('personalized: searches for ESP lead to ESP products, newest search weighs more', () => {
  const r = reco.personalized(['esp32', 'arduino'], 5);
  assert.ok(r.length >= 3);
  assert.equal(r[0].product.categoryId, 2);
  assert.match(r[0].reason, /esp32/);
});

test('personalized: partial words match (esp -> esp32 / esp8266)', () => {
  const ids = reco.personalized(['esp'], 5).map(r => r.product.id);
  assert.ok(ids.includes(1) && ids.includes(3));
});

test('personalized: newest search wins over an older one', () => {
  const first = reco.personalized(['soldering', 'esp32'], 1)[0].product;
  assert.equal(first.id, 5);
  const other = reco.personalized(['esp32', 'soldering'], 1)[0].product;
  assert.equal(other.categoryId, 2);
});

test('personalized: empty / unmatched history gives nothing; topRated fallback works', () => {
  assert.deepEqual(reco.personalized([]), []);
  assert.deepEqual(reco.personalized(['zzzzqqq']), []);
  assert.deepEqual(reco.topRated(2).map(p => p.id), [4, 1]);
});

test('empty catalogue does not crash', () => {
  const empty = new Recommender([], []);
  assert.deepEqual(empty.sorted('price'), []);
  assert.deepEqual(empty.similar(1), []);
  assert.deepEqual(empty.personalized(['x1']), []);
});
