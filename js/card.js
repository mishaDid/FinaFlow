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
    } catch {
      // fallback оставляем старый
    }
  },

  render() {
    const d = Store.data;
    const uah = d.balance;
    const usd = (uah / d.rate.usd).toFixed(2);
    document.getElementById('balanceUAH').textContent =
      uah.toLocaleString('uk-UA') + ' ₴';
    document.getElementById('balanceUSD').textContent = '≈ $' + usd;
    document.getElementById('rateInfo').textContent =
      `$1 = ${d.rate.usd.toFixed(2)} ₴`;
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