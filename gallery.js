(() => {
  'use strict';
  const tasks = window.MB_GALLERY;
  const notes = {
    dehaze: 'Outdoor haze removal on SOTS-Outdoor using the OTS-B and OTS-L checkpoints.',
    derain: 'Rain streak removal with DerainV2-L. Samples include 100 Rain100L test images and 100 Train100L training images.',
    deblur: 'Motion deblurring on 200 GoPro test frames with the gopro-XL checkpoint.',
    desnow: 'Snow removal with Snow100k-L across the light, medium and heavy Snow100K test splits.'
  };
  const byId = id => document.getElementById(id);
  const buttons = Array.from(document.querySelectorAll('[data-task]'));
  const comparison = byId('comparison');
  const wipe = byId('wipe');
  const select = byId('sample-select');
  const thumbnails = byId('thumbnails');
  const positions = new Map();
  let task = 'dehaze';
  let index = 0;
  let thumbnailPage = '';

  function setReveal(value) {
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    wipe.value = String(percent);
    wipe.setAttribute('aria-valuetext', percent + ' percent input');
    comparison.style.setProperty('--split', percent + '%');
  }
  wipe.addEventListener('input', () => setReveal(Number(wipe.value)));
  function pointerReveal(event) {
    const box = comparison.getBoundingClientRect();
    setReveal(100 * (event.clientX - box.left) / box.width);
  }
  wipe.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    wipe.focus({preventScroll: true});
    wipe.setPointerCapture(event.pointerId);
    pointerReveal(event);
  });
  wipe.addEventListener('pointermove', event => {
    if (wipe.hasPointerCapture(event.pointerId)) pointerReveal(event);
  });
  wipe.addEventListener('pointerup', event => {
    if (wipe.hasPointerCapture(event.pointerId)) {
      pointerReveal(event);
      wipe.releasePointerCapture(event.pointerId);
    }
  });

  function renderThumbnails(items) {
    const start = Math.floor(index / 6) * 6;
    const key = task + '/' + start;
    if (key !== thumbnailPage) {
      thumbnailPage = key;
      thumbnails.replaceChildren();
      items.slice(start, start + 6).forEach((item, offset) => {
        const position = start + offset;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'thumb';
        button.dataset.position = String(position);
        button.setAttribute('aria-label', 'Show sample ' + (position + 1) + ', ' + item.name);
        const image = new Image();
        image.alt = '';
        image.src = item.after;
        const label = document.createElement('span');
        label.textContent = String(position + 1).padStart(3, '0');
        button.append(image, label);
        button.addEventListener('click', () => showSample(position));
        thumbnails.append(button);
      });
    }
    for (const button of thumbnails.children) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.position) === index));
    }
  }

  function showSample(position) {
    const items = tasks[task];
    index = (position + items.length) % items.length;
    positions.set(task, index);
    const item = items[index];
    const before = byId('before-image');
    const after = byId('after-image');
    before.alt = item.dataset + ' input, ' + item.name;
    after.alt = item.weight + ' restoration, ' + item.name;
    before.src = item.before;
    after.src = item.after;
    select.value = String(index);
    byId('sample-count').textContent = (index + 1) + ' / ' + items.length;
    byId('sample-name').textContent = item.name;
    byId('sample-dataset').textContent = item.dataset;
    byId('sample-weight').textContent = item.weight;
    setReveal(50);
    renderThumbnails(items);
  }

  function showTask(next) {
    task = next;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.task === next)));
    const options = document.createDocumentFragment();
    tasks[task].forEach((item, i) => {
      const option = new Option('Sample ' + String(i + 1).padStart(3, '0'), String(i));
      option.title = item.dataset + ' · ' + item.name;
      options.append(option);
    });
    select.replaceChildren(options);
    byId('gallery-note').textContent = notes[task];
    showSample(positions.get(task) || 0);
  }
  buttons.forEach(button => button.addEventListener('click', () => showTask(button.dataset.task)));
  byId('previous').addEventListener('click', () => showSample(index - 1));
  byId('next').addEventListener('click', () => showSample(index + 1));
  select.addEventListener('change', () => showSample(Number(select.value)));
  byId('fit-image').addEventListener('click', event => {
    const fit = comparison.classList.toggle('fit');
    event.currentTarget.setAttribute('aria-pressed', String(fit));
    event.currentTarget.textContent = fit ? 'Fill frame' : 'Fit image';
  });
  showTask(task);

  const copyButton = byId('copy-citation');
  let restoreTimer;
  copyButton.addEventListener('click', async () => {
    const citation = byId('bibtex');
    let copied = false;
    try {
      await navigator.clipboard.writeText(citation.textContent);
      copied = true;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(citation);
      selection.removeAllRanges();
      selection.addRange(range);
      copied = document.execCommand('copy');
      if (copied) selection.removeAllRanges();
    }
    copyButton.querySelector('span').textContent = copied ? 'Copied' : 'Text selected';
    byId('copy-status').textContent = copied ? 'Citation copied to clipboard.' : 'Citation selected. Use your copy shortcut.';
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => { copyButton.querySelector('span').textContent = 'Copy BibTeX'; }, 2200);
  });
})();
