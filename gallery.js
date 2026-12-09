(() => {
  'use strict';
  const samples = window.MB_SHOWCASE;
  const sections = [...document.querySelectorAll('.task-row')];
  const overlay = document.getElementById('lightbox');
  const expandedView = document.getElementById('lightbox-view');
  const closeButton = document.getElementById('close-lightbox');
  const template = document.getElementById('compare-template');
  const phone = matchMedia('(max-width: 680px)');
  const tablet = matchMedia('(max-width: 900px)');
  const starts = new Map();
  let openItem;
  let opener;

  function comparison(item, {expanded = false, featured = false, percent = 50} = {}) {
    const view = template.content.firstElementChild.cloneNode(true);
    const before = view.querySelector('.degraded');
    const after = view.querySelector('.restored');
    for (const [img, url, label] of [[before, item.before, 'Input'], [after, item.after, 'Restored']]) {
      img.loading = featured || expanded ? 'eager' : 'lazy';
      img.src = url;
      img.alt = label + ' — ' + item.title;
      img.width = item.width;
      img.height = item.height;
    }
    const wipe = view.querySelector('.wipe');
    const leftLabel = view.querySelector('.left-label');
    const rightLabel = view.querySelector('.right-label');
    wipe.setAttribute('aria-label', 'Compare input and restoration for ' + item.title);
    function reveal(amount) {
      const value = Math.round(Math.max(0, Math.min(100, amount)));
      wipe.value = value;
      wipe.setAttribute('aria-valuetext', value + '% input visible');
      view.style.setProperty('--reveal', value + '%');
      leftLabel.hidden = value < 13;
      rightLabel.hidden = value > 87;
    }
    function drag(event) {
      const rect = wipe.getBoundingClientRect();
      reveal((event.clientX - rect.left) * 100 / rect.width);
    }
    wipe.addEventListener('input', () => reveal(wipe.valueAsNumber));
    wipe.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      wipe.focus({preventScroll: true});
      wipe.setPointerCapture(event.pointerId);
      drag(event);
    });
    wipe.addEventListener('pointermove', event => {
      if (wipe.hasPointerCapture(event.pointerId)) drag(event);
    });
    wipe.addEventListener('pointerup', event => {
      if (wipe.hasPointerCapture(event.pointerId)) {
        drag(event);
        wipe.releasePointerCapture(event.pointerId);
      }
    });
    const expand = view.querySelector('.expand');
    if (expanded) expand.remove();
    else {
      expand.setAttribute('aria-label', 'Enlarge ' + item.title);
      expand.addEventListener('click', () => openComparison(item, expand, wipe.valueAsNumber));
    }
    reveal(percent);
    return view;
  }

  function fitDialog() {
    if (!openItem) return;
    const ratio = openItem.width / openItem.height;
    expandedView.style.setProperty('--aspect', ratio);
    expandedView.style.setProperty('--lightbox-width', Math.max(1, Math.min(1100, innerWidth - 36, (innerHeight - 125) * ratio)) + 'px');
  }
  function openComparison(item, button, percent) {
    opener = button;
    openItem = item;
    document.getElementById('lightbox-title').textContent = item.title;
    document.getElementById('lightbox-meta').textContent = item.dataset + ' · ' + item.weight;
    expandedView.replaceChildren(comparison(item, {expanded: true, percent}));
    overlay.hidden = false;
    document.body.classList.add('modal-open');
    fitDialog();
    closeButton.focus({preventScroll: true});
  }
  function closeComparison() {
    overlay.hidden = true;
    document.body.classList.remove('modal-open');
    expandedView.replaceChildren();
    openItem = null;
    if (opener && opener.isConnected) opener.focus({preventScroll: true});
  }
  closeButton.addEventListener('click', closeComparison);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeComparison(); });
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeComparison();
    if (event.key === 'Tab') {
      const wipe = expandedView.querySelector('.wipe');
      if (event.shiftKey && document.activeElement === closeButton) {
        event.preventDefault(); wipe.focus();
      } else if (!event.shiftKey && document.activeElement === wipe) {
        event.preventDefault(); closeButton.focus();
      }
    }
  });
  window.addEventListener('resize', fitDialog);

  function pageSize() { return phone.matches ? 1 : tablet.matches ? 2 : 3; }
  function renderRow(section, start) {
    const items = samples[section.id];
    const size = pageSize();
    start = Math.floor(start / size) * size;
    starts.set(section.id, start);
    const end = Math.min(start + size, items.length);
    const cards = items.slice(start, end).map(item => {
      const card = document.createElement('figure');
      card.className = 'scene';
      const caption = document.createElement('figcaption');
      const title = document.createElement('strong');
      title.textContent = item.title;
      const weight = document.createElement('small');
      weight.textContent = item.weight;
      caption.append(title, weight);
      card.append(comparison(item), caption);
      return card;
    });
    section.querySelector('.scenes').replaceChildren(...cards);
    section.querySelector('.page-count').textContent = (start + 1) + (end === start + 1 ? '' : '–' + end) + ' / ' + items.length;
  }
  for (const section of sections) {
    for (const [selector, direction] of [['.prev', -1], ['.next', 1]]) {
      section.querySelector(selector).addEventListener('click', () => {
        const length = samples[section.id].length;
        renderRow(section, (starts.get(section.id) + pageSize() * direction + length) % length);
      });
    }
    renderRow(section, 0);
  }
  for (const breakpoint of [phone, tablet]) {
    breakpoint.addEventListener('change', () => {
      for (const section of sections) renderRow(section, starts.get(section.id));
    });
  }
  const featured = samples.desnow.find(item => item.name === 'L__school_night_01744');
  document.getElementById('feature-view').replaceChildren(comparison(featured, {featured: true}));

  const links = [...document.querySelectorAll('nav a')];
  function updateNavigation() {
    const selected = sections.filter(section => section.getBoundingClientRect().top <= Math.min(175, innerHeight / 3)).pop();
    const active = selected ? selected.id : 'top';
    for (const link of links) {
      if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  let nextFrame = 0;
  window.addEventListener('scroll', () => {
    if (!nextFrame) nextFrame = requestAnimationFrame(() => { nextFrame = 0; updateNavigation(); });
  }, {passive: true});
  updateNavigation();
})();
