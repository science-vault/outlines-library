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
    page.src = item.pdf + '#page=1&view=FitH';
    page.title = 'PDF preview of ' + item.title;
  }
  get('preview-page').replaceChildren(page);
  get('preview-help').hidden = Boolean(item.thumbnail);
  const actions = get('preview-links');
  actions.replaceChildren();
  links(actions, item, false);
  preview.showModal();
}

preview.addEventListener('close', () => get('preview-page').replaceChildren());

function links(container, item, includePreview = true) {
  if (includePreview && item.pdf) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Preview';
    button.setAttribute('aria-label', 'Preview — ' + item.title);
    button.addEventListener('click', () => showPreview(item));
    container.append(button);
  }
  for (const [label, url] of [['Open PDF', item.pdf], ['Word', item.word], ['Source', item.source]]) {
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
    card.querySelector('.metadata').textContent = item.type + ' outline · Year ' + item.year + ' · ' + item.pathway;
    card.querySelector('h2').textContent = item.title;
    card.querySelector('.publisher').textContent = item.publisher;
    card.querySelector('.dates').textContent = teachingLabel(item) + ' · Added ' + dateFormat.format(new Date(item.added));
    if (item.thumbnail) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thumbnail';
      button.setAttribute('aria-label', 'Preview — ' + item.title);
      const page = document.createElement('img');
      page.src = item.thumbnail;
      page.alt = '';
      page.loading = 'lazy';
      button.append(page);
      button.addEventListener('click', () => showPreview(item));
      card.querySelector('article').prepend(button);
    }
    links(card.querySelector('.links'), item);
    results.append(card);
  }
}

function renderDirectory(items) {
  const bySubject = new Map();
  for (const item of items) {
    if (!bySubject.has(item.subject)) bySubject.set(item.subject, []);
    bySubject.get(item.subject).push(item);
  }
  for (const [name, entries] of bySubject) {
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
    (!type || item.type === type) &&
    (!subject.value || item.subject === subject.value) &&
    (!year.value || String(item.year) === year.value) &&
    (!pathway.value || item.pathway === pathway.value) &&
    (!publisher.value || item.publisher === publisher.value) &&
    (!teachingYear.value || String(item.teachingYear || 'unknown') === teachingYear.value) &&
    words.every(word => (item.title + ' ' + item.publisher + ' ' + (item.teachingYear || '')).toLowerCase().includes(word)));
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  if (sort.value === 'recent') items.sort((a, b) => b.added.localeCompare(a.added) || byTitle(a, b));
  else if (sort.value === 'teaching') items.sort((a, b) => (b.teachingYear || 0) - (a.teachingYear || 0) || byTitle(a, b));
  else if (sort.value === 'publisher') items.sort((a, b) => a.publisher.localeCompare(b.publisher) || byTitle(a, b));
  else items.sort(byTitle);
  status.textContent = items.length + ' of ' + outlines.length + ' outlines';
  get('reset').hidden = !(type || filters.some(control => control.value));
  results.className = view.value;
  results.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No outlines match these filters.';
    results.append(empty);
  } else if (view.value === 'directory') renderDirectory(items);
  else renderGrid(items);
}

function setType(value) {
  type = value;
  for (const button of typeButtons) button.setAttribute('aria-pressed', String(button.dataset.type === value));
}

async function start() {
  const response = await fetch('./catalog.json?v=2');
  if (!response.ok) throw new Error('Catalogue request failed');
  outlines = await response.json();
  for (const [select, key] of [[subject, 'subject'], [year, 'year'], [pathway, 'pathway'], [publisher, 'publisher']]) {
    for (const value of [...new Set(outlines.map(item => item[key]))].sort()) {
      select.add(new Option(key === 'year' ? 'Year ' + value : value, value));
    }
  }
  for (const value of [...new Set(outlines.map(item => item.teachingYear).filter(Boolean))].sort((a, b) => b - a)) {
    teachingYear.add(new Option(String(value), value));
  }
  if (outlines.some(item => !item.teachingYear)) teachingYear.add(new Option('Not stated', 'unknown'));
  for (const control of controls) control.addEventListener(control === search ? 'input' : 'change', render);
  for (const button of typeButtons) button.addEventListener('click', () => {
    setType(button.dataset.type);
    render();
  });
  get('reset').addEventListener('click', () => {
    for (const control of filters) control.value = '';
    setType('');
    render();
    search.focus();
  });
  render();
}

start().catch(() => {
  status.textContent = 'The catalogue could not load. Refresh the page to try again.';
});
