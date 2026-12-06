import { UserService } from '../services/UserService.js';
import { ClassScheduleService } from '../services/ClassScheduleService.js';
import { AppointmentService } from '../services/AppointmentService.js';
import { AnalysisService } from '../services/AnalysisService.js';
import { ReportService } from '../services/ReportService.js';
import { PrefsService } from '../services/PrefsService.js';
import { LineChart } from '../components/LineChart.js';
import { Toast } from '../components/Toast.js';
import { navigate } from '../app.js';

const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
const fmt = (n, d = 1) => n == null ? '—' : Number(n).toFixed(d).replace('.', ',');

let selectedTeacherId = null;

// Modal için seçili hücre bilgileri
let modalState = { day: null, time: null };

export const AdminHome = {
    render: () => {
        if (selectedTeacherId) {
            return AdminHome.renderTeacherDetail();
        }
        return AdminHome.renderTeacherList();
    },

    // Ana Panel: özet kartları, akademik gelişim grafiği, öğrenci durumu, yaklaşan etütler
    renderOverview: () => {
        const students = UserService.getByRole('student').map(u => ({
            email: u.email, name: u.name || `${u.ad || ''} ${u.soyad || ''}`.trim() || u.email
        }));
        const teacherCount = UserService.getByRole('teacher').length;
        const allExams = AnalysisService.getAll();
        const now = new Date();

        // Öğrenci başına son ve bir önceki deneme
        const perStudent = students.map(s => {
            const ex = AnalysisService.getStudentResults(s.email);
            const last = ex[ex.length - 1], prev = ex[ex.length - 2];
            const { tytInsights, aytInsights } = AnalysisService.analyze(s.email);
            const ins = [...tytInsights, ...aytInsights];
            return {
                ...s, last, prev,
                change: last && prev ? last.tytTotal - prev.tytTotal : null,
                critical: ins.filter(i => i.level === 'critical').length,
                warning: ins.filter(i => i.level === 'warning').length
            };
        });
        const withExam = perStudent.filter(s => s.last);
        const avgTyt = avg(withExam.map(s => s.last.tytTotal));
        const avgPrev = avg(withExam.filter(s => s.prev).map(s => s.prev.tytTotal));

        // Bu haftanın etütleri
        const monday = AppointmentService.getStartOfWeek(now);
        const sunday = new Date(monday); sunday.setDate(monday.getDate() + 7);
        const all = AppointmentService.getAll();
        const week = all.filter(a => { const d = new Date(`${a.date}T${a.time || '00:00'}`); return d >= monday && d < sunday; });
        const booked = week.filter(a => a.status === 'approved' || a.status === 'pending').length;
        const fill = week.length ? Math.round((booked / week.length) * 100) : 0;

        // Devam oranı (yoklaması alınmış onaylı etütler)
        const marked = all.filter(a => a.status === 'approved' && (a.attendance === 'present' || a.attendance === 'absent'));
        const present = marked.filter(a => a.attendance === 'present').length;
        const attendance = marked.length ? Math.round((present / marked.length) * 100) : null;
        const pending = all.filter(a => a.status === 'pending').length;

        // Grafik: deneme tarihine göre ortalama TYT neti (son 8 deneme günü)
        const byDate = new Map();
        allExams.forEach(e => { if (!byDate.has(e.date)) byDate.set(e.date, []); byDate.get(e.date).push(e.tytTotal); });
        const points = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-8)
            .map(([date, vals]) => ({
                label: new Date(`${date}T12:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
                value: +avg(vals).toFixed(1)
            }));

        // Öğrenci durumu: önce kritik/dikkat gerekenler
        const rows = [...perStudent].sort((a, b) => (b.critical - a.critical) || (b.warning - a.warning) || a.name.localeCompare(b.name, 'tr'));
        const tag = s => s.critical ? `<span class="ov-tag red">${s.critical} kritik</span>`
            : s.warning ? `<span class="ov-tag orange">Dikkat</span>`
            : s.last ? `<span class="ov-tag green">İyi</span>` : '';
        const trend = s => s.change == null ? '' : `<span style="color:${s.change >= 0 ? 'var(--green)' : 'var(--red)'}">${s.change >= 0 ? '▲' : '▼'} ${fmt(Math.abs(s.change))}</span>`;

        const upcoming = all.filter(a => a.status === 'approved' && new Date(`${a.date}T${a.time}`) > now)
            .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)).slice(0, 6);
        const dayText = d => {
            const diff = Math.round((new Date(`${d}T12:00`) - new Date(`${ymd(now)}T12:00`)) / 86400000);
            return diff === 0 ? 'Bugün' : diff === 1 ? 'Yarın' : new Date(`${d}T12:00`).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
        };

        const delta = avgTyt != null && avgPrev != null ? avgTyt - avgPrev : null;
        return `
            <div class="ov-head">
                <div>
                    <h1>Ana Panel</h1>
                    <p>${esc(PrefsService.getSystem().dershaneAdi)} · ${now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
            </div>

            <div class="ov-kpis">
                <div class="ov-kpi"><label>Öğrenci</label><strong>${students.length}</strong><small>${teacherCount} öğretmen</small></div>
                <div class="ov-kpi"><label>Ortalama TYT neti</label><strong>${fmt(avgTyt)}</strong>
                    <small>${delta == null ? 'son denemelere göre' : `<span style="color:${delta >= 0 ? 'var(--green)' : 'var(--red)'}">${delta >= 0 ? '▲' : '▼'} ${fmt(Math.abs(delta))}</span> önceki denemeye göre`}</small></div>
                <div class="ov-kpi" data-go="/admin-weekly"><label>Bu hafta etüt</label><strong>${booked}</strong><small>%${fill} doluluk · ${week.length} slot</small></div>
                <div class="ov-kpi"><label>Devam oranı</label><strong>${attendance == null ? '—' : `%${attendance}`}</strong><small>${marked.length} yoklamaya göre</small></div>
                <div class="ov-kpi" data-go="/admin-dashboard"><label>Onay bekleyen talep</label><strong style="${pending ? 'color:var(--orange)' : ''}">${pending}</strong><small>${pending ? 'Sistem › Talepler' : 'bekleyen yok'}</small></div>
            </div>

            <div class="ov-card ov-chart">
                <h3>Akademik gelişim <small>deneme günlerine göre ortalama TYT neti</small></h3>
                ${points.length > 1 ? LineChart.render(points, { max: 120, height: 230, unit: ' net' }) : '<div class="ov-empty">Grafik için en az iki farklı tarihte deneme sonucu gerekiyor.</div>'}
            </div>

            <div class="ov-grid">
                <div class="ov-card">
                    <h3>Öğrenci durumu <small>rapor için öğrenciye tıkla</small></h3>
                    <div style="max-height:330px; overflow-y:auto;">
                    ${rows.length ? rows.map(s => `
                        <div class="ov-row" data-report="${esc(s.email)}" title="${esc(s.name)} · PDF rapor">
                            <div><b>${esc(s.name)}</b> ${tag(s)}</div>
                            <span>${s.last ? `TYT ${fmt(s.last.tytTotal)} ${trend(s)}` : 'deneme yok'} · 📄</span>
                        </div>`).join('') : '<div class="ov-empty">Henüz kayıtlı öğrenci yok.</div>'}
                    </div>
                </div>
                <div class="ov-card">
                    <h3>Yaklaşan etütler <small><a href="#" data-go-link="/admin-weekly">Takvimi aç ›</a></small></h3>
                    ${upcoming.length ? upcoming.map(a => `
                        <div class="ov-row">
                            <div><b>${esc(a.studentName || '—')}</b><div style="font-size:.78rem; color:var(--label-3);">${esc(a.teacherBranch || '')} · ${esc(a.teacherName || '')}</div></div>
                            <span>${dayText(a.date)} · ${esc(a.time)}</span>
                        </div>`).join('') : '<div class="ov-empty">Önümüzdeki günlerde onaylı etüt yok.</div>'}
                </div>
            </div>`;
    },

    renderTeacherList: () => {
        const allTeachers = UserService.getAll().filter(u =>
            u.rol === 'ogretmen' || u.role === 'teacher' || u.rol === 'teacher' || u.role === 'ogretmen'
        );

        return `
        <div class="admin-page">
            ${AdminHome.renderOverview()}
            <style>
                .teacher-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
                .teacher-card {
                    display: flex; align-items: center; gap: 16px;
                    background: var(--surface); border: 1px solid var(--separator);
                    border-radius: 14px; padding: 18px 22px;
                    cursor: pointer; transition: all 0.25s ease;
                    position: relative; overflow: hidden;
                }
                .teacher-card::before {
                    content: ''; position: absolute;
                    left: 0; top: 0; bottom: 0; width: 4px;
                    background: linear-gradient(135deg, var(--indigo), var(--accent));
                    border-radius: 4px 0 0 4px;
                }
                .teacher-card:hover {
                    background: var(--surface-hover); border-color: var(--accent);
                    transform: translateY(-3px);
                    box-shadow: 0 8px 24px color-mix(in srgb, var(--accent) 15%, transparent);
                }
                .teacher-avatar-circle {
                    width: 52px; height: 52px;
                    background: linear-gradient(135deg, var(--indigo), var(--accent));
                    border-radius: 50%;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 1.25rem; font-weight: 800; color: white;
                    flex-shrink: 0; box-shadow: 0 4px 12px color-mix(in srgb, var(--indigo) 40%, transparent);
                }
                .teacher-card-info { flex: 1; }
                .teacher-card-name { font-size: 1.05rem; font-weight: 700; color: var(--label); margin-bottom: 4px; }
                .teacher-card-branch { font-size: 0.82rem; color: var(--accent); font-weight: 600; margin-bottom: 6px; }
                .teacher-card-arrow { color: var(--separator); font-size: 1.4rem; transition: 0.2s; }
                .teacher-card:hover .teacher-card-arrow { color: var(--accent); transform: translateX(3px); }
            </style>

            <div style="margin-bottom:1rem;">
                <h2 class="ov-section-title">👨‍🏫 Öğretmenler ve ders programı</h2>
                <p style="color:var(--label-3); margin:0; font-size:0.9rem;">${allTeachers.length} kayıtlı öğretmen · Ders programı matrisini açmak için öğretmene tıklayın</p>
            </div>

            <div class="teacher-list">
                ${allTeachers.length === 0 ? `
                    <div style="grid-column: 1 / -1; text-align:center; padding:5rem; background:var(--surface); border-radius:16px; border:1px dashed var(--separator);">
                        <div style="font-size:4rem; margin-bottom:1rem;">👨‍🏫</div>
                        <h3 style="color:var(--label-3); margin:0 0 0.5rem;">Henüz kayıtlı öğretmen yok</h3>
                        <p style="color:var(--label-3); font-size:0.9rem;">Öğretmenler kayıt oldukça burada listelenecek.</p>
                    </div>
                ` : allTeachers.map(t => {
                    const teacherName = t.name || `${t.ad || ''} ${t.soyad || ''}`.trim();
                    const initials = teacherName.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                    const branch = t.branch || t.brans || 'Genel';
                    const scheduleCount = ClassScheduleService.getByTeacher(t.email).length;
                    
                    return `
                        <div class="teacher-card" data-teacher-email="${t.email}">
                            <div class="teacher-avatar-circle">${initials || '?'}</div>
                            <div class="teacher-card-info">
                                <div class="teacher-card-name">${teacherName}</div>
                                <div class="teacher-card-branch">📚 ${branch}</div>
                                <div style="font-size:0.75rem; color:var(--label-3); margin-top:4px;">
                                    Haftalık Ders Sayısı: <span style="color:var(--label-2); font-weight:600;">${scheduleCount}</span>
                                </div>
                            </div>
                            <div class="teacher-card-arrow">›</div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
        `;
    },

    renderTeacherDetail: () => {
        const allTeachers = UserService.getAll();
        const teacher = allTeachers.find(t => t.email === selectedTeacherId);
        if (!teacher) {
            selectedTeacherId = null;
            return AdminHome.renderTeacherList();
        }

        const teacherName = teacher.name || `${teacher.ad || ''} ${teacher.soyad || ''}`.trim();
        const branch = teacher.branch || teacher.brans || 'Genel';
        const schedules = ClassScheduleService.getByTeacher(selectedTeacherId);
        
        const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

        return `
        <div class="admin-page">
            <style>
                .btn-back { background: var(--surface); color: var(--label-2); border: 1px solid var(--separator); padding: 8px 16px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-weight: 600; margin-bottom: 1.5rem; display: inline-flex; align-items: center; gap: 8px; }
                .btn-back:hover { background: var(--separator); color: var(--label); }
                
                .schedule-matrix { width: 100%; border-collapse: collapse; margin-top: 1rem; background: var(--surface); border-radius: 12px; overflow: hidden; box-shadow: var(--shadow-sm); }
                .schedule-matrix th, .schedule-matrix td { border: 1px solid var(--separator); text-align: center; }
                .schedule-matrix th { background: var(--fill); color: var(--label-2); font-size: 0.85rem; padding: 12px 6px; }
                .schedule-matrix td { height: 75px; position: relative; transition: background 0.2s; padding: 4px; min-width: 90px; }
                .schedule-matrix td:not(.day-header):hover { background: color-mix(in srgb, var(--accent) 5%, transparent); cursor: pointer; }
                
                .day-header { font-weight: 800; color: var(--label) !important; font-size: 0.9rem; background: var(--fill); }
                
                .matrix-cell-empty { display: flex; align-items: center; justify-content: center; height: 100%; color: var(--label-3); font-size: 1.2rem; opacity: 0; transition: 0.2s; }
                .schedule-matrix td:hover .matrix-cell-empty { opacity: 1; color: var(--accent); }
                
                .matrix-cell-filled { background: color-mix(in srgb, var(--indigo) 15%, transparent); border-left: 4px solid var(--indigo); height: 100%; border-radius: 4px; padding: 6px; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; }
                .matrix-class-name { font-weight: 800; color: var(--label); font-size: 0.9rem; margin-bottom: 2px; }
                .matrix-class-subj { color: var(--indigo); font-size: 0.75rem; font-weight: 600; }
                
                .btn-delete-slot { position: absolute; top: 2px; right: 2px; background: color-mix(in srgb, var(--red) 80%, transparent); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; cursor: pointer; opacity: 0; transition: 0.2s; }
                .matrix-cell-filled:hover .btn-delete-slot { opacity: 1; }
                .btn-delete-slot:hover { background: var(--red); transform: scale(1.1); }

                /* Modal Stilleri */
                .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: var(--scrim); backdrop-filter: blur(5px); display: none; align-items: center; justify-content: center; z-index: 1000; opacity: 0; transition: opacity 0.3s; }
                .modal-overlay.active { display: flex; opacity: 1; }
                .modal-content { background: var(--surface); border: 1px solid var(--separator); border-radius: 16px; padding: 2rem; width: 400px; box-shadow: var(--shadow-lg); transform: translateY(20px); transition: transform 0.3s; }
                .modal-overlay.active .modal-content { transform: translateY(0); }
                .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid var(--separator); padding-bottom: 1rem; }
                .modal-header h3 { margin: 0; color: var(--accent); font-size: 1.3rem; }
                .btn-close-modal { background: none; border: none; color: var(--label-2); font-size: 1.5rem; cursor: pointer; transition: 0.2s; }
                .btn-close-modal:hover { color: var(--label); }
                
                .form-group { margin-bottom: 1.2rem; }
                .form-group label { display: block; font-size: 0.85rem; color: var(--label-2); margin-bottom: 6px; font-weight: 600; }
                .form-input { width: 100%; padding: 12px; background: var(--bg); border: 1px solid var(--separator); color: var(--label); border-radius: 8px; font-size: 0.95rem; }
                .form-input:focus { border-color: var(--accent); outline: none; }
                .btn-submit { background: var(--accent); color: #fff; border: none; padding: 12px; width: 100%; border-radius: 8px; font-weight: 800; cursor: pointer; margin-top: 10px; transition: 0.2s; font-size: 1rem; }
                .btn-submit:hover { background: var(--accent-hover); transform: translateY(-2px); }
            </style>

            <button id="btn-admin-back" class="btn-back">
                &larr; Öğretmenler Listesine Dön
            </button>

            <div style="margin-bottom: 1.5rem;">
                <h1 style="font-size: 2.2rem; color: var(--label); margin: 0 0 5px;">${teacherName}</h1>
                <div style="color: var(--accent); font-size: 1.05rem; font-weight: 600;">📚 ${branch} | Haftalık Ders Matrisi</div>
                <p style="color: var(--label-2); font-size: 0.9rem; margin-top: 8px;">Ders atamak istediğiniz hücreye tıklayın. (Değişiklikler anında öğretmenin programına yansır)</p>
            </div>

            <div style="overflow-x: auto; padding-bottom: 2rem;">
                <table class="schedule-matrix">
                    <thead>
                        <tr>
                            <th style="width: 120px; background:var(--bg); border-color:var(--surface);"></th>
                            ${hours.map(h => `<th>${h}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${days.map(day => `
                            <tr>
                                <td class="day-header">${day}</td>
                                ${hours.map(time => {
                                    const slot = schedules.find(s => s.day === day && s.time === time);
                                    if (slot) {
                                        return `
                                            <td data-slot-id="${slot.id}" class="has-slot">
                                                <div class="matrix-cell-filled">
                                                    <button class="btn-delete-slot" data-id="${slot.id}" title="Dersi Sil">×</button>
                                                    <div class="matrix-class-name">${slot.className}</div>
                                                    <div class="matrix-class-subj">${slot.subject}</div>
                                                </div>
                                            </td>
                                        `;
                                    } else {
                                        return `
                                            <td data-day="${day}" data-time="${time}" class="empty-slot">
                                                <div class="matrix-cell-empty">➕</div>
                                            </td>
                                        `;
                                    }
                                }).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Ders Ekleme Modalı -->
            <div id="add-class-modal" class="modal-overlay">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="modal-title">Ders Ekle</h3>
                        <button class="btn-close-modal" id="btn-close-modal">&times;</button>
                    </div>
                    <form id="admin-add-class-form">
                        <div class="form-group">
                            <label>Sınıf / Grup Adı</label>
                            <input type="text" id="class-name" class="form-input" placeholder="Örn: 12-A, Mezun 1" required autocomplete="off">
                        </div>
                        <div class="form-group">
                            <label>Ders / Konu</label>
                            <input type="text" id="class-subject" class="form-input" placeholder="Örn: Matematik" required value="${branch}" autocomplete="off">
                        </div>
                        <button type="submit" class="btn-submit">Kaydet</button>
                    </form>
                </div>
            </div>

        </div>
        `;
    },

    attachEvents: () => {
        // Ana Panel: öğrenci satırı → PDF rapor
        document.querySelectorAll('.ov-row[data-report]').forEach(row => {
            row.addEventListener('click', () => {
                if (!ReportService.open(row.dataset.report)) Toast.show('Rapor penceresi açılamadı. Tarayıcıda açılır pencerelere izin verin.', 'error');
            });
        });
        // Ana Panel: kart ve bağlantı kısayolları
        document.querySelectorAll('.ov-kpi[data-go], [data-go-link]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                navigate(el.dataset.go || el.dataset.goLink);
            });
        });

        // Öğretmen Seçme
        document.querySelectorAll('.teacher-card').forEach(card => {
            card.addEventListener('click', () => {
                selectedTeacherId = card.getAttribute('data-teacher-email');
                AdminHome.refresh();
            });
        });

        // Geri Butonu
        document.getElementById('btn-admin-back')?.addEventListener('click', () => {
            selectedTeacherId = null;
            AdminHome.refresh();
        });

        const modal = document.getElementById('add-class-modal');
        const classNameInput = document.getElementById('class-name');

        // Boş Hücreye Tıklama -> Modal Aç
        document.querySelectorAll('.empty-slot').forEach(td => {
            td.addEventListener('click', () => {
                modalState.day = td.getAttribute('data-day');
                modalState.time = td.getAttribute('data-time');
                
                document.getElementById('modal-title').innerHTML = `Ders Ekle <br><span style="font-size:0.8rem; color:var(--label-2); font-weight:normal;">${modalState.day} - ${modalState.time}</span>`;
                modal.classList.add('active');
                
                setTimeout(() => classNameInput.focus(), 100);
            });
        });

        // Modalı Kapatma
        document.getElementById('btn-close-modal')?.addEventListener('click', () => {
            modal.classList.remove('active');
        });

        // Modal Dışına Tıklayınca Kapatma
        modal?.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });

        // Form Gönderme -> Dersi Kaydet
        document.getElementById('admin-add-class-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const className = document.getElementById('class-name').value;
            const subject = document.getElementById('class-subject').value;
            
            if (modalState.day && modalState.time && className) {
                ClassScheduleService.addSchedule({
                    teacherId: selectedTeacherId,
                    day: modalState.day,
                    time: modalState.time,
                    className,
                    subject
                });
                
                modal.classList.remove('active');
                Toast.show('Ders programa eklendi.', 'success');
                AdminHome.refresh();
            }
        });

        // Silme İşlemi (Çarpı Butonu)
        document.querySelectorAll('.btn-delete-slot').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // Hücreye tıklanmayı engelle
                const slotId = btn.getAttribute('data-id');
                if (confirm('Bu dersi haftalık programdan silmek istiyor musunuz?')) {
                    ClassScheduleService.deleteSchedule(slotId);
                    Toast.show('Ders silindi.', 'success');
                    AdminHome.refresh();
                }
            });
        });
    },

    refresh: () => {
        const content = document.querySelector('.page-content');
        if (content) {
            content.innerHTML = AdminHome.render();
            AdminHome.attachEvents();
        }
    }
};
