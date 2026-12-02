const Version = {
  REMOTE_URL: 'version.json', // можешь хостить на GitHub Pages

  async check() {
    try {
      const r = await fetch(this.REMOTE_URL + '?t=' + Date.now());
      const remote = await r.json();
      const local = Store.data.version;
      if (remote.version && remote.version !== local) {
        document.getElementById('updateNotes').textContent =
          `Доступно обновление ${remote.version}: ${remote.notes || ''}`;
        document.getElementById('btnUpdate').dataset.remote = remote.version;
      }
    } catch (e) { /* offline */ }
  },

  async update() {
    const btn = document.getElementById('btnUpdate');
    const remote = btn.dataset.remote;
    if (!remote) return;
    // Обновляем SW + перезагружаем. Данные в localStorage не трогаются.
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update();
    }
    const d = Store.data;
    d.version = remote;
    Store.save();
    setTimeout(() => location.reload(), 400);
  },

  init() {
    document.getElementById('currentVersion').textContent = 'v' + Store.data.version;
    document.getElementById('btnUpdate').addEventListener('click', () => this.update());
    this.check();
    setInterval(() => this.check(), 1000 * 60 * 60); // раз в час
  }
};