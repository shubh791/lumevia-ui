const initialized = new WeakSet();
const initializedThemePickers = new WeakSet();
const initializedNavbars = new WeakSet();
const themes = ['linen', 'dark', 'forest', 'ocean', 'ember', 'orchid', 'graphite'];

const icon = (name) => {
  const icons = {
    check: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m3 8 3 3 7-7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
  };
  return icons[name];
};

function initTabs(container) {
  if (initialized.has(container)) return;
  const tabs = [...container.querySelectorAll('[role="tab"]')];
  const activate = (tab, focus = true) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab, false));
    tab.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs.at(-1);
      if (next) { event.preventDefault(); activate(next); }
    });
  });
  initialized.add(container);
}

function initAccordion(container) {
  if (initialized.has(container)) return;
  container.querySelectorAll('.vl-accordion__trigger').forEach((trigger) => {
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!panel) return;
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      if (container.dataset.vlAccordion === 'single' && !expanded) {
        container.querySelectorAll('.vl-accordion__trigger[aria-expanded="true"]').forEach((openTrigger) => {
          openTrigger.setAttribute('aria-expanded', 'false');
          const openPanel = document.getElementById(openTrigger.getAttribute('aria-controls'));
          if (openPanel) openPanel.hidden = true;
        });
      }
      trigger.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });
  });
  initialized.add(container);
}

function initDropdown(container) {
  if (initialized.has(container)) return;
  const trigger = container.querySelector('[aria-haspopup="menu"]');
  const menu = container.querySelector('[role="menu"]');
  if (!trigger || !menu) return;
  const items = () => [...menu.querySelectorAll('[role^="menuitem"]:not([disabled])')];
  const close = (restoreFocus = false) => {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  };
  const open = () => {
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => items()[0]?.focus());
  };
  trigger.addEventListener('click', () => menu.hidden ? open() : close());
  container.addEventListener('keydown', (event) => {
    const options = items();
    const index = options.indexOf(document.activeElement);
    if (event.key === 'Escape') { close(true); return; }
    if (event.key === 'ArrowDown') { event.preventDefault(); options[(index + 1) % options.length]?.focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); options[(index - 1 + options.length) % options.length]?.focus(); }
    if (event.key === 'Home') { event.preventDefault(); options[0]?.focus(); }
    if (event.key === 'End') { event.preventDefault(); options.at(-1)?.focus(); }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!container.contains(event.target)) close();
  });
  initialized.add(container);
}

function initDialogTrigger(trigger) {
  if (initialized.has(trigger)) return;
  const dialog = document.querySelector(trigger.dataset.vlDialogOpen);
  if (!dialog) return;
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.querySelectorAll('[data-vl-dialog-close]').forEach((button) => {
    if (!initialized.has(button)) {
      button.addEventListener('click', () => dialog.close(button.value || 'cancel'));
      initialized.add(button);
    }
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    const inside = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    if (!inside) dialog.close('backdrop');
  });
  initialized.add(trigger);
}

function initThemeToggle(toggle) {
  if (initialized.has(toggle)) return;
  const root = document.documentElement;
  const stored = localStorage.getItem('lumevia-theme') || localStorage.getItem('vl-theme');
  const preferred = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'linen';
  root.dataset.theme = themes.includes(stored) ? stored : (root.dataset.theme || preferred);
  const sync = () => {
    const dark = ['dark', 'forest', 'ocean', 'orchid', 'graphite'].includes(root.dataset.theme);
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', `Use ${dark ? 'light' : 'dark'} theme`);
  };
  toggle.addEventListener('click', () => {
    applyTheme(['dark', 'forest', 'ocean', 'orchid', 'graphite'].includes(root.dataset.theme) ? 'linen' : 'dark');
    sync();
  });
  sync();
  initialized.add(toggle);
}

function initThemePicker(picker) {
  if (initializedThemePickers.has(picker)) return;
  const options = [...picker.querySelectorAll('[data-vl-theme-value]')];
  const sync = () => options.forEach((option) => {
    option.setAttribute('aria-checked', String(option.dataset.vlThemeValue === document.documentElement.dataset.theme));
  });
  options.forEach((option) => option.addEventListener('click', () => {
    applyTheme(option.dataset.vlThemeValue);
    sync();
    const menu = picker.querySelector('[role="menu"]');
    const trigger = picker.querySelector('[aria-haspopup="menu"]');
    if (menu) menu.hidden = true;
    if (trigger) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus(); }
  }));
  document.addEventListener('lumevia:themechange', sync);
  sync();
  initializedThemePickers.add(picker);
}

function initNavbar(navbar) {
  if (initializedNavbars.has(navbar)) return;
  const trigger = navbar.querySelector('[data-vl-nav-toggle]');
  const panel = navbar.querySelector('[data-vl-nav-panel]');
  if (!trigger || !panel) return;
  const close = (restoreFocus = false) => {
    navbar.removeAttribute('data-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  };
  trigger.addEventListener('click', () => {
    const open = navbar.hasAttribute('data-open');
    if (open) close();
    else { navbar.dataset.open = ''; trigger.setAttribute('aria-expanded', 'true'); }
  });
  panel.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });
  navbar.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close(true);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!navbar.contains(event.target)) close();
  });
  initializedNavbars.add(navbar);
}

export function applyTheme(theme) {
  const value = themes.includes(theme) ? theme : 'linen';
  document.documentElement.dataset.theme = value;
  localStorage.setItem('lumevia-theme', value);
  document.dispatchEvent(new CustomEvent('lumevia:themechange', { detail: { theme: value } }));
  return value;
}

export function getThemes() {
  return [...themes];
}

export function toast(message, { title = 'Notification', tone = 'default', duration = 4000 } = {}) {
  let region = document.querySelector('.vl-toast-region');
  if (!region) {
    region = document.createElement('div');
    region.className = 'vl-toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-label', 'Notifications');
    document.body.append(region);
  }
  const item = document.createElement('div');
  item.className = `vl-toast vl-toast--${tone}`;
  item.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
  item.innerHTML = `<span class="vl-toast__mark"></span><div class="vl-toast__content"><strong></strong><p></p></div><button class="vl-toast__close" aria-label="Dismiss notification">${icon('close')}</button>`;
  item.querySelector('strong').textContent = title;
  item.querySelector('p').textContent = message;
  const remove = () => {
    if (item.dataset.closing !== undefined) return;
    item.dataset.closing = '';
    item.addEventListener('animationend', () => item.remove(), { once: true });
    setTimeout(() => item.remove(), 250);
  };
  item.querySelector('button').addEventListener('click', remove);
  region.append(item);
  if (duration > 0) setTimeout(remove, duration);
  return item;
}

export function initLumevia(root = document) {
  root.querySelectorAll('[data-vl-tabs]').forEach(initTabs);
  root.querySelectorAll('[data-vl-accordion]').forEach(initAccordion);
  root.querySelectorAll('[data-vl-dropdown]').forEach(initDropdown);
  root.querySelectorAll('[data-vl-dialog-open]').forEach(initDialogTrigger);
  root.querySelectorAll('[data-vl-theme-toggle]').forEach(initThemeToggle);
  root.querySelectorAll('[data-vl-theme-picker]').forEach(initThemePicker);
  root.querySelectorAll('[data-vl-nav]').forEach(initNavbar);
}

// Backward-compatible alias for projects created with the original prototype.
export const initVelora = initLumevia;
