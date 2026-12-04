const Goals = {
  render() {
    const list = document.getElementById('goalsList');
    const goals = Store.data.goals;
    if (!goals.length) {
      list.innerHTML = `<div style="text-align:center;color:var(--text-dim);padding:30px">${I18N.t('noOps')}</div>`;
      return;
    }
    list.innerHTML = goals.map(g => {
      const saved = g.saved || 0;
      const pct = Math.min(100, Math.round((saved / g.target) * 100));
      const remain = Math.max(0, g.target - saved);
      const deadlineHtml = this.deadlineBlock(g);
      return `
        <div class="goal-card" data-id="${g.id}">
          <div class="goal-head">
            <span class="goal-title">${this.esc(g.title)}</span>
            <b>${pct}%</b>
          </div>
          ${deadlineHtml}
          <div class="goal-progress"><div class="goal-bar" style="width:${pct}%"></div></div>
          <div class="goal-meta">
            <span>${saved.toLocaleString('uk-UA')} / ${g.target.toLocaleString('uk-UA')} ₴</span>
            <span>${I18N.t('left')} ${remain.toLocaleString('uk-UA')} ₴</span>
          </div>
          <div class="goal-actions">
            <button class="add" data-add="${g.id}">+ ${I18N.t('addToGoal')}</button>
            <button class="del" data-del="${g.id}">${I18N.t('delete')}</button>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('[data-add]').forEach(b => {
      b.addEventListener('click', () => this.addMoney(b.dataset.add));
    });
    list.querySelectorAll('[data-del]').forEach(b => {
      b.addEventListener('click', () => {
        if (!confirm(I18N.t('delete') + '?')) return;
        Store.data.goals = Store.data.goals.filter(x => x.id != b.dataset.del);
        Store.save(); this.render();
      });
    });
  },

  deadlineBlock(g) {
    if (!g.deadline) return '';
    const now = new Date();
    const dl = new Date(g.deadline);
    const msLeft = dl - now;
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    const dateStr = dl.toLocaleDateString(
      I18N.current === 'ua' ? 'uk-UA' : I18N.current === 'en' ? 'en-US' : 'ru-RU',
      { day: '2-digit', month: 'short', year: 'numeric' }
    );

    let statusClass = 'ok';
    let statusText = '';
    if (daysLeft < 0) {
      statusClass = 'overdue';
      statusText = I18N.t('overdueBy', { n: Math.abs(daysLeft) });
    } else if (daysLeft === 0) {
      statusClass = 'today';
      statusText = I18N.t('deadlineToday');
    } else if (daysLeft <= 7) {
      statusClass = 'soon';
      statusText = I18N.t('daysLeft', { n: daysLeft });
    } else {
      statusText = I18N.t('daysLeft', { n: daysLeft });
    }

    const remain = Math.max(0, g.target - (g.saved || 0));
    let perDay = '';
    if (daysLeft > 0 && remain > 0) {
      const perDayVal = Math.ceil(remain / daysLeft);
      perDay = ' · ' + I18N.t('perDay', { n: perDayVal.toLocaleString('uk-UA') });
    }

    return `
      <div class="goal-deadline ${statusClass}">
        <span class="dl-icon">📅</span>
        <span class="dl-date">${I18N.t('to')} ${dateStr}</span>
        <span class="dl-status">${statusText}${perDay}</span>
      </div>`;
  },

  addMoney(id) {
    const g = Store.data.goals.find(x => x.id == id);
    if (!g) return;
    const maxAvailable = Store.data.balance;

    App.openModal({
      title: I18N.t('addToGoal'),
      body: `
        <input type="number" class="modal-input" id="goalAmount" placeholder="${I18N.t('amount')}" inputmode="decimal" autofocus>
        <p style="font-size:12px;color:var(--text-dim);margin:8px 2px 0">
          ${I18N.t('goalAddHint') || 'Деньги с карты не списываются. Это отдельный учёт прогресса цели.'}
          <br>${I18N.t('availableOnCard') || 'Доступно на карте:'} <b>${maxAvailable.toLocaleString('uk-UA')} ₴</b>
        </p>
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
          <button class="confirm-btn" id="goalAddBtn">${I18N.t('add')}</button>
        </div>`,
      onMount: () => {
        document.getElementById('goalAddBtn').onclick = () => {
          const v = parseFloat(document.getElementById('goalAmount').value);
          if (!v || v <= 0) return;
          if (v > maxAvailable) {
            alert(I18N.t('notEnough'));
            return;
          }
          g.saved = (g.saved || 0) + v;
          Store.save();
          App.closeModal();
          this.render();
        };
      }
    });
  },

  createGoal() {
    App.openModal({
      title: I18N.t('newGoal'),
      body: `
        <input type="text" class="modal-input" id="goalTitle" placeholder="${I18N.t('goalTitle')}" style="margin-bottom:10px">
        <input type="number" class="modal-input" id="goalTarget" placeholder="${I18N.t('goalTarget')}" inputmode="decimal" style="margin-bottom:10px">
        <input type="number" class="modal-input" id="goalSaved" placeholder="${I18N.t('goalSaved')}" inputmode="decimal" style="margin-bottom:10px">
        <label style="display:block;font-size:12px;color:var(--text-dim);margin:6px 2px 6px">${I18N.t('goalDeadline')}</label>
        <input type="date" class="modal-input" id="goalDeadline">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">${I18N.t('cancel')}</button>
          <button class="confirm-btn" id="goalCreateBtn">${I18N.t('create')}</button>
        </div>`,
      onMount: () => {
        document.getElementById('goalCreateBtn').onclick = () => {
          const title = document.getElementById('goalTitle').value.trim();
          const target = parseFloat(document.getElementById('goalTarget').value);
          const saved = parseFloat(document.getElementById('goalSaved').value) || 0;
          const deadline = document.getElementById('goalDeadline').value || null;
          if (!title || !target || target <= 0) return;
          Store.data.goals.push({
            id: Date.now(), title, target, saved, deadline, created: Date.now()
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
