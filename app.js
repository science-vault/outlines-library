const get = id => document.getElementById(id);
const results = get('results');
const controls = ['search', 'subject', 'year', 'pathway', 'view'].map(get);
const [search, subject, year, pathway, view] = controls;
const typeButtons = [...document.querySelectorAll('[data-type]')];
const status = get('status');
let outlines = [];
let type = '';

function links(container, item) {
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
    words.every(word => (item.title + ' ' + item.publisher).toLowerCase().includes(word)));
  status.textContent = items.length + ' of ' + outlines.length + ' outlines';
  get('reset').hidden = !(type || search.value || subject.value || year.value || pathway.value);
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
  const response = await fetch('./catalog.json');
  if (!response.ok) throw new Error('Catalogue request failed');
  outlines = await response.json();
  for (const [select, key] of [[subject, 'subject'], [year, 'year'], [pathway, 'pathway']]) {
    for (const value of [...new Set(outlines.map(item => item[key]))].sort()) {
      select.add(new Option(key === 'year' ? 'Year ' + value : value, value));
    }
  }
  for (const control of controls) control.addEventListener(control === search ? 'input' : 'change', render);
  for (const button of typeButtons) button.addEventListener('click', () => {
    setType(button.dataset.type);
    render();
  });
  get('reset').addEventListener('click', () => {
    for (const control of [search, subject, year, pathway]) control.value = '';
    setType('');
    render();
    search.focus();
  });
  render();
}

start().catch(() => {
  status.textContent = 'The catalogue could not load. Refresh the page to try again.';
});
