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

    // 🔄 миграция со старого формата (один balance) на массив cards
    if (!this._data.cards) {
      const oldBalance = this._data.balance || 0;
      const oldCardNum = this._data.card?.number || '•••• •••• •••• 2048';
      this._data.cards = [{
        id: 'main',
        currency: 'UAH',
        number: oldCardNum,
        balance: oldBalance,
        style: this._data.settings.cardStyle || 'ocean',
        isMain: true,
      }];
      this._data.activeCard = 'main';
      delete this._data.balance;
      delete this._data.card;
      this.save();
    }

    if (!this._data.activeCard) this._data.activeCard = this._data.cards[0]?.id || 'main';
    return this._data;
  },

  defaults() {
    return {
      cards: [{
        id: 'main',
        currency: 'UAH',
        number: '•••• •••• •••• 2048',
        balance: 0,
        style: 'ocean',
        isMain: true,
      }],
      activeCard: 'main',
      transactions: [],
      goals: [],
      settings: {
        cardStyle: 'ocean',
        theme: 'dark',
        animations: true,
        language: 'ru',
        newYear: false,
      },
      rate: { usd: 41.5, eur: 45, updated: 0 },
      version: '1.0.0',
    };
  },

  save() { localStorage.setItem(this.KEY, JSON.stringify(this._data)); },
  get data() { return this._data || this.load(); },

  // 🃏 Активная карта
  get activeCard() {
    const d = this.data;
    return d.cards.find(c => c.id === d.activeCard) || d.cards[0];
  },

  setActiveCard(id) {
    if (this.data.cards.find(c => c.id === id)) {
      this.data.activeCard = id;
      this.save();
    }
  },

  addCard({ currency, number, balance, style }) {
    const id = 'card_' + Date.now();
    const card = {
      id,
      currency,
      number: number || this.formatCardNumber(''),
      balance: balance || 0,
      style: style || 'ocean',
      isMain: false,
    };
    this.data.cards.push(card);
    this.save();
    return card;
  },

  deleteCard(id) {
    const d = this.data;
    const card = d.cards.find(c => c.id === id);
    if (!card || card.isMain) return false;
    d.cards = d.cards.filter(c => c.id !== id);
    if (d.activeCard === id) d.activeCard = d.cards[0].id;
    this.save();
    return true;
  },

  updateCard(id, patch) {
    const c = this.data.cards.find(x => x.id === id);
    if (c) { Object.assign(c, patch); this.save(); }
  },

  formatCardNumber(raw) {
    const digits = String(raw).replace(/\D/g, '').slice(0, 16);
    if (!digits) return '•••• •••• •••• 2048';
    const visible = digits.slice(-4).padStart(4, '•');
    return '•••• •••• •••• ' + visible;
  },

  // 💸 транзакции (только для основной карты)
  addTransaction(type, amount, reason) {
    const main = this.data.cards.find(c => c.isMain);
    this.data.transactions.push({
      id: Date.now() + Math.random(),
      type, amount, reason, date: Date.now(),
    });
    if (main) {
      if (type === 'income') main.balance += amount;
      else main.balance -= amount;
    }
    this.save();
  },

  deleteTransaction(id) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx === -1) return;
    const t = this.data.transactions[idx];
    const main = this.data.cards.find(c => c.isMain);
    if (main) {
      if (t.type === 'income') main.balance -= t.amount;
      else main.balance += t.amount;
    }
    this.data.transactions.splice(idx, 1);
    this.save();
  },

  // 💰 баланс основной карты (для совместимости со stats/goals)
  get balance() {
    const main = this.data.cards.find(c => c.isMain);
    return main ? main.balance : 0;
  },
};
