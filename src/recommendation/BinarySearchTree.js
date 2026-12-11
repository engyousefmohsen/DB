// Binary Search Tree (hand written, not a library).
//
// Every node has a left child with a smaller key and a right child with a larger-or-equal key.
// The tree is keyed by a comparator function, so the same class sorts products by price or by rating.
//
//   insert           O(h)   h = height: ~log2(n) for random data, n in the worst case (already-sorted input)
//   inOrder          O(n)   ascending order, visits every node once
//   reverseInOrder   O(n)   descending order
//
// Insert and traversals are iterative (no recursion), so a degenerate tree built from sorted data
// cannot overflow the call stack.

class Node {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
  }
}

class BinarySearchTree {
  /** @param {(a:any, b:any) => number} compare negative if a<b, 0 if equal, positive if a>b */
  constructor(compare) {
    this.compare = compare;
    this.root = null;
    this.size = 0;
  }

  insert(value) {
    const node = new Node(value);
    this.size++;
    if (!this.root) {
      this.root = node;
      return this;
    }
    let current = this.root;
    for (;;) {
      if (this.compare(value, current.value) < 0) {
        if (!current.left) { current.left = node; return this; }
        current = current.left;
      } else {
        if (!current.right) { current.right = node; return this; }
        current = current.right;
      }
    }
  }

  /** Values in ascending order. Optional limit stops early after `limit` values. */
  inOrder(limit = Infinity) {
    const out = [];
    const stack = [];
    let current = this.root;
    while ((current || stack.length) && out.length < limit) {
      while (current) { stack.push(current); current = current.left; }
      current = stack.pop();
      out.push(current.value);
      current = current.right;
    }
    return out;
  }

  /** Values in descending order. Optional limit stops early after `limit` values. */
  reverseInOrder(limit = Infinity) {
    const out = [];
    const stack = [];
    let current = this.root;
    while ((current || stack.length) && out.length < limit) {
      while (current) { stack.push(current); current = current.right; }
      current = stack.pop();
      out.push(current.value);
      current = current.left;
    }
    return out;
  }

  /** Number of levels (0 for an empty tree). */
  height() {
    if (!this.root) return 0;
    let level = [this.root];
    let h = 0;
    while (level.length) {
      h++;
      const next = [];
      for (const n of level) {
        if (n.left) next.push(n.left);
        if (n.right) next.push(n.right);
      }
      level = next;
    }
    return h;
  }
}

module.exports = BinarySearchTree;
