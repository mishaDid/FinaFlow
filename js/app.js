const App = {
  currentReason: null,
  currentType: null,
  snowRAF: null,
  snowflakes: [],
  swipeState: null,

  reasonKeys: {
    income: ['salary', 'payout', 'atm', 'transfer', 'other'],
    expense: ['shop', 'taxi', 'gifts', 'transfer', 'withdrawal', 'internet', 'other'],
  },
  reasonEmoji: {
    salary: '💼', payout: '🎁', atm: '🏧', transfer: '📨', other: '✨',
    shop: '🛒', taxi: '🚕', gifts: '🎁', withdrawal: '💳', internet: '🌐',
  },

  init() {
    Store.load();
    I18N.init();
    Card.init();
    Stats.init();
    Goals.init();
    Settings.init();
    Version.init();
    this.bindNav();
    this.bindActions();
    this.bindCardsSwipe();
    this.renderRecent();
    this.initNewYear();

    document.getElementById('editBalance').addEventListener('click', () => this.editBalance());
    document.getElementById('openSettings').addEventListener('click', () => this.nav('settings'));
    document.getElementById('settingsEditCard').addEventListener('click', () => this.editCardNumber(Store.data.activeCard));

    document.querySelectorAll('.lang-chip').forEach(b => {
      b.addEventListener('click', () => I18N.set(b.dataset.lang));
    });

    const nyToggle = document.getElementById('toggleNewYear');
    nyToggle.checked = !!Store.data.settings.newYear;
    nyToggle.addEventListener('change', (e) => {
      Store.data.settings.newYear = e.target.checked;
      Store.save();
      this.applyNewYear();
    });

    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());
    document.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('resize', () => {
      if (Store.data.settings.newYear) this.resizeSnow();
      Card.updateTrackPosition(false);
    });
  },

  // 🃏 Свайп по картам
  bindCardsSwipe() {
    const stage = document.getElementById('cardsStage');
    if (!stage) return;

    const start = (x, y) => {
      this.swipeState = {
        startX: x, startY: y, startTime: Date.now(),
        currentX: x, moved: false, locked: false, lockDir: null,
      };
    };
    const move = (x, y) => {
      if (!this.swipeState) return;
      const s = this.swipeState;
      const dx = x - s.startX;
      const dy = y - s.startY;
      if (!s.lockDir && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        s.lockDir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      }
      if (s.lockDir === 'h') {
        s.moved = true;
        s.currentX = x;
        // сдвиг трека «вживую» под пальцем
        const track = document.getElementById('cardsTrack');
        const w = stage.clientWidth;
        const cards = Store.data.cards;
        const idx = cards.findIndex(c => c.id === Store.data.activeCard);
        const base = -idx * w;
        track.style.transition = 'none';
        track.style.transform = `translateX(${base + dx * 0.85}px)`;
      }
    };
    const end = () => {
      if (!this.swipeState) return;
      const s = this.swipeState;
      const dx = s.currentX - s.startX;
      const dt = Date.now() - s.startTime;
      const w = stage.clientWidth;
      const threshold = Math.min(60, w * 0.18);

      const track = document.getElementById('cardsTrack');
      track.style.transition = '';

      if (s.lockDir === 'h' && Math.abs(dx) > threshold && dt < 800) {
        const cards = Store.data.cards;
        const idx = cards.findIndex(c => c.id === Store.data.activeCard);
        if (dx < 0 && idx < cards.length - 1) {
          Card.setActive(cards[idx + 1].id);
        } else if (dx > 0 && idx > 0) {
          Card.setActive(cards[idx - 1].id);
        } else {
          Card.updateTrackPosition(true);
        }
      } else {
        Card.updateTrackPosition(true);
      }
      this.swipeState = null;
    };

    stage.addEventListener('touchstart', e => {
      const t = e.touches[0];
      start(t.clientX, t.clientY);
    }, { passive: true });

    stage.addEventListener('touchmove', e => {
      const t = e.touches[0];
      move(t.clientX, t.clientY);
      if (this.swipeState && this.swipeState.lockDir === 'h') e.preventDefault();
    }, { passive: false });

    stage.addEventListener('touchend', end);
    stage.addEventListener('touchcancel', end);

    // мышь
    let mouseDown = false;
    stage.addEventListener('mousedown', e => { mouseDown = true; start(e.clientX, e.clientY); });
    window.addEventListener('mousemove', e => { if (mouseDown) move(e.clientX, e.clientY); });
    window.addEventListener('mouseup', () => { if (mouseDown) { mouseDown = false; end(); } });
  },

  initNewYear() {
    const s = Store.data.settings;
    if (s.newYear === undefined) {
      const month = new Date().getMonth();
      s.newYear = (month === 11);
      Store.save();
    }
    this.applyNewYear();
  },

  applyNewYear() {
    const on = !!Store.data.settings.newYear;
    document.body.classList.toggle('newyear', on);
    const toggle = document.getElementById('toggleNewYear');
    if (toggle) toggle.checked = on;
    if (on) { this.startSnow(); this.startGarland(); }
    else this.stopSnow();
  },

  startSnow() {
    const canvas = document.getElementById('snow');
    if (!canvas) return;
    canvas.style.display = 'block';
    this.resizeSnow();
    const count = window.innerWidth < 480 ? 40 : 70;
    this.snowflakes = [];
    for (let i = 0; i < count; i++) {
      this.snowflakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2.2 + 0.6,
        vy: Math.random() * 0.6 + 0.3,
        vx: Math.random() * 0.4 - 0.2,
        o: Math.random() * 0.5 + 0.3,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.02 + 0.01,
      });
    }
    if (this.snowRAF) cancelAnimationFrame(this.snowRAF);
    this.animateSnow();
  },

  resizeSnow() {
    const canvas = document.getElementById('snow');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },

  animateSnow() {
    const canvas = document.getElementById('snow');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    this.snowflakes.forEach(f => {
      f.wobble += f.wobbleSpeed;
      f.x += f.vx + Math.sin(f.wobble) * 0.3;
      f.y += f.vy;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      if (f.x > w + 5) f.x = -5;
      if (f.x < -5) f.x = w + 5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.o})`;
      ctx.fill();
    });
    this.snowRAF = requestAnimationFrame(() => this.animateSnow());
  },

  stopSnow() {
    if (this.snowRAF) cancelAnimationFrame(this.snowRAF);
    this.snowRAF = null;
    const canvas = document.getElementById('snow');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.display = 'none';
    }
  },

  startGarland() {
    const g = document.getElementById('garland');
    if (!g) return;
    g.querySelectorAll('.bulb').forEach((b, i) => {
      b.style.animationDelay = (i * 0.18) + 's';
    });
  },

  bindNav() {
    document.querySelectorAll('.tabbar button').forEach(b => {
      b.addEventListener('click', () => this.nav(b.dataset.nav));
    });
  },

  nav(name) {
    document.querySelectorAll('.tabbar button').forEach(b => {
      b.classList.toggle('active', b.dataset.nav === name);
    });
    document.querySelectorAll('.screen').forEach(s => {
      s.classList.toggle('active', s.dataset.screen === name);
    });
    if (name === 'stats') Stats.render();
    if (name === 'goals') Goals.render();
    if (name === 'settings') Settings.updateActiveLabel?.();
    if (name === 'home') setTimeout(() => Card.updateTrackPosition(false), 50);
  },

  bindActions() {
    document.getElementById('btnIncome').addEventListener('click', () => this.openTransaction('income'));
    document.getElementById('btnExpense').addEventListener('click', () => this.openTransaction('expense'));
  },

  reasonLabel(key) {
    return { label: I18N.t(key), emoji: this.reasonEmoji[key] || '💸' };
  },

  openTransaction(type) {
    // транзакции применяются к основной карте
    const main = Store.data.cards.find(c => c.isMain);
    this.currentType = type;
    this.currentReason = this.reasonKeys[type][0];
    const title = type === 'income' ? I18N.t('newIncome') : I18N.t('newExpense');
    const keys = this.reasonKeys[type];
    const body = `
      <input type="number" class="modal-input" id="txAmount" placeholder="${I18N.t('amount')}" inputmode="decimal" autofocus>
      <div class="reason-grid" id="reasonGrid">
        ${keys.map((k, i) => `
          <div class="reason ${i===0?'active':''}" data-reason="${k}">
            <span class="r-emoji">${this.reasonEmoji[k]}</span>${I18N.t(k)}
          </div>`).join('')}
      </div>
      <div class="modal-actions">
        <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
        <button class="confirm-btn" id="txConfirm">${I18N.t('save')}</button>
      </div>`;
    this.openModal({
      title, body,
      onMount: () => {
        document.querySelectorAll('.reason').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('.reason').forEach(x => x.classList.remove('active'));
            el.classList.add('active');
            this.currentReason = el.dataset.reason;
          });
        });
        document.getElementById('txConfirm').onclick = () => {
          const v = parseFloat(document.getElementById('txAmount').value);
          if (!v || v <= 0) return;
          if (type === 'expense' && v > main.balance) {
            alert(I18N.t('notEnough'));
            return;
          }
          Store.addTransaction(type, v, this.currentReason);
          this.closeModal();
          Card.renderAll();
          this.renderRecent();
          Stats.render();
          Goals.render();
        };
      }
    });
  },

  editBalance() {
    const card = Store.activeCard;
    this.openModal({
      title: I18N.t('setBalance') + ' · ' + Card.currencyName(card.currency),
      body: `
        <input type="number" class="modal-input" id="newBalance" placeholder="${I18N.t('amount')}" value="${card.balance}" inputmode="decimal">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
          <button class="confirm-btn" id="balanceOk">${I18N.t('apply')}</button>
        </div>`,
      onMount: () => {
        document.getElementById('balanceOk').onclick = () => {
          const v = parseFloat(document.getElementById('newBalance').value);
          if (isNaN(v)) return;
          Card.setBalance(v);
          this.closeModal();
        };
      }
    });
  },

  editCardNumber(cardId) {
    const id = cardId || Store.data.activeCard;
    const card = Store.data.cards.find(c => c.id === id);
    if (!card) return;
    const lastDigits = (card.number || '').replace(/\D/g, '').slice(-4);
    this.openModal({
      title: I18N.t('cardNumTitle'),
      body: `
        <input type="text" class="modal-input" id="cardNumInput"
               placeholder="${I18N.t('cardNumPlaceholder')}"
               value="${lastDigits}"
               inputmode="numeric" maxlength="19" autofocus>
        <p style="font-size:12px;color:var(--text-dim);margin:10px 2px 0">${I18N.t('cardNumHint')}</p>
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
          <button class="confirm-btn" id="cardNumOk">${I18N.t('save')}</button>
        </div>`,
      onMount: () => {
        const inp = document.getElementById('cardNumInput');
        inp.addEventListener('input', () => {
          const d = inp.value.replace(/\D/g,'').slice(0,16);
          inp.value = d.replace(/(.{4})/g, '$1 ').trim();
        });
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
        document.getElementById('cardNumOk').onclick = () => {
          const raw = document.getElementById('cardNumInput').value;
          const num = Store.formatCardNumber(raw);
          Store.updateCard(id, { number: num });
          Card.renderAll();
          this.closeModal();
        };
      }
    });
  },

  renderRecent() {
    const list = document.getElementById('recentList');
    const txs = [...Store.data.transactions].sort((a,b) => b.date - a.date).slice(0, 8);
    if (!txs.length) { list.innerHTML = ''; return; }
    list.innerHTML = txs.map(t => {
      const info = this.reasonLabel(t.reason);
      const sign = t.type === 'income' ? '+' : '−';
      const cls = t.type === 'income' ? 'plus' : 'minus';
      const date = new Date(t.date).toLocaleString(I18N.current === 'ua' ? 'uk-UA' : I18N.current === 'en' ? 'en-US' : 'ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      return `
        <div class="recent-item" data-id="${t.id}">
          <span class="emoji">${info.emoji}</span>
          <div class="info"><b>${info.label}</b><small>${date}</small></div>
          <span class="amount ${cls}">${sign}${t.amount.toLocaleString('uk-UA')} ₴</span>
          <button class="row-del" data-del="${t.id}" title="${I18N.t('delete')}">✕</button>
        </div>`;
    }).join('');

    list.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseFloat(btn.dataset.del);
        this.confirmDelete(id);
      });
    });
  },

  confirmDelete(id) {
    const t = Store.data.transactions.find(x => x.id === id);
    if (!t) return;
    const info = this.reasonLabel(t.reason);
    this.openModal({
      title: I18N.t('deleteOp'),
      body: `
        <p style="font-size:14px;color:var(--text-dim);margin:0 0 6px">${info.emoji} ${info.label}</p>
        <p style="font-size:22px;font-weight:700;margin:0 0 8px;color:${t.type==='income'?'var(--green)':'var(--red)'}">
          ${t.type==='income'?'+':'−'}${t.amount.toLocaleString('uk-UA')} ₴
        </p>
        <p style="font-size:12px;color:var(--text-faint);margin:0 0 4px">${I18N.t('balanceRecalc')}</p>
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
          <button class="confirm-btn" id="delOk" style="background:linear-gradient(180deg,#ea4356,#c7304a)">${I18N.t('delete')}</button>
        </div>`,
      onMount: () => {
        document.getElementById('delOk').onclick = () => {
          Store.deleteTransaction(id);
          this.closeModal();
          Card.renderAll();
          this.renderRecent();
          Stats.render();
          Goals.render();
        };
      }
    });
  },

  openModal({ title, body, onMount }) {
    const m = document.getElementById('modal');
    const c = document.getElementById('modalContent');
    c.innerHTML = `<h3>${title}</h3>${body}`;
    document.getElementById('modalBackdrop').classList.add('show');
    m.classList.add('show');
    document.body.classList.add('modal-open');
    document.getElementById('modalBackdrop').onclick = () => this.closeModal();
    onMount && onMount();
  },

  closeModal() {
    document.getElementById('modalBackdrop').classList.remove('show');
    document.getElementById('modal').classList.remove('show');
    document.body.classList.remove('modal-open');
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
