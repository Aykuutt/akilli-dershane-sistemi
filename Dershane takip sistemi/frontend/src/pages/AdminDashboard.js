import { UserService } from '../services/UserService.js';
import { AppointmentService } from '../services/AppointmentService.js';
import { AnalysisService } from '../services/AnalysisService.js';
import { Toast } from '../components/Toast.js';
import { PrefsService } from '../services/PrefsService.js';
import { navigate } from '../app.js';
import { DemoDataService } from '../services/DemoDataService.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let activeSubTab = 'overview'; // overview | calendar | requests | students | weekly
let studentSearchQuery = '';
let selectedStudentId = null; // Öğrenci Drawer kontrolü için
let selectedTeacherId = null; // Öğretmen Drawer kontrolü için
let requestBranchFilter = 'Tümü';
let selectedWeekStart = null; // null ise cari hafta
let weeklyBranch = 'Tümü';
let weeklyTeacher = 'Tümü';
let weeklyShowAvailable = true;

// Yerel YYYY-MM-DD (toISOString UTC'ye çevirdiği için Türkiye saatinde bir gün geri kayıyordu)
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const AdminDashboard = {
    render: (startTab = null) => {
        if (startTab) activeSubTab = startTab;
        const students = UserService.count('student');
        const teachers = UserService.count('teacher');
        const stats = AppointmentService.getStats();

        // Haftalık Takvim Tam Ekran Modu
        if (activeSubTab === 'weekly') {
            return `
            <div class="admin-layout weekly-full-layout">
                <style>
                    .weekly-full-layout { padding: 1rem !important; max-width: none !important; width: 100% !important; }
                    .page-content { max-width: none !important; padding: 1rem !important; }
                </style>
                <div class="admin-header">
                    <h1>Haftalık Planlama ve Takip</h1>
                    <p style="color: var(--label-2);">Tüm öğretmenlerin etüt programı — filtrele, tıklayıp yönet, yazdır</p>
                </div>
                ${AdminDashboard.renderWeeklyGrid()}
            </div>`;
        }

        return `
            <div class="admin-layout">
                <style>
                    .admin-layout { color: var(--label); }
                    .admin-header { margin-bottom: 1.5rem; }
                    .admin-header h1 { font-size: 1.9rem; font-weight: 700; letter-spacing: -0.025em; color: var(--label); margin-bottom: 0.25rem; }
                    .admin-tabs { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 3px; margin-bottom: 1.75rem; background: var(--fill); border-radius: 12px; }
                    .admin-tab { padding: 0.5rem 1.1rem; background: transparent; border: none; border-radius: 9px; color: var(--label-2); cursor: pointer; transition: background .2s, color .2s, box-shadow .2s; font-weight: 500; font-size: 0.88rem; user-select: none; }
                    .admin-tab:hover { color: var(--label); }
                    .admin-tab.active { background: var(--segment); color: var(--label); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.12), 0 0 0 .5px rgba(0,0,0,.04); }
                    
                    .admin-card { background: var(--surface); border-radius: 18px; padding: 1.5rem; border: 1px solid var(--separator-soft); box-shadow: var(--shadow-sm); margin-bottom: 1.25rem; }
                    .admin-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
                    .stat-item { background: var(--surface); padding: 1.25rem 1.4rem; border-radius: 18px; border: 1px solid var(--separator-soft); box-shadow: var(--shadow-sm); }
                    .stat-val { font-size: 2rem; font-weight: 700; letter-spacing: -0.02em; color: var(--label); font-variant-numeric: tabular-nums; }
                    .stat-lab { font-size: 0.82rem; color: var(--label-2); font-weight: 500; margin-top: 2px; }

                    .admin-table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
                    .admin-table th { text-align: left; padding: 10px 12px; background: transparent; color: var(--label-2); font-size: 0.78rem; font-weight: 600; border-bottom: 1px solid var(--separator); }
                    .admin-table td { padding: 12px; border-bottom: 1px solid var(--separator-soft); color: var(--label); font-size: 0.9rem; }
                    .admin-table tbody tr:hover { background: var(--fill); }

                    .btn-admin { padding: 7px 16px; border-radius: 999px; font-weight: 600; cursor: pointer; border: none; transition: filter .2s, transform .1s; font-size: 0.85rem; } .btn-admin:hover { filter: brightness(1.08); } .btn-admin:active { transform: scale(.97); }
                    .btn-approve { background: var(--green); color: white; }
                    .btn-reject { background: var(--red); color: white; margin-left: 8px; }
                    .btn-add-slot { background: var(--accent); color: #fff; width: 100%; margin-top: 1rem; }
                    .btn-delete { background: color-mix(in srgb, var(--red) 12%, transparent); color: var(--red); border: none; padding: 5px 12px; }

                    .form-admin { display: grid; gap: 1rem; }
                    .form-admin label { font-size: 0.85rem; color: var(--label-2); display: block; margin-bottom: 4px; }
                    .input-admin { background: var(--fill); border: 1px solid transparent; color: var(--label); padding: 10px 12px; border-radius: 10px; width: 100%; font-size: .9rem; } .input-admin:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent); }
                    
                    .badge-pending { background: color-mix(in srgb, var(--orange) 14%, transparent); color: var(--orange); padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
                </style>

                <div class="admin-header">
                    <h1>Sistem Yönetimi</h1>
                    <p style="color: var(--label-2);">Akademik Takvim ve Randevu Kontrol Merkezi</p>
                </div>

                <div class="admin-tabs">
                    <div class="admin-tab ${activeSubTab === 'overview' ? 'active' : ''}" data-subtab="overview">📊 Genel Bakış</div>
                    <div class="admin-tab ${activeSubTab === 'students' ? 'active' : ''}" data-subtab="students">👨‍🎓 Öğrenciler</div>
                    <div class="admin-tab ${activeSubTab === 'calendar' ? 'active' : ''}" data-subtab="calendar">📅 Takvim Yönetimi</div>
                    <div class="admin-tab ${activeSubTab === 'requests' ? 'active' : ''}" data-subtab="requests">📥 Talepler (${stats.pending})</div>
                    <div class="admin-tab ${activeSubTab === 'settings' ? 'active' : ''}" data-subtab="settings">⚙️ Ayarlar</div>
                </div>

                <div id="subtab-content">
                    ${AdminDashboard.renderSubTab(activeSubTab, stats)}
                </div>
            </div>
        `;
    },

    renderWeeklyGrid: () => {
        const now = new Date();
        const thisMonday = AppointmentService.getStartOfWeek(now);
        const start = selectedWeekStart ? new Date(selectedWeekStart) : thisMonday;
        const isPastWeek = start < thisMonday;
        const isThisWeek = start.getTime() === thisMonday.getTime();
        const todayStr = ymd(now);

        // Yerel tarih (toISOString UTC'ye çevirip günü kaydırıyordu)
        const weekDates = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            return {
                full: ymd(d),
                dayName: d.toLocaleDateString('tr-TR', { weekday: 'long' }),
                label: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
            };
        });
        const dateSet = new Set(weekDates.map(w => w.full));
        const weekAll = AppointmentService.getAll().filter(a => dateSet.has(a.date));

        // Filtre seçenekleri
        const teacherMap = new Map();
        UserService.getByRole('teacher').forEach(t => {
            teacherMap.set(t.email, t.name || [t.ad, t.soyad].filter(Boolean).join(' ') || t.email);
        });
        weekAll.forEach(a => { if (!teacherMap.has(a.teacherId)) teacherMap.set(a.teacherId, a.teacherName || a.teacherId); });
        const branches = [...new Set(weekAll.map(a => a.teacherBranch || 'Genel'))].sort((a, b) => a.localeCompare(b, 'tr'));
        if (weeklyBranch !== 'Tümü' && !branches.includes(weeklyBranch)) branches.push(weeklyBranch);

        const scoped = weekAll.filter(a =>
            (weeklyBranch === 'Tümü' || (a.teacherBranch || 'Genel') === weeklyBranch) &&
            (weeklyTeacher === 'Tümü' || a.teacherId === weeklyTeacher));
        const visible = scoped.filter(a => weeklyShowAvailable || a.status !== 'available');

        // Özet
        const count = s => scoped.filter(a => a.status === s).length;
        const approved = count('approved'), pending = count('pending'), available = count('available');
        const fill = scoped.length ? Math.round(((approved + pending) / scoped.length) * 100) : 0;
        const perDay = weekDates.map(w => scoped.filter(a => a.date === w.full && (a.status === 'approved' || a.status === 'pending')).length);
        const busiestIdx = perDay.indexOf(Math.max(...perDay));
        const busiest = perDay[busiestIdx] > 0 ? weekDates[busiestIdx].dayName : '—';

        // Saat satırları: 09–20 + bu haftadaki mesai dışı etütler; 09:30 gibi saatler kendi saat satırına düşer
        const bucket = t => `${String(t || '00:00').slice(0, 2)}:00`;
        const hourSet = new Set(Array.from({ length: 12 }, (_, i) => `${String(9 + i).padStart(2, '0')}:00`));
        visible.forEach(a => hourSet.add(bucket(a.time)));
        const hours = [...hourSet].sort();

        const cells = new Map();
        visible.forEach(a => {
            const key = `${a.date}|${bucket(a.time)}`;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(a);
        });
        cells.forEach(list => list.sort((x, y) => x.time.localeCompare(y.time)));

        const statusMeta = {
            approved: { cls: 'wk-approved', label: 'Onaylı' },
            pending: { cls: 'wk-pending', label: 'Onay bekliyor' },
            available: { cls: 'wk-available', label: 'Müsait' },
            rejected: { cls: 'wk-rejected', label: 'Reddedildi' }
        };
        const chip = a => {
            const m = statusMeta[a.status] || statusMeta.available;
            const who = a.studentName ? esc(a.studentName) : m.label;
            const time = a.time && !a.time.endsWith(':00') ? `<small>${esc(a.time)}</small>` : '';
            return `<button type="button" class="wk-chip ${m.cls}" data-slot="${esc(a.id)}"
                        title="${esc(a.teacherName || '')} · ${esc(a.teacherBranch || 'Genel')} · ${esc(a.time)} · ${m.label}">
                        <span class="wk-chip-top"><b>${who}</b>${time}</span>
                        <span class="wk-chip-sub">${esc(a.teacherBranch || 'Genel')} · ${esc(a.teacherName || '')}</span>
                    </button>`;
        };

        const rangeLabel = `${weekDates[0].label} – ${weekDates[6].label} ${new Date(`${weekDates[6].full}T12:00`).getFullYear()}`;
        const weekNote = isThisWeek ? 'Bu hafta' : isPastWeek ? 'Geçmiş hafta · yeni slot açılamaz' : 'İleri tarih';
        const opt = (val, label, cur) => `<option value="${esc(val)}" ${val === cur ? 'selected' : ''}>${esc(label)}</option>`;

        return `
            <div class="wk-toolbar no-print">
                <div class="wk-nav">
                    <button id="prev-week" class="btn-week" aria-label="Önceki hafta">&lsaquo;</button>
                    <div class="wk-range"><strong>${rangeLabel}</strong><small>${weekNote}</small></div>
                    <button id="next-week" class="btn-week" aria-label="Sonraki hafta">&rsaquo;</button>
                    ${isThisWeek ? '' : '<button id="week-today" class="wk-btn">Bugün</button>'}
                </div>
                <div class="wk-filters">
                    <select id="wk-branch" class="wk-select" aria-label="Branş filtresi">
                        ${opt('Tümü', 'Tüm branşlar', weeklyBranch)}
                        ${branches.map(b => opt(b, b, weeklyBranch)).join('')}
                    </select>
                    <select id="wk-teacher" class="wk-select" aria-label="Öğretmen filtresi">
                        ${opt('Tümü', 'Tüm öğretmenler', weeklyTeacher)}
                        ${[...teacherMap].sort((a, b) => a[1].localeCompare(b[1], 'tr')).map(([email, name]) => opt(email, name, weeklyTeacher)).join('')}
                    </select>
                    <label class="wk-check"><input type="checkbox" id="wk-show-available" ${weeklyShowAvailable ? 'checked' : ''}> Müsait slotlar</label>
                </div>
                <div class="wk-actions">
                    ${isPastWeek ? '' : '<button id="wk-copy-next" class="wk-btn" title="Bu haftadaki slotları (filtreye göre) bir sonraki haftaya müsait olarak açar">⧉ Sonraki haftaya kopyala</button>'}
                    <button id="print-weekly" class="wk-btn wk-btn-primary">🖨️ Yazdır / PDF</button>
                </div>
            </div>

            <div class="wk-kpis no-print">
                <div class="wk-kpi"><span>${scoped.length}</span><label>Toplam slot</label></div>
                <div class="wk-kpi" style="--tone:var(--green)"><span>${approved}</span><label>Onaylı etüt</label></div>
                <div class="wk-kpi" style="--tone:var(--orange)"><span>${pending}</span><label>Onay bekleyen</label></div>
                <div class="wk-kpi" style="--tone:var(--accent)"><span>${available}</span><label>Boş slot</label></div>
                <div class="wk-kpi"><span>%${fill}</span><label>Doluluk</label><div class="wk-meter"><i style="width:${fill}%"></i></div></div>
                <div class="wk-kpi"><span class="wk-kpi-text">${esc(busiest)}</span><label>En yoğun gün</label></div>
            </div>

            <div class="wk-legend no-print">
                <span><i class="wk-dot" style="--tone:var(--green)"></i>Onaylı</span>
                <span><i class="wk-dot" style="--tone:var(--orange)"></i>Onay bekliyor</span>
                <span><i class="wk-dot" style="--tone:var(--accent)"></i>Müsait</span>
                <span><i class="wk-dot" style="--tone:var(--red)"></i>Reddedildi</span>
                <span class="wk-hint">${isPastWeek ? 'Etüde tıkla: ayrıntı' : 'Etüde tıkla: onayla / reddet / iptal · Boş hücreye tıkla: slot aç'}</span>
            </div>

            <div class="weekly-grid-container" id="printable-area">
                <div class="print-only-header" style="display:none; text-align:center; padding: 20px 0;">
                    <h1 style="color:black !important; margin:0; font-family: sans-serif;">${esc(PrefsService.getSystem().dershaneAdi)} · Haftalık Etüt Programı</h1>
                    <h3 style="color:black !important; margin:5px 0; font-family: sans-serif;">${rangeLabel}${weeklyBranch !== 'Tümü' ? ` · ${esc(weeklyBranch)}` : ''}${weeklyTeacher !== 'Tümü' ? ` · ${esc(teacherMap.get(weeklyTeacher) || '')}` : ''}</h3>
                </div>

                <table class="weekly-grid">
                    <thead>
                        <tr>
                            <th style="width:64px;">Saat</th>
                            ${weekDates.map(wd => `<th class="${wd.full === todayStr ? 'col-today' : ''}">${wd.dayName}<br><small class="date-label">${wd.label}</small>${wd.full === todayStr ? '<span class="wk-today-tag">Bugün</span>' : ''}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${hours.map(h => `
                            <tr>
                                <td class="hour-cell">${h}</td>
                                ${weekDates.map(wd => {
                                    const list = cells.get(`${wd.full}|${h}`) || [];
                                    const locked = isPastWeek || new Date(`${wd.full}T${h}`) < now;
                                    return `<td class="grid-cell ${wd.full === todayStr ? 'col-today' : ''} ${locked ? 'cell-readonly' : ''}" data-date="${wd.full}" data-time="${h}">
                                        <div class="cell-inner">${list.map(chip).join('')}${locked ? '' : '<span class="wk-add" aria-hidden="true">＋</span>'}</div>
                                    </td>`;
                                }).join('')}
                            </tr>`).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td class="hour-cell">Etüt</td>
                            ${perDay.map((n, i) => `<td class="wk-foot ${weekDates[i].full === todayStr ? 'col-today' : ''}">${n ? `<b>${n}</b> etüt` : '—'}</td>`).join('')}
                        </tr>
                    </tfoot>
                </table>
            </div>
            <style>
                .wk-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 1rem; }
                .wk-nav, .wk-filters, .wk-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                .wk-range { display: flex; flex-direction: column; align-items: center; min-width: 170px; line-height: 1.2; }
                .wk-range strong { font-size: 1rem; color: var(--label); }
                .wk-range small { font-size: .72rem; color: var(--label-2); }
                .btn-week { background: var(--fill); border: none; color: var(--label); width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 1.2rem; line-height: 1; }
                .btn-week:hover { background: var(--fill-strong, var(--separator)); }
                .wk-btn { background: var(--fill); color: var(--label); border: none; border-radius: 999px; padding: 7px 14px; font: inherit; font-size: .83rem; font-weight: 600; cursor: pointer; transition: filter .2s, transform .1s; }
                .wk-btn:hover { filter: brightness(.96); } .wk-btn:active { transform: scale(.97); }
                .wk-btn-primary { background: var(--accent); color: #fff; }
                .wk-select { background: var(--fill); color: var(--label); border: 1px solid transparent; border-radius: 10px; padding: 7px 10px; font: inherit; font-size: .83rem; max-width: 200px; }
                .wk-select:focus { outline: none; border-color: var(--accent); }
                .wk-check { display: inline-flex; align-items: center; gap: 6px; font-size: .83rem; color: var(--label-2); cursor: pointer; }
                .wk-check input { accent-color: var(--accent); }

                .wk-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-bottom: 1rem; }
                .wk-kpi { --tone: var(--label); background: var(--surface); border: 1px solid var(--separator-soft); border-radius: 14px; padding: 10px 14px; box-shadow: var(--shadow-sm); }
                .wk-kpi span { display: block; font-size: 1.45rem; font-weight: 700; color: var(--tone); font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
                .wk-kpi .wk-kpi-text { font-size: 1.05rem; text-transform: capitalize; padding: 5px 0 3px; }
                .wk-kpi label { font-size: .74rem; color: var(--label-2); }
                .wk-meter { height: 4px; border-radius: 4px; background: var(--fill); margin-top: 6px; overflow: hidden; }
                .wk-meter i { display: block; height: 100%; background: var(--accent); border-radius: 4px; }

                .wk-legend { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; font-size: .78rem; color: var(--label-2); margin-bottom: .75rem; }
                .wk-legend span { display: inline-flex; align-items: center; gap: 6px; }
                .wk-dot { width: 10px; height: 10px; border-radius: 3px; background: var(--tone); display: inline-block; }
                .wk-hint { margin-left: auto; color: var(--label-3); }

                .weekly-grid-container { overflow-x: auto; background: var(--surface); border-radius: 16px; border: 1px solid var(--separator-soft); box-shadow: var(--shadow-sm); }
                .weekly-grid { width: 100%; border-collapse: collapse; min-width: 960px; table-layout: fixed; }
                .weekly-grid th, .weekly-grid td { border: 1px solid var(--separator-soft); text-align: center; word-wrap: break-word; overflow-wrap: break-word; }
                .weekly-grid th { padding: 10px 6px; background: var(--fill); color: var(--label); font-size: 0.82rem; font-weight: 600; text-transform: capitalize; position: sticky; top: 0; z-index: 1; }
                .weekly-grid th.col-today { color: var(--accent); }
                .wk-today-tag { display: inline-block; margin-left: 6px; font-size: .62rem; font-weight: 700; color: #fff; background: var(--accent); border-radius: 999px; padding: 1px 7px; vertical-align: middle; text-transform: none; }
                .date-label { color: var(--label-2); font-weight: 500; }
                .hour-cell { background: var(--fill); color: var(--label-2); font-weight: 600; font-size: 0.78rem; font-variant-numeric: tabular-nums; }
                .grid-cell { height: 76px; vertical-align: top; cursor: pointer; transition: background .15s; padding: 4px !important; }
                .grid-cell.col-today, .wk-foot.col-today { background: color-mix(in srgb, var(--accent) 5%, transparent); }
                .grid-cell:hover:not(.cell-readonly) { background: color-mix(in srgb, var(--accent) 9%, transparent); }
                .cell-readonly { cursor: default; background: color-mix(in srgb, var(--label) 2%, transparent); }
                .cell-inner { display: flex; flex-direction: column; gap: 4px; min-height: 100%; }
                .wk-add { margin: auto; color: var(--accent); font-size: 1.1rem; opacity: 0; transition: opacity .15s; }
                .grid-cell:hover .wk-add { opacity: .7; }
                .wk-foot { font-size: .75rem; color: var(--label-2); padding: 8px 4px; background: var(--fill); }
                .wk-foot b { color: var(--label); }

                .wk-chip { --tone: var(--accent); display: flex; flex-direction: column; gap: 1px; width: 100%; text-align: left; border: none; border-radius: 8px; padding: 5px 7px; font: inherit; font-size: .72rem; line-height: 1.25; color: var(--label); cursor: pointer; background: color-mix(in srgb, var(--tone) 13%, transparent); box-shadow: inset 3px 0 0 var(--tone); transition: transform .12s, filter .15s; }
                .wk-chip:hover { filter: brightness(1.04); transform: translateY(-1px); }
                .wk-chip:focus-visible { outline: 2px solid var(--tone); outline-offset: 1px; }
                .wk-chip-top { display: flex; justify-content: space-between; gap: 4px; }
                .wk-chip-top b { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                .wk-chip-top small { color: var(--label-2); font-variant-numeric: tabular-nums; }
                .wk-chip-sub { color: var(--label-2); font-size: .66rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                .wk-approved { --tone: var(--green); }
                .wk-pending { --tone: var(--orange); }
                .wk-available { --tone: var(--accent); background: color-mix(in srgb, var(--accent) 6%, transparent); }
                .wk-available b { color: var(--accent); font-weight: 600; }
                .wk-rejected { --tone: var(--red); opacity: .75; }
                .wk-rejected b { text-decoration: line-through; }

                @media (max-width: 860px) { .wk-hint { margin-left: 0; width: 100%; } .wk-range { min-width: 140px; } }

                /* PRINT STYLES */
                @media print {
                    @page { size: landscape; margin: 1cm; }
                    body { background: white !important; color: black !important; }
                    .sidebar, .topbar, .announce, .navbar, .no-print, .admin-header, .admin-tabs { display: none !important; }
                    .admin-layout, .page-content, .layout-main { padding: 0 !important; margin: 0 !important; background: white !important; border: none !important; box-shadow: none !important; width: 100% !important; max-width: none !important; }
                    .print-only-header { display: block !important; }
                    .weekly-grid-container { overflow: visible !important; width: 100% !important; border: none !important; box-shadow: none !important; }
                    .weekly-grid { min-width: 100% !important; border: 2px solid black !important; }
                    .weekly-grid th { position: static; background: #f0f0f0 !important; color: black !important; border: 1px solid black !important; font-weight: bold; }
                    .weekly-grid td { border: 1px solid black !important; color: black !important; background: white !important; height: auto !important; padding: 3px !important; }
                    .hour-cell { background: #f9f9f9 !important; color: black !important; font-weight: bold; }
                    .wk-today-tag, .wk-add { display: none !important; }
                    .wk-chip { background: white !important; color: black !important; box-shadow: none !important; border: 1px solid #555 !important; border-radius: 4px; opacity: 1 !important; }
                    .wk-chip-sub, .wk-chip-top small, .date-label { color: #333 !important; }
                    .wk-available, .wk-rejected { display: none !important; }
                }
            </style>
        `;
    },

    // Haftalık takvimde bir etüde tıklanınca açılan işlem paneli
    openSlotSheet: (id) => {
        const slot = AppointmentService.getAll().find(a => a.id === id);
        if (!slot) { Toast.show('Slot bulunamadı.', 'error'); return; }

        const statusText = { approved: 'Onaylı', pending: 'Onay bekliyor', available: 'Müsait', rejected: 'Reddedildi' };
        const tone = { approved: 'var(--green)', pending: 'var(--orange)', available: 'var(--accent)', rejected: 'var(--red)' }[slot.status] || 'var(--accent)';
        const isPast = new Date(`${slot.date}T${slot.time}`) < new Date();
        const actions = {
            pending: [['approve', '✓ Onayla', 'var(--green)'], ['reject', '✕ Reddet', 'var(--red)']],
            approved: [['cancel', 'Etüdü iptal et', 'var(--orange)']],
            rejected: [['reset', 'Yeniden müsait yap', 'var(--accent)']],
            available: isPast ? [] : [['delete', 'Slotu sil', 'var(--red)']]
        }[slot.status] || [];

        let usage = '';
        if (slot.studentId) {
            const limit = PrefsService.getSystem().haftalikEtutLimiti;
            const used = AppointmentService.countStudentWeek(slot.studentId, slot.date);
            usage = `<div class="wk-sheet-row"><span>Bu haftaki etüt hakkı</span><b>${used}${limit > 0 ? ` / ${limit}` : ''}</b></div>`;
        }
        const dateText = new Date(`${slot.date}T12:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

        // Boş ve geçmemiş slot: yönetici öğrenci atayabilir
        const canAssign = slot.status === 'available' && !isPast;
        const students = canAssign
            ? UserService.getByRole('student')
                .map(u => ({ id: u.email, name: u.name || `${u.ad || ''} ${u.soyad || ''}`.trim() || u.email }))
                .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
            : [];
        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        const assignBlock = !canAssign ? '' : students.length ? `
            <div class="wk-assign">
                <label for="wk-assign-student">Öğrenci ata</label>
                <select id="wk-assign-student" class="wk-select">
                    <option value="">Öğrenci seçin…</option>
                    ${students.map(s => {
                        const used = AppointmentService.countStudentWeek(s.id, slot.date);
                        const full = limit > 0 && used >= limit;
                        return `<option value="${esc(s.id)}" data-name="${esc(s.name)}">${esc(s.name)} · bu hafta ${used}${limit > 0 ? `/${limit}` : ''}${full ? ' (hakkı dolu)' : ''}</option>`;
                    }).join('')}
                </select>
            </div>` : `<div class="wk-sheet-row"><span>Öğrenci ata</span><b>Kayıtlı öğrenci yok</b></div>`;
        if (canAssign && students.length) actions.unshift(['assign', '👤 Öğrenciyi ata', 'var(--green)']);

        const el = document.createElement('div');
        el.className = 'wk-sheet-wrap';
        el.innerHTML = `
            <style>
                .wk-sheet-wrap { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .25s; }
                .wk-sheet-wrap.visible { opacity: 1; }
                .wk-sheet-scrim { position: absolute; inset: 0; background: var(--scrim); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
                .wk-sheet { position: relative; width: min(380px, 92vw); background: var(--glass-strong); backdrop-filter: blur(30px) saturate(180%); -webkit-backdrop-filter: blur(30px) saturate(180%); border: 1px solid var(--glass-stroke); border-radius: 22px; padding: 1.4rem; box-shadow: var(--shadow-lg); transform: scale(.95); transition: transform .35s cubic-bezier(.34,1.56,.64,1); }
                .wk-sheet-wrap.visible .wk-sheet { transform: scale(1); }
                .wk-sheet h3 { margin: 0 0 2px; font-size: 1.15rem; color: var(--label); }
                .wk-sheet-status { display: inline-block; font-size: .72rem; font-weight: 700; padding: 2px 10px; border-radius: 999px; color: ${tone}; background: color-mix(in srgb, ${tone} 15%, transparent); margin-bottom: 12px; }
                .wk-sheet-row { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--separator-soft); font-size: .86rem; color: var(--label-2); }
                .wk-sheet-row b { color: var(--label); text-align: right; }
                .wk-sheet-actions { display: grid; gap: 8px; margin-top: 1rem; }
                .wk-sheet-actions button { border: none; border-radius: 12px; padding: 11px; font: inherit; font-weight: 600; font-size: .9rem; cursor: pointer; color: #fff; }
                .wk-sheet-actions .wk-sheet-close { background: var(--fill); color: var(--label); }
                .wk-assign { display: grid; gap: 6px; margin-top: 12px; }
                .wk-assign label { font-size: .8rem; font-weight: 600; color: var(--label-2); }
                .wk-assign select { width: 100%; }
            </style>
            <div class="wk-sheet-scrim"></div>
            <div class="wk-sheet" role="dialog" aria-modal="true" aria-label="Etüt ayrıntısı">
                <h3>${esc(slot.studentName || 'Boş slot')}</h3>
                <span class="wk-sheet-status">${statusText[slot.status] || slot.status}</span>
                <div class="wk-sheet-row"><span>Tarih</span><b>${dateText} · ${esc(slot.time)}</b></div>
                <div class="wk-sheet-row"><span>Öğretmen</span><b>${esc(slot.teacherName || '-')}</b></div>
                <div class="wk-sheet-row"><span>Branş</span><b>${esc(slot.teacherBranch || 'Genel')}</b></div>
                ${slot.requestTimestamp ? `<div class="wk-sheet-row"><span>Talep zamanı</span><b>${new Date(slot.requestTimestamp).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b></div>` : ''}
                ${usage}
                ${slot.attendance ? `<div class="wk-sheet-row"><span>Yoklama</span><b>${slot.attendance === 'present' ? '✅ Katıldı' : '⛔ Gelmedi'}</b></div>` : ''}
                ${slot.teacherNote ? `<div class="wk-sheet-row"><span>Öğretmen notu</span><b>${esc(slot.teacherNote)}</b></div>` : ''}
                ${slot.assignedBy === 'admin' ? `<div class="wk-sheet-row"><span>Kaynak</span><b>Yönetici atadı</b></div>` : ''}
                ${assignBlock}
                <div class="wk-sheet-actions">
                    ${actions.map(([key, label, color]) => `<button data-act="${key}" style="background:${color}">${label}</button>`).join('')}
                    <button class="wk-sheet-close" data-act="close">Kapat</button>
                </div>
            </div>`;
        document.body.appendChild(el);
        requestAnimationFrame(() => el.classList.add('visible'));

        const close = () => {
            document.removeEventListener('keydown', onKey);
            el.classList.remove('visible');
            setTimeout(() => el.remove(), 250);
        };
        const onKey = (e) => { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', onKey);
        el.querySelector('.wk-sheet-scrim').addEventListener('click', close);

        const run = {
            approve: () => AppointmentService.processRequest(id, 'approve'),
            reject: () => AppointmentService.processRequest(id, 'reject'),
            cancel: () => AppointmentService.cancelAppointment(id),
            reset: () => AppointmentService.resetSlot(id),
            delete: () => AppointmentService.deleteSlot(id),
            assign: () => {
                const sel = el.querySelector('#wk-assign-student');
                const opt = sel?.selectedOptions[0];
                return AppointmentService.assignStudent(id, sel?.value, opt?.dataset.name || '');
            }
        };
        el.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => {
            const act = btn.dataset.act;
            if (act === 'close') return close();
            if (act === 'cancel' && !confirm('Onaylı etüt iptal edilip slot boşa çıkarılsın mı?')) return;
            const res = run[act]();
            Toast.show(res.message, res.success ? (act === 'reject' || act === 'delete' ? 'info' : 'success') : 'error');
            if (res.success) { close(); AdminDashboard.refresh(); }
        }));
        el.querySelector('[data-act]')?.focus();
    },

    // Görünen haftanın slotlarını (filtreye göre) bir sonraki haftaya müsait olarak kopyalar
    copyWeekToNext: () => {
        const start = selectedWeekStart ? new Date(selectedWeekStart) : AppointmentService.getStartOfWeek(new Date());
        const dates = new Set(Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return ymd(d); }));
        const source = AppointmentService.getAll().filter(a => dates.has(a.date) &&
            (weeklyBranch === 'Tümü' || (a.teacherBranch || 'Genel') === weeklyBranch) &&
            (weeklyTeacher === 'Tümü' || a.teacherId === weeklyTeacher));
        if (!source.length) { Toast.show('Bu haftada kopyalanacak slot yok.', 'info'); return; }
        if (!confirm(`${source.length} slot bir sonraki haftaya "müsait" olarak kopyalansın mı? (Öğrenci bilgileri kopyalanmaz.)`)) return;

        let added = 0, skipped = 0;
        source.forEach(a => {
            const d = new Date(`${a.date}T12:00`);
            d.setDate(d.getDate() + 7);
            const res = AppointmentService.addSlot(a.teacherId, a.teacherName, ymd(d), a.time, a.teacherBranch || 'Genel');
            res.success ? added++ : skipped++;
        });
        Toast.show(`${added} slot kopyalandı${skipped ? `, ${skipped} tanesi zaten vardı` : ''}.`, added ? 'success' : 'info');
        const next = new Date(start); next.setDate(start.getDate() + 7);
        selectedWeekStart = next.toISOString();
        AdminDashboard.refresh();
    },

    renderSubTab: (tab, stats) => {
        switch (tab) {
            case 'overview': {
                const studentCount = UserService.count('ogrenci') || UserService.count('student');
                const teacherCount = UserService.count('ogretmen') || UserService.count('teacher');
                const users = UserService.getAll();
                const all = AppointmentService.getAll();

                // Bu haftanın slotları
                const ws = AppointmentService.getStartOfWeek(new Date());
                const we = new Date(ws); we.setDate(ws.getDate() + 7);
                const week = all.filter(a => { const d = new Date(`${a.date}T${a.time}`); return d >= ws && d < we; });
                const wBooked = week.filter(a => a.status === 'approved').length;
                const wPending = week.filter(a => a.status === 'pending').length;
                const wFree = week.filter(a => a.status === 'available').length;
                const fill = week.length ? Math.round((wBooked / week.length) * 100) : 0;

                // Branş bazında talep (onaylı + bekleyen, tüm zamanlar)
                const demand = {};
                all.filter(a => a.status === 'approved' || a.status === 'pending')
                    .forEach(a => { const b = a.teacherBranch || 'Genel'; demand[b] = (demand[b] || 0) + 1; });
                const demandRows = Object.entries(demand).sort((a, b) => b[1] - a[1]);
                const maxDemand = Math.max(1, ...demandRows.map(r => r[1]));

                // Öğretmen doluluğu (bu hafta)
                const teacherRows = UserService.getByRole('teacher').map(t => {
                    const mine = week.filter(a => a.teacherId === t.email);
                    const booked = mine.filter(a => a.status === 'approved').length;
                    return {
                        name: t.name || `${t.ad || ''} ${t.soyad || ''}`.trim(),
                        branch: t.branch || t.brans || 'Genel',
                        total: mine.length, booked,
                        pct: mine.length ? Math.round((booked / mine.length) * 100) : 0
                    };
                }).sort((a, b) => b.pct - a.pct);

                const roleBadge = (r) => {
                    const k = { ogrenci: 'student', ogretmen: 'teacher' }[r] || r;
                    const label = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici' }[k] || r;
                    return `<span class="role-badge role-${k}">${label}</span>`;
                };

                return `
                    <div class="admin-stats">
                        <div class="stat-item"><div class="stat-val">${studentCount}</div><div class="stat-lab">Öğrenci</div></div>
                        <div class="stat-item"><div class="stat-val">${teacherCount}</div><div class="stat-lab">Öğretmen</div></div>
                        <div class="stat-item"><div class="stat-val">${stats.approved}</div><div class="stat-lab">Onaylı Etüt</div></div>
                        <div class="stat-item" style="cursor:pointer;" data-subtab-go="requests"><div class="stat-val" style="color:${stats.pending ? 'var(--orange)' : 'var(--label)'}">${stats.pending}</div><div class="stat-lab">Bekleyen Talep ›</div></div>
                    </div>

                    <div class="grid-2" style="margin-bottom:1.25rem;">
                        <div class="admin-card" style="margin:0;">
                            <h3 style="margin-bottom:1rem;">📈 Bu Hafta</h3>
                            <div class="list-row" style="border:none;padding-top:0;"><span class="muted">Etüt doluluğu</span><strong>%${fill}</strong></div>
                            <div class="progress" style="--tone:var(--green);margin-bottom:1rem;"><span style="width:${fill}%"></span></div>
                            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                                <span class="chip chip-green">${wBooked} onaylı</span>
                                <span class="chip chip-orange">${wPending} bekleyen</span>
                                <span class="chip chip-blue">${wFree} müsait</span>
                                <span class="chip">${week.length} toplam slot</span>
                            </div>
                        </div>
                        <div class="admin-card" style="margin:0;">
                            <h3 style="margin-bottom:1rem;">📚 Branşlara Göre Talep</h3>
                            ${demandRows.length ? demandRows.slice(0, 6).map(([b, n]) => `
                                <div class="hbar"><span>${esc(b)}</span><div class="progress"><span style="width:${Math.round(n / maxDemand * 100)}%"></span></div><b>${n}</b></div>
                            `).join('') : '<div class="empty-state">Henüz etüt talebi yok.</div>'}
                        </div>
                    </div>

                    <div class="admin-card">
                        <h3 style="margin-bottom:.25rem;">👩‍🏫 Öğretmen Doluluğu</h3>
                        <p class="muted" style="font-size:.85rem;">Bu haftaki açık slotların ne kadarı dolu</p>
                        <table class="admin-table">
                            <thead><tr><th>Öğretmen</th><th>Branş</th><th>Slot</th><th style="width:40%;">Doluluk</th></tr></thead>
                            <tbody>
                                ${teacherRows.length ? teacherRows.map(t => `
                                    <tr>
                                        <td>${esc(t.name)}</td>
                                        <td><span class="branch-badge" style="margin:0;">${esc(t.branch)}</span></td>
                                        <td>${t.booked}/${t.total}</td>
                                        <td><div style="display:flex;align-items:center;gap:10px;"><div class="progress" style="flex:1;--tone:var(--green)"><span style="width:${t.pct}%"></span></div><span style="width:38px;text-align:right;">%${t.pct}</span></div></td>
                                    </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;">Kayıtlı öğretmen yok.</td></tr>'}
                            </tbody>
                        </table>
                    </div>

                    <div class="admin-card">
                        <h3 style="margin-bottom:1rem;">Son Kayıtlı Kullanıcılar</h3>
                        <table class="admin-table">
                            <thead><tr><th>Ad Soyad</th><th>E-posta</th><th>Rol</th></tr></thead>
                            <tbody>
                                ${users.slice(-10).reverse().map(u => `
                                    <tr>
                                        <td>${esc(u.name || (u.ad ? u.ad + ' ' + u.soyad : '-'))}</td>
                                        <td>${esc(u.email)}</td>
                                        <td>${roleBadge(u.rol || u.role || '')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            }

            case 'calendar':
                const allTeachers = UserService.getByRole('teacher').map(t => ({ ...t, name: t.name || `${t.ad || ''} ${t.soyad || ''}`.trim(), branch: t.branch || t.brans || '' }));
                const allSlots = AppointmentService.getAll().sort((a, b) => new Date(a.date) - new Date(b.date));
                return `
                    <div class="split-2" style="display: grid; grid-template-columns: 300px 1fr; gap: 1.25rem;">
                        <div class="admin-card">
                            <h3 style="margin-bottom:1rem; color:var(--accent);">Slot Tanımla</h3>
                            <form id="add-slot-form" class="form-admin">
                                <div>
                                    <label>Öğretmen Seç</label>
                                    <select id="slot-teacher" class="input-admin" required>
                                        <option value="">Seçiniz...</option>
                                        ${allTeachers.map(t => `<option value="${t.email}" data-name="${t.name}" data-branch="${t.branch || ''}">${t.name} (${t.branch || 'Genel'})</option>`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label>Tarih</label>
                                    <input type="date" id="slot-date" class="input-admin" required>
                                </div>
                                <div>
                                    <label>Saat</label>
                                    <input type="time" id="slot-time" class="input-admin" required>
                                </div>
                                <button type="submit" class="btn-admin btn-add-slot">Slotu Sisteme Ekle</button>
                            </form>
                        </div>
                        <div class="admin-card">
                            <h3 style="margin-bottom:1rem;">Tanımlı Slotlar</h3>
                            <div style="max-height: 500px; overflow-y: auto;">
                                <table class="admin-table">
                                    <thead><tr><th>Tarih/Saat</th><th>Öğretmen</th><th>Durum</th><th>İşlem</th></tr></thead>
                                    <tbody>
                                        ${allSlots.length === 0 ? '<tr><td colspan="4" style="text-align:center;">Henüz slot tanımlanmamış.</td></tr>' :
                        allSlots.map(s => {
                            const statusLabel = s.status === 'available' ? 'MÜSAİT' :
                                s.status === 'pending' ? 'BEKLİYOR' :
                                    s.status === 'approved' ? 'ONAYLI' : 'REDDEDİLDİ';
                            const statusClass = s.status === 'available' ? 'pill-free' : 'pill-booked';
                            const resetBtn = s.status !== 'available' ? `<button class="btn-admin btn-reset" data-id="${s.id}" style="background:var(--label-3); margin-right:5px;">SIFIRLA</button>` : '';
                            const canAssign = s.status === 'available' && new Date(`${s.date}T${s.time}`) > new Date();
                            const assignBtn = canAssign ? `<button class="btn-admin btn-assign" data-id="${s.id}" style="background:var(--green); margin-right:5px;" title="Bu slota öğrenci ata">ATA</button>` : '';
                            const who = s.studentName ? `<div style="font-size:.75rem; color:var(--label-3);">${esc(s.studentName)}</div>` : '';

                            return `
                                            <tr>
                                                <td>${s.date} ${s.time}</td>
                                                <td>${s.teacherName}</td>
                                                <td><span class="status-pill ${statusClass}">${statusLabel}</span>${who}</td>
                                                <td>
                                                    ${assignBtn}
                                                    ${resetBtn}
                                                    <button class="btn-delete" data-id="${s.id}">SİL</button>
                                                </td>
                                            </tr>`;
                        }).join('')
                    }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                `;
            case 'requests':
                const allRequests = AppointmentService.getPendingRequests();
                const branchList = ['Tümü', ...new Set(AppointmentService.getAll().map(a => a.teacherBranch || 'Genel'))];
                const filteredRequests = allRequests.filter(r => requestBranchFilter === 'Tümü' || (r.teacherBranch || 'Genel') === requestBranchFilter);

                return `
                    <div class="admin-card">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:1.25rem;">
                            <h3 style="margin:0;">Onay Bekleyen Talepler</h3>
                            <div style="display:flex; gap:8px; align-items:center;">
                                <select id="request-branch-filter" class="input-admin" style="width:160px;" aria-label="Branş filtresi">
                                    ${branchList.map(b => `<option value="${b}" ${requestBranchFilter === b ? 'selected' : ''}>${b}</option>`).join('')}
                                </select>
                                ${filteredRequests.length > 1 ? `<button id="approve-all" class="btn-admin" style="background:var(--green);color:#fff;">Tümünü Onayla (${filteredRequests.length})</button>` : ''}
                            </div>
                        </div>
                        <table class="admin-table">
                            <thead><tr><th>Öğrenci</th><th>Branş</th><th>Öğretmen</th><th>Zaman</th><th>İşlem</th></tr></thead>
                            <tbody>
                                ${filteredRequests.length === 0 ? '<tr><td colspan="5" style="text-align:center;">Bekleyen talep yok. 🎉</td></tr>' :
                        filteredRequests.map(r => {
                            const limit = PrefsService.getSystem().haftalikEtutLimiti;
                            const used = AppointmentService.countStudentWeek(r.studentId, r.date);
                            return `
                                    <tr>
                                        <td><strong>${esc(r.studentName)}</strong><div style="margin-top:3px;"><span class="chip ${used > limit ? 'chip-red' : ''}" title="Bu hafta bekleyen + onaylı etüt / haftalık hak">Bu hafta ${used}/${limit}</span></div></td>
                                        <td><span class="branch-badge" style="margin:0;">${esc(r.teacherBranch || 'Genel')}</span></td>
                                        <td>${esc(r.teacherName)}</td>
                                        <td>${new Date(`${r.date}T${r.time}`).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${r.time}</td>
                                        <td style="white-space:nowrap;">
                                            <button class="btn-admin btn-approve" data-id="${r.id}">Onayla</button>
                                            <button class="btn-admin btn-reject" data-id="${r.id}">Reddet</button>
                                        </td>
                                    </tr>`;
                        }).join('')
                    }
                            </tbody>
                        </table>
                    </div>
                `;
            case 'settings':
                return AdminDashboard.renderSettings();
            case 'students':
                const allStudents = UserService.getByRole('student');
                const filteredStudents = allStudents.filter(s =>
                    s.name.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
                    (s.studentNo && s.studentNo.includes(studentSearchQuery))
                );

                return `
                    <div class="admin-card">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
                            <h3 style="margin:0;">Öğrenci Yönetim Listesi</h3>
                            <input type="text" id="student-search" class="input-admin" placeholder="İsim veya No ile ara..." 
                                   value="${studentSearchQuery}" style="width:250px;">
                        </div>
                        <table class="admin-table">
                            <thead><tr><th>Sınıf</th><th>Ad Soyad</th><th>Alan</th><th>İşlem</th></tr></thead>
                            <tbody>
                                ${filteredStudents.length === 0 ? '<tr><td colspan="4" style="text-align:center;">Öğrenci bulunamadı.</td></tr>' :
                        filteredStudents.map(s => {
                            const results = AnalysisService.getStudentResults(s.studentNo || s.email);
                            const alan = results.length > 0 ? (results[results.length - 1].alan === 'sayisal' ? 'Sayısal' : 'EA') : (s.bolum || '-');
                            return `
                                      <tr>
                                          <td>${s.sinif_seviyesi ? `${s.sinif_seviyesi}. sınıf` : (s.studentNo ? `<code>${s.studentNo}</code>` : '-')}</td>
                                          <td style="color:var(--label); font-weight:600;">${s.name}</td>
                                          <td><span class="badge-pending" style="background:color-mix(in srgb, var(--accent) 7%, transparent); color:var(--accent); border-color:color-mix(in srgb, var(--accent) 13%, transparent);">${alan}</span></td>
                                          <td>
                                              <button class="btn-admin btn-view-student" data-id="${s.studentNo || s.email}" style="background:var(--separator); color:var(--label);">DETAY</button>
                                          </td>
                                      </tr>`;
                        }).join('')
                    }
                            </tbody>
                        </table>
                    </div>

                    <!-- Detay Drawer (Side Panel) -->
                    ${selectedStudentId ? AdminDashboard.renderStudentDrawer(selectedStudentId) : ''}
                `;
        }
    },

    // ── Sistem › Ayarlar ───────────────────────────────────────────
    renderSettings: () => {
        const s = PrefsService.getSystem();
        const days = PrefsService.daysToYks();
        return `
            <form id="settings-form" class="admin-card">
                <h3 style="margin-bottom:.25rem;">Dershane Ayarları</h3>
                <p class="muted" style="font-size:.85rem;margin-bottom:1.25rem;">Bu ayarlar tüm öğrenci ve öğretmen ekranlarına yansır.</p>
                <div class="settings-grid">
                    <div>
                        <label for="set-ad">Dershane adı</label>
                        <input id="set-ad" class="input-admin" value="${esc(s.dershaneAdi)}" maxlength="60" required>
                    </div>
                    <div>
                        <label for="set-yks">YKS tarihi</label>
                        <input id="set-yks" type="date" class="input-admin" value="${esc(s.yksTarihi)}" required>
                        <div class="hint">Öğrenci profillerindeki geri sayım${days != null ? ` · şu an ${days} gün` : ''}. ÖSYM takvimi açıklanınca güncelleyin.</div>
                    </div>
                    <div>
                        <label for="set-sure">Etüt süresi (dakika)</label>
                        <input id="set-sure" type="number" min="10" max="180" step="5" class="input-admin" value="${s.etutSuresi}" required>
                    </div>
                    <div>
                        <label for="set-limit">Öğrenci başına haftalık etüt hakkı</label>
                        <input id="set-limit" type="number" min="0" max="20" class="input-admin" value="${s.haftalikEtutLimiti}" required>
                        <div class="hint">0 = sınırsız. Hak dolunca öğrenci o hafta için yeni talep gönderemez.</div>
                    </div>
                </div>
                <div style="margin-top:1rem;">
                    <label for="set-duyuru" style="display:block;font-size:.85rem;color:var(--label-2);font-weight:500;margin-bottom:.35rem;">Duyuru</label>
                    <textarea id="set-duyuru" class="note-textarea" maxlength="400" placeholder="Örn: Cumartesi deneme sınavı 10:00'da başlıyor. Boş bırakırsanız duyuru gösterilmez.">${esc(s.duyuru)}</textarea>
                    <div class="hint" style="font-size:.78rem;color:var(--label-3);margin-top:.3rem;">Tüm kullanıcıların ekranının üstünde gösterilir.</div>
                </div>
                <div style="display:flex;gap:8px;margin-top:1.25rem;">
                    <button type="submit" class="btn-admin" style="background:var(--accent);color:#fff;">Kaydet</button>
                </div>
            </form>

            <div class="admin-card">
                <h3 style="margin-bottom:.25rem;">Veri Dışa Aktarma</h3>
                <p class="muted" style="font-size:.85rem;margin-bottom:1rem;">Excel'de açılabilen CSV dosyaları (Türkçe karakter uyumlu).</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn-admin" data-export="etut" style="background:var(--fill);color:var(--label);">⬇ Etüt kayıtları</button>
                    <button type="button" class="btn-admin" data-export="users" style="background:var(--fill);color:var(--label);">⬇ Kullanıcı listesi</button>
                </div>
            </div>

            <div class="admin-card">
                <h3 style="margin-bottom:.25rem;">🧪 Demo Verisi</h3>
                <p class="muted" style="font-size:.85rem;margin-bottom:1rem;">
                    Sistemi tanıtmak için 6 öğretmen ve 7 öğrenciye; geçen/bu/gelecek hafta etütleri, talepler, yoklama ve öğretmen notları,
                    deneme sonuçları, ders programları ve çalışma planı oluşturur. Gerçek kayıtlara dokunmaz; temizle yalnızca demo kayıtlarını siler.
                    <br>Hesaplar backend'de <code>node create_demo_users.js</code> ile açılır (öğretmen şifresi <code>ogretmen123</code>, öğrenci <code>ogrenci123</code>).
                </p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <button type="button" class="btn-admin" id="demo-seed" style="background:var(--accent);color:#fff;">${DemoDataService.isLoaded() ? '↻ Demo verisini yenile' : '＋ Demo verisi yükle'}</button>
                    ${DemoDataService.isLoaded() ? '<button type="button" class="btn-admin" id="demo-clear" style="background:color-mix(in srgb, var(--red) 12%, transparent);color:var(--red);">Demo verisini temizle</button><span class="chip chip-green">Yüklü</span>' : ''}
                </div>
            </div>`;
    },

    exportCsv: (kind) => {
        const statusTr = { available: 'Müsait', pending: 'Bekliyor', approved: 'Onaylı', rejected: 'Reddedildi' };
        const rows = kind === 'users'
            ? [['Ad Soyad', 'E-posta', 'Rol'], ...UserService.getAll().map(u => [u.name || `${u.ad || ''} ${u.soyad || ''}`.trim(), u.email, u.rol || u.role || ''])]
            : [['Tarih', 'Saat', 'Öğretmen', 'Branş', 'Öğrenci', 'Durum'],
               ...AppointmentService.getAll()
                   .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
                   .map(a => [a.date, a.time, a.teacherName, a.teacherBranch || 'Genel', a.studentName || '', statusTr[a.status] || a.status])];
        // Excel'in Türkçe ayarı için ; ayırıcı + UTF-8 BOM
        const csv = '﻿' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: `${kind === 'users' ? 'kullanicilar' : 'etutler'}-${new Date().toISOString().slice(0, 10)}.csv` });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    renderTeacherScheduleDrawer: (teacherEmail) => {
        const allUsers = UserService.getAll();
        const teacher = allUsers.find(u => u.email === teacherEmail);
        if (!teacher) return '';

        const teacherName = teacher.name || `${teacher.ad || ''} ${teacher.soyad || ''}`.trim();
        const branch = teacher.branch || teacher.brans || 'Genel';
        const allAppts = AppointmentService.getAll();
        const teacherSlots = allAppts
            .filter(a => a.teacherId === teacherEmail)
            .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

        // Haftalık gruplama
        const now = new Date();
        const weekStart = AppointmentService.getStartOfWeek(now);
        const weekDays = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(weekStart.getDate() + i);
            weekDays.push(ymd(d));
        }
        const dayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        const thisWeekSlots = teacherSlots.filter(s => weekDays.includes(s.date));
        const futureSlots = teacherSlots.filter(s => new Date(`${s.date}T${s.time}`) >= now && !weekDays.includes(s.date));
        const pastSlots = teacherSlots.filter(s => new Date(`${s.date}T${s.time}`) < now).reverse();

        const statusColor = { available: 'var(--accent)', pending: 'var(--orange)', approved: 'var(--green)', rejected: 'var(--red)' };
        const statusLabel = { available: 'MÜSAİT', pending: 'BEKLİYOR', approved: 'ONAYLI', rejected: 'REDDEDİLDİ' };

        const renderSlot = (s) => `
            <div style="display:flex; align-items:center; gap:12px; padding:12px; background:var(--fill); border-radius:8px; border-left:3px solid ${statusColor[s.status] || 'var(--label-3)'}; margin-bottom:8px;">
                <div style="flex:1;">
                    <div style="font-weight:700; color:var(--label); font-size:0.9rem;">${s.date} · ${s.time}</div>
                    ${s.studentName ? `<div style="font-size:0.8rem; color:var(--label-2); margin-top:2px;">👤 ${s.studentName}</div>` : '<div style="font-size:0.8rem; color:var(--label-3);">Öğrenci atanmamış</div>'}
                </div>
                <span style="font-size:0.7rem; font-weight:700; padding:3px 8px; border-radius:4px; background:color-mix(in srgb, ${statusColor[s.status]} 13%, transparent); color:${statusColor[s.status]}; border:none; border-radius:999px;">${statusLabel[s.status] || s.status}</span>
            </div>
        `;

        return `
        <div class="drawer-overlay" id="teacher-drawer-close-overlay"></div>
        <div class="admin-drawer" style="width:520px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; border-bottom:1px solid var(--separator); padding-bottom:1rem;">
                <div>
                    <h2 style="color:var(--accent); margin:0; font-size:1.2rem;">${teacherName}</h2>
                    <div style="color:var(--label-3); font-size:0.85rem; margin-top:4px;">📚 ${branch} · ${teacher.email}</div>
                </div>
                <button id="close-teacher-drawer" style="background:none; border:none; color:var(--label-2); cursor:pointer; font-size:1.5rem;">&times;</button>
            </div>

            <!-- Bu Haftaki Program -->
            <div style="margin-bottom:1.5rem;">
                <h4 style="color:var(--accent); margin:0 0 1rem; font-size:0.9rem; text-transform:uppercase; letter-spacing:0.05em;">📅 Bu Haftaki Program</h4>
                <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:8px; margin-bottom:1rem;">
                    ${weekDays.map((date, idx) => {
                        const daySlots = thisWeekSlots.filter(s => s.date === date);
                        return `
                            <div style="background:var(--fill); border-radius:8px; padding:10px; border:1px solid var(--surface);">
                                <div style="font-size:0.75rem; font-weight:700; color:var(--label-3); margin-bottom:6px; text-transform:uppercase;">${dayNames[idx]}</div>
                                ${daySlots.length === 0
                                    ? '<div style="font-size:0.8rem; color:var(--separator);">Ders yok</div>'
                                    : daySlots.map(s => `
                                        <div style="font-size:0.8rem; padding:4px 6px; border-radius:4px; margin-bottom:4px; background:color-mix(in srgb, ${statusColor[s.status]} 12%, transparent); color:${statusColor[s.status]}; font-weight:600;">
                                            ${s.time} ${s.studentName ? '- ' + s.studentName.split(' ')[0] : ''}
                                        </div>
                                    `).join('')
                                }
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- Gelecek Dersler -->
            ${futureSlots.length > 0 ? `
                <h4 style="color:var(--label); margin:0 0 0.75rem; font-size:0.9rem; text-transform:uppercase; letter-spacing:0.05em;">⏭️ Yaklaşan Dersler</h4>
                <div style="max-height:200px; overflow-y:auto;">${futureSlots.slice(0,5).map(renderSlot).join('')}</div>
            ` : ''}

            <!-- Geçmiş Dersler -->
            ${pastSlots.length > 0 ? `
                <h4 style="color:var(--label-3); margin:1rem 0 0.75rem; font-size:0.9rem; text-transform:uppercase; letter-spacing:0.05em;">⏳ Geçmiş Dersler</h4>
                <div style="max-height:160px; overflow-y:auto; opacity:0.65;">${pastSlots.slice(0,5).map(renderSlot).join('')}</div>
            ` : ''}

            ${teacherSlots.length === 0 ? '<div style="text-align:center; padding:2rem; color:var(--label-3);">Bu öğretmene henüz slot atanmamış.</div>' : ''}
        </div>
        <style>
            .drawer-overlay { position:fixed; top:0; left:0; right:0; bottom:0; background:var(--scrim); z-index:998; backdrop-filter:blur(4px); }
            .admin-drawer { position:fixed; top:0; right:0; width:520px; height:100vh; background:var(--bg); border-left:1px solid var(--separator); padding:2rem; z-index:999; overflow-y:auto; box-shadow: var(--shadow-lg); }
        </style>
        `;
    },

    renderStudentDrawer: (studentId) => {
        const student = UserService.getAll().find(u => (u.studentNo || u.email) === studentId);
        if (!student) return '';

        const appts = AppointmentService.getAll().filter(a => a.studentId === studentId);
        const future = appts.filter(a => new Date(`${a.date}T${a.time}`) >= new Date()).sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
        const past = appts.filter(a => new Date(`${a.date}T${a.time}`) < new Date()).sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`));

        return `
        <div class="drawer-overlay" id="drawer-close-overlay"></div>
        <div class="admin-drawer">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; border-bottom:1px solid var(--separator); padding-bottom:1rem;">
                <h2 style="color:var(--accent); margin:0;">${student.name}</h2>
                <button id="close-drawer" style="background:none; border:none; color:var(--label-2); cursor:pointer; font-size:1.5rem;">&times;</button>
            </div>
            
            <div class="admin-card" style="background:var(--fill);">
                <p style="margin-bottom:0.5rem; font-size:0.9rem;"><span style="color:var(--label-2);">Email:</span> ${student.email}</p>
                <p style="margin:0; font-size:0.9rem;"><span style="color:var(--label-2);">Öğrenci No:</span> ${student.studentNo || '-'}</p>
            </div>

            <h4 style="color:var(--label); margin: 1.5rem 0 1rem;">📅 Gelecek Randevular</h4>
            ${future.length === 0 ? '<p style="color:var(--label-3); font-size:0.85rem;">Planlanmış randevu yok.</p>' :
                future.map(a => `
                <div class="stat-item" style="margin-bottom:10px; border-left-color: ${a.status === 'pending' ? 'var(--orange)' : 'var(--green)'}; padding:12px;">
                    <div style="display:flex; justify-content:space-between;">
                        <div>
                            <div style="font-weight:600; font-size:0.9rem;">${a.teacherName}</div>
                            <div style="font-size:0.8rem; color:var(--label-2);">${a.date} · ${a.time}</div>
                        </div>
                        <div style="text-align:right;">
                            <div class="badge-pending" style="color:${a.status === 'pending' ? 'var(--orange)' : 'var(--green)'}; border-color:${a.status === 'pending' ? 'color-mix(in srgb, var(--orange) 27%, transparent)' : 'color-mix(in srgb, var(--green) 27%, transparent)'}; margin-bottom:5px;">
                                ${a.status.toUpperCase()}
                            </div>
                            ${a.status === 'pending' ? `
                                <div style="display:flex; gap:4px;">
                                    <button class="btn-admin btn-approve" data-id="${a.id}" style="padding:2px 6px; font-size:0.7rem;">ONAY</button>
                                    <button class="btn-admin btn-reject" data-id="${a.id}" style="padding:2px 6px; font-size:0.7rem;">RED</button>
                                </div>` : ''}
                        </div>
                    </div>
                </div>
              `).join('')
            }

            <h4 style="color:var(--label); margin: 1.5rem 0 1rem;">⏳ Geçmiş Randevular</h4>
            <div style="opacity:0.7;">
                ${past.slice(0, 5).map(a => `
                    <div class="stat-item" style="margin-bottom:8px; background:var(--surface); border-left-color: var(--label-3); padding:10px;">
                        <div style="font-weight:600; font-size:0.85rem;">${a.teacherName}</div>
                        <div style="font-size:0.75rem; color:var(--label-2);">${a.date} · ${a.time} - TAMAMLANDI</div>
                    </div>
                `).join('')}
                ${past.length === 0 ? '<p style="color:var(--label-3); font-size:0.85rem;">Geçmiş kaydı yok.</p>' : ''}
            </div>
        </div>
        <style>
            .drawer-overlay { position:fixed; top:0; left:0; right:0; bottom:0; background:var(--scrim); z-index:998; backdrop-filter:blur(4px); }
            .admin-drawer { position:fixed; top:0; right:0; width:450px; height:100vh; background:var(--bg); border-left:1px solid var(--separator); padding:2rem; z-index:999; overflow-y:auto; box-shadow: var(--shadow-lg); }
        </style>
        `;
    },

    attachEvents: () => {
        // Üst Sekme Geçişleri
        document.querySelectorAll('.admin-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                activeSubTab = btn.getAttribute('data-subtab');
                selectedStudentId = null;
                selectedTeacherId = null;
                AdminDashboard.refresh();
            });
        });

        // Genel bakıştaki kısayol kartları (ör. Bekleyen Talep)
        document.querySelectorAll('[data-subtab-go]').forEach(el => {
            el.addEventListener('click', () => {
                activeSubTab = el.getAttribute('data-subtab-go');
                AdminDashboard.refresh();
            });
        });

        // Ayarlar kaydet
        document.getElementById('settings-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            PrefsService.setSystem({
                dershaneAdi: document.getElementById('set-ad').value.trim() || PrefsService.SYSTEM_DEFAULTS.dershaneAdi,
                yksTarihi: document.getElementById('set-yks').value,
                etutSuresi: Math.max(10, parseInt(document.getElementById('set-sure').value, 10) || 40),
                haftalikEtutLimiti: Math.max(0, parseInt(document.getElementById('set-limit').value, 10) || 0),
                duyuru: document.getElementById('set-duyuru').value.trim()
            });
            Toast.show('Ayarlar kaydedildi.', 'success');
            // Duyuru bandı ve marka adı için tüm düzeni yeniden çiz
            document.querySelector('.layout')?.remove();
            navigate('/admin-dashboard');
            activeSubTab = 'settings';
            AdminDashboard.refresh();
        });

        // CSV dışa aktarma
        document.querySelectorAll('[data-export]').forEach(btn =>
            btn.addEventListener('click', () => AdminDashboard.exportCsv(btn.dataset.export)));

        // Demo verisi
        document.getElementById('demo-seed')?.addEventListener('click', async () => {
            const r = DemoDataService.seed();
            await UserService.fetchAndSync(); // demo hesapları kullanıcı listesine gelsin
            document.querySelector('.layout')?.remove(); // duyuru bandı için düzeni yeniden çiz
            navigate('/admin-dashboard');
            activeSubTab = 'settings';
            AdminDashboard.refresh();
            Toast.show(`Demo yüklendi: ${r.slots} etüt saati (${r.booked} dolu, ${r.pending} onay bekliyor), ${r.exams} deneme, ${r.lessons} ders.`, 'success');
        });
        document.getElementById('demo-clear')?.addEventListener('click', () => {
            if (!confirm('Demo kayıtları silinsin mi? Gerçek kayıtlar etkilenmez.')) return;
            DemoDataService.clearByUser();
            document.querySelector('.layout')?.remove();
            navigate('/admin-dashboard');
            activeSubTab = 'settings';
            AdminDashboard.refresh();
            Toast.show('Demo verisi temizlendi.', 'info');
        });

        // Toplu onay
        document.getElementById('approve-all')?.addEventListener('click', () => {
            const ids = AppointmentService.getPendingRequests()
                .filter(r => requestBranchFilter === 'Tümü' || (r.teacherBranch || 'Genel') === requestBranchFilter)
                .map(r => r.id);
            ids.forEach(id => AppointmentService.processRequest(id, 'approve'));
            Toast.show(`${ids.length} talep onaylandı.`, 'success');
            AdminDashboard.refresh();
        });

        // Öğretmen Kartı Tıklama
        document.querySelectorAll('.teacher-card').forEach(card => {
            card.addEventListener('click', () => {
                const email = card.getAttribute('data-teacher-email');
                selectedTeacherId = (selectedTeacherId === email) ? null : email;
                AdminDashboard.refresh();
            });
        });

        // Öğretmen Drawer Kapat
        document.getElementById('close-teacher-drawer')?.addEventListener('click', () => {
            selectedTeacherId = null;
            AdminDashboard.refresh();
        });
        document.getElementById('teacher-drawer-close-overlay')?.addEventListener('click', () => {
            selectedTeacherId = null;
            AdminDashboard.refresh();
        });

        // Arama ve Filtreler
        const searchInput = document.getElementById('student-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                studentSearchQuery = e.target.value;
                AdminDashboard.refresh();
                document.getElementById('student-search').focus();
            });
        }

        const branchFilter = document.getElementById('request-branch-filter');
        if (branchFilter) {
            branchFilter.addEventListener('change', (e) => {
                requestBranchFilter = e.target.value;
                AdminDashboard.refresh();
            });
        }

        // Öğrenci Detay Aç
        document.querySelectorAll('.btn-view-student').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedStudentId = btn.getAttribute('data-id');
                AdminDashboard.refresh();
            });
        });

        // Drawer Kapat
        document.getElementById('close-drawer')?.addEventListener('click', () => {
            selectedStudentId = null;
            AdminDashboard.refresh();
        });
        document.getElementById('drawer-close-overlay')?.addEventListener('click', () => {
            selectedStudentId = null;
            AdminDashboard.refresh();
        });

        // Slot Ekleme
        const slotForm = document.getElementById('add-slot-form');
        if (slotForm) {
            slotForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const teacherSelect = document.getElementById('slot-teacher');
                const teacherEmail = teacherSelect.value;
                const teacherName = teacherSelect.options[teacherSelect.selectedIndex].getAttribute('data-name');
                const teacherBranch = teacherSelect.options[teacherSelect.selectedIndex].getAttribute('data-branch');
                const date = document.getElementById('slot-date').value;
                const time = document.getElementById('slot-time').value;

                const res = AppointmentService.addSlot(teacherEmail, teacherName, date, time, teacherBranch);
                Toast.show(res.message, res.success ? 'success' : 'error');
                if (res.success) AdminDashboard.refresh();
            });
        }

        // Slot işlemleri (Silme, Sıfırla, Onay, Red)
        const bindAction = (selector, actionFn, toastType = 'success') => {
            document.querySelectorAll(selector).forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    const res = actionFn(id);
                    Toast.show(res.message, toastType);
                    if (res.success) AdminDashboard.refresh();
                });
            });
        };

        // ATA: öğrenci seçme penceresini aç
        document.querySelectorAll('.btn-assign').forEach(btn => {
            btn.addEventListener('click', () => AdminDashboard.openSlotSheet(btn.getAttribute('data-id')));
        });

        bindAction('.btn-delete', (id) => AppointmentService.deleteSlot(id), 'error');
        bindAction('.btn-reset', (id) => AppointmentService.resetSlot(id));
        bindAction('.btn-approve', (id) => AppointmentService.processRequest(id, 'approve'));
        bindAction('.btn-reject', (id) => AppointmentService.processRequest(id, 'reject'), 'info');

        // Yazdırma (PDF) İşlemi
        document.getElementById('print-weekly')?.addEventListener('click', () => {
            // Yazdırma öncesi DOM'un ve stillerin hazır olduğundan emin olmak için kısa bir gecikme
            setTimeout(() => {
                window.print();
            }, 300);
        });

        // Hafta Seçimi
        document.getElementById('prev-week')?.addEventListener('click', () => {
            const current = selectedWeekStart ? new Date(selectedWeekStart) : AppointmentService.getStartOfWeek(new Date());
            current.setDate(current.getDate() - 7);
            selectedWeekStart = current.toISOString();
            AdminDashboard.refresh();
        });
        document.getElementById('next-week')?.addEventListener('click', () => {
            const current = selectedWeekStart ? new Date(selectedWeekStart) : AppointmentService.getStartOfWeek(new Date());
            current.setDate(current.getDate() + 7);
            selectedWeekStart = current.toISOString();
            AdminDashboard.refresh();
        });

        // Haftalık takvim: bugüne dön, filtreler, kopyalama
        document.getElementById('week-today')?.addEventListener('click', () => { selectedWeekStart = null; AdminDashboard.refresh(); });
        document.getElementById('wk-branch')?.addEventListener('change', (e) => { weeklyBranch = e.target.value; AdminDashboard.refresh(); });
        document.getElementById('wk-teacher')?.addEventListener('change', (e) => { weeklyTeacher = e.target.value; AdminDashboard.refresh(); });
        document.getElementById('wk-show-available')?.addEventListener('change', (e) => { weeklyShowAvailable = e.target.checked; AdminDashboard.refresh(); });
        document.getElementById('wk-copy-next')?.addEventListener('click', () => AdminDashboard.copyWeekToNext());

        // Etüde tıkla → işlem paneli; boş hücreye tıkla → hızlı slot aç
        document.querySelectorAll('.weekly-grid .wk-chip').forEach(chip => {
            chip.addEventListener('click', (e) => { e.stopPropagation(); AdminDashboard.openSlotSheet(chip.dataset.slot); });
        });
        document.querySelectorAll('.weekly-grid .grid-cell:not(.cell-readonly)').forEach(cell => {
            cell.addEventListener('click', () => AdminDashboard.openQuickSlotModal(cell.dataset.date, cell.dataset.time));
        });

    },

    openQuickSlotModal: async (date, time) => {
        const teachers = UserService.getByRole('teacher');
        let teacherOptions = teachers.length > 0
            ? teachers.map(t => {
                const name = t.name || (t.ad ? `${t.ad} ${t.soyad}` : 'İsimsiz Öğretmen');
                const branch = t.branch || t.brans || 'Genel';
                return `<option value="${t.email}" data-name="${name}" data-branch="${branch}">${name} (${branch})</option>`;
            }).join('')
            : '<option value="">Öğretmen bulunamadı</option>';

        const modalId = `modal-${Date.now()}`;
        const html = `
            <div id="${modalId}" class="quick-modal-container">
                <style>
                    .quick-modal-container { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
                    .quick-modal-overlay { position: absolute; inset: 0; background: var(--scrim); backdrop-filter: blur(8px); }
                    .quick-modal-box { position: relative; z-index: 1; width: min(400px, 92vw); background: var(--glass-strong); backdrop-filter: blur(30px) saturate(180%); -webkit-backdrop-filter: blur(30px) saturate(180%); border: 1px solid var(--glass-stroke); border-radius: 24px; padding: 2rem; box-shadow: var(--shadow-lg); transform: scale(0.94); transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }
                    .quick-modal-container.visible { opacity: 1; }
                    .quick-modal-container.visible .quick-modal-box { transform: scale(1); }
                    
                    .modal-title { font-size: 1.2rem; font-weight: 700; color: var(--label); margin-bottom: 0.5rem; text-align: center; }
                    .modal-info { background: color-mix(in srgb, var(--accent) 10%, transparent); color: var(--accent); padding: 10px; border-radius: 12px; margin-bottom: 1.5rem; text-align: center; font-size: 0.85rem; font-weight: 600; border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent); }
                    .modal-label { display: block; color: var(--label-2); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
                    
                    .modal-actions { display: flex; gap: 12px; margin-top: 2rem; }
                    .modal-btn { flex: 1; padding: 12px; border-radius: 999px; font-weight: 600; border: none; cursor: pointer; transition: all 0.2s; font-size: 0.9rem; }
                    .btn-save { background: var(--accent); color: #fff; }
                    .btn-save:hover { filter: brightness(1.08); }
                    .btn-cancel { background: var(--fill); color: var(--label); }
                    .btn-cancel:hover { background: var(--separator); }
                </style>
                <div class="quick-modal-overlay" id="${modalId}-close"></div>
                <div class="quick-modal-box">
                    <h2 class="modal-title">Yeni Randevu Slotu Aç</h2>
                    <div class="modal-info">📅 ${date} &nbsp; | &nbsp; ⏰ ${time}</div>
                    
                    <div class="form-admin">
                        <div>
                            <label class="modal-label">Eğitmen Seçimi</label>
                            <select id="quick-teacher" class="input-admin">
                                <option value="">Bir öğretmen seçin...</option>
                                ${teacherOptions}
                            </select>
                        </div>
                    </div>

                    <div class="modal-actions">
                        <button id="${modalId}-cancel" class="modal-btn btn-cancel">İptal</button>
                        <button id="${modalId}-save" class="modal-btn btn-save">Slotu Aç</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', html);
        const container = document.getElementById(modalId);
        setTimeout(() => container.classList.add('visible'), 10);

        const closeModal = () => {
            container.classList.remove('visible');
            setTimeout(() => container.remove(), 300);
        };

        document.getElementById(`${modalId}-close`).onclick = closeModal;
        document.getElementById(`${modalId}-cancel`).onclick = closeModal;

        document.getElementById(`${modalId}-save`).onclick = () => {
            const sel = document.getElementById('quick-teacher');
            const email = sel.value;
            if (!email) {
                Toast.show('Lütfen bir öğretmen seçiniz.', 'error');
                return;
            }
            const name = sel.options[sel.selectedIndex].getAttribute('data-name');
            const branch = sel.options[sel.selectedIndex].getAttribute('data-branch');

            const res = AppointmentService.addSlot(email, name, date, time, branch);
            Toast.show(res.message, res.success ? 'success' : 'error');

            if (res.success) {
                closeModal();
                AdminDashboard.refresh();
            }
        };
    },

    refresh: () => {
        const appContent = document.getElementById('app-content') || document.querySelector('.page-content');
        if (appContent) {
            appContent.innerHTML = AdminDashboard.render();
            AdminDashboard.attachEvents();
        }
    }
};
