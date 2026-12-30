// Chart.js visualizations
const charts = {};

function setChart(id, type, labels, data, colors) {
  if (!window.Chart) return;
  if (!charts[id]) {
    Chart.defaults.color = '#9aa3b5';
    Chart.defaults.borderColor = '#333c4e';
    charts[id] = new Chart(document.getElementById(id), {
      type, data: { labels: [], datasets: [{ label: 'Earthquakes', data: [] }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  }
  const c = charts[id];
  c.data.labels = labels;
  Object.assign(c.data.datasets[0], { data, backgroundColor: colors, borderColor: type === 'line' ? '#ff8a3d' : colors });
  c.update();
}

const tally = (list, key, ranges) => ranges.map(([lo, hi]) => list.filter(q => q[key] != null && q[key] >= lo && q[key] < hi).length);

function updateCharts(quakes, feed) {
  setChart('cMag', 'bar', ['<2', '2–3.9', '4–4.9', '5–5.9', '6+'],
    tally(quakes, 'mag', [[-Infinity, 2], [2, 4], [4, 5], [5, 6], [6, Infinity]]), ['#34c759', '#ffd60a', '#ff8a3d', '#ff3b30', '#b71c1c']);
  setChart('cDepth', 'bar', ['<10 km', '10–35', '35–70', '70–300', '300+'],
    tally(quakes, 'depth', [[-Infinity, 10], [10, 35], [35, 70], [70, 300], [300, Infinity]]), '#ffd60a');
  const step = feed === 'all_hour' ? 3e5 : feed === 'all_week' ? 216e5 : 36e5;
  const buckets = new Map();
  if (quakes.length) {
    const times = quakes.map(q => Math.floor(q.time / step));
    for (let i = Math.min(...times); i <= Math.max(...times); i++) buckets.set(i, 0);
    times.forEach(t => buckets.set(t, buckets.get(t) + 1));
  }
  setChart('cTime', 'line', [...buckets.keys()].map(k => new Date(k * step).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })), [...buckets.values()], '#ff8a3d');
  const ph = quakes.filter(q => q.ph).length;
  setChart('cRegion', 'bar', ['Philippine region', 'Rest of world'], [ph, quakes.length - ph], ['#ff8a3d', '#5b7bb5']);
}
