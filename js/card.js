const Card = {
  async fetchRate() {
    const d = Store.data;
    const now = Date.now();
    if (now - d.rate.updated < 24 * 60 * 60 * 1000) return;
    try {
      const r = await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json');
      const j = await r.json();
      const usd = j.find(x => x.cc === 'USD');
      const eur = j.find(x => x.cc === 'EUR');
      if (usd) d.rate.usd = usd.rate;
      if (eur) d.rate.eur = eur.rate;
      d.rate.updated = now;
      Store.save();
    } catch {}
  },

  currencySymbol(cur) {
    return { UAH: '₴', USD: '$', EUR: '€', CRYPTO: '₿' }[cur] || '';
  },

  currencyName(cur) {
    return { UAH: 'Гривна', USD: 'Доллар', EUR: 'Евро', CRYPTO: 'Криптовалюта' }[cur] || cur;
  },

  // конвертация в USD для отображения под балансом
  convertToUSD(amount, currency) {
    const rate = Store.data.rate;
    if (currency === 'UAH') return (amount / rate.usd).toFixed(2);
    if (currency === 'EUR') return (amount * rate.eur / rate.usd).toFixed(2);
    if (currency === 'USD') return amount.toFixed(2);
    if (currency === 'CRYPTO') return amount.toFixed(2); // условно
    return amount.toFixed(2);
  },

  // 🃏 Рендер всех карт в трек
  renderAll() {
    const track = document.getElementById('cardsTrack');
    if (!track) return;
    const cards = Store.data.cards;
    const activeId = Store.data.activeCard;

    track.innerHTML = cards.map((c, i) => {
      const isActive = c.id === activeId;
      const usdLine = this.usdLine(c);
      const badge = c.isMain ? '' : `<span class="card-badge">${this.currencyName(c.currency)}</span>`;
      return `
        <div class="bank-card style-${c.style} ${isActive ? 'is-active' : ''}" data-card-id="${c.id}" data-index="${i}">
          <div class="card-glow"></div>
          <div class="card-top">
            <span class="card-logo">FinaFlow</span>
            <img src="assets/avatar.svg" class="card-avatar" alt="avatar">
          </div>
          ${badge}
          <div class="card-chip"></div>
          <div class="card-balance">
            <div class="balance-uah">${this.formatMoney(c.balance, c.currency)}</div>
            ${usdLine ? `<div class="balance-usd">${usdLine}</div>` : ''}
          </div>
          <div class="card-number-row">
            <span class="card-number">${c.number || '•••• •••• •••• 2048'}</span>
            <button class="card-edit-btn" data-edit-num="${c.id}" title="Edit">✎</button>
          </div>
          <div class="card-bottom">
            <span>${c.currency === 'CRYPTO' ? 'CRYPTO' : 'VISA'}</span>
            <span>12/29</span>
          </div>
        </div>
      `;
    }).join('');

    // обновляем transform трека
    this.updateTrackPosition(false);

    // кнопки редактирования номера
    track.querySelectorAll('[data-edit-num]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        App.editCardNumber(btn.dataset.editNum);
      });
    });
  },

  formatMoney(amount, currency) {
    const sym = this.currencySymbol(currency);
    if (currency === 'CRYPTO') {
      return amount.toFixed(6).replace(/\.?0+$/, '') + ' ' + sym;
    }
    return amount.toLocaleString('uk-UA', { maximumFractionDigits: 2 }) + ' ' + sym;
  },

  usdLine(card) {
    if (card.currency === 'USD') return '';
    if (card.balance === 0) return '';
    if (card.currency === 'UAH') return '≈ $' + (card.balance / Store.data.rate.usd).toFixed(2);
    if (card.currency === 'EUR') return '≈ $' + (card.balance * Store.data.rate.eur / Store.data.rate.usd).toFixed(2);
    return '';
  },

  // 🔄 позиция трека
  updateTrackPosition(animated = true) {
    const track = document.getElementById('cardsTrack');
    if (!track) return;
    const cards = Store.data.cards;
    const activeIdx = cards.findIndex(c => c.id === Store.data.activeCard);
    const stage = document.getElementById('cardsStage');
    const w = stage ? stage.clientWidth : 0;
    track.style.transition = animated ? 'transform .45s cubic-bezier(.16,1,.3,1)' : 'none';
    track.style.transform = `translateX(-${activeIdx * w}px)`;

    // переключаем активный класс
    track.querySelectorAll('.bank-card').forEach((el, i) => {
      el.classList.toggle('is-active', i === activeIdx);
    });

    this.renderDots();
    this.applyActiveStyle();
  },

  renderDots() {
    const dots = document.getElementById('cardsDots');
    if (!dots) return;
    const cards = Store.data.cards;
    const activeId = Store.data.activeCard;
    dots.innerHTML = cards.map(c =>
      `<button class="dot ${c.id === activeId ? 'active' : ''}" data-dot="${c.id}" aria-label="card"></button>`
    ).join('');
    dots.querySelectorAll('[data-dot]').forEach(b => {
      b.addEventListener('click', () => this.setActive(b.dataset.dot));
    });
  },

  // 🎯 переключение активной карты
  setActive(id) {
    if (Store.data.activeCard === id) return;
    Store.setActiveCard(id);
    this.updateTrackPosition(true);
    this.refreshUI();
    Settings.updateActiveLabel?.();
  },

  refreshUI() {
    const card = Store.activeCard;
    // обновляем лейбл стиля в настройках
    document.querySelectorAll('#cardStyles .style-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.style === card.style);
    });
    Settings.updateActiveLabel?.();
  },

  // 🎨 сменить стиль АКТИВНОЙ карты
  setStyle(style) {
    const card = Store.activeCard;
    Store.updateCard(card.id, { style });
    Store.data.settings.cardStyle = style;
    Store.save();
    const el = document.querySelector(`[data-card-id="${card.id}"]`);
    if (el) el.className = 'bank-card style-' + style + (el.classList.contains('is-active') ? ' is-active' : '');
    document.querySelectorAll('#cardStyles .style-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.style === style);
    });
  },

  applyActiveStyle() {
    const card = Store.activeCard;
    const el = document.querySelector(`[data-card-id="${card.id}"]`);
    if (el) {
      el.className = 'bank-card style-' + card.style + ' is-active';
    }
    this.refreshUI();
  },

  // 📝 установить номер АКТИВНОЙ карты
  setCardNumber(raw) {
    const card = Store.activeCard;
    const num = Store.formatCardNumber(raw);
    Store.updateCard(card.id, { number: num });
    const el = document.querySelector(`[data-card-id="${card.id}"] .card-number`);
    if (el) el.textContent = num;
  },

  // 💰 редактирование баланса активной карты
  setBalance(amount) {
    const card = Store.activeCard;
    Store.updateCard(card.id, { balance: amount });
    this.renderAll();
  },

  // Инициализация
  init() {
    this.renderAll();
    this.fetchRate().then(() => this.renderAll());

    // кнопка "+" — создать карту
    document.getElementById('addCardBtn')?.addEventListener('click', () => this.openAddCardModal());
  },

  // ➕ модалка создания карты
  openAddCardModal() {
    App.openModal({
      title: 'Новая карта',
      body: `
        <label style="display:block;font-size:12px;color:var(--text-dim);margin-bottom:6px">Валюта</label>
        <div class="reason-grid" id="currencyGrid" style="grid-template-columns:repeat(3,1fr);margin:0 0 14px">
          <div class="reason" data-cur="USD"><span class="r-emoji">🇺🇸</span>Доллары</div>
          <div class="reason" data-cur="EUR"><span class="r-emoji">🇪🇺</span>Евро</div>
          <div class="reason" data-cur="CRYPTO"><span class="r-emoji">₿</span>Крипта</div>
        </div>
        <label style="display:block;font-size:12px;color:var(--text-dim);margin-bottom:6px">Номер карты</label>
        <input type="text" class="modal-input" id="newCardNum" placeholder="0000 0000 0000 0000" inputmode="numeric" maxlength="19" style="margin-bottom:10px">
        <label style="display:block;font-size:12px;color:var(--text-dim);margin-bottom:6px">Сумма на карте (можно пропустить)</label>
        <input type="number" class="modal-input" id="newCardSum" placeholder="0" inputmode="decimal">
        <div class="modal-actions">
          <button class="cancel-btn" onclick="App.closeModal()">Отмена</button>
          <button class="confirm-btn" id="newCardOk">Создать</button>
        </div>`,
      onMount: () => {
        let currency = 'USD';
        document.querySelectorAll('#currencyGrid .reason').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('#currencyGrid .reason').forEach(x => x.classList.remove('active'));
            el.classList.add('active');
            currency = el.dataset.cur;
          });
        });
        document.querySelector('#currencyGrid .reason').classList.add('active');

        const inp = document.getElementById('newCardNum');
        inp.addEventListener('input', () => {
          const d = inp.value.replace(/\D/g,'').slice(0,16);
          inp.value = d.replace(/(.{4})/g, '$1 ').trim();
        });

        document.getElementById('newCardOk').onclick = () => {
          const num = document.getElementById('newCardNum').value;
          const sum = parseFloat(document.getElementById('newCardSum').value) || 0;
          const card = Store.addCard({ currency, number: Store.formatCardNumber(num), balance: sum });
          App.closeModal();
          this.renderAll();
          setTimeout(() => this.setActive(card.id), 100);
        };
      }
    });
  },
};
