window.ER = window.ER || {};

class Inventory {
  constructor() {
    this.items = []; // [{itemId, quantity}]
    this.maxSlots = 30;
  }
  addItem(itemId, qty=1) {
    const existing = this.items.find(i => i.itemId === itemId);
    if (existing) { existing.quantity += qty; return true; }
    if (this.items.length >= this.maxSlots) return false;
    this.items.push({ itemId, quantity: qty });
    return true;
  }
  removeItem(itemId, qty=1) {
    const idx = this.items.findIndex(i => i.itemId === itemId);
    if (idx < 0) return false;
    this.items[idx].quantity -= qty;
    if (this.items[idx].quantity <= 0) this.items.splice(idx, 1);
    return true;
  }
  hasItem(itemId) { return this.items.some(i => i.itemId === itemId); }
  getQuantity(itemId) {
    const e = this.items.find(i => i.itemId === itemId);
    return e ? e.quantity : 0;
  }
  serialize() { return this.items.map(i => ({...i})); }
  deserialize(data) { this.items = data.map(i => ({...i})); }
}

ER.Inventory = Inventory;
