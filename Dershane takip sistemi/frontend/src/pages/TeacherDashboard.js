import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';
import { AnalysisService } from '../services/AnalysisService.js';
import { Toast } from '../components/Toast.js';
import { navigate } from '../app.js';

const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (a) => new Date(`${a.date}T${a.time || '00:00'}`);
const byDate = (a, b) => at(a) - at(b);
const relDay = (dateStr) => {
    const d = new Date(`${dateStr}T12:00`);
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const diff = Math.round((d - today) / 86400000);
    if (diff === 0) return 'Bugün';
    if (diff === 1) return 'Yarın';
    if (diff === -1) return 'Dün';
    const weekday = d.toLocaleDateString('tr-TR', { weekday: 'long' });
    if (diff > 1 && diff < 7) return weekday;
    return `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${weekday}`;
};

let view = 'upcoming';   // upcoming | past | all
let statusFilter = 'all'; // all | approved | pending | available | norollcall
let openNoteId = null;

const STATUS = {
    available: { label: 'Boş', cls: 'chip-blue' },
    pending: { label: 'Onay bekliyor', cls: 'chip-orange' },
    approved: { label: 'Onaylı', cls: 'chip-green' },
    rejected: { label: 'Reddedildi', cls: 'chip-red' }
};

export const TeacherDashboard = {
    render: () => {
        const user = AuthService.getCurrentUser() || {};
        const now = new Date();
        const todayStr = ymd(now);
        const mine = AppointmentService.getAll().filter(s => s.teacherId === user.email);
        const weekStart = AppointmentService.getStartOfWeek(now);
        const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 7);
        const week = mine.filter(s => at(s) >= weekStart && at(s) < weekEnd && s.status !== 'rejected');
        const weekBooked = week.filter(s => s.status === 'approved' || s.status === 'pending').length;
        const fill = week.length ? Math.round(weekBooked / week.length * 100) : 0;
        const today = mine.filter(s => s.date === todayStr && s.status !== 'rejected').sort(byDate);
        const pending = mine.filter(s => s.status === 'pending' && at(s) >= now).length;
        const pastApproved = mine.filter(s => s.status === 'approved' && at(s) < now);
        const marked = pastApproved.filter(s => s.attendance);
        const present = marked.filter(s => s.attendance === 'present').length;
        const attendRate = marked.length ? Math.round(present / marked.length * 100) : null;
        const needRollcall = pastApproved.filter(s => !s.attendance).length;
        const next = mine.filter(s => s.status === 'approved' && at(s) >= now).sort(byDate)[0];
        const hour = now.getHours();
        const greet = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
        const branch = user.branch || mine[0]?.teacherBranch || '';

        return `
        <div class="dashboard-container td">
            <div class="td-head">
                <div>
                    <h1>${greet}, ${esc(user.name || 'Hocam')} 👋</h1>
                    <p class="muted">${now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}${branch ? ` · <span class="chip chip-blue">${esc(branch)}</span>` : ''}</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="btn-ghost" data-go="/teacher-schedule">📅 Ders programım</button>
                    <button class="btn-ghost" data-go="/profile">👤 Profilim</button>
                </div>
            </div>

            ${needRollcall ? `<div class="td-banner">📋 Yoklaması alınmamış <strong>${needRollcall}</strong> geçmiş etüdün var. <button class="btn-ghost" id="td-show-rollcall">Göster</button></div>` : ''}

            <div class="td-kpis">
                <div class="card td-kpi"><span class="kpi-val">${today.filter(s => s.status === 'approved').length}</span><span class="kpi-lab">Bugünkü etüt</span></div>
                <div class="card td-kpi"><span class="kpi-val">%${fill}</span><span class="kpi-lab">Bu hafta doluluk (${weekBooked}/${week.length})</span><div class="progress" style="--tone:var(--green)"><span style="width:${fill}%"></span></div></div>
                <div class="card td-kpi"><span class="kpi-val" style="color:var(--orange)">${pending}</span><span class="kpi-lab">Yönetici onayı bekleyen</span></div>
                <div class="card td-kpi"><span class="kpi-val">${attendRate == null ? '—' : `%${attendRate}`}</span><span class="kpi-lab">Katılım oranı${marked.length ? ` (${present}/${marked.length})` : ''}</span></div>
            </div>

            <div class="split-2 td-split">
                <div class="card">
                    <div class="card-title">☀️ Bugün</div>
                    ${today.length ? today.map(s => TeacherDashboard.row(s, now)).join('') : `
                        <div class="td-empty">Bugün etüdün yok.${next ? `<br><span class="muted">Sıradaki: <strong>${relDay(next.date)} ${esc(next.time)}</strong> · ${esc(next.studentName)}</span>` : ''}</div>`}
                </div>
                ${TeacherDashboard.renderStudents(mine, now)}
            </div>

            <div class="card" id="td-all">
                <div class="td-list-head">
                    <div class="card-title" style="margin:0;">🗓️ Etütlerim</div>
                    <div class="td-controls">
                        <div class="td-seg" role="tablist">
                            ${[['upcoming', 'Yaklaşan'], ['past', 'Geçmiş'], ['all', 'Tümü']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-view="${k}">${l}</button>`).join('')}
                        </div>
                        <select id="td-status" class="filter-select" aria-label="Durum filtresi">
                            ${[['all', 'Tüm durumlar'], ['approved', 'Onaylı'], ['pending', 'Onay bekleyen'], ['available', 'Boş'], ['norollcall', 'Yoklama bekleyen']].map(([k, l]) => `<option value="${k}" ${statusFilter === k ? 'selected' : ''}>${l}</option>`).join('')}
                        </select>
                    </div>
                </div>
                ${TeacherDashboard.renderList(mine, now)}
            </div>
        </div>
        ${TeacherDashboard.styles()}`;
    },

    renderList: (mine, now) => {
        let list = mine.filter(s => s.status !== 'rejected');
        if (view === 'upcoming') list = list.filter(s => at(s) >= now);
        if (view === 'past') list = list.filter(s => at(s) < now);
        if (statusFilter === 'norollcall') list = list.filter(s => s.status === 'approved' && at(s) < now && !s.attendance);
        else if (statusFilter !== 'all') list = list.filter(s => s.status === statusFilter);
        list.sort(byDate);
        if (view === 'past') list.reverse();

        if (!list.length) return `<div class="td-empty">${mine.length ? 'Bu filtreye uyan etüt yok.' : 'Yönetici henüz adına etüt saati açmamış.'}</div>`;

        const groups = new Map();
        list.slice(0, 60).forEach(s => { if (!groups.has(s.date)) groups.set(s.date, []); groups.get(s.date).push(s); });
        return [...groups].map(([date, items]) => `
            <div class="td-day">
                <div class="td-day-head"><strong>${relDay(date)}</strong><span class="muted">${new Date(`${date}T12:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span></div>
                ${items.map(s => TeacherDashboard.row(s, now)).join('')}
            </div>`).join('') + (list.length > 60 ? `<p class="muted" style="text-align:center;font-size:.82rem;">İlk 60 etüt gösteriliyor.</p>` : '');
    },

    row: (s, now) => {
        const st = STATUS[s.status] || { label: s.status, cls: '' };
        const past = at(s) < now;
        const canRollcall = s.status === 'approved' && past;
        const canNote = s.status === 'approved';
        return `
        <div class="td-row">
            <div class="td-time">${esc(s.time)}</div>
            <div class="td-main">
                <div><strong>${s.studentId ? esc(s.studentName || s.studentId) : '<span class="muted">Boş saat</span>'}</strong> <span class="chip ${st.cls}">${st.label}</span></div>
                ${s.teacherNote && openNoteId !== s.id ? `<div class="td-note">📝 ${esc(s.teacherNote)}</div>` : ''}
                ${openNoteId === s.id ? `
                <div class="td-note-edit">
                    <textarea id="td-note-${esc(s.id)}" maxlength="500" rows="2" placeholder="İşlenen konu, verilen ödev… (öğrenci görür)">${esc(s.teacherNote || '')}</textarea>
                    <div style="display:flex;gap:6px;justify-content:flex-end;">
                        <button class="btn-ghost td-note-cancel">Vazgeç</button>
                        <button class="btn-small td-note-save" data-id="${esc(s.id)}">Kaydet</button>
                    </div>
                </div>` : ''}
            </div>
            <div class="td-actions">
                ${canRollcall ? `
                <div class="td-roll" role="group" aria-label="Yoklama">
                    <button class="${s.attendance === 'present' ? 'on-green' : ''}" data-roll="present" data-id="${esc(s.id)}" title="Katıldı">✓ Geldi</button>
                    <button class="${s.attendance === 'absent' ? 'on-red' : ''}" data-roll="absent" data-id="${esc(s.id)}" title="Gelmedi">✕ Gelmedi</button>
                </div>` : ''}
                ${canNote && openNoteId !== s.id ? `<button class="btn-ghost td-note-open" data-id="${esc(s.id)}">${s.teacherNote ? '✏️ Notu düzenle' : '📝 Not / ödev'}</button>` : ''}
            </div>
        </div>`;
    },

    // Etüde gelen öğrenciler + son deneme durumu
    renderStudents: (mine, now) => {
        const map = new Map();
        mine.filter(s => s.studentId && (s.status === 'approved' || s.status === 'pending')).forEach(s => {
            const e = map.get(s.studentId) || { id: s.studentId, name: s.studentName, total: 0, absent: 0, last: null, next: null };
            e.total++;
            if (s.attendance === 'absent') e.absent++;
            if (at(s) < now) { if (!e.last || at(s) > at(e.last)) e.last = s; }
            else if (!e.next || at(s) < at(e.next)) e.next = s;
            map.set(s.studentId, e);
        });
        const students = [...map.values()].sort((a, b) => b.total - a.total).slice(0, 8);

        return `
        <div class="card">
            <div class="card-title">👥 Öğrencilerim</div>
            ${students.length ? students.map(st => {
                const exams = AnalysisService.getStudentResults(st.id);
                const last = exams[exams.length - 1];
                const prev = exams[exams.length - 2];
                const diff = last && prev ? last.tytTotal - prev.tytTotal : null;
                return `
                <div class="list-row td-student">
                    <div style="min-width:0;">
                        <strong>${esc(st.name || st.id)}</strong>
                        <div class="muted" style="font-size:.8rem;">
                            ${st.total} etüt${st.absent ? ` · <span style="color:var(--red)">${st.absent} devamsız</span>` : ''}
                            ${st.next ? ` · sıradaki ${relDay(st.next.date)} ${esc(st.next.time)}` : st.last ? ` · son ${relDay(st.last.date)}` : ''}
                        </div>
                    </div>
                    <div style="text-align:right;white-space:nowrap;">
                        ${last ? `<strong>${last.tytTotal}</strong> <span class="muted" style="font-size:.75rem;">TYT net</span>
                            ${diff != null ? `<div style="font-size:.75rem;color:${diff >= 0 ? 'var(--green)' : 'var(--red)'}">${diff >= 0 ? '▲' : '▼'} ${Math.abs(diff).toFixed(2).replace(/\.?0+$/, '')} net</div>` : ''}`
                            : '<span class="muted" style="font-size:.78rem;">Deneme yok</span>'}
                    </div>
                </div>`;
            }).join('') : '<div class="td-empty">Henüz etüdüne gelen öğrenci yok.</div>'}
        </div>`;
    },

    attachEvents: () => {
        const refresh = () => {
            const el = document.querySelector('.page-content');
            if (!el) return;
            el.innerHTML = TeacherDashboard.render();
            TeacherDashboard.attachEvents();
        };

        document.querySelectorAll('.td [data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
        document.querySelectorAll('.td-seg [data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; refresh(); }));
        document.getElementById('td-status')?.addEventListener('change', e => { statusFilter = e.target.value; refresh(); });
        document.getElementById('td-show-rollcall')?.addEventListener('click', () => {
            view = 'past'; statusFilter = 'norollcall'; refresh();
            document.getElementById('td-all')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        document.querySelectorAll('[data-roll]').forEach(b => b.addEventListener('click', () => {
            const slot = AppointmentService.getAll().find(a => a.id === b.dataset.id);
            // Aynı düğmeye tekrar basmak yoklamayı temizler
            const value = slot?.attendance === b.dataset.roll ? null : b.dataset.roll;
            const res = AppointmentService.setAttendance(b.dataset.id, value);
            Toast.show(res.message, res.success ? 'success' : 'error');
            if (res.success) refresh();
        }));

        document.querySelectorAll('.td-note-open').forEach(b => b.addEventListener('click', () => {
            openNoteId = b.dataset.id; refresh();
            document.getElementById(`td-note-${openNoteId}`)?.focus();
        }));
        document.querySelectorAll('.td-note-cancel').forEach(b => b.addEventListener('click', () => { openNoteId = null; refresh(); }));
        document.querySelectorAll('.td-note-save').forEach(b => b.addEventListener('click', () => {
            const text = document.getElementById(`td-note-${b.dataset.id}`)?.value || '';
            const res = AppointmentService.setTeacherNote(b.dataset.id, text);
            Toast.show(res.message, res.success ? 'success' : 'error');
            if (res.success) { openNoteId = null; refresh(); }
        }));
    },

    styles: () => `
        <style>
            .td-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
            .td-head h1 { font-size: 1.8rem; letter-spacing: -.025em; margin: 0; }
            .td-head p { margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
            .td-banner { background: color-mix(in srgb, var(--orange) 12%, transparent); border-radius: 12px; padding: 10px 14px; margin-bottom: 1rem; font-size: .88rem; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
            .td-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 1.25rem; }
            .td-kpi { display: flex; flex-direction: column; gap: 4px; padding: 1rem 1.2rem; }
            .td-kpi .progress { height: 6px; margin-top: 4px; }
            .td-split { margin-bottom: 1.25rem; gap: 1.25rem; }
            .td-empty { padding: 1.2rem; background: var(--fill); border-radius: 12px; text-align: center; color: var(--label-2); font-size: .9rem; }
            .td-list-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 1rem; }
            .td-controls { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
            .td-seg { display: inline-flex; background: var(--fill); padding: 3px; border-radius: 10px; gap: 2px; }
            .td-seg button { border: none; background: transparent; color: var(--label-2); font: inherit; font-size: .83rem; font-weight: 500; padding: 6px 12px; border-radius: 8px; cursor: pointer; }
            .td-seg button.on { background: var(--segment); color: var(--label); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.12); }
            .td-day { margin-bottom: 1rem; }
            .td-day-head { display: flex; gap: 10px; align-items: baseline; text-transform: capitalize; padding-bottom: 6px; border-bottom: 1px solid var(--separator-soft); }
            .td-day-head .muted { font-size: .8rem; }
            .td-row { display: flex; gap: 12px; align-items: flex-start; padding: 10px 2px; border-bottom: 1px solid var(--separator-soft); }
            .td-row:last-child { border-bottom: none; }
            .td-time { font-weight: 700; font-variant-numeric: tabular-nums; color: var(--accent); min-width: 48px; padding-top: 2px; }
            .td-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
            .td-main .chip { font-size: .7rem; padding: 2px 8px; margin-left: 4px; }
            .td-note { background: color-mix(in srgb, var(--purple) 9%, transparent); border-radius: 10px; padding: 6px 10px; font-size: .84rem; }
            .td-note-edit { display: flex; flex-direction: column; gap: 6px; }
            .td-note-edit textarea { width: 100%; resize: vertical; background: var(--fill); border: 1px solid transparent; border-radius: 10px; padding: 8px 10px; color: var(--label); font: inherit; font-size: .88rem; }
            .td-note-edit textarea:focus { outline: none; border-color: var(--accent); }
            .td-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
            .td-roll { display: inline-flex; background: var(--fill); border-radius: 999px; padding: 2px; }
            .td-roll button { border: none; background: transparent; color: var(--label-2); font: inherit; font-size: .78rem; font-weight: 600; padding: 5px 10px; border-radius: 999px; cursor: pointer; white-space: nowrap; }
            .td-roll button.on-green { background: var(--green); color: #fff; }
            .td-roll button.on-red { background: var(--red); color: #fff; }
            .td-student strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            @media (max-width: 640px) { .td-row { flex-wrap: wrap; } .td-actions { width: 100%; flex-direction: row; justify-content: flex-end; } }
        </style>`
};
