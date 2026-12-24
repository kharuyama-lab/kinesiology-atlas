// The desktop dock is independent of model and playback state. Resizing the
// canvasHost triggers the existing renderer ResizeObserver (main.js).
(() => {
  const toggle = document.getElementById('desktopPanelToggle');
  if (!toggle) return;
  const sidebar = document.getElementById('sidebar');
  const topbar = document.querySelector('.topbar');
  const desktop = matchMedia('(min-width:741px)');
  let collapsed = false;
  function apply() {
    const isCollapsed = desktop.matches && collapsed;
    document.body.classList.toggle('desktop-panel-collapsed', isCollapsed);
    toggle.setAttribute('aria-expanded', String(!isCollapsed));
    const text = isCollapsed ? '操作パネルを開く' : '操作パネルを折り畳む';
    toggle.setAttribute('aria-label', text);
    toggle.title = text;
    // CSS handles visibility; never mutate the independent mobile panel state.
    if (isCollapsed && (sidebar.contains(document.activeElement) || topbar.contains(document.activeElement))) toggle.focus();
  }
  toggle.addEventListener('click', () => {
    if (!desktop.matches) return;
    collapsed = !collapsed;
    apply();
  });
  desktop.addEventListener('change', apply);
  apply();
})();
