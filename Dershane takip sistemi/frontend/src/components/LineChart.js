/**
 * LineChart — bağımlılıksız SVG çizgi grafik.
 *   LineChart.render([{ label: '12 Eki', value: 71.5 }, ...], { max: 120, height: 220 })
 * Renkler CSS'ten gelir (.ov-chart altında: .line, .area, .dot, .grid, .axis).
 * `inline: true` verilirse renkler SVG'ye yazılır (rapor penceresi gibi CSS'siz yerler için).
 */
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const LineChart = {
    render(points, { max = null, height = 220, width = 720, inline = false, color = '#2563EB', unit = '' } = {}) {
        if (!points.length) return '';
        const pad = { top: 14, right: 18, bottom: 28, left: 40 };
        const w = width - pad.left - pad.right;
        const h = height - pad.top - pad.bottom;
        const top = max ?? Math.max(10, Math.ceil(Math.max(...points.map(p => p.value)) / 10) * 10);
        const x = i => pad.left + (points.length === 1 ? w / 2 : (i * w) / (points.length - 1));
        const y = v => pad.top + h - (Math.max(0, Math.min(top, v)) / top) * h;

        const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(top * f));
        const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
        const area = `${path} L${x(points.length - 1).toFixed(1)},${pad.top + h} L${x(0).toFixed(1)},${pad.top + h} Z`;
        // Çok nokta varsa etiketleri seyrelt
        const every = Math.ceil(points.length / 8);

        const st = inline ? {
            grid: `stroke="#E3E7EE" stroke-dasharray="3 4"`,
            axis: `fill="#8A94A6" font-size="11"`,
            line: `fill="none" stroke="${color}" stroke-width="2.5"`,
            area: `fill="${color}" fill-opacity="0.1"`,
            dot: `fill="#fff" stroke="${color}" stroke-width="2"`
        } : { grid: '', axis: '', line: 'class="line"', area: 'class="area"', dot: 'class="dot"' };

        return `
        <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Çizgi grafik" xmlns="http://www.w3.org/2000/svg" font-family="inherit">
            <g class="grid">${ticks.map(t => `<line x1="${pad.left}" x2="${pad.left + w}" y1="${y(t)}" y2="${y(t)}" ${st.grid}/>`).join('')}</g>
            <g class="axis">
                ${ticks.map(t => `<text x="${pad.left - 8}" y="${y(t) + 4}" text-anchor="end" ${st.axis}>${t}</text>`).join('')}
                ${points.map((p, i) => i % every === 0 || i === points.length - 1
                    ? `<text x="${x(i)}" y="${height - 8}" text-anchor="middle" ${st.axis}>${esc(p.label)}</text>` : '').join('')}
            </g>
            <path d="${area}" ${st.area}/>
            <path d="${path}" ${st.line} stroke-linejoin="round" stroke-linecap="round"/>
            ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.value)}" r="4" ${st.dot}><title>${esc(p.label)}: ${p.value}${unit}</title></circle>`).join('')}
        </svg>`;
    }
};
