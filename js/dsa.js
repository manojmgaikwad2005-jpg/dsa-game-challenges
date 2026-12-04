/**
 * Core Data Structures & Shared Utilities for DSA Game Challenges
 */

class Stack {
  constructor() {
    this._items = [];
  }
  push(item) {
    this._items.push(item);
    return item;
  }
  pop() {
    if (this.isEmpty()) return null;
    return this._items.pop();
  }
  peek() {
    if (this.isEmpty()) return null;
    return this._items[this._items.length - 1];
  }
  isEmpty() {
    return this._items.length === 0;
  }
  size() {
    return this._items.length;
  }
  toArray() {
    return this._items.slice();
  }
  clear() {
    this._items = [];
  }
}

class Queue {
  constructor() {
    this._items = [];
  }
  enqueue(item) {
    this._items.push(item);
    return item;
  }
  dequeue() {
    if (this.isEmpty()) return null;
    return this._items.shift();
  }
  front() {
    return this.isEmpty() ? null : this._items[0];
  }
  rear() {
    return this.isEmpty() ? null : this._items[this._items.length - 1];
  }
  isEmpty() {
    return this._items.length === 0;
  }
  size() {
    return this._items.length;
  }
  toArray() {
    return this._items.slice();
  }
  clear() {
    this._items = [];
  }
}

class MinPriorityQueue {
  /**
   * Binary min-heap supporting a custom comparator: compare(a, b) < 0 means a has higher priority.
   */
  constructor(compareFn = (a, b) => a - b) {
    this._heap = [];
    this._compare = compareFn;
  }
  size() {
    return this._heap.length;
  }
  isEmpty() {
    return this._heap.length === 0;
  }
  peek() {
    return this._heap.length > 0 ? this._heap[0] : null;
  }
  insert(item) {
    this._heap.push(item);
    this._siftUp(this._heap.length - 1);
    return item;
  }
  extractMin() {
    if (this.isEmpty()) return null;
    const min = this._heap[0];
    const last = this._heap.pop();
    if (this._heap.length > 0) {
      this._heap[0] = last;
      this._siftDown(0);
    }
    return min;
  }
  toSortedArray() {
    const copy = new MinPriorityQueue(this._compare);
    copy._heap = this._heap.slice();
    const res = [];
    while (!copy.isEmpty()) res.push(copy.extractMin());
    return res;
  }
  toHeapArray() {
    return this._heap.slice();
  }
  clear() {
    this._heap = [];
  }
  _siftUp(idx) {
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this._compare(this._heap[idx], this._heap[parent]) < 0) {
        [this._heap[idx], this._heap[parent]] = [this._heap[parent], this._heap[idx]];
        idx = parent;
      } else break;
    }
  }
  _siftDown(idx) {
    const n = this._heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      if (left < n && this._compare(this._heap[left], this._heap[smallest]) < 0) smallest = left;
      if (right < n && this._compare(this._heap[right], this._heap[smallest]) < 0) smallest = right;
      if (smallest === idx) break;
      [this._heap[idx], this._heap[smallest]] = [this._heap[smallest], this._heap[idx]];
      idx = smallest;
    }
  }
}

class Graph {
  constructor() {
    this.adj = new Map();
  }
  addNode(id, data = {}) {
    if (!this.adj.has(id)) {
      this.adj.set(id, { id, data, edges: [] });
    }
  }
  addEdge(u, v, weight = 1) {
    if (!this.adj.has(u) || !this.adj.has(v)) return;
    if (!this.adj.get(u).edges.some(e => e.to === v)) {
      this.adj.get(u).edges.push({ to: v, weight });
    }
    if (!this.adj.get(v).edges.some(e => e.to === u)) {
      this.adj.get(v).edges.push({ to: u, weight });
    }
  }
  getNeighbors(id) {
    return this.adj.has(id) ? this.adj.get(id).edges : [];
  }
  bfsShortestPath(start, goal) {
    const q = new Queue();
    const visited = new Set([start]);
    const parent = new Map();
    q.enqueue(start);
    while (!q.isEmpty()) {
      const curr = q.dequeue();
      if (curr === goal) {
        const path = [];
        let node = goal;
        while (node !== undefined) {
          path.unshift(node);
          node = parent.get(node);
        }
        return path;
      }
      for (const edge of this.getNeighbors(curr)) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          parent.set(edge.to, curr);
          q.enqueue(edge.to);
        }
      }
    }
    return [];
  }
  dijkstraShortestPath(start, goal) {
    const dist = new Map();
    const parent = new Map();
    const pq = new MinPriorityQueue((a, b) => a.d - b.d);
    for (const key of this.adj.keys()) dist.set(key, Infinity);
    dist.set(start, 0);
    pq.insert({ id: start, d: 0 });
    while (!pq.isEmpty()) {
      const { id, d } = pq.extractMin();
      if (d > dist.get(id)) continue;
      if (id === goal) break;
      for (const edge of this.getNeighbors(id)) {
        const nd = d + edge.weight;
        if (nd < dist.get(edge.to)) {
          dist.set(edge.to, nd);
          parent.set(edge.to, id);
          pq.insert({ id: edge.to, d: nd });
        }
      }
    }
    if (dist.get(goal) === Infinity) return { path: [], cost: Infinity };
    const path = [];
    let curr = goal;
    while (curr !== undefined) {
      path.unshift(curr);
      curr = parent.get(curr);
    }
    return { path, cost: dist.get(goal) };
  }
}

const DSA_QUESTIONS = [
  {
    q: "Which data structure follows LIFO (Last In, First Out)?",
    options: ["Queue", "Stack", "Graph"],
    answer: 1,
    hint: "Think of a stack of plates: the last plate placed on top is the first taken off."
  },
  {
    q: "Which data structure follows FIFO (First In, First Out)?",
    options: ["Stack", "Queue", "Tree"],
    answer: 1,
    hint: "Customers standing in a ticket line are served in arrival order."
  },
  {
    q: "Which traversal uses a Queue to find the shortest unweighted path?",
    options: ["DFS", "BFS", "In-order"],
    answer: 1,
    hint: "Breadth-First Search explores level by level."
  },
  {
    q: "What is the time complexity of Binary Search on a sorted array?",
    options: ["O(n)", "O(log n)", "O(n^2)"],
    answer: 1,
    hint: "Each comparison cuts the search space in half."
  },
  {
    q: "Which operation removes the top element from a Stack?",
    options: ["Enqueue", "Pop", "Dequeue"],
    answer: 1,
    hint: "Push adds to the top; this removes from the top."
  },
  {
    q: "A Min-Heap always keeps which element at its root?",
    options: ["Largest", "Smallest", "Most recent"],
    answer: 1,
    hint: "Extract-min returns the minimum-key item in O(log n)."
  },
  {
    q: "What is the worst-case time complexity of accessing an array element by index?",
    options: ["O(1)", "O(log n)", "O(n)"],
    answer: 0,
    hint: "Arrays provide direct constant-time indexing."
  },
  {
    q: "Which data structure is best suited for backtracking (like solving a maze)?",
    options: ["Queue", "Stack", "Hash Table"],
    answer: 1,
    hint: "You backtrack to the most recently visited fork."
  },
  {
    q: "What does ENQUEUE do in a Queue?",
    options: ["Removes from front", "Adds to rear", "Sorts items"],
    answer: 1,
    hint: "New items always join the back of a queue."
  },
  {
    q: "In an adjacency list representation of a Graph, each vertex stores:",
    options: ["Only its degree", "A list of its neighbors", "A binary tree"],
    answer: 1,
    hint: "It maps each vertex to all directly connected vertices."
  },
  {
    q: "Which algorithm finds the shortest path in a graph with non-negative edge weights?",
    options: ["Bubble Sort", "Dijkstra's Algorithm", "Binary Search"],
    answer: 1,
    hint: "It uses a Priority Queue to greedily expand the closest vertex."
  },
  {
    q: "Binary Search requires the input array to be:",
    options: ["Reversed", "Sorted", "Stored in a stack"],
    answer: 1,
    hint: "Midpoint comparison only works when values are ordered."
  },
  {
    q: "What is the time complexity of inserting into a Binary Heap of size n?",
    options: ["O(1)", "O(log n)", "O(n log n)"],
    answer: 1,
    hint: "Sifting up travels at most the height of the complete binary tree."
  },
  {
    q: "Which sorting algorithm repeatedly swaps adjacent elements if they are out of order?",
    options: ["Bubble Sort", "Merge Sort", "Binary Search"],
    answer: 0,
    hint: "Large elements 'bubble' toward the end on each pass."
  },
  {
    q: "What happens when you POP from an empty stack?",
    options: ["Stack Overflow", "Stack Underflow", "Infinite Loop"],
    answer: 1,
    hint: "Too many pushes cause overflow; popping nothing causes underflow."
  },
  {
    q: "Which data structure powers Undo/Redo history in editors?",
    options: ["Stack", "Min-Heap", "Adjacency Matrix"],
    answer: 0,
    hint: "The most recent action is the first one undone."
  },
  {
    q: "In Merge Sort, what is the worst-case time complexity?",
    options: ["O(n^2)", "O(n log n)", "O(n)"],
    answer: 1,
    hint: "Divide-and-conquer splits log n times and merges n elements each level."
  },
  {
    q: "Which Queue operation inspects the front item without removing it?",
    options: ["Dequeue", "Peek / Front", "Pop"],
    answer: 1,
    hint: "Just looking at who is next in line without serving them."
  }
];

const DSAUtils = {
  el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "className") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v !== null && v !== undefined) {
        node.setAttribute(k, v);
      }
    }
    for (const child of Array.isArray(children) ? children : [children]) {
      if (child === null || child === undefined) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  },
  formatTime(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  },
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  },
  randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
};

window.Stack = Stack;
window.Queue = Queue;
window.MinPriorityQueue = MinPriorityQueue;
window.Graph = Graph;
window.DSA_QUESTIONS = DSA_QUESTIONS;
window.DSAUtils = DSAUtils;
