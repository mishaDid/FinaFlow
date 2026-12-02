const Goals = {
  render() {
    const list = document.getElementById('goalsList');
    const goals = Store.data.goals;
    if (!goals.length) {
      list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:30px">Пока нет целей 🎯</div>';
      return;
    }
    list.innerHTML = goals.map(g => {
      const saved = g.saved || 0;
      const pct = Math.min(100, Math.round((saved / g.target) * 100));
      const remain = Math.max(0, g.target - saved);
      return `
        <div class="goal-card" data-id="${g.id}">
          <div class="goal-head">
            <span class="goal-title">${this.esc(g.title)}</span>
            <b>${pct}%</b>
          </div>
          <div class="goal-progress"><div class="goal-bar" style="width:${pct}%"></div></div>
          <div class="goal-meta">
            <span>${saved.toLocaleString('uk-UA')} / ${g.target.toLocaleString('uk-UA')} ₴</span>
            <span>осталось ${remain.toLocaleString('uk-UA')} ₴</span>
          </div>
          <div class="goal-actions">
            <button class="add" data-add="${g.id}">+ Добавить деньги</button>
            <button class="del" data-del="${g.id}">Удалить</button>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('[data-add]').forEach(b => {
      b.addEventListener('click', () => this.addMoney(b.dataset.add));
    });
    list.querySelectorAll('[data-del]').forEach(b => {
      b.addEventListener('click', () => {
        if (!confirm('Удалить цель?')) return;
        Store.data.goals = Store.data.goals.filter(x => x.id != b.dataset.del);
        Store.save(); this.render();
      });
    });
  },

  addMoney(id) {
    const g = Store.data.goals.find(x => x.id == id);
    if (!g) return;
    App.openModal({
      title: 'Добавить к цели',
      body: `
        <input type="number" class="modal-input" id="goalAmount" placeholder="Сумма, ₴" inputmode="decimal">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="goalAddBtn">Добавить</button>
        </div>`,
      onMount: () => {
        document.getElementById('goalAddBtn').onclick = () => {
          const v = parseFloat(document.getElementById('goalAmount').value);
          if (!v || v <= 0) return;
          if (Store.data.balance < v) { alert('Недостаточно средств'); return; }
          Store.data.balance -= v;
          g.saved = (g.saved || 0) + v;
          Store.addTransaction('expense', v, 'Цель: ' + g.title);
          Store.save();
          App.closeModal();
          this.render(); Card.render(); App.renderRecent();
        };
      }
    });
  },

  createGoal() {
    App.openModal({
      title: 'Новая цель',
      body: `
        <input type="text" class="modal-input" id="goalTitle" placeholder="На что копим?" style="margin-bottom:10px">
        <input type="number" class="modal-input" id="goalTarget" placeholder="Сумма цели, ₴" inputmode="decimal" style="margin-bottom:10px">
        <input type="number" class="modal-input" id="goalSaved" placeholder="Уже есть (можно 0)" inputmode="decimal">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="goalCreateBtn">Создать</button>
        </div>`,
      onMount: () => {
        document.getElementById('goalCreateBtn').onclick = () => {
          const title = document.getElementById('goalTitle').value.trim();
          const target = parseFloat(document.getElementById('goalTarget').value);
          const saved = parseFloat(document.getElementById('goalSaved').value) || 0;
          if (!title || !target || target <= 0) return;
          Store.data.goals.push({
            id: Date.now(), title, target, saved, created: Date.now()
          });
          Store.save();
          App.closeModal();
          this.render();
        };
      }
    });
  },

  esc(s) { return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); },

  init() {
    document.getElementById('btnAddGoal').addEventListener('click', () => this.createGoal());
    this.render();
  }
};