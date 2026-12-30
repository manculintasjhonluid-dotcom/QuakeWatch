// Leaflet maps, markers and popups
const LEVELS = [[6, '#b71c1c', '6.0 and above'], [5, '#ff3b30', '5.0 to 5.9'], [4, '#ff8a3d', '4.0 to 4.9'], [2, '#ffd60a', '2.0 to 3.9'], [-Infinity, '#34c759', 'Below 2.0']];
const magColor = m => m == null ? '#9aa3b5' : LEVELS.find(l => m >= l[0])[1];
const HOME = { worldMap: [[20, 0], 2], phMap: [[12.8, 121.8], 5] };
const maps = {};

function initMaps() {
  if (!window.L) return;
  for (const [id, view] of Object.entries(HOME)) {
    const map = L.map(id, { preferCanvas: true }).setView(...view);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
    const legend = L.control({ position: 'bottomright' });
    legend.onAdd = () => {
      const d = L.DomUtil.create('div', 'legend');
      d.innerHTML = LEVELS.map(l => `<div><i style="background:${l[1]}"></i>${l[2]}</div>`).join('');
      return d;
    };
    legend.addTo(map);
    maps[id] = { map, layer: L.layerGroup().addTo(map), open: null };
  }
}

function drawMarkers(id, quakes, popup) {
  const m = maps[id];
  if (!m) return;
  const keep = m.open;
  m.layer.clearLayers();
  // weakest first so strong events sit on top
  [...quakes].sort((a, b) => (a.mag ?? 0) - (b.mag ?? 0)).forEach(q => {
    const c = L.circleMarker([q.lat, q.lon], { radius: Math.max(3, 2 + (q.mag ?? 0) * 1.8), color: magColor(q.mag), fillOpacity: .6, weight: 1 })
      .bindPopup(popup(q), { autoPan: false }).addTo(m.layer);
    c.on('popupopen', () => m.open = q.id);
    c.on('popupclose', () => { if (m.open === q.id) m.open = null; });
    if (q.id === keep) c.openPopup();
  });
}

const resetMap = () => maps.worldMap?.map.setView(...HOME.worldMap);
const resizeMaps = () => Object.values(maps).forEach(m => m.map.invalidateSize());
