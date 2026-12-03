import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';
import { Toast } from '../components/Toast.js';
import { AnalysisService } from '../services/AnalysisService.js';

let activeTab = 'teachers';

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

    // ── Eğitmenler sekmesi ────────────────────────────────────────
    renderTeachers: () => {
        const slots = AppointmentService.getAllAvailableSlots();
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const branches = [...new Set(slots.map(s => {
            const u = users.find(u => u.email === s.teacherId);
            return u?.branch || '';
        }).filter(Boolean))];

        return `
            <div class="filter-bar">
                <input id="teacher-search" class="filter-input" type="text" placeholder="🔍  Öğretmen adına göre ara...">
                <select id="branch-filter" class="filter-select">
                    <option value="">📂 Tüm Branşlar</option>
                    ${branches.map(b => `<option value="${b}">${b}</option>`).join('')}
                </select>
            </div>
            <div id="slots-list">
                ${StudentDashboard.renderSlotList(slots, users)}
            </div>`;
    },

    renderSlotList: (slots, users, nameQ = '', branchQ = '') => {
        const filtered = slots.filter(s => {
            const tName = s.teacherName || '';
            if (!tName.toLowerCase().includes(nameQ.toLowerCase())) return false;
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
            const u = users.find(u => u.email === s.teacherId);
            const branch = u?.branch ? `<span class="branch-badge">${u.branch}</span>` : '';
            return `<div class="slot-row">
                <div>
                    <span class="slot-teacher">${s.teacherName}</span> ${branch}<br>
                    <span class="slot-time">${s.dayName || ''} · ${s.date} · ${s.time}</span>
                </div>
                <button class="btn-book" data-appt-id="${s.id}"
                        data-teacher="${s.teacherName}" data-date="${s.date}" data-time="${s.time}">
                    Randevu Al
                </button>
            </div>`;
        }).join('');
    },

    // ── Randevularım sekmesi ──────────────────────────────────────
    renderMyAppointments: () => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001' };
        const studentId = user.studentNo || user.email;
        const requests = AppointmentService.getStudentRequests(studentId)
            .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));

        if (requests.length === 0) return `<p style="text-align:center;color:#9ca3af;padding:2rem 0;">Henüz bir randevu talebiniz yok.</p>`;

        const now = new Date();
        const activeRequests = requests.filter(b => new Date(`${b.date}T${b.time}`) >= now);
        const pastRequests = requests.filter(b => new Date(`${b.date}T${b.time}`) < now).reverse();

        const statusMap = {
            'pending': { label: '⏳ Onay Bekliyor', color: '#f59e0b' },
            'approved': { label: '✅ Onaylandı', color: '#065F46' },
            'rejected': { label: '❌ Reddedildi', color: '#DC2626' }
        };

        let html = '';
        if (activeRequests.length > 0) {
            html += `<h3 style="margin-bottom:1rem;color:#333;">📅 Aktif Randevu ve Taleplerim</h3>` +
                activeRequests.map(a => {
                    const st = statusMap[a.status] || { label: a.status, color: '#666' };
                    return `
                    <div class="slot-booked slot-row">
                        <div>
                            <span class="slot-teacher">${a.teacherName}</span><br>
                            <span class="slot-time">${a.date} · ${a.time}</span>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                            <span style="color:${st.color};font-weight:bold;font-size:0.85rem;">${st.label}</span>
                            <button class="btn-cancel" data-appt-id="${a.id}"
                                    data-teacher="${a.teacherName}" data-date="${a.date}" data-time="${a.time}">
                                ${a.status === 'pending' ? 'Talebi Geri Çek' : 'İptal Et'}
                            </button>
                        </div>
                    </div>`;
                }).join('');
        } else {
            html += `<div style="padding:1rem;background:#f3f4f6;border-radius:8px;margin-bottom:1rem;"><p style="text-align:center;color:#6b7280;margin:0;">Aktif talebiniz bulunmuyor.</p></div>`;
        }

        if (pastRequests.length > 0) {
            html += `<h3 style="margin-top:2rem;margin-bottom:1rem;color:#6b7280;">⏳ Geçmiş Randevularım</h3>` +
                pastRequests.map(a => `
                <div class="slot-booked slot-row" style="opacity: 0.6; filter: grayscale(100%); pointer-events: none; background: #f9fafb;">
                    <div>
                        <span class="slot-teacher">${a.teacherName}</span><br>
                        <span class="slot-time">${a.date} · ${a.time}</span>
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                        <span style="color:#6b7280;font-weight:bold;font-size:0.85rem;">${a.status === 'approved' ? 'Tamamlandı' : 'Geçmiş'}</span>
                    </div>
                </div>`).join('');
        }

        return html;
    },

    // ── Performansım sekmesi (YKS Formatı) ───────────────────────
    renderPerformance: (alan = null) => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001' };
        const studentId = user.studentNo || user.email;
        const allResults = AnalysisService.getStudentResults(studentId);
        const defaultAlan = alan || (allResults.length > 0 ? allResults[allResults.length - 1].alan : 'sayisal');
        const { tytInsights, aytInsights, lastExams } = AnalysisService.analyze(studentId);
        const META = AnalysisService.ALAN_META;
        const today = new Date().toISOString().split('T')[0];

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
                { key: 'mat_tyt', color: '#4F46E5', max: 40 },
                { key: 'turkce', color: '#10B981', max: 40 },
                { key: 'fen_tyt', color: '#F59E0B', max: 20 },
                { key: 'sosyal_tyt', color: '#EF4444', max: 20 }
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
                    ${[['#4F46E5', 'Mat TYT'], ['#10B981', 'Türkçe'], ['#F59E0B', 'Fen (20)'], ['#EF4444', 'Sosyal (20)']].map(([c, l]) =>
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
                        <th style="color:#4F46E5">Mat(T)</th>
                        <th style="color:#10B981">Türkçe</th>
                        <th style="color:#F59E0B">Fen(T)</th>
                        <th style="color:#EF4444">Sos(T)</th>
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
                                style="background:none;border:none;cursor:pointer;color:#ef4444;font-size:1rem;">🗑️</button></td>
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
                        <label style="color:#4F46E5;">AYT Matematik</label>
                        <input type="number" id="exam-mat-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                    <div class="exam-field">
                        <label style="color:#10B981;">AYT Fen Bil.</label>
                        <input type="number" id="exam-fen-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                </div>
            </div>`;

        const aytEAHTML = `
            <div class="exam-group">
                <div class="exam-group-label">📖 AYT Eşit Ağırlık</div>
                <div class="exam-fields">
                    <div class="exam-field">
                        <label style="color:#4F46E5;">AYT Matematik</label>
                        <input type="number" id="exam-mat-ayt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40">
                    </div>
                    <div class="exam-field">
                        <label style="color:#7C3AED;">Edebiyat (24)</label>
                        <input type="number" id="exam-edebiyat" class="input-field" min="0" max="24" step="0.25" placeholder="0–24">
                    </div>
                    <div class="exam-field">
                        <label style="color:#F59E0B;">Tarih-1 (10)</label>
                        <input type="number" id="exam-tarih1" class="input-field" min="0" max="10" step="0.25" placeholder="0–10">
                    </div>
                    <div class="exam-field">
                        <label style="color:#EF4444;">Coğrafya-1 (6)</label>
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
                                <label style="color:#4F46E5;">Mat (40)</label>
                                <input type="number" id="exam-mat-tyt" class="input-field" min="0" max="40" step="0.25" placeholder="0–40" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:#10B981;">Türkçe (40)</label>
                                <input type="number" id="exam-turkce" class="input-field" min="0" max="40" step="0.25" placeholder="0–40" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:#F59E0B;">Fen (20)</label>
                                <input type="number" id="exam-fen-tyt" class="input-field" min="0" max="20" step="0.25" placeholder="0–20" required>
                            </div>
                            <div class="exam-field">
                                <label style="color:#EF4444;">Sosyal (20)</label>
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
        if (activeTab === 'performance') {
            StudentDashboard.attachPerformanceEvents();
            return;
        }

        const user = AuthService.getCurrentUser() || { studentNo: '1001', name: 'Öğrenci' };
        const studentId = user.studentNo || user.email;

        // Filtre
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
        StudentDashboard.attachBookButtons(studentId, user);

        // İptal
        document.querySelectorAll('.btn-cancel').forEach(btn => {
            btn.addEventListener('click', async () => {
                const teacher = btn.getAttribute('data-teacher');
                const date = btn.getAttribute('data-date');
                const time = btn.getAttribute('data-time');
                const ok = await ConfirmModal.ask(
                    'İşlemi İptal Et',
                    `<strong>${teacher}</strong> ile <strong>${date} · ${time}</strong> tarihli talebi/randevuyu iptal etmek istiyor musunuz?`,
                    'Evet, Vazgeç', true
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

    attachPerformanceEvents: () => {
        const user = AuthService.getCurrentUser() || { studentNo: '1001', name: 'Öğrenci' };
        const studentId = user.studentNo || user.email;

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
        document.querySelectorAll('.btn-book').forEach(btn => {
            btn.addEventListener('click', async () => {
                const teacher = btn.getAttribute('data-teacher');
                const date = btn.getAttribute('data-date');
                const time = btn.getAttribute('data-time');
                const ok = await ConfirmModal.ask(
                    'Randevu Talebi',
                    `<strong>${teacher}</strong> ile <strong>${date} · ${time}</strong> tarihinde randevu talep etmek istiyor musunuz? (Yönetici onayı gereklidir)`,
                    'Talebi Gönder', false
                );
                if (!ok) return;
                const res = AppointmentService.requestAppointment(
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
