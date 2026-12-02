const Settings = {
  applyTheme() {
    document.body.className = 'theme-' + Store.data.settings.theme;
    if (!Store.data.settings.animations) document.body.classList.add('no-anim');
    document.querySelectorAll('.theme-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.theme === Store.data.settings.theme);
    });
    document.getElementById('toggleAnim').checked = Store.data.settings.animations;
  },

  setTheme(t) {
    Store.data.settings.theme = t; Store.save(); this.applyTheme();
  },

  toggleAnim(e) {
    Store.data.settings.animations = e.target.checked;
    Store.save(); this.applyTheme();
  },

  init() {
    this.applyTheme();
    document.querySelectorAll('.theme-chip').forEach(b => {
      b.addEventListener('click', () => this.setTheme(b.dataset.theme));
    });
    document.getElementById('toggleAnim').addEventListener('change', e => this.toggleAnim(e));
  }
};