const get = id => document.getElementById(id);
const results = get('results');
const controls = ['search', 'subject', 'year', 'pathway', 'publisher', 'teaching-year', 'sort', 'view'].map(get);
const [search, subject, year, pathway, publisher, teachingYear, sort, view] = controls;
const filters = [search, subject, year, pathway, publisher, teachingYear];
const preview = get('preview');
const dateFormat = new Intl.DateTimeFormat('en-AU', { dateStyle: 'medium', timeZone: 'UTC' });
const typeButtons = [...document.querySelectorAll('[data-type]')];
const status = get('status');
let outlines = [];
let type = '';
let page = 1;
const pageSize = 48;
const uploadThumbnails = new Map();
const tileWidth = 148;
const tileHeight = 176;
const tileColumns = 8;
const tilesPerSheet = 40;
const collator = new Intl.Collator('en-AU', { numeric: true });
const compare = (a, b) => collator.compare(String(a), String(b));

function teachingLabel(item) {
  if (!item.teachingYear) return 'Teaching year not stated';
  return item.teachingYearBasis === 'from' ? 'Teaching from ' + item.teachingYear : 'Teaching year ' + item.teachingYear;
}

function showPreview(item) {
  get('preview-title').textContent = item.title;
  const page = document.createElement(item.thumbnail ? 'img' : 'iframe');
  if (item.thumbnail) {
    page.src = item.thumbnail;
    page.alt = 'First page of ' + item.title;
  } else {
    if (item.pdf) {
      page.src = item.pdf + '#page=1&view=FitH';
    } else {
      const office = new URL('https://view.officeapps.live.com/op/embed.aspx');
      office.searchParams.set('src', new URL(item.word, location.href).href);
      page.src = office;
    }
    page.title = 'Document preview of ' + item.title;
  }
  get('preview-page').replaceChildren(page);
  const help = get('preview-help');
  help.hidden = Boolean(item.thumbnail);
  help.textContent = item.pdf ? 'If the preview is unavailable, use Open PDF.' : 'If the preview is unavailable, use Download Word.';
  const actions = get('preview-links');
  actions.replaceChildren();
  links(actions, item, false);
  preview.showModal();
}

preview.addEventListener('close', () => get('preview-page').replaceChildren());

function links(container, item, includePreview = true) {
  if (includePreview && (item.pdf || item.word || item.thumbnail)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Preview';
    button.setAttribute('aria-label', 'Preview — ' + item.title);
    button.addEventListener('click', () => showPreview(item));
    container.append(button);
  }
  for (const [label, url] of [['Open PDF', item.pdf], [item.pdf ? 'Word' : 'Download Word', item.word], ['Source', item.source]]) {
    if (!url) continue;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = label;
    link.setAttribute('aria-label', label + ' — ' + item.title);
    container.append(link);
  }
}

function renderGrid(items) {
  for (const item of items) {
    const card = get('card').content.cloneNode(true);
    card.querySelector('article').dataset.type = item.type;
    card.querySelector('.metadata').textContent = [
      item.type + ' outline', typeof item.year === 'number' ? 'Year ' + item.year : 'Year level not stated',
      item.pathway === 'Not stated' ? '' : item.pathway,
    ].filter(Boolean).join(' · ');
    card.querySelector('h2').textContent = item.title;
    card.querySelector('.publisher').textContent = item.publisher;
    card.querySelector('.dates').textContent = teachingLabel(item) + ' · Added ' + dateFormat.format(new Date(item.added));
    const tile = uploadThumbnails.get(item.word);
    if (item.thumbnail || tile !== undefined) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thumbnail';
      button.setAttribute('aria-label', 'Preview — ' + item.title);
      if (item.thumbnail) {
        const page = document.createElement('img');
        page.src = item.thumbnail;
        page.alt = '';
        page.loading = 'lazy';
        button.append(page);
      } else {
        const sheet = String(Math.floor(tile / tilesPerSheet)).padStart(2, '0');
        const position = tile % tilesPerSheet;
        const page = document.createElement('span');
        page.className = 'page-thumbnail';
        const image = document.createElement('img');
        image.src = './previews/uploads/outlines-' + sheet + '.webp';
        image.alt = '';
        image.loading = 'lazy';
        image.style.left = -(position % tileColumns) * tileWidth + 'px';
        image.style.top = -Math.floor(position / tileColumns) * tileHeight + 'px';
        page.append(image);
        button.classList.add('thumbnail-upload');
        button.append(page);
      }
      button.addEventListener('click', () => showPreview(item));
      card.querySelector('article').prepend(button);
    }
    links(card.querySelector('.links'), item);
    results.append(card);
  }
}

function renderDirectory(items) {
  const groups = new Map();
  for (const item of items) {
    const level = typeof item.year === 'number' ? 'Year ' + item.year : 'Year level not stated';
    const key = [item.publisher, item.subject, level].join(' · ');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  for (const [name, entries] of groups) {
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = name + ' (' + entries.length + ')';
    group.open = true;
    group.append(summary);
    for (const item of entries) {
      const row = document.createElement('div');
      row.className = 'directory-row';
      const title = document.createElement('span');
      title.textContent = item.title;
      const meta = document.createElement('p');
      meta.className = 'dates';
      meta.textContent = item.publisher + ' · ' + teachingLabel(item) + ' · Added ' + dateFormat.format(new Date(item.added));
      title.append(meta);
      const actions = document.createElement('div');
      actions.className = 'links';
      links(actions, item);
      row.append(title, actions);
      group.append(row);
    }
    results.append(group);
  }
}

function render() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const items = outlines.filter(item =>
    (!type || item.type.includes(type)) &&
    (!subject.value || item.subject === subject.value) &&
    (!year.value || String(item.year) === year.value) &&
    (!pathway.value || item.pathway === pathway.value) &&
    (!publisher.value || item.publisher === publisher.value) &&
    (!teachingYear.value || String(item.teachingYear || 'unknown') === teachingYear.value) &&
    words.every(word => (item.title + ' ' + item.subject + ' ' + item.publisher + ' ' + (item.teachingYear || '')).toLowerCase().includes(word)));
  const byTitle = (a, b) => compare(a.title, b.title);
  const bySchool = (a, b) => compare(a.publisher, b.publisher) || compare(a.subject, b.subject) ||
    compare(a.year, b.year) || (b.teachingYear || 0) - (a.teachingYear || 0) || byTitle(a, b);
  sort.disabled = view.value === 'directory';
  if (sort.disabled) sort.value = 'publisher';
  if (view.value === 'directory') items.sort(bySchool);
  else if (sort.value === 'recent') items.sort((a, b) => b.added.localeCompare(a.added) || byTitle(a, b));
  else if (sort.value === 'teaching') items.sort((a, b) => (b.teachingYear || 0) - (a.teachingYear || 0) || byTitle(a, b));
  else if (sort.value === 'publisher') items.sort(bySchool);
  else items.sort(byTitle);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  page = Math.min(page, totalPages);
  const startIndex = (page - 1) * pageSize;
  const visible = items.slice(startIndex, startIndex + pageSize);
  status.textContent = items.length.toLocaleString('en-AU') + ' of ' + outlines.length.toLocaleString('en-AU') +
    ' outlines' + (totalPages > 1 ? ' · Showing ' + (startIndex + 1) + '–' + (startIndex + visible.length) : '');
  get('pagination').hidden = totalPages < 2;
  get('page-number').textContent = 'Page ' + page + ' of ' + totalPages;
  get('previous').disabled = page <= 1;
  get('next').disabled = page >= totalPages;
  get('reset').hidden = !(type || filters.some(control => control.value));
  results.className = view.value;
  results.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No outlines match these filters.';
    results.append(empty);
  } else if (view.value === 'directory') renderDirectory(visible);
  else renderGrid(visible);
}

function setType(value) {
  type = value;
  for (const button of typeButtons) button.setAttribute('aria-pressed', String(button.dataset.type === value));
}

function resetPage() {
  page = 1;
  render();
}

async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Catalogue request failed');
  return response.json();
}

async function start() {
  const [starter, manifest, thumbnails] = await Promise.all([
    readJSON('./catalog.json?v=2'), readJSON('./catalogue/uploads.json'),
    readJSON('./previews/uploads/index.json').catch(() => []),
  ]);
  for (const [file, tile] of thumbnails) uploadThumbnails.set(file, tile);
  const uploaded = await Promise.all(manifest.map(readJSON));
  outlines = starter.concat(...uploaded);
  for (const [select, key] of [[subject, 'subject'], [year, 'year'], [pathway, 'pathway'], [publisher, 'publisher']]) {
    for (const value of [...new Set(outlines.map(item => item[key]))].sort(compare)) {
      select.add(new Option(key === 'year' && typeof value === 'number' ? 'Year ' + value : value, value));
    }
  }
  for (const value of [...new Set(outlines.map(item => item.teachingYear).filter(Boolean))].sort((a, b) => b - a)) {
    teachingYear.add(new Option(String(value), value));
  }
  if (outlines.some(item => !item.teachingYear)) teachingYear.add(new Option('Not stated', 'unknown'));
  for (const control of controls) control.addEventListener(control === search ? 'input' : 'change', resetPage);
  for (const button of typeButtons) button.addEventListener('click', () => {
    setType(button.dataset.type);
    resetPage();
  });
  for (const [id, direction] of [['previous', -1], ['next', 1]]) {
    get(id).addEventListener('click', () => {
      page += direction;
      render();
      status.scrollIntoView({ block: 'nearest' });
      status.focus({ preventScroll: true });
    });
  }
  get('reset').addEventListener('click', () => {
    for (const control of filters) control.value = '';
    setType('');
    resetPage();
    search.focus();
  });
  render();
}

start().catch(() => {
  status.textContent = 'The catalogue could not load. Refresh the page to try again.';
});
