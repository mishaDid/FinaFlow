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
    document.getElementById('editCardNumber').addEventListener('click', () => this.editCardNumber());
    document.getElementById('settingsEditCard').addEventListener('click', () => this.editCardNumber());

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

  // ✏️ редактирование номера карты
   editCardNumber() {
    const current = (Store.data.card && Store.data.card.number) || '';
    // достаём последние 4 цифры, если они есть
    const lastDigits = current.replace(/\D/g, '').slice(-4);

    this.openModal({
      title: 'Номер карты',
      body: `
        <input type="text" class="modal-input" id="cardNumInput"
               placeholder="0000 0000 0000 0000"
               value="${lastDigits}"
               inputmode="numeric" maxlength="19" autofocus>
        <p style="font-size:12px;color:var(--text-dim);margin:10px 2px 0">
          Введи 16 цифр. На карте будут видны только последние 4 — как на настоящей банковской карте.
          Оставь пустым, чтобы вернуть стандартный номер.
        </p>
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="cardNumOk">Сохранить</button>
        </div>`,
      onMount: () => {
        const inp = document.getElementById('cardNumInput');
        // автоформатирование при вводе
        inp.addEventListener('input', () => {
          const d = inp.value.replace(/\D/g,'').slice(0,16);
          inp.value = d.replace(/(.{4})/g, '$1 ').trim();
        });
        // фокус в конец
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);

        document.getElementById('cardNumOk').onclick = () => {
          const raw = document.getElementById('cardNumInput').value;
          Card.setCardNumber(raw);
          this.closeModal();
        };
      }
    });
  },

  renderRecent() {
    const list = document.getElementById('recentList');
    const txs = [...Store.data.transactions].sort((a,b) => b.date - a.date).slice(0, 8);
    if (!txs.length) { list.innerHTML = ''; return; }
    const allReasons = [...REASONS.income, ...REASONS.expense];
    list.innerHTML = txs.map(t => {
      const r = allReasons.find(x => x.key === t.reason) || { emoji: '💸' };
      const sign = t.type === 'income' ? '+' : '−';
      const cls = t.type === 'income' ? 'plus' : 'minus';
      const date = new Date(t.date).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      return `
        <div class="recent-item" data-id="${t.id}">
          <span class="emoji">${r.emoji}</span>
          <div class="info"><b>${t.reason}</b><small>${date}</small></div>
          <span class="amount ${cls}">${sign}${t.amount.toLocaleString('uk-UA')} ₴</span>
          <button class="row-del" data-del="${t.id}" title="Удалить">✕</button>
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
    this.openModal({
      title: 'Удалить операцию?',
      body: `
        <p style="font-size:14px;color:var(--text-dim);margin:0 0 6px">${t.reason}</p>
        <p style="font-size:22px;font-weight:700;margin:0 0 8px;color:${t.type==='income'?'var(--green)':'var(--red)'}">
          ${t.type==='income'?'+':'−'}${t.amount.toLocaleString('uk-UA')} ₴
        </p>
        <p style="font-size:12px;color:var(--text-faint);margin:0 0 4px">
          Баланс будет пересчитан автоматически.
        </p>
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="delOk" style="background:linear-gradient(180deg,#ea4356,#c7304a)">Удалить</button>
        </div>`,
      onMount: () => {
        document.getElementById('delOk').onclick = () => {
          Store.deleteTransaction(id);
          this.closeModal();
          Card.render();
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
    document.getElementById('modalBackdrop').onclick = () => this.closeModal();
    onMount && onMount();
  },

  closeModal() {
    document.getElementById('modalBackdrop').classList.remove('show');
    document.getElementById('modal').classList.remove('show');
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
