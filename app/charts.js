// HearthLedger's charts, drawn as inline SVG strings — no library, no canvas, nothing fetched.
// Each function takes plain numbers and returns markup the views drop into a card.

function polar(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcPath(cx, cy, r, fromDeg, toDeg) {
  const [x1, y1] = polar(cx, cy, r, fromDeg);
  const [x2, y2] = polar(cx, cy, r, toDeg);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

// A donut of spending by category. rows: [{category, total}], biggest first.
export function donutChart(rows, { size = 190, thickness = 30, centerTop, centerBottom } = {}) {
  const total = rows.reduce((s, r) => s + r.total, 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - thickness / 2 - 2;
  let angle = 0;
  const parts = [];
  if (total <= 0) {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe7d6" stroke-width="${thickness}"/>`);
  }
  for (const row of rows) {
    const sweep = (row.total / total) * 360;
    // A hair of padding between slices keeps small categories distinguishable.
    const from = angle + 0.7;
    const to = angle + Math.max(sweep - 0.7, 0.1);
    if (sweep >= 359.9) {
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${row.category.color}" stroke-width="${thickness}"/>`);
    } else if (to > from) {
      parts.push(`<path d="${arcPath(cx, cy, r, from, to)}" fill="none" stroke="${row.category.color}" stroke-width="${thickness}"/>`);
    }
    angle += sweep;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">
  ${parts.join('\n  ')}
  <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="#2c2620">${centerTop}</text>
  <text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="11" fill="#6d6257">${centerBottom}</text>
</svg>`;
}

// Grouped bars: for each month, income vs spending. months: [{label, income, spent}].
export function incomeSpentBars(months, { width = 470, height = 210 } = {}) {
  const max = Math.max(...months.flatMap((m) => [m.income, m.spent]), 1);
  const padL = 8;
  const padB = 22;
  const padT = 10;
  const plotH = height - padB - padT;
  const groupW = (width - padL * 2) / months.length;
  const barW = Math.min(26, groupW / 3);
  const y = (v) => padT + plotH - (v / max) * plotH;
  const parts = [`<line x1="${padL}" y1="${padT + plotH}" x2="${width - padL}" y2="${padT + plotH}" stroke="#e6dccb"/>`];
  months.forEach((m, i) => {
    const gx = padL + i * groupW + groupW / 2;
    parts.push(`<rect x="${(gx - barW - 2).toFixed(1)}" y="${y(m.income).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(m.income)).toFixed(1)}" rx="3" fill="#2f5d43"/>`);
    parts.push(`<rect x="${(gx + 2).toFixed(1)}" y="${y(m.spent).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(m.spent)).toFixed(1)}" rx="3" fill="#b5542c"/>`);
    parts.push(`<text x="${gx}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${m.label}</text>`);
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income and spending by month" preserveAspectRatio="xMidYMid meet">${parts.join('')}</svg>`;
}

// A single-series trend line with a soft area fill. points: [{label, value}].
export function trendLine(points, { width = 470, height = 200, color = '#b5542c' } = {}) {
  const max = Math.max(...points.map((p) => p.value), 1) * 1.12;
  const min = Math.min(...points.map((p) => p.value), 0) * 0.88;
  const padL = 8;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const x = (i) => padL + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v) => padT + plotH - ((v - min) / (max - min)) * plotH;
  const coords = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`);
  const area = `M ${padL},${padT + plotH} L ${coords.join(' L ')} L ${padL + plotW},${padT + plotH} Z`;
  const dots = points
    .map((p, i) => `<circle cx="${x(i)}" cy="${y(p.value)}" r="3.5" fill="${color}"/><text x="${x(i)}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${p.label}</text>`)
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Monthly trend" preserveAspectRatio="xMidYMid meet"><path d="${area}" fill="${color}" opacity="0.13"/><polyline points="${coords.join(' ')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

// A thin progress bar as markup (shared by budgets and goals).
export function progressBar(ratio, tone) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const cls = tone ?? (ratio > 1 ? 'over' : ratio >= 0.85 ? 'warn' : '');
  return `<div class="bar ${cls}"><span style="width:${(clamped * 100).toFixed(1)}%"></span></div>`;
}
