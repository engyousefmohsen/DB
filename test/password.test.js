const test = require('node:test');
const assert = require('node:assert/strict');
const { checkPassword } = require('../src/passwordPolicy');

test('rejects the dumb ones', () => {
  for (const pw of ['123456', '12345678', 'password', 'Password123', 'qwerty123', 'abcdefgh', '11111111', 'aaaa1111', 'abc12345', 'short1']) {
    assert.ok(checkPassword(pw), `${pw} should be rejected`);
  }
});
test('rejects passwords made of the email or name', () => {
  assert.ok(checkPassword('mohamed2024x', { email: 'mohamed@x.com' }));
  assert.ok(checkPassword('Sarah!2024', { name: 'Sarah Ali' }));
});
test('requires 8 characters with upper and lower case', () => {
  assert.equal(checkPassword('onlyletters'), 'password should be 8 characters containing upper and lower case');
  assert.equal(checkPassword('ONLYLETTERS'), 'password should be 8 characters containing upper and lower case');
  assert.equal(checkPassword('Abc123'), 'password should be 8 characters containing upper and lower case');
  assert.equal(checkPassword('98237465'), 'password should be 8 characters containing upper and lower case');
});
test('accepts reasonable passwords', () => {
  for (const pw of ['Tr0ub4dor&3', 'blue-Falcon-42', 'my0ldBike!', 'xK9#mP2qLw']) assert.equal(checkPassword(pw, { email: 'a@b.c', name: 'Ali' }), null, pw);
});
test('too long', () => assert.ok(checkPassword('a1'.repeat(40))));

// ---- admin helpers (pure functions) ----
const { createsLoop, parseProduct } = require('./adminHelpers');
test('category loop detection', () => {
  const cats = [{ category_id: 1, parent_id: null }, { category_id: 2, parent_id: 1 }, { category_id: 3, parent_id: 2 }];
  assert.ok(createsLoop(cats, 1, 3));    // 1 inside its grandchild
  assert.ok(createsLoop(cats, 2, 2));    // inside itself
  assert.ok(!createsLoop(cats, 3, 1));   // fine
});
test('product validation', () => {
  assert.match(parseProduct({ name_en: '', price: 1 }, false).error, /name/i);
  assert.match(parseProduct({ name_en: 'x', price: -1 }, false).error, /price/i);
  assert.match(parseProduct({ name_en: 'x', price: 1, stock_qty: 1.5 }, false).error, /stock/i);
  assert.match(parseProduct({ name_en: 'x', price: 1, image_url: 'javascript:alert(1)' }, false).error, /http/);
  const ok = parseProduct({ name_en: ' Board ', price: '12.5', stock_qty: '3', category_id: '', brand_id: '2', sku: '', is_active: 'true' }, false).fields;
  assert.deepEqual(ok, { name_en: 'Board', price: 12.5, stock_qty: 3, sku: null, is_active: true, category_id: null, brand_id: 2 });
  assert.deepEqual(parseProduct({ category_id: 5 }, true).fields, { category_id: 5 });
  assert.match(parseProduct({ category_id: 'abc' }, true).error, /category/i);
});
