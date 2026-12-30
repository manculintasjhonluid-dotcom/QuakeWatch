// USGS retrieval and record processing
const FEED_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/';
const PH = { south: 4.5, north: 21.5, west: 116, east: 127 };
const pending = {};

function parseQuake(f) {
  const p = f.properties || {};
  const [lon, lat, depth] = f.geometry?.coordinates || [];
  return {
    id: f.id, lat, lon, depth: depth ?? null, mag: p.mag ?? null,
    place: p.place || 'Not available', time: p.time, status: p.status,
    tsunami: p.tsunami, felt: p.felt, url: p.url,
    ph: lat >= PH.south && lat <= PH.north && lon >= PH.west && lon <= PH.east
  };
}

function fetchQuakes(feed) {
  if (pending[feed]) return pending[feed]; // no duplicate requests
  pending[feed] = fetch(FEED_URL + feed + '.geojson', { signal: AbortSignal.timeout(20000) })
    .then(r => { if (!r.ok) throw new Error('USGS returned HTTP ' + r.status); return r.json(); })
    .then(data => {
      if (!Array.isArray(data.features)) throw new Error('USGS response was not valid GeoJSON');
      return data.features.map(parseQuake).filter(q => Number.isFinite(q.lat) && Number.isFinite(q.lon) && q.time);
    })
    .finally(() => delete pending[feed]);
  return pending[feed];
}
