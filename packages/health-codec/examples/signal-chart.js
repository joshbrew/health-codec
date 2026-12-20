// Example-only view adapter. Acquisition/processing entry points never import charting.
// 0.2.0 publishes source files; its advertised dist/CSS paths are absent from the npm tarball.
import uPlot from 'uplot-webgpu/index.js';
import 'uplot-webgpu/scripts/uPlot.css';

export function createSignalChart(element) {
  let chart;
  let stopped = false;
  const observer = new ResizeObserver(() => {
    if (chart && !stopped) chart.setSize({ width: Math.max(220, element.clientWidth), height: 280 });
  });
  observer.observe(element);
  return {
    async render(raw, processed, sampleRateHz, timestampsMs) {
      if (stopped) return;
      if (!navigator.gpu) throw new Error('WebGPU is unavailable in this browser');
      if (timestampsMs && timestampsMs.length !== raw.length) throw new Error('Chart timestamp count does not match samples');
      const time = Float64Array.from({ length: raw.length }, (_, i) => timestampsMs ? (timestampsMs[i] - timestampsMs[0]) / 1000 : i / sampleRateHz);
      const data = [time, raw, processed];
      if (!chart) {
        element.replaceChildren();
        const created = chart = new uPlot({
          width: Math.max(220, element.clientWidth), height: 280,
          scales: { x: { time: false } },
          legend: { show: false },
          cursor: { drag: { x: true, y: false, setScale: true } },
          axes: [
            { stroke: '#81768f', grid: { stroke: '#eeeaf5' }, values: (_u, ticks) => ticks.map(v => `${v}s`), font: '11px system-ui' },
            { stroke: '#81768f', grid: { stroke: '#eeeaf5' }, size: 50, font: '11px system-ui' }
          ],
          series: [ {},
            { label: 'Raw', stroke: '#b6afcb', width: 1, points: { show: false } },
            { label: 'Processed', stroke: '#7950df', width: 1.5, points: { show: false } }
          ]
        }, data, element);
        try {
          await created.ctx.initPromise;
          if (stopped) return;
          if (created.ctx.failed) throw new Error('WebGPU chart initialization failed');
        } catch (error) { created.destroy(); if (chart === created) chart = undefined; throw error; }
      }
      if (!stopped) chart.setData(data);
    },
    destroy() { stopped = true; observer.disconnect(); chart?.destroy(); chart = undefined; }
  };
}
