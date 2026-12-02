const Card = {
  async fetchRate() {
    const d = Store.data;
    const now = Date.now();
    if (now - d.rate.updated < 24 * 60 * 60 * 1000) return;
    try {
      const r = await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&json');
      const j = await r.json();
      if (j[0]?.rate) {
        d.rate.usd = j[0].rate;
        d.rate.updated = now;
        Store.save();
      }
    } catch {}
  },

  render() {
    const d = Store.data;
    const uah = d.balance;
    const usd = (uah / d.rate.usd).toFixed(2);
    document.getElementById('balanceUAH').textContent = uah.toLocaleString('uk-UA') + ' ₴';
    document.getElementById('balanceUSD').textContent = '≈ $' + usd;
    document.getElementById('rateInfo').textContent = `$1 = ${d.rate.usd.toFixed(2)} ₴`;
    this.renderNumber();
  },

  renderNumber() {
    // 🔥 исправлено: гарантированно берём сохранённый номер
    const num = (Store.data.card && Store.data.card.number) || '•••• •••• •••• 2048';
    const el = document.getElementById('cardNumber');
    if (el) el.textContent = num;
  },

  // форматирует 16 цифр в "0000 0000 0000 0000"
  formatDigits(raw) {
    const digits = String(raw).replace(/\D/g, '').slice(0, 16);
    if (!digits) return '';
    return digits.replace(/(.{4})/g, '$1 ').trim();
  },

  // сохраняет номер; пустой ввод → дефолт
  setCardNumber(raw) {
    if (!Store.data.card) Store.data.card = {};
    const digits = String(raw).replace(/\D/g, '').slice(0, 16);
    if (digits.length === 0) {
      Store.data.card.number = '•••• •••• •••• 2048';
    } else {
      // показываем последние 4 цифры, остальные скрываем звёздочками — как на реальной карте
      const visible = digits.slice(-4).padStart(4, '•');
      Store.data.card.number = '•••• •••• •••• ' + visible;
    }
    Store.save();
    this.renderNumber();
  },

  applyStyle() {
    const el = document.getElementById('bankCard');
    el.className = 'bank-card style-' + Store.data.settings.cardStyle;
  },

  setStyle(style) {
    Store.data.settings.cardStyle = style;
    Store.save();
    this.applyStyle();
    document.querySelectorAll('#cardStyles .style-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.style === style);
    });
  },

  init() {
    this.applyStyle();
    this.render();
    this.fetchRate().then(() => this.render());
    document.querySelectorAll('#cardStyles .style-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.style === Store.data.settings.cardStyle);
      b.addEventListener('click', () => this.setStyle(b.dataset.style));
    });
  }
};
