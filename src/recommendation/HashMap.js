// Hash map (hand written, not JS's built-in Map).
//
// An array of buckets; each bucket is a linked list of entries that hashed to the same index
// ("separate chaining"). When entries > 0.75 * buckets the table doubles and every entry is
// re-hashed, which keeps the chains short.
//
//   set / get / has / delete   O(1) average, O(n) worst case (all keys in one bucket)
//   resize                     O(n), but happens rarely, so set stays O(1) amortised
//
// Keys can be strings or numbers (a number and its string form are the same key).

class Entry {
  constructor(key, value, next) {
    this.key = key;
    this.value = value;
    this.next = next;
  }
}

class HashMap {
  constructor(initialCapacity = 16) {
    this.buckets = new Array(initialCapacity).fill(null);
    this.size = 0;
  }

  // djb2 string hash, kept as an unsigned 32-bit integer.
  static hash(key) {
    const str = String(key);
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  _index(key, capacity = this.buckets.length) {
    return HashMap.hash(key) % capacity;
  }

  _same(a, b) {
    return String(a) === String(b);
  }

  set(key, value) {
    const i = this._index(key);
    for (let e = this.buckets[i]; e; e = e.next) {
      if (this._same(e.key, key)) { e.value = value; return this; }
    }
    this.buckets[i] = new Entry(key, value, this.buckets[i]);
    this.size++;
    if (this.size > this.buckets.length * 0.75) this._resize(this.buckets.length * 2);
    return this;
  }

  get(key) {
    for (let e = this.buckets[this._index(key)]; e; e = e.next) {
      if (this._same(e.key, key)) return e.value;
    }
    return undefined;
  }

  has(key) {
    for (let e = this.buckets[this._index(key)]; e; e = e.next) {
      if (this._same(e.key, key)) return true;
    }
    return false;
  }

  delete(key) {
    const i = this._index(key);
    let prev = null;
    for (let e = this.buckets[i]; e; prev = e, e = e.next) {
      if (this._same(e.key, key)) {
        if (prev) prev.next = e.next; else this.buckets[i] = e.next;
        this.size--;
        return true;
      }
    }
    return false;
  }

  /** Changes a value in place: map.update(k, list => list.concat(x), []) — starts from `initial` if k is missing. */
  update(key, fn, initial) {
    this.set(key, fn(this.has(key) ? this.get(key) : initial));
    return this;
  }

  _resize(newCapacity) {
    const old = this.buckets;
    this.buckets = new Array(newCapacity).fill(null);
    for (let e of old) {
      while (e) {
        const next = e.next;
        const i = this._index(e.key, newCapacity);
        e.next = this.buckets[i];
        this.buckets[i] = e;
        e = next;
      }
    }
  }

  *entries() {
    for (const head of this.buckets) {
      for (let e = head; e; e = e.next) yield [e.key, e.value];
    }
  }

  keys() { return [...this.entries()].map(([k]) => k); }
  values() { return [...this.entries()].map(([, v]) => v); }
}

module.exports = HashMap;
