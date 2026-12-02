const REASONS = {
  income: [
    { key: 'Зарплата', emoji: '💼' },
    { key: 'Выплата', emoji: '🎁' },
    { key: 'Банкомат', emoji: '🏧' },
    { key: 'Пересылка', emoji: '📨' },
    { key: 'Другое', emoji: '✨' },
  ],
  expense: [
    { key: 'Магазин', emoji: '🛒' },
    { key: 'Пересылка', emoji: '📤' },
    { key: 'Снятие', emoji: '💳' },
    { key: 'Интернет', emoji: '🌐' },
    { key: 'Другое', emoji: '📦' },
  ],
};

const App = {
  currentReason: null,
  currentType: null,

  init() {
    Store.load();
    Card.init();
    Stats.init();
    Goals.init();
    Settings.init();
    Version.init();
    this.bindNav();
    this.bindActions();
    this.renderRecent();

    document.getElementById('editBalance').addEventListener('click', () => this.editBalance());
    document.getElementById('openSettings').addEventListener('click', () => this.nav('settings'));

    // блокируем зум
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());
    document.addEventListener('contextmenu', e => e.preventDefault());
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
  },

  bindActions() {
    document.getElementById('btnIncome').addEventListener('click', () => this.openTransaction('income'));
    document.getElementById('btnExpense').addEventListener('click', () => this.openTransaction('expense'));
  },

  openTransaction(type) {
    this.currentType = type;
    this.currentReason = REASONS[type][0].key;
    const title = type === 'income' ? 'Новый доход' : 'Новый расход';
    const body = `
      <input type="number" class="modal-input" id="txAmount" placeholder="Сумма, ₴" inputmode="decimal" autofocus>
      <div class="reason-grid" id="reasonGrid">
        ${REASONS[type].map((r,i) => `
          <div class="reason ${i===0?'active':''}" data-reason="${r.key}">
            <span class="r-emoji">${r.emoji}</span>${r.key}
          </div>`).join('')}
      </div>
      <div class="modal-actions">
        <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
        <button class="confirm-btn" id="txConfirm">Сохранить</button>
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
          if (type === 'expense' && v > Store.data.balance) {
            alert('Недостаточно средств на карте');
            return;
          }
          Store.addTransaction(type, v, this.currentReason);
          this.closeModal();
          Card.render();
          this.renderRecent();
          Stats.render();
          Goals.render();
        };
      }
    });
  },

  editBalance() {
    this.openModal({
      title: 'Установить баланс',
      body: `
        <input type="number" class="modal-input" id="newBalance" placeholder="Сумма, ₴" value="${Store.data.balance}" inputmode="decimal">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="balanceOk">Применить</button>
        </div>`,
      onMount: () => {
        document.getElementById('balanceOk').onclick = () => {
          const v = parseFloat(document.getElementById('newBalance').value);
          if (isNaN(v)) return;
          Store.data.balance = v;
          Store.save();
          this.closeModal();
          Card.render();
        };
      }
    });
  },

  renderRecent() {
    const list = document.getElementById('recentList');
    const txs = [...Store.data.transactions].sort((a,b) => b.date - a.date).slice(0, 6);
    if (!txs.length) { list.innerHTML = ''; return; }
    const allReasons = [...REASONS.income, ...REASONS.expense];
    list.innerHTML = txs.map(t => {
      const r = allReasons.find(x => x.key === t.reason) || { emoji: '💸' };
      const sign = t.type === 'income' ? '+' : '−';
      const cls = t.type === 'income' ? 'plus' : 'minus';
      const date = new Date(t.date).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      return `
        <div class="recent-item">
          <span class="emoji">${r.emoji}</span>
          <div class="info"><b>${t.reason}</b><small>${date}</small></div>
          <span class="amount ${cls}">${sign}${t.amount.toLocaleString('uk-UA')} ₴</span>
        </div>`;
    }).join('');
  },

  openModal({ title, body, onMount }) {
    const m = document.getElementById('modal');
    const c = document.getElementById('modalContent');
    c.innerHTML = `<h3>${title}</h3>${body}`;
    document.getElementById('modalBackdrop').classList.add('show');
    m.classList.add('show');
    document.getElementById('modalBackdrop').onclick = () => this.closeModal();
    onMount && onMount();
  },

  closeModal() {
    document.getElementById('modalBackdrop').classList.remove('show');
    document.getElementById('modal').classList.remove('show');
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());

// регистрируем SW
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}