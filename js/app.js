// Startup, filters, rendering, events and auto refresh
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FILTERS = ['feed', 'search', 'mag', 'range', 'sort', 'phSearch', 'phMag'];
const PAGE = 25;
let quakes = [], shown = PAGE, lastOk = 0, failed = false, loadedFeed = '';

const fmtMag = m => m == null ? 'N/A' : m.toFixed(1);
const fmtDate = t => new Date(t).toLocaleString();
const badge = q => `<span class="badge" style="background:${magColor(q.mag)}">${fmtMag(q.mag)}</span>`;
const depth = q => q.depth == null ? 'Not available' : q.depth.toFixed(1) + ' km';
const highest = list => { const m = list.map(q => q.mag).filter(v => v != null); return m.length ? Math.max(...m).toFixed(1) : 'N/A'; };
const popup = q => `<b>M ${fmtMag(q.mag)}</b><br>${esc(q.place)}<br>Depth: ${depth(q)}<br>${fmtDate(q.time)}<br><button data-id="${esc(q.id)}">View details</button>`;
const item = q => `<li><button data-id="${esc(q.id)}">${badge(q)}<span>${esc(q.place)}<br><small>${fmtDate(q.time)}</small></span></button></li>`;
const list = (items, text) => items.length ? items.map(item).join('') : `<li>${text}</li>`;
const matches = (q, text, min) => q.place.toLowerCase().includes(text.trim().toLowerCase()) && (!min || (q.mag != null && q.mag >= +min));

function renderTable() {
  const hours = +$('range').value;
  const [key, dir] = $('sort').value.split('-');
  const found = quakes
    .filter(q => matches(q, $('search').value, $('mag').value) && (!hours || Date.now() - q.time <= hours * 36e5))
    .sort((a, b) => ((a[key] ?? -99) - (b[key] ?? -99)) * (dir === 'a' ? 1 : -1));
  $('count').textContent = `${found.length} matching results`;
  $('rows').innerHTML = found.slice(0, shown).map(q => `<tr>
    <td data-label="Magnitude">${badge(q)}</td><td data-label="Location">${esc(q.place)}</td>
    <td data-label="Depth (km)">${q.depth == null ? 'N/A' : q.depth.toFixed(1)}</td><td data-label="Date and time">${fmtDate(q.time)}</td>
    <td data-label="Status">${esc(q.status || 'Not available')}</td><td data-label="Details"><button data-id="${esc(q.id)}">View</button></td></tr>`).join('')
    || '<tr><td colspan="6">No earthquakes match. Try widening the filters.</td></tr>';
  $('more').hidden = found.length <= shown;
}

function renderPH() {
  const all = quakes.filter(q => q.ph);
  const found = all.filter(q => matches(q, $('phSearch').value, $('phMag').value)).sort((a, b) => b.time - a.time);
  $('phTotal').textContent = $('phCount').textContent = all.length;
  $('phMax').textContent = highest(all);
  drawMarkers('phMap', found, popup);
  $('phList').innerHTML = list(found.slice(0, 20), 'No Philippine-region events match this feed and filter.');
}

function render() {
  $('total').textContent = quakes.length;
  $('max').textContent = highest(quakes);
  $('strong').textContent = quakes.filter(q => q.mag >= 5).length;
  $('recent').innerHTML = list([...quakes].sort((a, b) => b.time - a.time).slice(0, 8), 'No events in this feed right now.');
  drawMarkers('worldMap', quakes, popup);
  renderTable();
  renderPH();
  updateCharts(quakes, loadedFeed);
}

function checkStale() {
  $('stale').hidden = !lastOk || (!failed && loadedFeed === $('feed').value && Date.now() - lastOk < 150000);
}

async function load() {
  const feed = $('feed').value;
  $('loader').hidden = false;
  try {
    const data = await fetchQuakes(feed);
    if (feed !== $('feed').value) return; // user switched feeds meanwhile
    quakes = data; loadedFeed = feed; lastOk = Date.now(); failed = false;
    $('error').hidden = true;
    $('updated').textContent = new Date(lastOk).toLocaleTimeString();
    render();
  } catch (e) {
    if (feed !== $('feed').value) return;
    failed = true;
    $('error').textContent = `Could not update the data (${e.message}). Check your connection, then select Refresh now.` + (lastOk ? ' Showing the last successful data.' : '');
    $('error').hidden = false;
  } finally {
    if (feed === $('feed').value) $('loader').hidden = true;
    checkStale();
  }
}

function showDetails(id) {
  const q = quakes.find(x => x.id === id);
  if (!q) return;
  const mins = Math.max(0, Math.round((Date.now() - q.time) / 60000));
  const ago = mins < 60 ? `${mins} minutes` : mins < 1440 ? `${Math.floor(mins / 60)} hours` : `${Math.floor(mins / 1440)} days`;
  const rows = {
    Magnitude: fmtMag(q.mag), Location: esc(q.place), Latitude: q.lat.toFixed(4), Longitude: q.lon.toFixed(4), Depth: depth(q),
    'Date and time': fmtDate(q.time), 'Time since': ago + ' ago',
    'Tsunami flag': q.tsunami == null ? 'Not available' : q.tsunami ? 'Yes (flag only, not a warning)' : 'No',
    'Felt reports': q.felt ?? 'Not available', Status: esc(q.status || 'Not available'),
    'USGS page': q.url?.startsWith('https://') ? `<a href="${esc(q.url)}" target="_blank" rel="noopener">Open event page</a>` : 'Not available'
  };
  $('detailBody').innerHTML = '<h2>Earthquake details</h2><dl>' + Object.entries(rows).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '</dl>';
  $('details').showModal();
}

function navigate() {
  const id = document.querySelector(`section[id="${location.hash.slice(1)}"]`) ? location.hash.slice(1) : 'overview';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.id === id));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id));
  resizeMaps();
  scrollTo(0, 0);
}

function init() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('quakewatch')) || {}; } catch {}
  FILTERS.forEach(id => {
    const el = $(id);
    if (saved[id] != null) el.value = saved[id];
    el.addEventListener(el.type === 'search' ? 'input' : 'change', () => {
      try { localStorage.setItem('quakewatch', JSON.stringify(Object.fromEntries(FILTERS.map(f => [f, $(f).value])))); } catch {}
      shown = PAGE;
      if (id === 'feed') load();
      else if (id.startsWith('ph')) renderPH();
      else renderTable();
    });
  });
  $('refresh').onclick = load;
  $('more').onclick = () => { shown += PAGE; renderTable(); };
  $('resetMap').onclick = resetMap;
  // capture phase, because Leaflet stops popup clicks from bubbling
  document.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) showDetails(b.dataset.id); }, true);
  initMaps();
  addEventListener('hashchange', navigate);
  navigate();
  if (!window.L || !window.Chart) alert('The map or chart library did not load. Check your internet connection and reload.');
  load();
  setInterval(load, 60000);
  setInterval(checkStale, 10000);
}
init();
