// HearthLedger — the chart builders.
//
// All four charts are hand-built SVG (or, for the progress bar, one styled
// div). No library, no canvas, no fetched assets: each function takes the
// numbers a view computed and returns a markup string, so a chart can never
// show a figure the page's own tables disagree with.

// Coordinates land on a tenth of a pixel — precise enough for these sizes and
// it keeps the generated markup short.
function tenth(v) {
  return Math.round(v * 10) / 10;
}

// ---------------------------------------------------------------------------
// Donut — spending by category
//
// The ring is drawn as a stack of circles, one per category. Each circle's
// stroke is dashed: a visible run the length of that category's share of the
// circumference, then a gap for the rest, and the whole circle is rotated so
// its run starts where the previous category's run ended. A small bite is
// taken out of every run so neighbouring colours stay distinguishable.
// ---------------------------------------------------------------------------

export function donutChart(rows, opts = {}) {
  const { size = 190, thickness = 30, centerTop, centerBottom } = opts;
  const mid = size / 2;
  const radius = mid - thickness / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const total = rows.reduce((sum, r) => sum + r.total, 0);

  const ring = (color, dash, offset) =>
    `<circle cx="${mid}" cy="${mid}" r="${tenth(radius)}" fill="none" stroke="${color}" stroke-width="${thickness}" stroke-dasharray="${dash}" stroke-dashoffset="${tenth(offset)}" transform="rotate(-90 ${mid} ${mid})"/>`;

  let segments;
  if (total <= 0) {
    segments = [ring('#efe7d6', `${tenth(circumference)} 0`, 0)];
  } else {
    segments = [];
    let covered = 0; // fraction of the ring already claimed, 0..1
    for (const row of rows) {
      const share = row.total / total;
      if (share >= 0.999) {
        segments.push(ring(row.category.color, `${tenth(circumference)} 0`, 0));
      } else {
        const visible = share * circumference - circumference * 0.004;
        if (visible > 0.5) {
          segments.push(
            ring(row.category.color, `${tenth(visible)} ${tenth(circumference - visible)}`, -covered * circumference),
          );
        }
      }
      covered += share;
    }
  }

  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">
  ${segments.join('\n  ')}
  <text x="${mid}" y="${mid - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="#2c2620">${centerTop}</text>
  <text x="${mid}" y="${mid + 15}" text-anchor="middle" font-size="11" fill="#6d6257">${centerBottom}</text>
</svg>`;
}

// ---------------------------------------------------------------------------
// Paired bars — income against spending, one pair per month
//
// Both series share one scale set by the largest value on the chart, so a
// tall rust bar really does mean a big spending month. Green is income,
// rust is spending.
// ---------------------------------------------------------------------------

export function incomeSpentBars(months, opts = {}) {
  const { width = 470, height = 210 } = opts;
  if (months.length === 0) return '';
  const margin = 8;
  const captionRoom = 22;
  const headRoom = 10;
  const floor = height - captionRoom; // y of the baseline
  const plotHeight = floor - headRoom;
  let peak = 1;
  for (const m of months) peak = Math.max(peak, m.income, m.spent);
  const heightOf = (v) => (v / peak) * plotHeight;

  const slot = (width - margin * 2) / months.length;
  const barWidth = Math.min(26, slot / 3);

  const pieces = [
    `<line x1="${margin}" y1="${floor}" x2="${width - margin}" y2="${floor}" stroke="#e6dccb"/>`,
  ];
  months.forEach((m, i) => {
    const centre = margin + slot * (i + 0.5);
    const incomeH = heightOf(m.income);
    const spentH = heightOf(m.spent);
    pieces.push(
      `<rect x="${tenth(centre - barWidth - 2)}" y="${tenth(floor - incomeH)}" width="${barWidth}" height="${tenth(incomeH)}" rx="3" fill="#2f5d43"/>`,
      `<rect x="${tenth(centre + 2)}" y="${tenth(floor - spentH)}" width="${barWidth}" height="${tenth(spentH)}" rx="3" fill="#b5542c"/>`,
      `<text x="${tenth(centre)}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${m.label}</text>`,
    );
  });

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income and spending by month" preserveAspectRatio="xMidYMid meet">${pieces.join('')}</svg>`;
}

// ---------------------------------------------------------------------------
// Trend — one series over time
//
// The vertical scale is padded past both ends of the data (12% above the
// peak, the floor pulled down the same way the original scale did) so the
// line never kisses the card edge. The filled area under the line is the
// same path as the stroke, closed along the baseline.
// ---------------------------------------------------------------------------

export function trendLine(points, opts = {}) {
  const { width = 470, height = 200, color = '#b5542c' } = opts;
  if (points.length === 0) return '';
  const insetX = 8;
  const topPad = 12;
  const captionRoom = 22;
  const floor = height - captionRoom;
  const plotHeight = floor - topPad;
  const plotWidth = width - insetX * 2;

  const values = points.map((p) => p.value);
  const scaleTop = Math.max(...values, 1) * 1.12;
  const scaleBottom = Math.min(...values, 0) * 0.88;
  const span = scaleTop - scaleBottom || 1;

  const xAt = (i) =>
    points.length === 1 ? insetX + plotWidth / 2 : insetX + (i / (points.length - 1)) * plotWidth;
  const yAt = (v) => floor - ((v - scaleBottom) / span) * plotHeight;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tenth(xAt(i))} ${tenth(yAt(p.value))}`)
    .join(' ');
  const areaPath = `${linePath} L ${tenth(xAt(points.length - 1))} ${floor} L ${insetX} ${floor} Z`;
  const marks = points
    .map(
      (p, i) =>
        `<circle cx="${tenth(xAt(i))}" cy="${tenth(yAt(p.value))}" r="3.5" fill="${color}"/><text x="${tenth(xAt(i))}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6d6257">${p.label}</text>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Monthly trend" preserveAspectRatio="xMidYMid meet"><path d="${areaPath}" fill="${color}" opacity="0.13"/><path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${marks}</svg>`;
}

// ---------------------------------------------------------------------------
// Progress bar — budgets and goals share this one
//
// The fill is clamped for display but the tone judges the honest ratio: a
// caller may force a tone, otherwise the bar warns at 85% full and goes red
// once the ratio passes 1.
// ---------------------------------------------------------------------------

export function progressBar(ratio, tone) {
  const fillPct = Math.max(0, Math.min(100, ratio * 100));
  let mood = tone;
  if (mood === undefined) {
    mood = ratio > 1 ? 'over' : ratio >= 0.85 ? 'warn' : '';
  }
  const cls = mood ? `bar ${mood}` : 'bar';
  return `<div class="${cls}"><span style="width:${fillPct.toFixed(1)}%"></span></div>`;
}
