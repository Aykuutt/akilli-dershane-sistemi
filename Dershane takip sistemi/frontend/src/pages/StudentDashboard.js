import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';
import { Toast } from '../components/Toast.js';
import { AnalysisService } from '../services/AnalysisService.js';
import { PrefsService } from '../services/PrefsService.js';
import { ReportService } from '../services/ReportService.js';
import { navigate } from '../app.js';

let activeTab = 'teachers';

const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (a) => new Date(`${a.date}T${a.time || '00:00'}`);
const byDate = (a, b) => at(a) - at(b);

// "Bugün", "Yarın" ya da "Salı, 8 Ara"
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

const DERSLER = ['Matematik', 'Geometri', 'Türkçe', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'Edebiyat', 'Din Kültürü', 'Deneme', 'Diğer'];

const currentStudent = () => {
    const user = AuthService.getCurrentUser() || { name: 'Öğrenci' };
    return { user, studentId: user.studentNo || user.email };
};

// ─── Onay Modalı ─────────────────────────────────────────────────
const ConfirmModal = {
    ask(title = 'Emin misiniz?', desc = '', okLabel = 'Onayla', danger = false) {
        return new Promise(resolve => {
            document.getElementById('confirm-modal-overlay')?.remove();
            const overlay = document.createElement('div');
            overlay.id = 'confirm-modal-overlay';
            overlay.className = 'cm-overlay';
            overlay.innerHTML = `
                <div class="cm-box" role="dialog" aria-modal="true">
                    <div class="cm-icon">${danger ? '⚠️' : '❓'}</div>
                    <h3 class="cm-title">${title}</h3>
                    ${desc ? `<p class="cm-desc">${desc}</p>` : ''}
                    <div class="cm-actions">
                        <button class="cm-btn cm-cancel">Vazgeç</button>
                        <button class="cm-btn cm-ok ${danger ? 'cm-danger' : 'cm-primary'}">${okLabel}</button>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            requestAnimationFrame(() => overlay.classList.add('cm-visible'));
            const close = (r) => {
                overlay.classList.remove('cm-visible');
                setTimeout(() => overlay.remove(), 250);
                resolve(r);
            };
            overlay.querySelector('.cm-ok').addEventListener('click', () => close(true));
            overlay.querySelector('.cm-cancel').addEventListener('click', () => close(false));
            overlay.addEventListener('click', e => { if (e.target === overlay) close(false); });
        });
    }
};

// Onaylı etüdü telefon/bilgisayar takvimine eklemek için .ics dosyası
const downloadIcs = (slot) => {
    const minutes = Number(PrefsService.getSystem().etutSuresi) || 40;
    const start = at(slot);
    const end = new Date(start.getTime() + minutes * 60000);
    const fmt = d => `${ymd(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
    const clean = s => String(s || '').replace(/[,;\\]/g, ' ').replace(/\r?\n/g, ' ');
    const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Akilli Dershane//Etut//TR', 'BEGIN:VEVENT',
        `UID:${clean(slot.id)}@akilli-dershane`,
        `DTSTAMP:${fmt(new Date())}`,
        `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
        `SUMMARY:Etüt: ${clean(slot.teacherBranch || 'Genel')} - ${clean(slot.teacherName)}`,
        `LOCATION:${clean(PrefsService.getSystem().dershaneAdi)}`,
        'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Etüt hatırlatma', 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `etut-${slot.date}-${slot.time.replace(':', '')}.ics` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ─── StudentDashboard ─────────────────────────────────────────────
export const StudentDashboard = {
    render: () => {
        const { user, studentId } = currentStudent();
        return `
        <div class="dashboard-container sd">
            ${StudentDashboard.renderHero(user, studentId)}
            <div class="tab-bar">
                <button class="tab-btn ${activeTab === 'teachers' ? 'tab-active' : ''}" data-tab="teachers">📚 Etüt Al</button>
                <button class="tab-btn ${activeTab === 'my-appointments' ? 'tab-active' : ''}" data-tab="my-appointments">📅 Randevularım</button>
                <button class="tab-btn ${activeTab === 'plan' ? 'tab-active' : ''}" data-tab="plan">📝 Çalışma Planım</button>
                <button class="tab-btn ${activeTab === 'performance' ? 'tab-active' : ''}" data-tab="performance">📊 Performansım</button>
            </div>
            <div id="tab-content" class="panel-card">
                ${StudentDashboard.renderTab(activeTab)}
            </div>
        </div>
        ${StudentDashboard.styles()}`;
    },

    renderTab: (tab) => {
        switch (tab) {
            case 'teachers': return StudentDashboard.renderTeachers();
            case 'my-appointments': return StudentDashboard.renderMyAppointments();
            case 'plan': return StudentDashboard.renderPlan();
            case 'performance': return StudentDashboard.renderPerformance();
            default: return '';
        }
    },

    // Tüm sayfayı yeniden çiz (özet kartları da güncellensin)
    rerender: () => {
        const el = document.querySelector('.page-content');
        if (!el) return;
        el.innerHTML = StudentDashboard.render();
        StudentDashboard.attachEvents();
    },

    // ── Günün özeti ───────────────────────────────────────────────
    renderHero: (user, studentId) => {
        const now = new Date();
        const sys = PrefsService.getSystem();
        const prefs = PrefsService.getUser(user.email);
        const mine = AppointmentService.getStudentRequests(studentId);
        const next = mine.filter(a => a.status === 'approved' && at(a) >= now).sort(byDate)[0];
        const pendingCount = mine.filter(a => a.status === 'pending' && at(a) >= now).length;
        const limit = sys.haftalikEtutLimiti;
        const used = AppointmentService.countStudentWeek(studentId, ymd(now));
        const usedPct = limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0;
        const todayPlan = (prefs.plan || []).filter(p => p.date === ymd(now));
        const todayDone = todayPlan.filter(p => p.done).length;
        const exams = AnalysisService.getStudentResults(studentId);
        const last = exams[exams.length - 1];
        const prev = exams[exams.length - 2];
        const goal = parseFloat(prefs.goal?.tytNet);
        const days = PrefsService.daysToYks();
        const hour = now.getHours();
        const greet = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
        const firstName = esc(String(user.name || '').split(' ')[0] || 'Öğrenci');
        const trend = last && prev ? (last.tytTotal - prev.tytTotal) : null;

        return `
        <div class="sd-hero">
            <div class="sd-hero-head">
                <div>
                    <h1>${greet}, ${firstName} 👋</h1>
                    <p class="muted">${now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}${days != null ? ` · <strong>YKS'ye ${days} gün</strong>` : ''}</p>
                </div>
                <button class="btn-ghost" data-go="/profile">👤 Profilim & hedeflerim</button>
            </div>
            <div class="sd-tiles">
                <button class="sd-tile" data-tab-go="my-appointments">
                    <span class="sd-tile-lab">Sıradaki etüdün</span>
                    <strong>${next ? `${relDay(next.date)} · ${esc(next.time)}` : 'Planlı etüt yok'}</strong>
                    <span class="muted">${next ? `${esc(next.teacherName)} · ${esc(next.teacherBranch || 'Genel')}` : pendingCount ? `${pendingCount} talebin onay bekliyor` : 'Hemen bir etüt al →'}</span>
                </button>
                <button class="sd-tile" data-tab-go="teachers">
                    <span class="sd-tile-lab">Haftalık etüt hakkı</span>
                    <strong>${used}${limit > 0 ? ` / ${limit}` : ''}</strong>
                    ${limit > 0 ? `<div class="progress" style="--tone:${usedPct >= 100 ? 'var(--orange)' : 'var(--accent)'}"><span style="width:${usedPct}%"></span></div>` : ''}
                    <span class="muted">${limit > 0 && used >= limit ? 'Bu haftalık hakkın doldu' : limit > 0 ? `${limit - used} hakkın kaldı` : 'Sınırsız'}</span>
                </button>
                <button class="sd-tile" data-tab-go="plan">
                    <span class="sd-tile-lab">Bugünkü planın</span>
                    <strong>${todayPlan.length ? `${todayDone} / ${todayPlan.length} görev` : 'Plan yok'}</strong>
                    ${todayPlan.length ? `<div class="progress" style="--tone:var(--green)"><span style="width:${Math.round(todayDone / todayPlan.length * 100)}%"></span></div>` : ''}
                    <span class="muted">${todayPlan.length ? (todayDone === todayPlan.length ? 'Hepsi tamam, harikasın! 🎉' : 'Devam et 💪') : 'Bugün için görev ekle →'}</span>
                </button>
                <button class="sd-tile" data-tab-go="performance">
                    <span class="sd-tile-lab">Son deneme (TYT)</span>
                    <strong>${last ? `${last.tytTotal} net` : 'Deneme yok'}${trend != null ? ` <small class="${trend >= 0 ? 'sd-up' : 'sd-down'}">${trend >= 0 ? '▲' : '▼'} ${Math.abs(trend).toFixed(2).replace(/\.?0+$/, '')}</small>` : ''}</strong>
                    ${last && goal > 0 ? `<div class="progress" style="--tone:var(--purple)"><span style="width:${Math.min(100, Math.round(last.tytTotal / goal * 100))}%"></span></div>` : ''}
                    <span class="muted">${last ? (goal > 0 ? `Hedef ${goal} net` : 'Profilinden hedef belirle') : 'İlk denemeni gir →'}</span>
                </button>
            </div>
        </div>`;
    },

    // ── Etüt Al sekmesi ───────────────────────────────────────────
    renderTeachers: () => {
        const { studentId } = currentStudent();
        const slots = AppointmentService.getAllAvailableSlots();
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const branchOf = s => s.teacherBranch || users.find(u => u.email === s.teacherId)?.branch || 'Genel';
        const branches = [...new Set(slots.map(branchOf))].sort((a, b) => a.localeCompare(b, 'tr'));
        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        const full = limit > 0 && AppointmentService.countStudentWeek(studentId, ymd(new Date())) >= limit;

        return `
            ${full ? `<div class="sd-banner">⚠️ Bu haftalık etüt hakkın (${limit}) doldu. Gelecek haftanın saatlerinden seçebilirsin.</div>` : ''}
            <div class="filter-bar">
                <input id="teacher-search" class="filter-input" type="text" placeholder="🔍  Öğretmen adına göre ara...">
                <select id="branch-filter" class="filter-select">
                    <option value="">📂 Tüm Branşlar</option>
                    ${branches.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}
                </select>
            </div>
            <div id="slots-list">
                ${StudentDashboard.renderSlotList(slots, users)}
            </div>`;
    },

    renderSlotList: (slots, users, nameQ = '', branchQ = '') => {
        const { studentId } = currentStudent();
        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        const branchOf = s => s.teacherBranch || users.find(u => u.email === s.teacherId)?.branch || 'Genel';
        const filtered = slots.filter(s => {
            if (!(s.teacherName || '').toLocaleLowerCase('tr').includes(nameQ.toLocaleLowerCase('tr'))) return false;
            return !branchQ || branchOf(s) === branchQ;
        }).sort(byDate);

        if (filtered.length === 0) return `
            <div class="empty-state" style="padding:2rem;border:2px dashed var(--separator);border-radius:12px;">
                ${nameQ || branchQ ? 'Aramanla eşleşen boş saat bulunamadı.' : 'Şu an alınabilecek boş etüt saati yok.'}<br>
                <small style="color:var(--label-2);">Yönetici yeni saat açtıkça burada görünecek.</small>
            </div>`;

        // Hafta bazında hak dolu mu? (aynı hafta için tekrar hesaplamamak adına önbellek)
        const weekFull = new Map();
        const isFull = (date) => {
            if (limit <= 0) return false;
            const key = ymd(AppointmentService.getStartOfWeek(new Date(`${date}T12:00`)));
            if (!weekFull.has(key)) weekFull.set(key, AppointmentService.countStudentWeek(studentId, date) >= limit);
            return weekFull.get(key);
        };

        const groups = new Map();
        filtered.forEach(s => { if (!groups.has(s.date)) groups.set(s.date, []); groups.get(s.date).push(s); });

        return [...groups].map(([date, list]) => `
            <div class="sd-day">
                <div class="sd-day-head"><strong>${relDay(date)}</strong><span class="muted">${new Date(`${date}T12:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · ${list.length} boş saat</span></div>
                ${list.map(s => {
                    const blocked = isFull(s.date);
                    return `<div class="slot-row">
                        <div>
                            <span class="slot-teacher">${esc(s.teacherName)}</span> <span class="branch-badge">${esc(branchOf(s))}</span><br>
                            <span class="slot-time">⏰ ${esc(s.time)}</span>
                        </div>
                        <button class="btn-book" data-appt-id="${esc(s.id)}" ${blocked ? 'disabled title="Bu hafta için etüt hakkın doldu"' : ''}
                                data-teacher="${esc(s.teacherName)}" data-date="${esc(s.date)}" data-time="${esc(s.time)}">
                            ${blocked ? 'Hak doldu' : 'Etüt Al'}
                        </button>
                    </div>`;
                }).join('')}
            </div>`).join('');
    },

    // ── Randevularım sekmesi ──────────────────────────────────────
    renderMyAppointments: () => {
        const { studentId } = currentStudent();
        const requests = AppointmentService.getStudentRequests(studentId).sort(byDate);

        if (requests.length === 0) return `<div class="empty-state" style="padding:2rem;">Henüz bir etüt talebin yok.<br><button class="btn-ghost" data-tab-go="teachers" style="margin-top:1rem;">Etüt al ›</button></div>`;

        const now = new Date();
        const active = requests.filter(b => at(b) >= now);
        const past = requests.filter(b => at(b) < now).reverse();
        const attended = past.filter(a => a.attendance === 'present').length;
        const missed = past.filter(a => a.attendance === 'absent').length;

        const statusMap = {
            pending: { label: '⏳ Onay bekliyor', cls: 'chip-orange' },
            approved: { label: '✅ Onaylandı', cls: 'chip-green' },
            rejected: { label: '❌ Reddedildi', cls: 'chip-red' }
        };
        const note = a => a.teacherNote ? `<div class="sd-note">📝 <strong>Öğretmen notu:</strong> ${esc(a.teacherNote)}</div>` : '';

        let html = `<h3 class="sd-h3">📅 Yaklaşan etüt ve taleplerim</h3>`;
        html += active.length ? active.map(a => {
            const st = statusMap[a.status] || { label: a.status, cls: '' };
            return `
            <div class="slot-row sd-appt">
                <div style="flex:1;min-width:0;">
                    <span class="slot-teacher">${esc(a.teacherName)}</span> <span class="branch-badge">${esc(a.teacherBranch || 'Genel')}</span><br>
                    <span class="slot-time">${relDay(a.date)} · ${esc(a.time)}</span>
                    ${note(a)}
                </div>
                <div class="sd-appt-actions">
                    <span class="chip ${st.cls}">${st.label}</span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                        ${a.status === 'approved' ? `<button class="btn-ghost btn-ics" data-appt-id="${esc(a.id)}" title="Telefon/bilgisayar takvimine ekle">📆 Takvime ekle</button>` : ''}
                        ${a.status !== 'rejected' ? `<button class="btn-cancel" data-appt-id="${esc(a.id)}" data-teacher="${esc(a.teacherName)}" data-date="${esc(a.date)}" data-time="${esc(a.time)}">${a.status === 'pending' ? 'Talebi geri çek' : 'İptal et'}</button>` : ''}
                    </div>
                </div>
            </div>`;
        }).join('') : `<div class="sd-muted-box">Yaklaşan etüdün yok.</div>`;

        if (past.length) {
            html += `<h3 class="sd-h3" style="margin-top:2rem;">🕘 Geçmiş etütlerim
                        ${attended || missed ? `<span class="chip chip-green" style="margin-left:8px;">${attended} katıldın</span>${missed ? ` <span class="chip chip-red">${missed} gelmedin</span>` : ''}` : ''}
                     </h3>` +
                past.map(a => {
                    const label = a.status !== 'approved' ? (a.status === 'rejected' ? 'Reddedildi' : 'Gerçekleşmedi')
                        : a.attendance === 'present' ? '✅ Katıldın' : a.attendance === 'absent' ? '⛔ Gelmedin' : 'Tamamlandı';
                    return `
                    <div class="slot-row sd-past">
                        <div style="flex:1;min-width:0;">
                            <span class="slot-teacher">${esc(a.teacherName)}</span> <span class="branch-badge">${esc(a.teacherBranch || 'Genel')}</span><br>
                            <span class="slot-time">${relDay(a.date)} · ${esc(a.time)}</span>
                            ${note(a)}
                        </div>
                        <span class="muted" style="font-weight:600;font-size:.85rem;white-space:nowrap;">${label}</span>
                    </div>`;
                }).join('');
        }
        return html;
    },

    // ── Çalışma Planım sekmesi ────────────────────────────────────
    renderPlan: () => {
        const { user } = currentStudent();
        const plan = PrefsService.getUser(user.email).plan || [];
        const start = AppointmentService.getStartOfWeek(new Date());
        const todayStr = ymd(new Date());
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(start); d.setDate(start.getDate() + i);
            return { full: ymd(d), name: d.toLocaleDateString('tr-TR', { weekday: 'long' }), label: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) };
        });
        const inWeek = new Set(days.map(d => d.full));
        const items = plan.filter(p => inWeek.has(p.date));
        const carry = plan.filter(p => !p.done && p.date < days[0].full);
        const done = items.filter(p => p.done).length;
        const target = items.reduce((s, p) => s + (Number(p.soru) || 0), 0);
        const solved = items.reduce((s, p) => s + (Number(p.cozulen) || 0), 0);
        const perDers = {};
        items.forEach(p => { perDers[p.ders] = (perDers[p.ders] || 0) + (Number(p.cozulen) || 0); });
        const maxDers = Math.max(1, ...Object.values(perDers));
        const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;

        const row = p => `
            <div class="sd-task ${p.done ? 'is-done' : ''}">
                <label class="sd-check"><input type="checkbox" class="plan-check" data-id="${esc(p.id)}" ${p.done ? 'checked' : ''}><span></span></label>
                <div class="sd-task-body">
                    <span class="chip chip-blue">${esc(p.ders)}</span>
                    <span class="sd-task-text">${esc(p.konu || '')}</span>
                </div>
                ${Number(p.soru) > 0 || Number(p.cozulen) > 0 ? `
                <label class="sd-solved" title="Çözdüğün soru sayısı">
                    <input type="number" min="0" max="2000" class="plan-solved" data-id="${esc(p.id)}" value="${Number(p.cozulen) || 0}">
                    <span>/ ${Number(p.soru) || 0} soru</span>
                </label>` : ''}
                <button class="sd-del plan-del" data-id="${esc(p.id)}" aria-label="Görevi sil">✕</button>
            </div>`;

        return `
        <div class="sd-plan">
            <div>
                <form id="plan-form" class="sd-plan-form">
                    <select id="plan-day" class="filter-select" aria-label="Gün">
                        ${days.map(d => `<option value="${d.full}" ${d.full === todayStr ? 'selected' : ''}>${d.name} · ${d.label}</option>`).join('')}
                    </select>
                    <select id="plan-ders" class="filter-select" aria-label="Ders">
                        ${DERSLER.map(d => `<option>${d}</option>`).join('')}
                    </select>
                    <input id="plan-konu" class="filter-input" maxlength="80" placeholder="Konu (örn. Türev, Paragraf)" required>
                    <input id="plan-soru" class="filter-input" type="number" min="0" max="2000" placeholder="Hedef soru" style="max-width:120px;">
                    <button class="btn-book" type="submit">+ Ekle</button>
                </form>
                ${carry.length ? `<div class="sd-banner sd-banner-info">Geçen haftalardan tamamlanmamış <strong>${carry.length}</strong> görevin var. <button class="btn-ghost" id="plan-carry">Bugüne taşı</button></div>` : ''}

                ${days.map(d => {
                    const list = items.filter(p => p.date === d.full);
                    if (!list.length && d.full !== todayStr) return '';
                    return `<div class="sd-day ${d.full === todayStr ? 'sd-day-today' : ''}">
                        <div class="sd-day-head"><strong>${d.full === todayStr ? 'Bugün' : d.name}</strong><span class="muted">${d.label}${list.length ? ` · ${list.filter(p => p.done).length}/${list.length}` : ''}</span></div>
                        ${list.length ? list.map(row).join('') : '<div class="sd-muted-box">Bugün için görev yok — yukarıdan ekle.</div>'}
                    </div>`;
                }).join('')}
            </div>

            <aside class="card sd-plan-sum">
                <div class="card-title">📈 Bu hafta</div>
                <div class="list-row" style="border:none;padding:0 0 .4rem;"><span class="muted">Tamamlanan görev</span><strong>${done} / ${items.length}</strong></div>
                <div class="progress" style="--tone:var(--green)"><span style="width:${pct(done, items.length)}%"></span></div>
                <div class="list-row" style="border:none;padding:1rem 0 .4rem;"><span class="muted">Çözülen soru</span><strong>${solved}${target ? ` / ${target}` : ''}</strong></div>
                <div class="progress" style="--tone:var(--accent)"><span style="width:${pct(solved, target)}%"></span></div>
                ${Object.keys(perDers).length ? `
                <div class="card-title" style="margin:1.4rem 0 .6rem;font-size:.92rem;">Derslere göre soru</div>
                ${Object.entries(perDers).sort((a, b) => b[1] - a[1]).map(([ders, n]) => `
                    <div class="sd-bar"><span>${esc(ders)}</span><div class="progress"><span style="width:${Math.round(n / maxDers * 100)}%"></span></div><b>${n}</b></div>`).join('')}` : ''}
                <p class="muted" style="font-size:.78rem;margin-top:1rem;">İpucu: Deneme analizinde zayıf çıkan derslere ağırlık ver; zorlandığın konu için "Etüt Al"dan öğretmenine saat ayır.</p>
            </aside>
        </div>`;
    },

    savePlan: (mutator) => {
        const { user } = currentStudent();
        const plan = [...(PrefsService.getUser(user.email).plan || [])];
        const next = mutator(plan);
        // 90 günden eski görevleri temizle
        const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 90);
        PrefsService.setUser(user.email, { plan: next.filter(p => p.date >= ymd(cutoff)) });
    },

    // ── Performansım sekmesi (YKS Formatı) ───────────────────────
    renderPerformance: (alan = null) => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001' };
        const studentId = user.studentNo || user.email;
        const allResults = AnalysisService.getStudentResults(studentId);
        const defaultAlan = alan || (allResults.length > 0 ? allResults[allResults.length - 1].alan : 'sayisal');
        const { tytInsights, aytInsights, lastExams } = AnalysisService.analyze(studentId);
        const META = AnalysisService.ALAN_META;
        const today = ymd(new Date());

        const levelMap = {
            critical: { cls: 'insight-critical', icon: '🔴', title: 'Kritik Uyarı' },
            warning: { cls: 'insight-warning', icon: '🟡', title: 'Dikkat' },
            good: { cls: 'insight-good', icon: '🟢', title: 'İyi Gidiyorsun' },
            info: { cls: 'insight-info', icon: 'ℹ️', title: 'Bilgi' }
        };

        const renderCards = (insights) => insights.map(ins => {
            const lm = levelMap[ins.level] || levelMap.info;
            const warn = (ins.level === 'critical' || ins.level === 'warning') ? '❗ ' : '';
            const btn = ins.action ? `
                <button class="btn-plan-etut" data-ders="${ins.action}">
                    📅 İlgili Hocadan Randevu Al
                </button>` : '';
            return `
            <div class="insight-card ${lm.cls}">
                <div class="insight-header">
                    <span class="insight-icon">${lm.icon}</span>
                    <strong>${warn}${ins.label ? `[${ins.label}] ` : ''}${lm.title}</strong>
                </div>
                <p class="insight-msg">${ins.message}</p>
                ${btn}
            </div>`;
        }).join('');

        const chart = lastExams.length < 2 ? '' : `
            <div class="perf-section">
                <h3 class="perf-title">📈 Son ${lastExams.length} Deneme — TYT Toplam</h3>
                <div class="perf-chart">
                    ${lastExams.map(exam => {
            const TYT_DERS = [
                { key: 'mat_tyt', color: 'var(--indigo)', max: 40 },
                { key: 'turkce', color: 'var(--green)', max: 40 },
                { key: 'fen_tyt', color: 'var(--orange)', max: 20 },
                { key: 'sosyal_tyt', color: 'var(--red)', max: 20 }
            ];
            const idx = allResults.indexOf(exam);
            return `<div class="bar-group">
                            <div class="bar-label">D${idx + 1}<br><small>${exam.date}</small></div>
                            <div class="bars">
                                ${TYT_DERS.map(d => {
                const v = exam.tyt?.[d.key] ?? 0;
                const pct = Math.min(100, (v / d.max) * 100);
                return `<div class="bar-wrap" title="${d.key}: ${v}">
                                        <div class="bar" style="height:${pct}%;background:${d.color};"></div>
                                    </div>`;
            }).join('')}
                            </div>
                            <div class="bar-total">${exam.tytTotal}</div>
                        </div>`;
        }).join('')}
                </div>
                <div class="chart-legend">
                    ${[['var(--indigo)', 'Mat TYT'], ['var(--green)', 'Türkçe'], ['var(--orange)', 'Fen (20)'], ['var(--red)', 'Sosyal (20)']].map(([c, l]) =>
            `<span class="legend-item"><span class="legend-dot" style="background:${c};"></span>${l}</span>`
        ).join('')}
                </div>
            </div>`;

        const histTable = allResults.length === 0 ? '' : `
            <div class="perf-section">
                <h3 class="perf-title">📋 Tüm Deneme Geçmişi</h3>
                <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead><tr>
                        <th>#</th><th>Tarih</th><th>Alan</th>
                        <th style="color:var(--indigo)">Mat(T)</th>
                        <th style="color:var(--green)">Türkçe</th>
                        <th style="color:var(--orange)">Fen(T)</th>
                        <th style="color:var(--red)">Sos(T)</th>
                        <th>TYT</th><th>AYT</th><th></th>
                    </tr></thead>
                    <tbody>
                        ${allResults.map((r, i) => `
                        <tr>
                            <td>D${i + 1}</td><td>${r.date}</td>
                            <td><span class="branch-badge">${META[r.alan]?.label || r.alan}</span></td>
                            <td>${r.tyt?.mat_tyt ?? '-'}</td><td>${r.tyt?.turkce ?? '-'}</td>
                            <td>${r.tyt?.fen_tyt ?? '-'}</td><td>${r.tyt?.sosyal_tyt ?? '-'}</td>
                            <td><strong>${r.tytTotal}</strong></td><td><strong>${r.aytTotal}</strong></td>
                            <td><button class="btn-del-exam" data-id="${r.id}" title="Sil"
                                style="background:none;border:none;cursor:pointer;color:var(--red);font-size:1rem;">🗑️</button></td>
                        </tr>`).join('')}
                    </tbody>
                </table>
                </div>
            </div>`;

        const aytSayisalHTML = `
            <div class="exam-group">
                <div class="exam-group-label">⚙️ AYT Sayısal</div>
                <div class="exam-fields">
                    <div class="exam-field">
                        <label style="color:var(--indigo);">AYT Matematik</label>
                        <input type="number" id="exam-mat-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                    <div class="exam-field">
                        <label style="color:var(--green);">AYT Fen Bil.</label>
                        <input type="number" id="exam-fen-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                </div>
            </div>`;

        const aytEAHTML = `
            <div class="exam-group">
                <div class="exam-group-label">📖 AYT Eşit Ağırlık</div>
                <div class="exam-fields">
                    <div class="exam-field">
                        <label style="color:var(--indigo);">AYT Matematik</label>
                        <input type="number" id="exam-mat-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                    <div class="exam-field">
                        <label style="color:var(--purple);">Edebiyat (24)</label>
                        <input type="number" id="exam-edebiyat" class="input-field" min="0" max="24" step="0.25" placeholder="0–24">
                    </div>
                    <div class="exam-field">
                        <label style="color:var(--orange);">Tarih-1 (10)</label>
                        <input type="number" id="exam-tarih1" class="input-field" min="0" max="10" step="0.25" placeholder="0–10">
                    </div>
                    <div class="exam-field">
                        <label style="color:var(--red);">Coğrafya-1 (6)</label>
                        <input type="number" id="exam-cografya1" class="input-field" min="0" max="6" step="0.25" placeholder="0–6">
                    </div>
                </div>
            </div>`;

        return `<div>
            <!-- Alan Seçimi -->
            <div class="alan-selector">
                <span class="alan-label">Alanınız:</span>
                <button class="alan-btn ${defaultAlan === 'sayisal' ? 'alan-active' : ''}" data-alan="sayisal">📐 Sayısal</button>
                <button class="alan-btn ${defaultAlan === 'esit_agirlik' ? 'alan-active' : ''}" data-alan="esit_agirlik">📚 Eşit Ağırlık</button>
            </div>

            <!-- Deneme Formu -->
            <div class="perf-section panel-card" style="margin-bottom:1.5rem;">
                <h3 class="perf-title">📝 Yeni Deneme Ekle</h3>
                <form id="exam-form" data-alan="${defaultAlan}">
                    <div class="exam-field" style="margin-bottom:12px;">
                        <label>📅 Tarih</label>
                        <input type="date" id="exam-date" class="input-field" value="${today}" required>
                    </div>
                    <div class="exam-group">
                        <div class="exam-group-label">📘 TYT Netleri</div>
                        <div class="exam-fields">
                            <div class="exam-field">
                                <label style="color:var(--indigo);">Mat (40)</label>
                                <input type="number" id="exam-mat-tyt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:var(--green);">Türkçe (40)</label>
                                <input type="number" id="exam-turkce" class="input-field" min="0" max="40" step="0.25" placeholder="0–40" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:var(--orange);">Fen (20)</label>
                                <input type="number" id="exam-fen-tyt" class="input-field" min="0" max="20" step="0.25" placeholder="0–20" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:var(--red);">Sosyal (20)</label>
                                <input type="number" id="exam-sosyal-tyt" class="input-field" min="0" max="20" step="0.25" placeholder="0–20" required>
                            </div>
                        </div>
                    </div>
                    <div id="ayt-fields">
                        ${defaultAlan === 'sayisal' ? aytSayisalHTML : aytEAHTML}
                    </div>
                    <button type="submit" class="btn-add" style="margin-top:1rem;">+ Deneme Kaydet</button>
                </form>
            </div>

            <!-- Gelişim raporu (PDF) -->
            <div class="perf-section" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                <div>
                    <h3 class="perf-title" style="margin:0;">📄 Gelişim Raporum</h3>
                    <p style="margin:4px 0 0; color:var(--label-2); font-size:.88rem;">Denemeler, etütler, öğretmen notları ve öneriler tek sayfada. Velinle paylaşabilirsin.</p>
                </div>
                <button type="button" id="btn-student-report" class="btn-add">PDF rapor al</button>
            </div>

            <!-- TYT Analizi -->
            <div class="perf-section">
                <h3 class="perf-title">📘 TYT Analizi</h3>
                <div class="insights-grid">${renderCards(tytInsights)}</div>
            </div>

            <!-- AYT Analizi -->
            <div class="perf-section">
                <h3 class="perf-title">📗 AYT Analizi — ${META[defaultAlan]?.label || ''}</h3>
                <div class="insights-grid">${renderCards(aytInsights)}</div>
            </div>

            ${chart}
            ${histTable}
        </div>`;
    },

    // ── Eventler ─────────────────────────────────────────────────
    attachEvents: () => {
        const switchTab = (tab) => {
            activeTab = tab;
            const tabContent = document.getElementById('tab-content');
            if (!tabContent) return;
            tabContent.innerHTML = StudentDashboard.renderTab(activeTab);
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('tab-active', b.dataset.tab === tab));
            StudentDashboard.attachTabEvents();
        };
        StudentDashboard.switchTab = switchTab;

        document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
        document.querySelectorAll('.sd-hero [data-tab-go]').forEach(btn => btn.addEventListener('click', () => {
            switchTab(btn.dataset.tabGo);
            document.querySelector('.tab-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }));
        document.querySelectorAll('.sd-hero [data-go]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.go)));
        StudentDashboard.attachTabEvents();
    },

    attachTabEvents: () => {
        if (activeTab === 'performance') {
            StudentDashboard.attachPerformanceEvents();
            return;
        }
        if (activeTab === 'plan') {
            StudentDashboard.attachPlanEvents();
            return;
        }

        const { user, studentId } = currentStudent();

        document.querySelectorAll('#tab-content [data-tab-go]').forEach(btn => btn.addEventListener('click', () => StudentDashboard.switchTab?.(btn.dataset.tabGo)));

        // Filtre
        const searchInput = document.getElementById('teacher-search');
        const branchSelect = document.getElementById('branch-filter');
        const applyFilters = () => {
            const listEl = document.getElementById('slots-list');
            if (!listEl) return;
            listEl.innerHTML = StudentDashboard.renderSlotList(
                AppointmentService.getAllAvailableSlots(),
                JSON.parse(localStorage.getItem('users')) || [],
                searchInput?.value || '', branchSelect?.value || '');
            StudentDashboard.attachBookButtons(studentId, user);
        };
        searchInput?.addEventListener('input', applyFilters);
        branchSelect?.addEventListener('change', applyFilters);
        StudentDashboard.attachBookButtons(studentId, user);

        // Takvime ekle (.ics)
        document.querySelectorAll('.btn-ics').forEach(btn => btn.addEventListener('click', () => {
            const slot = AppointmentService.getAll().find(a => a.id === btn.dataset.apptId);
            if (slot) { downloadIcs(slot); Toast.show('Takvim dosyası indirildi; açınca etüt takvimine eklenir.', 'success'); }
        }));

        // İptal
        document.querySelectorAll('.btn-cancel').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await ConfirmModal.ask(
                    'Etüdü iptal et',
                    `<strong>${esc(btn.dataset.teacher)}</strong> ile <strong>${esc(btn.dataset.date)} · ${esc(btn.dataset.time)}</strong> tarihli etüdü iptal etmek istiyor musun? Saat başka öğrencilere açılır.`,
                    'Evet, iptal et', true
                );
                if (!ok) return;
                const res = AppointmentService.cancelAppointment(btn.dataset.apptId);
                Toast.show(res.message, res.success ? 'success' : 'error');
                if (res.success) StudentDashboard.rerender();
            });
        });
    },

    attachPlanEvents: () => {
        document.getElementById('plan-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const konu = document.getElementById('plan-konu').value.trim();
            if (!konu) return;
            const item = {
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                date: document.getElementById('plan-day').value,
                ders: document.getElementById('plan-ders').value,
                konu,
                soru: Math.max(0, parseInt(document.getElementById('plan-soru').value, 10) || 0),
                cozulen: 0,
                done: false
            };
            StudentDashboard.savePlan(plan => [...plan, item]);
            Toast.show('Görev plana eklendi.', 'success');
            StudentDashboard.rerender();
        });

        document.querySelectorAll('.plan-check').forEach(cb => cb.addEventListener('change', () => {
            StudentDashboard.savePlan(plan => plan.map(p => {
                if (p.id !== cb.dataset.id) return p;
                // Tamamlanınca hedef soru girilmemişse hedefi çözülmüş say
                const cozulen = cb.checked && !Number(p.cozulen) ? Number(p.soru) || 0 : p.cozulen;
                return { ...p, done: cb.checked, cozulen };
            }));
            StudentDashboard.rerender();
        }));

        document.querySelectorAll('.plan-solved').forEach(inp => inp.addEventListener('change', () => {
            const n = Math.max(0, parseInt(inp.value, 10) || 0);
            StudentDashboard.savePlan(plan => plan.map(p => p.id === inp.dataset.id ? { ...p, cozulen: n } : p));
            StudentDashboard.rerender();
        }));

        document.querySelectorAll('.plan-del').forEach(btn => btn.addEventListener('click', () => {
            StudentDashboard.savePlan(plan => plan.filter(p => p.id !== btn.dataset.id));
            StudentDashboard.rerender();
        }));

        document.getElementById('plan-carry')?.addEventListener('click', () => {
            const start = ymd(AppointmentService.getStartOfWeek(new Date()));
            const today = ymd(new Date());
            let moved = 0;
            StudentDashboard.savePlan(plan => plan.map(p => (!p.done && p.date < start) ? (moved++, { ...p, date: today }) : p));
            Toast.show(`${moved} görev bugüne taşındı.`, 'success');
            StudentDashboard.rerender();
        });
    },

    attachPerformanceEvents: () => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001', name: 'Öğrenci' };
        const studentId = user.studentNo || user.email;

        document.getElementById('btn-student-report')?.addEventListener('click', () => {
            if (!ReportService.open(studentId, user)) Toast.show('Rapor penceresi açılamadı. Tarayıcıda açılır pencerelere izin verin.', 'error');
        });

        // Alan seçim butonları
        document.querySelectorAll('.alan-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const alan = btn.getAttribute('data-alan');
                const tabContent = document.getElementById('tab-content');
                if (tabContent) {
                    tabContent.innerHTML = StudentDashboard.renderPerformance(alan);
                    StudentDashboard.attachPerformanceEvents();
                }
            });
        });

        // Deneme kaydet
        document.getElementById('exam-form')?.addEventListener('submit', e => {
            e.preventDefault();
            const form = e.target;
            const alan = form.getAttribute('data-alan') || 'sayisal';
            AnalysisService.addExamResult(studentId, {
                alan,
                date: document.getElementById('exam-date')?.value,
                mat_tyt: document.getElementById('exam-mat-tyt')?.value,
                turkce: document.getElementById('exam-turkce')?.value,
                fen_tyt: document.getElementById('exam-fen-tyt')?.value,
                sosyal_tyt: document.getElementById('exam-sosyal-tyt')?.value,
                mat_ayt: document.getElementById('exam-mat-ayt')?.value,
                fen_ayt: document.getElementById('exam-fen-ayt')?.value,
                edebiyat: document.getElementById('exam-edebiyat')?.value,
                tarih1: document.getElementById('exam-tarih1')?.value,
                cografya1: document.getElementById('exam-cografya1')?.value,
            });
            Toast.show('Deneme kaydedildi! Analiz güncellendi.', 'success');
            const tabContent = document.getElementById('tab-content');
            if (tabContent) tabContent.innerHTML = StudentDashboard.renderPerformance(alan);
            StudentDashboard.attachPerformanceEvents();
        });

        // Deneme sil
        document.querySelectorAll('.btn-del-exam').forEach(btn => {
            btn.addEventListener('click', () => {
                AnalysisService.deleteResult(btn.getAttribute('data-id'));
                Toast.show('Deneme silindi.', 'info');
                const tabContent = document.getElementById('tab-content');
                if (tabContent) tabContent.innerHTML = StudentDashboard.renderPerformance();
                StudentDashboard.attachPerformanceEvents();
            });
        });

        // Etüt Planla → Eğitmenler sekmesine geç + branş filtrele
        document.querySelectorAll('.btn-plan-etut').forEach(btn => {
            btn.addEventListener('click', () => {
                const ders = btn.getAttribute('data-ders');
                activeTab = 'teachers';
                const tabContent = document.getElementById('tab-content');
                if (tabContent) {
                    tabContent.innerHTML = StudentDashboard.renderTab('teachers');
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('tab-active'));
                    document.querySelector('.tab-btn[data-tab="teachers"]')?.classList.add('tab-active');
                    const sel = document.getElementById('branch-filter');
                    if (sel && ders) {
                        const opt = [...sel.options].find(o => o.value.toLowerCase().includes(ders.toLowerCase()));
                        if (opt) { sel.value = opt.value; sel.dispatchEvent(new Event('change')); }
                    }
                    StudentDashboard.attachTabEvents();
                }
            });
        });
    },

    attachBookButtons: (studentId, user) => {
        document.querySelectorAll('.btn-book[data-appt-id]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await ConfirmModal.ask(
                    'Etüt talebi',
                    `<strong>${esc(btn.dataset.teacher)}</strong> ile <strong>${esc(relDay(btn.dataset.date))} · ${esc(btn.dataset.time)}</strong> için etüt talep etmek istiyor musun? (Yönetici onayı gerekir)`,
                    'Talebi gönder', false
                );
                if (!ok) return;
                const res = AppointmentService.requestAppointment(btn.dataset.apptId, studentId, user.name || 'Öğrenci');
                Toast.show(res.message, res.success ? 'success' : 'error');
                if (res.success) StudentDashboard.rerender();
            });
        });
    },

    styles: () => `
        <style>
            .sd-hero { margin-bottom: 1.5rem; }
            .sd-hero-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
            .sd-hero-head h1 { font-size: 1.8rem; letter-spacing: -.025em; margin: 0; }
            .sd-hero-head p { margin-top: 4px; }
            .sd-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
            .sd-tile { display: flex; flex-direction: column; gap: 6px; text-align: left; font: inherit; color: var(--label); background: var(--surface); border: 1px solid var(--separator-soft); border-radius: 18px; padding: 14px 16px; box-shadow: var(--shadow-sm); cursor: pointer; transition: transform .15s, box-shadow .2s; }
            .sd-tile:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
            .sd-tile strong { font-size: 1.12rem; letter-spacing: -.01em; }
            .sd-tile .muted { font-size: .8rem; }
            .sd-tile .progress { height: 6px; }
            .sd-tile-lab { font-size: .74rem; font-weight: 600; color: var(--label-2); text-transform: uppercase; letter-spacing: .04em; }
            .sd-up { color: var(--green); font-size: .78rem; } .sd-down { color: var(--red); font-size: .78rem; }

            .sd-banner { background: color-mix(in srgb, var(--orange) 12%, transparent); color: var(--label); border-radius: 12px; padding: 10px 14px; margin-bottom: 1rem; font-size: .88rem; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
            .sd-banner-info { background: color-mix(in srgb, var(--accent) 10%, transparent); }
            .sd-day { margin-bottom: 1.25rem; }
            .sd-day-head { display: flex; align-items: baseline; gap: 10px; padding: 0 2px 6px; border-bottom: 1px solid var(--separator-soft); margin-bottom: 6px; text-transform: capitalize; }
            .sd-day-head .muted { font-size: .8rem; text-transform: none; }
            .sd-day-today .sd-day-head strong { color: var(--accent); }
            .btn-book[disabled] { background: var(--fill) !important; color: var(--label-3) !important; cursor: not-allowed; box-shadow: none !important; }
            .sd-h3 { margin-bottom: 1rem; color: var(--label); font-size: 1.05rem; display: flex; align-items: center; flex-wrap: wrap; }
            .sd-appt-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
            .sd-note { margin-top: 8px; background: color-mix(in srgb, var(--purple) 9%, transparent); border-radius: 10px; padding: 7px 10px; font-size: .84rem; color: var(--label); }
            .sd-past { opacity: .8; }
            .sd-muted-box { padding: .9rem; background: var(--fill); border-radius: 12px; color: var(--label-2); text-align: center; font-size: .88rem; }

            .sd-plan { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 1.25rem; align-items: start; }
            @media (max-width: 900px) { .sd-plan { grid-template-columns: 1fr; } }
            .sd-plan-form { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 1.25rem; }
            .sd-plan-form .filter-input { flex: 1 1 160px; }
            .sd-plan-sum { position: sticky; top: 80px; }
            .sd-task { display: flex; align-items: center; gap: 10px; padding: 9px 4px; border-bottom: 1px solid var(--separator-soft); }
            .sd-task:last-child { border-bottom: none; }
            .sd-task-body { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
            .sd-task.is-done .sd-task-text { text-decoration: line-through; color: var(--label-3); }
            .sd-check { position: relative; width: 22px; height: 22px; flex-shrink: 0; cursor: pointer; }
            .sd-check input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
            .sd-check span { position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--label-3); transition: all .2s; }
            .sd-check input:checked + span { background: var(--green); border-color: var(--green); }
            .sd-check input:checked + span::after { content: '✓'; color: #fff; font-size: .8rem; font-weight: 700; position: absolute; inset: 0; display: grid; place-items: center; }
            .sd-check input:focus-visible + span { outline: 3px solid color-mix(in srgb, var(--accent) 50%, transparent); outline-offset: 2px; }
            .sd-solved { display: inline-flex; align-items: center; gap: 4px; font-size: .8rem; color: var(--label-2); white-space: nowrap; }
            .sd-solved input { width: 58px; background: var(--fill); border: 1px solid transparent; border-radius: 8px; padding: 4px 6px; color: var(--label); font: inherit; text-align: right; }
            .sd-solved input:focus { outline: none; border-color: var(--accent); }
            .sd-del { background: none; border: none; color: var(--label-3); cursor: pointer; font-size: .9rem; padding: 4px 6px; border-radius: 6px; }
            .sd-del:hover { color: var(--red); background: color-mix(in srgb, var(--red) 10%, transparent); }
            .sd-bar { display: grid; grid-template-columns: 82px 1fr 34px; align-items: center; gap: 8px; font-size: .8rem; margin-bottom: 6px; }
            .sd-bar .progress { height: 6px; }
            .sd-bar b { text-align: right; font-variant-numeric: tabular-nums; }
        </style>`
};
