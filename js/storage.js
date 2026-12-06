const Store = {
  KEY: 'finaflow_data_v1',
  _data: null,

  load() {
    try {
      this._data = JSON.parse(localStorage.getItem(this.KEY)) || this.defaults();
    } catch { this._data = this.defaults(); }
    if (!this._data.settings) this._data.settings = {};
    if (!this._data.settings.language) this._data.settings.language = 'ru';
    if (this._data.settings.newYear === undefined) this._data.settings.newYear = false;
    return this._data;
  },
  defaults() {
    return {
      balance: 0,
      transactions: [],
      goals: [],
      settings: {
        cardStyle: 'ocean',
        theme: 'dark',
        animations: true,
        language: 'ru',
        newYear: false,
      },
      card: { number: '•••• •••• •••• 2048', expiry: '12/29' },
      rate: { usd: 41.5, updated: 0 },
      version: '1.0.0',
    };
  },
  save() { localStorage.setItem(this.KEY, JSON.stringify(this._data)); },
  get data() { return this._data || this.load(); },
  update(fn) { fn(this.data); this.save(); },

  addTransaction(type, amount, reason) {
    this.data.transactions.push({
      id: Date.now() + Math.random(),
      type, amount, reason, date: Date.now(),
    });
    if (type === 'income') this.data.balance += amount;
    else this.data.balance -= amount;
    this.save();
  },

  deleteTransaction(id) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx === -1) return;
    const t = this.data.transactions[idx];
    if (t.type === 'income') this.data.balance -= t.amount;
    else this.data.balance += t.amount;
    this.data.transactions.splice(idx, 1);
    this.save();
  }
};
