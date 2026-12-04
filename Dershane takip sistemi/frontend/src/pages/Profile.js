import { AuthService } from '../services/AuthService.js';
import { AppointmentService } from '../services/AppointmentService.js';
import { AnalysisService } from '../services/AnalysisService.js';
import { UserService } from '../services/UserService.js';
import { PrefsService } from '../services/PrefsService.js';
import { Toast } from '../components/Toast.js';
import { navigate } from '../app.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const roleOf = (r) => ({ ogrenci: 'student', ogretmen: 'teacher' }[r] || r || 'student');
const ROLE_LABEL = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici' };

const fmtDate = (date, time) => {
    const d = new Date(`${date}T${time || '00:00'}`);
    return `${d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'long' })}${time ? ' · ' + time : ''}`;
};

// Bu haftanın (Pzt–Paz) slotları
const inThisWeek = (a) => {
    const start = AppointmentService.getStartOfWeek(new Date());
    const end = new Date(start); end.setDate(start.getDate() + 7);
    const d = new Date(`${a.date}T${a.time || '00:00'}`);
    return d >= start && d < end;
};

const upcoming = (list) => list
    .filter(a => new Date(`${a.date}T${a.time}`) > new Date())
    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

export const Profile = {
    render() {
        const user = AuthService.getCurrentUser() || {};
        const role = roleOf(user.role);
        const prefs = PrefsService.getUser(user.email);
        const initials = (user.name || '?').trim().split(/\s+/).map(w => w[0]?.toUpperCase()).slice(0, 2).join('');

        return `
        <div class="page-header">
            <h1>Profilim</h1>
            <p>Hesap bilgilerin, haftalık özetin ve tercihlerin.</p>
        </div>

        <div class="profile-card">
            <div class="profile-avatar-lg">${esc(initials)}</div>
            <div class="profile-info">
                <h2 class="profile-name">${esc(user.name || 'İsimsiz Kullanıcı')}</h2>
                <span class="role-badge role-${role}">${ROLE_LABEL[role] || esc(role)}</span>
                <div class="profile-details">
                    <div class="detail-row">
                        <span class="detail-label">E-posta</span>
                        <span class="detail-val">${esc(user.email || '-')}</span>
                    </div>
                    ${role === 'teacher' ? Profile.teacherBranchRow(user) : ''}
                </div>
            </div>
        </div>

        <div class="grid-2" style="margin-bottom:1.25rem;">
            ${role === 'student' ? Profile.studentWeekCard(user) : ''}
            ${role === 'student' ? Profile.goalCard(user, prefs) : ''}
            ${role === 'teacher' ? Profile.teacherWeekCard(user) : ''}
            ${role === 'teacher' ? Profile.teacherStudentsCard(user) : ''}
            ${role === 'admin' ? Profile.adminCard() : ''}
            ${Profile.notesCard(prefs)}
        </div>

        <div class="grid-2">
            ${Profile.appearanceCard(prefs)}
            ${Profile.passwordCard()}
        </div>`;
    },

    // ── Öğretmen: branş satırı ─────────────────────────────────────
    teacherBranchRow(user) {
        const branch = Profile.currentBranch(user);
        return `
        <div class="detail-row">
            <span class="detail-label">Branş</span>
            <div style="display:flex;gap:8px;flex:1;flex-wrap:wrap;">
                <input type="text" id="branch-input" class="input-field" placeholder="Matematik, Fizik..." value="${esc(branch)}">
                <button id="save-branch-btn" class="btn-small">Kaydet</button>
            </div>
        </div>`;
    },

    currentBranch(user) {
        const u = UserService.getAll().find(x => x.email === user.email);
        return u?.branch || u?.brans || user.branch || '';
    },

    // ── Öğrenci: bu hafta ──────────────────────────────────────────
    studentId(user) { return user.studentNo || user.email; },

    studentWeekCard(user) {
        const sid = Profile.studentId(user);
        const mine = AppointmentService.getStudentRequests(sid);
        const approved = upcoming(mine.filter(a => a.status === 'approved'));
        const pending = mine.filter(a => a.status === 'pending');
        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        const weekCount = mine.filter(a => (a.status === 'approved' || a.status === 'pending') && inThisWeek(a)).length;
        const exams = AnalysisService.getStudentResults(sid);
        const next = approved[0];
        const pct = Math.min(100, Math.round((weekCount / Math.max(1, limit)) * 100));

        return `
        <div class="card">
            <div class="card-title">📅 Bu Hafta</div>
            <div class="grid-3" style="gap:.75rem;margin-bottom:1rem;">
                <div class="kpi"><span class="kpi-val">${approved.length}</span><span class="kpi-lab">Yaklaşan etüt</span></div>
                <div class="kpi"><span class="kpi-val">${pending.length}</span><span class="kpi-lab">Onay bekleyen</span></div>
                <div class="kpi"><span class="kpi-val">${exams.length}</span><span class="kpi-lab">Girilen deneme</span></div>
            </div>
            <div class="list-row" style="border:none;padding-top:0;">
                <span class="muted">Haftalık etüt hakkı</span>
                <strong>${weekCount} / ${limit}</strong>
            </div>
            <div class="progress" style="--tone:${pct >= 100 ? 'var(--orange)' : 'var(--accent)'}"><span style="width:${pct}%"></span></div>
            <div class="list-row" style="margin-top:.75rem;">
                <div>
                    <div class="muted" style="font-size:.8rem;">Sıradaki etüdün</div>
                    <strong>${next ? `${fmtDate(next.date, next.time)}` : 'Planlanmış etüt yok'}</strong>
                    ${next ? `<div class="muted" style="font-size:.85rem;">${esc(next.teacherName)} · ${esc(next.teacherBranch || 'Genel')}</div>` : ''}
                </div>
                <button class="btn-ghost" data-go="/student-dashboard">${next ? 'Tümü' : 'Etüt al'} ›</button>
            </div>
        </div>`;
    },

    // ── Öğrenci: YKS hedefi ───────────────────────────────────────
    goalCard(user, prefs) {
        const g = prefs.goal;
        const last = AnalysisService.getStudentResults(Profile.studentId(user)).slice(-1)[0];
        const days = PrefsService.daysToYks();
        const bar = (label, current, target) => {
            const t = parseFloat(target);
            if (!t) return '';
            const pct = Math.min(100, Math.round(((current || 0) / t) * 100));
            return `
            <div style="margin-top:.85rem;">
                <div class="list-row" style="border:none;padding:0 0 .35rem;">
                    <span class="muted">${label}</span>
                    <strong>${current != null ? current : '–'} / ${t} net</strong>
                </div>
                <div class="progress" style="--tone:${pct >= 100 ? 'var(--green)' : 'var(--accent)'}"><span style="width:${pct}%"></span></div>
            </div>`;
        };

        return `
        <div class="card">
            <div class="card-title" style="justify-content:space-between;">
                <span>🎯 YKS Hedefim</span>
                ${days != null ? `<span class="chip chip-blue">YKS'ye ${days} gün</span>` : ''}
            </div>
            <form id="goal-form" style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;">
                <input class="input-field" id="goal-hedef" placeholder="Hedef bölüm / üniversite" value="${esc(g.hedef)}" style="min-width:0;">
                <input class="input-field" id="goal-tyt" type="number" min="0" max="120" step="0.25" placeholder="TYT net" value="${esc(g.tytNet)}" style="min-width:0;">
                <input class="input-field" id="goal-ayt" type="number" min="0" max="80" step="0.25" placeholder="AYT net" value="${esc(g.aytNet)}" style="min-width:0;">
                <button class="btn-small" type="submit" style="grid-column:1/-1;justify-self:start;">Hedefi Kaydet</button>
            </form>
            ${g.tytNet || g.aytNet ? `
                ${bar('Son deneme TYT', last?.tytTotal, g.tytNet)}
                ${bar('Son deneme AYT', last?.aytTotal, g.aytNet)}
                ${!last ? '<p class="muted" style="font-size:.85rem;margin-top:.75rem;">İlerlemeyi görmek için Performansım sekmesinden deneme sonucu gir.</p>' : ''}
            ` : '<p class="muted" style="font-size:.85rem;margin-top:.75rem;">Hedef netlerini gir; son denemenle karşılaştırıp ilerlemeni gösterelim.</p>'}
        </div>`;
    },

    // ── Öğretmen: bu hafta ─────────────────────────────────────────
    teacherWeekCard(user) {
        const mine = AppointmentService.getAll().filter(s => s.teacherId === user.email);
        const week = mine.filter(inThisWeek);
        const booked = week.filter(s => s.status === 'approved').length;
        const pending = week.filter(s => s.status === 'pending').length;
        const pct = week.length ? Math.round((booked / week.length) * 100) : 0;
        const next = upcoming(mine.filter(s => s.status === 'approved'))[0];

        return `
        <div class="card">
            <div class="card-title">📅 Bu Hafta</div>
            <div class="grid-3" style="gap:.75rem;margin-bottom:1rem;">
                <div class="kpi"><span class="kpi-val">${week.length}</span><span class="kpi-lab">Açık slot</span></div>
                <div class="kpi"><span class="kpi-val">${booked}</span><span class="kpi-lab">Dolu etüt</span></div>
                <div class="kpi"><span class="kpi-val">${pending}</span><span class="kpi-lab">Onay bekleyen</span></div>
            </div>
            <div class="list-row" style="border:none;padding-top:0;">
                <span class="muted">Doluluk oranı</span><strong>%${pct}</strong>
            </div>
            <div class="progress" style="--tone:var(--green)"><span style="width:${pct}%"></span></div>
            <div class="list-row" style="margin-top:.75rem;">
                <div>
                    <div class="muted" style="font-size:.8rem;">Sıradaki etüt</div>
                    <strong>${next ? fmtDate(next.date, next.time) : 'Planlanmış etüt yok'}</strong>
                    ${next ? `<div class="muted" style="font-size:.85rem;">${esc(next.studentName || '')}</div>` : ''}
                </div>
                <button class="btn-ghost" data-go="/teacher-dashboard">Panel ›</button>
            </div>
        </div>`;
    },

    // ── Öğretmen: en çok etüde gelen öğrenciler ───────────────────
    teacherStudentsCard(user) {
        const counts = {};
        AppointmentService.getAll()
            .filter(s => s.teacherId === user.email && s.status === 'approved' && s.studentName)
            .forEach(s => { counts[s.studentName] = (counts[s.studentName] || 0) + 1; });
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);

        return `
        <div class="card">
            <div class="card-title">👥 Öğrencilerim</div>
            <p class="card-sub">En çok etüt yaptığın öğrenciler</p>
            ${top.length ? top.map(([name, n]) => `
                <div class="list-row">
                    <span style="display:flex;align-items:center;gap:10px;">
                        <span class="avatar avatar-sm">${esc(name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase())}</span>
                        ${esc(name)}
                    </span>
                    <span class="chip">${n} etüt</span>
                </div>`).join('') : '<div class="empty-state">Henüz onaylı etüt yok.</div>'}
        </div>`;
    },

    // ── Yönetici: kurum özeti ─────────────────────────────────────
    adminCard() {
        const all = AppointmentService.getAll();
        const week = all.filter(inThisWeek);
        const booked = week.filter(s => s.status === 'approved').length;
        const pct = week.length ? Math.round((booked / week.length) * 100) : 0;
        const stats = AppointmentService.getStats();
        const sys = PrefsService.getSystem();

        return `
        <div class="card">
            <div class="card-title">🏫 ${esc(sys.dershaneAdi)}</div>
            <div class="grid-3" style="gap:.75rem;margin-bottom:1rem;">
                <div class="kpi"><span class="kpi-val">${UserService.count('student')}</span><span class="kpi-lab">Öğrenci</span></div>
                <div class="kpi"><span class="kpi-val">${UserService.count('teacher')}</span><span class="kpi-lab">Öğretmen</span></div>
                <div class="kpi"><span class="kpi-val">${stats.pending}</span><span class="kpi-lab">Bekleyen talep</span></div>
            </div>
            <div class="list-row" style="border:none;padding-top:0;">
                <span class="muted">Bu hafta etüt doluluğu</span><strong>%${pct}</strong>
            </div>
            <div class="progress" style="--tone:var(--green)"><span style="width:${pct}%"></span></div>
            <div style="display:flex;gap:8px;margin-top:1rem;flex-wrap:wrap;">
                <button class="btn-small" data-go="/admin-dashboard">Talepleri Yönet</button>
                <button class="btn-ghost" data-go="/admin-weekly">Haftalık Takvim</button>
            </div>
        </div>`;
    },

    // ── Ortak: notlar ──────────────────────────────────────────────
    notesCard(prefs) {
        return `
        <div class="card">
            <div class="card-title" style="justify-content:space-between;">
                <span>📝 Notlarım</span>
                <span class="muted" id="notes-status" style="font-size:.78rem;font-weight:500;"></span>
            </div>
            <textarea id="notes-input" class="note-textarea" placeholder="Çalışma planı, yapılacaklar, hatırlatmalar… Otomatik kaydedilir.">${esc(prefs.notes)}</textarea>
        </div>`;
    },

    // ── Ortak: görünüm ─────────────────────────────────────────────
    appearanceCard(prefs) {
        const opt = (v, label) => `<button type="button" class="tab ${prefs.theme === v ? 'active' : ''}" data-theme-opt="${v}">${label}</button>`;
        return `
        <div class="card">
            <div class="card-title">🎨 Görünüm</div>
            <p class="card-sub">Otomatik seçenek cihazının açık/koyu ayarını izler.</p>
            <div class="tab-container" style="margin:0;">
                ${opt('auto', 'Otomatik')}${opt('light', 'Açık')}${opt('dark', 'Koyu')}
            </div>
        </div>`;
    },

    // ── Ortak: şifre ───────────────────────────────────────────────
    passwordCard() {
        return `
        <div class="card">
            <div class="card-title">🔐 Şifre Değiştir</div>
            <form id="change-pass-form" style="display:flex;flex-direction:column;gap:10px;">
                <input class="input-field" type="password" id="current-password" placeholder="Mevcut şifre" required autocomplete="current-password">
                <input class="input-field" type="password" id="new-password" placeholder="Yeni şifre (en az 6 karakter)" required minlength="6" autocomplete="new-password">
                <input class="input-field" type="password" id="confirm-password" placeholder="Yeni şifre (tekrar)" required minlength="6" autocomplete="new-password">
                <button type="submit" class="btn-small" style="align-self:flex-start;">Şifreyi Güncelle</button>
            </form>
        </div>`;
    },

    attachEvents() {
        const user = AuthService.getCurrentUser() || {};

        // Kısayol butonları
        document.querySelectorAll('.page-content [data-go]').forEach(b =>
            b.addEventListener('click', () => navigate(b.dataset.go)));

        // Branş kaydetme (öğretmen) — kullanıcı listesinde saklanır, slot açarken kullanılır
        document.getElementById('save-branch-btn')?.addEventListener('click', () => {
            const branch = document.getElementById('branch-input').value.trim();
            if (!branch) return Toast.show('Branş alanı boş olamaz.', 'error');
            const users = UserService.getAll();
            const idx = users.findIndex(u => u.email === user.email);
            if (idx !== -1) {
                users[idx].branch = branch;
                localStorage.setItem(UserService.DB_KEY, JSON.stringify(users));
            }
            const session = JSON.parse(localStorage.getItem('user') || '{}');
            localStorage.setItem('user', JSON.stringify({ ...session, branch }));
            Toast.show('Branş bilgisi güncellendi.', 'success');
        });

        // YKS hedefi
        document.getElementById('goal-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            PrefsService.setUser(user.email, {
                goal: {
                    hedef: document.getElementById('goal-hedef').value.trim(),
                    tytNet: document.getElementById('goal-tyt').value,
                    aytNet: document.getElementById('goal-ayt').value
                }
            });
            Toast.show('Hedefin kaydedildi.', 'success');
            navigate('/profile');
        });

        // Notlar — yazmayı bırakınca otomatik kaydet
        const notes = document.getElementById('notes-input');
        const status = document.getElementById('notes-status');
        let timer;
        notes?.addEventListener('input', () => {
            status.textContent = 'Yazılıyor…';
            clearTimeout(timer);
            timer = setTimeout(() => {
                PrefsService.setUser(user.email, { notes: notes.value });
                status.textContent = 'Kaydedildi';
            }, 600);
        });

        // Tema
        document.querySelectorAll('[data-theme-opt]').forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.dataset.themeOpt;
                PrefsService.setUser(user.email, { theme });
                PrefsService.applyTheme(theme);
                document.querySelectorAll('[data-theme-opt]').forEach(b => b.classList.toggle('active', b === btn));
            });
        });

        // Şifre değiştir — backend
        document.getElementById('change-pass-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const mevcutSifre = document.getElementById('current-password').value;
            const yeniSifre = document.getElementById('new-password').value;
            const tekrar = document.getElementById('confirm-password').value;
            if (yeniSifre !== tekrar) return Toast.show('Yeni şifreler eşleşmiyor.', 'error');

            const btn = e.target.querySelector('button[type="submit"]');
            btn.disabled = true;
            try {
                const res = await fetch('http://localhost:5000/api/auth/change-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AuthService.getToken() || ''}` },
                    body: JSON.stringify({ mevcutSifre, yeniSifre })
                });
                const data = await res.json();
                Toast.show(data.message || (data.success ? 'Şifre güncellendi.' : 'İşlem başarısız.'), data.success ? 'success' : 'error');
                if (data.success) e.target.reset();
            } catch {
                Toast.show('Sunucuya bağlanılamadı.', 'error');
            } finally {
                btn.disabled = false;
            }
        });
    }
};
