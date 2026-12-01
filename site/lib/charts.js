// Chart.js wrappers (Chart.js 4.6.1 loaded as a global from the CDN in index.html).
// Colours are read from the CSS tokens when a chart is built, and charts are rebuilt when the
// colour scheme changes. If window.Chart is missing, callers show the data table instead.

import { MINUS, signed, int, toneInfo, toneText, pct } from "./dom.js";

const registry = []; // {canvas, build, chart}

export const chartAvailable = () => typeof window.Chart === "function";

export function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function baseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduceMotion() ? false : { duration: 200 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: token("--surface"),
        titleColor: token("--ink"),
        bodyColor: token("--ink"),
        borderColor: token("--border-strong"),
        borderWidth: 1,
        padding: 10,
        displayColors: false,
      },
    },
  };
}

function applyDefaults() {
  const C = window.Chart;
  C.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  C.defaults.font.size = 13;
  C.defaults.color = token("--ink-muted");
  C.defaults.borderColor = token("--grid");
}

// build() is called each time the chart (re)creates, so it reads fresh colour tokens.
export function mountChart(canvas, build) {
  const entry = { canvas, build, chart: null };
  registry.push(entry);
  create(entry);
}

function create(entry) {
  applyDefaults();
  entry.chart = new window.Chart(entry.canvas.getContext("2d"), entry.build());
}

export function destroyAllCharts() {
  for (const entry of registry) if (entry.chart) entry.chart.destroy();
  registry.length = 0;
}

export function rebuildAllCharts() {
  for (const entry of registry) {
    if (entry.chart) entry.chart.destroy();
    if (entry.canvas.isConnected) create(entry);
  }
}

// ---- tone by part --------------------------------------------------------

const neutralBand = {
  id: "neutralBand",
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    const y1 = scales.y.getPixelForValue(0.05);
    const y2 = scales.y.getPixelForValue(-0.05);
    ctx.save();
    ctx.fillStyle = token("--band");
    ctx.fillRect(chartArea.left, y1, chartArea.right - chartArea.left, y2 - y1);
    ctx.restore();
  },
  // The label sits at the left end, just above the band, drawn over the bars. If a bar would run through it,
  // the label is dropped: the HTML legend already says "Neutral (between -0.05 and +0.05)".
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    const y1 = scales.y.getPixelForValue(0.05);
    ctx.save();
    ctx.font = `12px ${window.Chart.defaults.font.family}`;
    const w = ctx.measureText("neutral").width;
    const box = { l: chartArea.left + 2, r: chartArea.left + 6 + w, t: y1 - 16, b: y1 };
    const hit = chart.getDatasetMeta(0).data.some((bar) => {
      const p = bar.getProps(["x", "y", "base", "width"], true);
      const x1 = p.x - p.width / 2;
      const x2 = p.x + p.width / 2;
      const top = Math.min(p.y, p.base);
      const bottom = Math.max(p.y, p.base);
      return x2 > box.l && x1 < box.r && bottom > box.t && top < box.b;
    });
    if (!hit && box.t > chartArea.top) {
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = token("--ink-muted");
      ctx.fillText("neutral", chartArea.left + 4, y1 - 2);
    }
    ctx.restore();
  },
};

export function toneChartConfig(model) {
  const { rows, axisTitle } = model; // rows: {label, n, compound, tone, sentences, pos, neu, neg}
  const color = (r) => token(`--${toneInfo(r.tone).cls}`);
  const many = rows.length > 24;
  return {
    type: "bar",
    data: {
      labels: rows.map((r) => String(r.index + 1)),
      datasets: [{
        data: rows.map((r) => r.compound),
        backgroundColor: rows.map(color),
        borderColor: rows.map(color),
        borderWidth: 2,
        minBarLength: 3,
        barPercentage: 0.8,
        categoryPercentage: 0.9,
      }],
    },
    options: {
      ...baseOptions(),
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            title: (items) => rows[items[0].dataIndex].label,
            label: (item) => {
              const r = rows[item.dataIndex];
              const lines = [
                toneText(r.compound, r.tone, true),
                `${int(r.sentences)} ${r.sentences === 1 ? "sentence" : "sentences"}`,
                `Positive ${pct(r.pos)} · Neutral ${pct(r.neu)} · Negative ${pct(r.neg)}`,
              ];
              if (r.sentences < 3) lines.push("Very short part: take this score lightly.");
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: axisTitle },
          grid: { display: false },
          ticks: many ? { autoSkip: true, maxRotation: 0 } : { autoSkip: false, maxRotation: 0 },
        },
        y: {
          min: -1,
          max: 1,
          title: { display: true, text: `Tone (${MINUS}1 to +1)` },
          ticks: { stepSize: 0.5, callback: (v) => (v === 0 ? "0" : signed(v, 1)) },
          grid: {
            color: (ctx) => (ctx.tick && ctx.tick.value === 0 ? token("--ink-muted") : token("--grid")),
            lineWidth: (ctx) => (ctx.tick && ctx.tick.value === 0 ? 2 : 1),
          },
        },
      },
    },
    plugins: [neutralBand],
  };
}

// ---- vocabulary variety --------------------------------------------------

function hatchPattern(stripe, bg) {
  const c = document.createElement("canvas");
  c.width = c.height = 8;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 8, 8);
  g.strokeStyle = stripe;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-2, 10);
  g.lineTo(10, -2);
  g.moveTo(-2, 2);
  g.lineTo(2, -2);
  g.moveTo(6, 10);
  g.lineTo(10, 6);
  g.stroke();
  return c;
}

export function varietyChartConfig(model) {
  const { rows, overall, axisTitle } = model; // rows: {label, mattr, short, n_words, n_types, hapax}
  const series = token("--series");
  const pattern = window.Chart && document.createElement("canvas").getContext("2d").createPattern(hatchPattern(series, token("--surface")), "repeat");
  const many = rows.length > 24;
  return {
    type: "bar",
    data: {
      labels: rows.map((r) => String(r.index + 1)),
      datasets: [
        {
          type: "bar",
          data: rows.map((r) => r.mattr),
          backgroundColor: rows.map((r) => (r.short ? pattern : series)),
          borderColor: series,
          borderWidth: 1,
          barPercentage: 0.8,
          categoryPercentage: 0.9,
          order: 2,
        },
        // With one part the whole-text line has nothing to span, so it is left out (the summary says the value).
        ...(rows.length > 1 && overall !== null ? [{
          type: "line",
          data: rows.map(() => overall),
          borderColor: token("--ink-muted"),
          borderDash: [6, 4],
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 0,
          order: 1,
        }] : []),
      ],
    },
    options: {
      ...baseOptions(),
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          filter: (item) => item.datasetIndex === 0,
          callbacks: {
            title: (items) => rows[items[0].dataIndex].label,
            label: (item) => {
              const r = rows[item.dataIndex];
              if (r.mattr === null) return ["No words in this part"];
              const lines = [
                `Vocabulary variety ${r.mattr.toFixed(2)} (0 to 1)`,
                `${int(r.n_words)} words, ${int(r.n_types)} different words`,
                `Words used once: ${Math.round(r.hapax * 100)}%`,
              ];
              if (r.short) lines.push(`Short part (${int(r.n_words)} words): measured differently, so don't compare it directly.`);
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: axisTitle },
          grid: { display: false },
          ticks: many ? { autoSkip: true, maxRotation: 0 } : { autoSkip: false, maxRotation: 0 },
        },
        y: {
          min: 0,
          max: 1,
          title: { display: true, text: ["Vocabulary variety", "(0 repeats a lot, 1 never)"], font: { size: 12 } },
          ticks: { stepSize: 0.25, callback: (v) => String(Number(Number(v).toFixed(2))) },
        },
      },
    },
  };
}

// ---- most-used words -----------------------------------------------------

const barValueLabels = {
  id: "barValueLabels",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    ctx.save();
    ctx.fillStyle = token("--ink");
    ctx.font = `12px ${window.Chart.defaults.font.family}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    meta.data.forEach((bar, i) => ctx.fillText(String(chart.data.datasets[0].data[i]), bar.x + 6, bar.y));
    ctx.restore();
  },
};

export function topWordsChartConfig(words) {
  return {
    type: "bar",
    data: {
      labels: words.map((w) => w.word),
      datasets: [{ data: words.map((w) => w.count), backgroundColor: token("--series"), borderColor: token("--series"), borderWidth: 1 }],
    },
    options: {
      ...baseOptions(),
      indexAxis: "y",
      layout: { padding: { right: 28 } },
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            title: () => "",
            label: (item) => `"${words[item.dataIndex].word}": used ${words[item.dataIndex].count} ${words[item.dataIndex].count === 1 ? "time" : "times"}`,
          },
        },
      },
      scales: {
        x: { min: 0, title: { display: true, text: "Times used" }, ticks: { precision: 0 }, grid: { color: token("--grid") } },
        y: { grid: { display: false }, ticks: { font: { size: 13 }, autoSkip: false } },
      },
    },
    plugins: [barValueLabels],
  };
}
