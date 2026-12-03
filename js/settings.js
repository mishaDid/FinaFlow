const Settings = {
  applyTheme() {
    document.body.className = 'theme-' + Store.data.settings.theme;
    if (!Store.data.settings.animations) document.body.classList.add('no-anim');
    if (Store.data.settings.newYear) document.body.classList.add('newyear');
    document.querySelectorAll('.theme-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.theme === Store.data.settings.theme);
    });
    const anim = document.getElementById('toggleAnim');
    if (anim) anim.checked = Store.data.settings.animations;
    const ny = document.getElementById('toggleNewYear');
    if (ny) ny.checked = !!Store.data.settings.newYear;
  },

  setTheme(t) {
    Store.data.settings.theme = t;
    Store.save();
    this.applyTheme();
  },

  toggleAnim(e) {
    Store.data.settings.animations = e.target.checked;
    Store.save();
    this.applyTheme();
  },

  init() {
    this.applyTheme();
    document.querySelectorAll('.theme-chip').forEach(b => {
      b.addEventListener('click', () => this.setTheme(b.dataset.theme));
    });
    const anim = document.getElementById('toggleAnim');
    if (anim) anim.addEventListener('change', e => this.toggleAnim(e));
  }
};
