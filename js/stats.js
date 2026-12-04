const Stats = {
  period: 'day',
  chartAnim: null,
  lastChartKey: '',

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

  fmt(n) { return n.toLocaleString('uk-UA') + ' ₴'; },

  render() {
    const { inc, exp, txs } = this.compute();
    document.getElementById('statIncome').textContent = this.fmt(inc);
    document.getElementById('statExpense').textContent = this.fmt(exp);
    document.getElementById('donutTotal').textContent = this.fmt(exp);
    this.renderDonut(txs, exp);
    this.renderLegend(txs);
    this.drawChart(txs);
    this.renderTopReasons(txs);
  },

  renderDonut(txs, totalExpense) {
    const canvas = document.getElementById('donut');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 130;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,size,size);

    const expenses = txs.filter(t => t.type === 'expense');
    if (!expenses.length || totalExpense <= 0) {
      ctx.beginPath();
      ctx.arc(size/2, size/2, 55, 0, Math.PI*2);
      ctx.strokeStyle = 'rgba(255,255,255,.08)';
      ctx.lineWidth = 12;
      ctx.stroke();
      return;
    }

    const map = {};
    expenses.forEach(t => {
      const key = t.reason.startsWith('goal:') ? 'goal' : t.reason;
      map[key] = (map[key] || 0) + t.amount;
    });
    const sorted = Object.entries(map).sort((a,b) => b[1] - a[1]);
    const palette = ['#6b8cff','#22c08a','#f3a83c','#ff5b6e','#a06bff','#4ac6d9','#e0a000'];

    let start = -Math.PI/2;
    const cx = size/2, cy = size/2, r = 55, lw = 12;

    sorted.forEach(([_, val], i) => {
      const angle = (val / totalExpense) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + angle - 0.02);
      ctx.strokeStyle = palette[i % palette.length];
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.stroke();
      start += angle;
    });
  },

  renderLegend(txs) {
    const legend = document.getElementById('statLegend');
    if (!legend) return;
    const expenses = txs.filter(t => t.type === 'expense');
    const map = {};
    expenses.forEach(t => {
      const key = t.reason.startsWith('goal:') ? 'goal' : t.reason;
      map[key] = (map[key] || 0) + t.amount;
    });
    const sorted = Object.entries(map).sort((a,b) => b[1] - a[1]).slice(0, 4);
    const palette = ['#6b8cff','#22c08a','#f3a83c','#ff5b6e','#a06bff'];
    if (!sorted.length) {
      legend.innerHTML = `<div style="color:var(--text-dim);font-size:12px;padding:6px 0">${I18N.t('noExpenses')}</div>`;
      return;
    }
    legend.innerHTML = sorted.map(([k,v], i) => {
      let label;
      if (k === 'goal') label = I18N.t('goals');
      else label = I18N.t(k);
      return `
        <div class="legend-row">
          <span class="legend-dot" style="background:${palette[i % palette.length]}"></span>
          <span>${this.esc(label)}</span>
          <b>${this.fmt(v)}</b>
        </div>`;
    }).join('');
  },

  drawChart(txs) {
    const canvas = document.getElementById('chart');
    if (!canvas) return;

    const days = {};
    txs.forEach(t => {
      const k = new Date(t.date).toLocaleDateString('uk-UA');
      days[k] = days[k] || { inc: 0, exp: 0 };
      days[k][t.type === 'income' ? 'inc' : 'exp'] += t.amount;
    });
    const keys = Object.keys(days).slice(-7);

    const dataKey = JSON.stringify(keys.map(k => days[k]));
    const shouldAnimate = dataKey !== this.lastChartKey;
    this.lastChartKey = dataKey;

    if (this.chartAnim) cancelAnimationFrame(this.chartAnim);

    const startTime = performance.now();
    const duration = shouldAnimate ? 800 : 0;
    const easeOut = t => 1 - Math.pow(1 - t, 3);

    const paint = (now) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - startTime) / duration);
      const p = easeOut(t);
      this.paintChart(canvas, keys, days, p);
      if (t < 1) {
        this.chartAnim = requestAnimationFrame(paint);
      } else {
        this.chartAnim = null;
      }
    };
    this.chartAnim = requestAnimationFrame(paint);
  },

  paintChart(canvas, keys, days, progress) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0, 0, w, h);

    if (!keys.length) {
      ctx.fillStyle = 'rgba(138,144,164,.6)';
      ctx.font = '13px ' + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = 'center';
      ctx.fillText(I18N.t('noData'), w/2, h/2);
      return;
    }

    const max = Math.max(...keys.map(k => Math.max(days[k].inc, days[k].exp)), 1);
    const padX = 14, padTop = 12, padBottom = 26;
    const availW = w - padX*2;
    const availH = h - padTop - padBottom;
    const groupW = availW / keys.length;
    const barW = Math.min(18, groupW * 0.30);
    const gap = 4;

    ctx.strokeStyle = 'rgba(255,255,255,.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padTop + (availH * i / 4);
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(w - padX, y);
      ctx.stroke();
    }

    keys.forEach((k, i) => {
      const cx = padX + i*groupW + groupW/2;
      const incH = (days[k].inc / max) * availH * progress;
      const expH = (days[k].exp / max) * availH * progress;

      if (incH > 0.5) {
        const grad = ctx.createLinearGradient(0, h - padBottom - incH, 0, h - padBottom);
        grad.addColorStop(0, '#3ddc84');
        grad.addColorStop(1, 'rgba(61,220,132,.15)');
        ctx.fillStyle = grad;
        this.roundRect(ctx, cx - barW - gap/2, h - padBottom - incH, barW, incH, 6);
      }
      if (expH > 0.5) {
        const grad = ctx.createLinearGradient(0, h - padBottom - expH, 0, h - padBottom);
        grad.addColorStop(0, '#ff5b6e');
        grad.addColorStop(1, 'rgba(255,91,110,.15)');
        ctx.fillStyle = grad;
        this.roundRect(ctx, cx + gap/2, h - padBottom - expH, barW, expH, 6);
      }

      ctx.fillStyle = 'rgba(138,144,164,.85)';
      ctx.font = '10px ' + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = 'center';
      ctx.fillText(k.slice(0,5), cx, h - 6);
    });

    const topGlow = ctx.createLinearGradient(0, 0, 0, h*0.4);
    topGlow.addColorStop(0, 'rgba(107,140,255,.04)');
    topGlow.addColorStop(1, 'rgba(107,140,255,0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, h*0.4);
  },

  roundRect(ctx, x, y, w, h, r) {
    if (h < 0.5) return;
    if (h < r*2) r = h/2;
    if (w < r*2) r = w/2;
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y, x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x, y+h, r);
    ctx.arcTo(x, y+h, x, y, r);
    ctx.arcTo(x, y, x+w, y, r);
    ctx.closePath();
    ctx.fill();
  },

  renderTopReasons(txs) {
    const map = {};
    txs.forEach(t => {
      const key = t.type + '|' + t.reason;
      map[key] = (map[key] || 0) + t.amount;
    });
    const entries = Object.entries(map).sort((a,b) => b[1] - a[1]).slice(0, 5);
    const el = document.getElementById('topReasons');
    if (!el) return;
    if (!entries.length) {
      el.innerHTML = `<div style="color:var(--text-dim);font-size:13px;padding:14px;text-align:center;background:var(--bg-elev);border:1px solid var(--line);border-radius:14px">${I18N.t('noOps')}</div>`;
      return;
    }
    const max = entries[0][1];
    el.innerHTML = entries.map(([key, val]) => {
      const [type, reason] = key.split('|');
      let label, emoji;
      if (reason.startsWith('goal:')) {
        label = reason.slice(5); emoji = '🎯';
      } else {
        label = I18N.t(reason);
        emoji = (App.reasonEmoji && App.reasonEmoji[reason]) || '💸';
      }
      const pct = (val / max * 100).toFixed(0);
      const sign = type === 'income' ? '+' : '−';
      const color = type === 'income' ? 'var(--green)' : 'var(--red)';
      return `
        <div class="top-reason">
          <span class="tr-emoji">${emoji}</span>
          <div class="tr-info">
            <b>${this.esc(label)}</b>
            <div class="tr-bar"><i style="width:${pct}%"></i></div>
          </div>
          <span class="tr-amount" style="color:${color}">${sign}${this.fmt(val)}</span>
        </div>
      `;
    }).join('');
  },

  esc(s) { return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); },

  init() {
    document.querySelectorAll('.period-tabs button').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.period-tabs button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        this.period = b.dataset.period;
        this.lastChartKey = '';
        this.render();
      });
    });
    window.addEventListener('resize', () => this.drawChart(this.compute().txs));
    this.render();
  }
};
