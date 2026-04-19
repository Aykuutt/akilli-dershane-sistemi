import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';
import { Toast } from '../components/Toast.js';

let activeTab = 'teachers';

// ─── Onay Modalı ─────────────────────────────────────────────────
// ConfirmModal.ask(title, desc, okLabel) → Promise<boolean>
const ConfirmModal = {
    ask(title = 'Emin misiniz?', desc = '', okLabel = 'Onayla', danger = false) {
        return new Promise(resolve => {
            // Varsa eskisini temizle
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
            // Animasyon için mikro gecikme
            requestAnimationFrame(() => overlay.classList.add('cm-visible'));

            const close = (result) => {
                overlay.classList.remove('cm-visible');
                setTimeout(() => overlay.remove(), 250);
                resolve(result);
            };

            overlay.querySelector('.cm-ok').addEventListener('click', () => close(true));
            overlay.querySelector('.cm-cancel').addEventListener('click', () => close(false));
            overlay.addEventListener('click', e => { if (e.target === overlay) close(false); });
        });
    }
};

// ─── StudentDashboard ─────────────────────────────────────────────
export const StudentDashboard = {
    render: () => `
        <div class="dashboard-container">
            <h1 style="color:var(--primary);text-align:center;margin-bottom:0.5rem;">Öğrenci Paneli</h1>
            <p style="text-align:center;color:#6b7280;margin-bottom:1.5rem;">Randevularını yönet ve performansını takip et.</p>

            <div class="tab-bar">
                <button class="tab-btn ${activeTab === 'teachers' ? 'tab-active' : ''}" data-tab="teachers">📚 Eğitmenler</button>
                <button class="tab-btn ${activeTab === 'my-appointments' ? 'tab-active' : ''}" data-tab="my-appointments">📅 Randevularım</button>
                <button class="tab-btn ${activeTab === 'performance' ? 'tab-active' : ''}" data-tab="performance">📊 Performansım</button>
            </div>

            <div id="tab-content" class="panel-card">
                ${StudentDashboard.renderTab(activeTab)}
            </div>
        </div>
    `,

    renderTab: (tab) => {
        switch (tab) {
            case 'teachers': return StudentDashboard.renderTeachers();
            case 'my-appointments': return StudentDashboard.renderMyAppointments();
            case 'performance': return StudentDashboard.renderPerformance();
            default: return '';
        }
    },

    renderTeachers: () => {
        const slots = AppointmentService.getAllAvailableSlots();

        // Branş seçeneklerini çıkar (teacherName'deki bölüm ya da users'daki branch)
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const branches = [...new Set(
            slots.map(s => {
                const u = users.find(u => u.email === s.teacherId);
                return u?.branch || '';
            }).filter(Boolean)
        )];

        return `
            <!-- Arama ve Filtreler -->
            <div class="filter-bar">
                <input id="teacher-search"
                       class="filter-input"
                       type="text"
                       placeholder="🔍  Öğretmen adına göre ara...">

                <select id="branch-filter" class="filter-select">
                    <option value="">📂 Tüm Branşlar</option>
                    ${branches.map(b => `<option value="${b}">${b}</option>`).join('')}
                </select>
            </div>

            <!-- Randevu listesi (JS filtreli) -->
            <div id="slots-list">
                ${StudentDashboard.renderSlotList(slots, users)}
            </div>
        `;
    },

    renderSlotList: (slots, users, nameQ = '', branchQ = '') => {
        const filtered = slots.filter(s => {
            const matchName = s.teacherName.toLowerCase().includes(nameQ.toLowerCase());
            if (!matchName) return false;
            if (!branchQ) return true;
            const u = users.find(u => u.email === s.teacherId);
            return (u?.branch || '') === branchQ;
        });

        if (filtered.length === 0) return `
            <div class="empty-state" style="padding:2rem;border:2px dashed #e5e7eb;border-radius:8px;">
                ${nameQ || branchQ ? 'Aramanızla eşleşen müsait saat bulunamadı.' : 'Şu an alınabilecek boş randevu saati bulunmuyor.'}<br>
                <small style="color:#9ca3af;">Öğretmenler saat ekledikçe burada görünecek.</small>
            </div>`;

        filtered.sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

        return filtered.map(s => {
            const user = users.find(u => u.email === s.teacherId);
            const branch = user?.branch ? `<span class="branch-badge">${user.branch}</span>` : '';
            return `
            <div class="slot-row">
                <div>
                    <span class="slot-teacher">${s.teacherName}</span> ${branch}<br>
                    <span class="slot-time">${s.date} · ${s.time}</span>
                </div>
                <button class="btn-book" data-appt-id="${s.id}"
                        data-teacher="${s.teacherName}" data-date="${s.date}" data-time="${s.time}">
                    Randevu Al
                </button>
            </div>`;
        }).join('');
    },

    renderMyAppointments: () => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001' };
        const studentId = user.studentNo || user.email;
        const bookings = AppointmentService.getStudentBookings(studentId)
            .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

        if (bookings.length === 0) return `
            <p style="text-align:center;color:#9ca3af;padding:2rem 0;">Henüz bir randevunuz yok.</p>`;

        return `<h3 style="margin-bottom:1rem;color:#333;">Aldığım Randevular</h3>` +
            bookings.map(a => `
            <div class="slot-booked slot-row">
                <div>
                    <span class="slot-teacher">${a.teacherName}</span><br>
                    <span class="slot-time">${a.date} · ${a.time}</span>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                    <span style="color:#065F46;font-weight:bold;font-size:0.85rem;">✅ Onaylı</span>
                    <button class="btn-cancel" data-appt-id="${a.id}"
                            data-teacher="${a.teacherName}" data-date="${a.date}" data-time="${a.time}">
                        İptal Et
                    </button>
                </div>
            </div>`).join('');
    },

    renderPerformance: () => `
        <div style="text-align:center;padding:4rem 2rem;">
            <div style="font-size:3rem;margin-bottom:1rem;">📊</div>
            <h2 style="color:var(--primary);margin-bottom:0.5rem;">Deneme Analizleri Yakında Burada</h2>
            <p style="color:#6b7280;max-width:400px;margin:0 auto;">
                Matematik, Fen, Türkçe ve Sosyal netlerinizi girin, yapay zeka destekli analiz raporunuzu anında görün.
            </p>
            <span style="display:inline-block;margin-top:1.5rem;padding:6px 16px;background:#EEF2FF;
                         color:var(--primary);border-radius:999px;font-size:0.85rem;font-weight:600;">
                Çok Yakında
            </span>
        </div>
    `,

    // ─── Eventler ──────────────────────────────────────────────────
    attachEvents: () => {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-tab');
                const tabContent = document.getElementById('tab-content');
                if (tabContent) {
                    tabContent.innerHTML = StudentDashboard.renderTab(activeTab);
                    StudentDashboard.attachTabEvents();
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('tab-active'));
                    btn.classList.add('tab-active');
                }
            });
        });
        StudentDashboard.attachTabEvents();
    },

    attachTabEvents: () => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001', name: 'Öğrenci' };
        const studentId = user.studentNo || user.email;

        // ── Filtre eventleri (sadece Eğitmenler sekmesinde) ──
        const searchInput = document.getElementById('teacher-search');
        const branchSelect = document.getElementById('branch-filter');

        const applyFilters = () => {
            const nameQ = searchInput?.value || '';
            const branchQ = branchSelect?.value || '';
            const slots = AppointmentService.getAllAvailableSlots();
            const users = JSON.parse(localStorage.getItem('users')) || [];
            const listEl = document.getElementById('slots-list');
            if (listEl) {
                listEl.innerHTML = StudentDashboard.renderSlotList(slots, users, nameQ, branchQ);
                StudentDashboard.attachBookButtons(studentId, user);
            }
        };

        searchInput?.addEventListener('input', applyFilters);
        branchSelect?.addEventListener('change', applyFilters);

        // İlk yükleme için kitap butonlarını bağla
        StudentDashboard.attachBookButtons(studentId, user);

        // ── İptal Etme Eventleri ──
        document.querySelectorAll('.btn-cancel').forEach(btn => {
            btn.addEventListener('click', async () => {
                const teacher = btn.getAttribute('data-teacher');
                const date = btn.getAttribute('data-date');
                const time = btn.getAttribute('data-time');

                const ok = await ConfirmModal.ask(
                    'Randevuyu İptal Et',
                    `<strong>${teacher}</strong> ile <strong>${date} · ${time}</strong> tarihli randevuyu iptal etmek istiyor musunuz?`,
                    'Evet, İptal Et',
                    true
                );
                if (!ok) return;

                const res = AppointmentService.cancelAppointment(btn.getAttribute('data-appt-id'));
                Toast.show(res.message, res.success ? 'success' : 'error');
                if (res.success) {
                    const tabContent = document.getElementById('tab-content');
                    if (tabContent) tabContent.innerHTML = StudentDashboard.renderTab(activeTab);
                    StudentDashboard.attachTabEvents();
                }
            });
        });
    },

    // Randevu Al butonlarını ayrı fonksiyona taşıdık (filtre yenilemede de kullanılıyor)
    attachBookButtons: (studentId, user) => {
        document.querySelectorAll('.btn-book').forEach(btn => {
            btn.addEventListener('click', async () => {
                const teacher = btn.getAttribute('data-teacher');
                const date = btn.getAttribute('data-date');
                const time = btn.getAttribute('data-time');

                const ok = await ConfirmModal.ask(
                    'Randevu Onayı',
                    `<strong>${teacher}</strong> ile <strong>${date} · ${time}</strong> tarihinde randevu almak istiyor musunuz?`,
                    'Evet, Randevu Al',
                    false
                );
                if (!ok) return;

                const res = AppointmentService.bookAppointment(
                    btn.getAttribute('data-appt-id'), studentId, user.name || 'Öğrenci'
                );
                Toast.show(res.message, res.success ? 'success' : 'error');
                if (res.success) {
                    const tabContent = document.getElementById('tab-content');
                    if (tabContent) tabContent.innerHTML = StudentDashboard.renderTab(activeTab);
                    StudentDashboard.attachTabEvents();
                }
            });
        });
    }
};
