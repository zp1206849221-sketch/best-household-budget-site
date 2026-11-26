// HearthLedger's charts, rewritten by hand for the post-open revision.
//
// Every chart on the site is an inline SVG string built here — no chart library, no
// canvas, nothing fetched. Each function takes plain numbers and returns markup the
// views drop into a card, so the figures and the pictures of them can never drift apart.

// Round to one decimal for SVG attributes: short files, no visible difference.
const n1 = (v) => Math.round(v * 10) / 10;

// A point on a circle, with 0° at the top and angles running clockwise — the way a
// reader's eye travels around a donut.
function pointOn(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcStroke(cx, cy, r, fromDeg, toDeg, color, width) {
  const [x1, y1] = pointOn(cx, cy, r, fromDeg);
  const [x2, y2] = pointOn(cx, cy, r, toDeg);
  const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
  const d = `M ${n1(x1)} ${n1(y1)} A ${r} ${r} 0 ${largeArc} 1 ${n1(x2)} ${n1(y2)}`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
}

// — Donut: spending by category —
// rows: [{category, total}], biggest first. A hair of breathing room between slices
// keeps the small categories distinguishable from their neighbours.
export function donutChart(rows, { size = 190, thickness = 30, centerTop, centerBottom } = {}) {
  const total = rows.reduce((s, r) => s + r.total, 0);
  const c = size / 2;
  const r = size / 2 - thickness / 2 - 2;
  const slices = [];
  if (total <= 0) {
    slices.push(`<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#efe7d6" stroke-width="${thickness}"/>`);
  }
  let angle = 0;
  for (const row of rows) {
    const sweep = (row.total / total) * 360;
    if (sweep >= 359.9) {
      slices.push(`<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${row.category.color}" stroke-width="${thickness}"/>`);
    } else if (sweep > 1.4) {
      slices.push(arcStroke(c, c, r, angle + 0.7, angle + sweep - 0.7, row.category.color, thickness));
    }
    angle += sweep;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">
  ${slices.join('\n  ')}
  <text x="${c}" y="${c - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="#2c2620">${centerTop}</text>
  <text x="${c}" y="${c + 15}" text-anchor="middle" font-size="11" fill="#6d6257">${centerBottom}</text>
</svg>`;
}

// — Grouped bars: income vs spending, one pair per month —
// months: [{label, income, spent}]. Green is income, rust is spending, and both are
// scaled to the largest value on the chart so the comparison stays honest.
export function incomeSpentBars(months, { width = 470, height = 210 } = {}) {
  const max = Math.max(...months.flatMap((m) => [m.income, m.spent]), 1);
  const padL = 8;
  const padB = 22;
  const padT = 10;
  const plotH = height - padB - padT;
  const baseline = padT + plotH;
  const groupW = (width - padL * 2) / months.length;
  const barW = Math.min(26, groupW / 3);
  const top = (v) => baseline - (v / max) * plotH;
  const parts = [`<line x1="${padL}" y1="${baseline}" x2="${width - padL}" y2="${baseline}" stroke="#e6dccb"/>`];
  months.forEach((m, i) => {
    const gx = padL + i * groupW + groupW / 2;
    parts.push(`<rect x="${n1(gx - barW - 2)}" y="${n1(top(m.income))}" width="${barW}" height="${n1(baseline - top(m.income))}" rx="3" fill="#2f5d43"/>`);
    parts.push(`<rect x="${n1(gx + 2)}" y="${n1(top(m.spent))}" width="${barW}" height="${n1(baseline - top(m.spent))}" rx="3" fill="#b5542c"/>`);
    parts.push(`<text x="${gx}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${m.label}</text>`);
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income and spending by month" preserveAspectRatio="xMidYMid meet">${parts.join('')}</svg>`;
}

// — Trend line: one series over time, with a soft fill under it —
// points: [{label, value}]. The scale leaves headroom above the peak and below the
// trough so no point ever touches the edge of its card.
export function trendLine(points, { width = 470, height = 200, color = '#b5542c' } = {}) {
  const values = points.map((p) => p.value);
  const max = Math.max(...values, 1) * 1.12;
  const min = Math.min(...values, 0) * 0.88;
  const padL = 8;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const baseline = padT + plotH;
  const x = (i) => padL + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v) => padT + plotH - ((v - min) / (max - min)) * plotH;
  const coords = points.map((p, i) => `${n1(x(i))},${n1(y(p.value))}`);
  const area = `M ${padL},${baseline} L ${coords.join(' L ')} L ${padL + plotW},${baseline} Z`;
  const dots = points
    .map((p, i) => `<circle cx="${n1(x(i))}" cy="${n1(y(p.value))}" r="3.5" fill="${color}"/><text x="${n1(x(i))}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${p.label}</text>`)
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Monthly trend" preserveAspectRatio="xMidYMid meet"><path d="${area}" fill="${color}" opacity="0.13"/><polyline points="${coords.join(' ')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

// — Progress bar —
// Shared by budgets and goals. The tone is the caller's to force; left alone, a bar
// warns at 85% and turns red once it runs past full.
export function progressBar(ratio, tone) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const cls = tone ?? (ratio > 1 ? 'over' : ratio >= 0.85 ? 'warn' : '');
  return `<div class="bar ${cls}"><span style="width:${(clamped * 100).toFixed(1)}%"></span></div>`;
}
