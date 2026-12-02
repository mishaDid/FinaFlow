const Stats = {
  period: 'day',
  chart: null,

  rangeStart(period) {
    const now = new Date();
    const d = new Date(now);
    if (period === 'day') d.setHours(0,0,0,0);
    if (period === 'week') { d.setDate(d.getDate() - 6); d.setHours(0,0,0,0); }
    if (period === 'month') { d.setDate(1); d.setHours(0,0,0,0); }
    if (period === 'year') { d.setMonth(0,1); d.setHours(0,0,0,0); }
    return d.getTime();
  },

  compute() {
    const start = this.rangeStart(this.period);
    const txs = Store.data.transactions.filter(t => t.date >= start);
    let inc = 0, exp = 0;
    txs.forEach(t => t.type === 'income' ? inc += t.amount : exp += t.amount);
    return { inc, exp, txs };
  },

  render() {
    const { inc, exp, txs } = this.compute();
    const fmt = n => n.toLocaleString('uk-UA') + ' ₴';
    document.getElementById('statIncome').textContent = fmt(inc);
    document.getElementById('statExpense').textContent = fmt(exp);

    // детали по причинам
    const map = {};
    txs.forEach(t => {
      const key = t.type + '|' + t.reason;
      map[key] = (map[key] || 0) + t.amount;
    });
    const details = document.getElementById('statDetails');
    details.innerHTML = Object.entries(map)
      .sort((a,b) => b[1]-a[1])
      .map(([k,v]) => {
        const [type, reason] = k.split('|');
        const sign = type === 'income' ? '+' : '−';
        const color = type === 'income' ? 'var(--green)' : 'var(--red)';
        return `<div class="stat-row"><span>${reason}</span><b style="color:${color}">${sign}${fmt(v)}</b></div>`;
      }).join('') || '<div class="stat-row" style="color:var(--muted)">Нет данных за период</div>';

    this.drawChart(txs);
  },

  drawChart(txs) {
    const canvas = document.getElementById('chart');
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0,0,w,h);

    // группируем по дням
    const days = {};
    txs.forEach(t => {
      const k = new Date(t.date).toLocaleDateString('uk-UA');
      days[k] = days[k] || { inc: 0, exp: 0 };
      days[k][t.type === 'income' ? 'inc' : 'exp'] += t.amount;
    });
    const keys = Object.keys(days).slice(-7);
    if (!keys.length) {
      ctx.fillStyle = '#8b93a7';
      ctx.font = '14px sans-serif';
      ctx.fillText('Нет данных', 10, 20);
      return;
    }
    const max = Math.max(...keys.map(k => Math.max(days[k].inc, days[k].exp)), 1);
    const bw = (w - 20) / keys.length;
    keys.forEach((k, i) => {
      const x = 10 + i * bw;
      const incH = (days[k].inc / max) * (h - 40);
      const expH = (days[k].exp / max) * (h - 40);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 4, h - 20 - incH, bw/2 - 6, incH);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + bw/2, h - 20 - expH, bw/2 - 6, expH);
      ctx.fillStyle = '#8b93a7';
      ctx.font = '10px sans-serif';
      ctx.fillText(k.slice(0,5), x + 2, h - 4);
    });
  },

  init() {
    document.querySelectorAll('.period-tabs button').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.period-tabs button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        this.period = b.dataset.period;
        this.render();
      });
    });
    window.addEventListener('resize', () => this.render());
    this.render();
  }
};