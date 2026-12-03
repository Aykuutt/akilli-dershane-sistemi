import { UserService } from '../services/UserService.js';
import { ClassScheduleService } from '../services/ClassScheduleService.js';
import { Toast } from '../components/Toast.js';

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

    renderTeacherList: () => {
        const allTeachers = UserService.getAll().filter(u =>
            u.rol === 'ogretmen' || u.role === 'teacher' || u.rol === 'teacher' || u.role === 'ogretmen'
        );

        return `
        <div style="background:#0f172a; min-height:100vh; color:#f8fafc; padding:2rem; font-family:'Inter',sans-serif;">
            <style>
                .teacher-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
                .teacher-card {
                    display: flex; align-items: center; gap: 16px;
                    background: #1e293b; border: 1px solid #334155;
                    border-radius: 14px; padding: 18px 22px;
                    cursor: pointer; transition: all 0.25s ease;
                    position: relative; overflow: hidden;
                }
                .teacher-card::before {
                    content: ''; position: absolute;
                    left: 0; top: 0; bottom: 0; width: 4px;
                    background: linear-gradient(135deg, #4f46e5, #38bdf8);
                    border-radius: 4px 0 0 4px;
                }
                .teacher-card:hover {
                    background: #243147; border-color: #38bdf8;
                    transform: translateY(-3px);
                    box-shadow: 0 8px 24px rgba(56,189,248,0.15);
                }
                .teacher-avatar-circle {
                    width: 52px; height: 52px;
                    background: linear-gradient(135deg, #4f46e5, #38bdf8);
                    border-radius: 50%;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 1.25rem; font-weight: 800; color: white;
                    flex-shrink: 0; box-shadow: 0 4px 12px rgba(79,70,229,0.4);
                }
                .teacher-card-info { flex: 1; }
                .teacher-card-name { font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin-bottom: 4px; }
                .teacher-card-branch { font-size: 0.82rem; color: #38bdf8; font-weight: 600; margin-bottom: 6px; }
                .teacher-card-arrow { color: #334155; font-size: 1.4rem; transition: 0.2s; }
                .teacher-card:hover .teacher-card-arrow { color: #38bdf8; transform: translateX(3px); }
            </style>

            <div style="margin-bottom:2.5rem;">
                <h1 style="font-size:2rem; color:#38bdf8; margin:0 0 0.5rem;">👨‍🏫 Öğretmenler</h1>
                <p style="color:#64748b; margin:0; font-size:1.05rem;">${allTeachers.length} kayıtlı öğretmen · Ders programı matrisini açmak için öğretmene tıklayın</p>
            </div>

            <div class="teacher-list">
                ${allTeachers.length === 0 ? `
                    <div style="grid-column: 1 / -1; text-align:center; padding:5rem; background:#1e293b; border-radius:16px; border:1px dashed #334155;">
                        <div style="font-size:4rem; margin-bottom:1rem;">👨‍🏫</div>
                        <h3 style="color:#64748b; margin:0 0 0.5rem;">Henüz kayıtlı öğretmen yok</h3>
                        <p style="color:#475569; font-size:0.9rem;">Öğretmenler kayıt oldukça burada listelenecek.</p>
                    </div>
                ` : allTeachers.map(t => {
                    const teacherName = t.name || `${t.ad || ''} ${t.soyad || ''}`.trim();
                    const initials = teacherName.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                    const branch = t.brans || t.branch || 'Genel';
                    const scheduleCount = ClassScheduleService.getByTeacher(t.email).length;
                    
                    return `
                        <div class="teacher-card" data-teacher-email="${t.email}">
                            <div class="teacher-avatar-circle">${initials || '?'}</div>
                            <div class="teacher-card-info">
                                <div class="teacher-card-name">${teacherName}</div>
                                <div class="teacher-card-branch">📚 ${branch}</div>
                                <div style="font-size:0.75rem; color:#64748b; margin-top:4px;">
                                    Haftalık Ders Sayısı: <span style="color:#94a3b8; font-weight:600;">${scheduleCount}</span>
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
        const branch = teacher.brans || teacher.branch || 'Genel';
        const schedules = ClassScheduleService.getByTeacher(selectedTeacherId);
        
        const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

        return `
        <div style="background:#0f172a; min-height:100vh; color:#f8fafc; padding:2rem; font-family:'Inter',sans-serif;">
            <style>
                .btn-back { background: #1e293b; color: #94a3b8; border: 1px solid #334155; padding: 8px 16px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-weight: 600; margin-bottom: 1.5rem; display: inline-flex; align-items: center; gap: 8px; }
                .btn-back:hover { background: #334155; color: white; }
                
                .schedule-matrix { width: 100%; border-collapse: collapse; margin-top: 1rem; background: #1e293b; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
                .schedule-matrix th, .schedule-matrix td { border: 1px solid #334155; text-align: center; }
                .schedule-matrix th { background: #111827; color: #94a3b8; font-size: 0.85rem; padding: 12px 6px; }
                .schedule-matrix td { height: 75px; position: relative; transition: background 0.2s; padding: 4px; min-width: 90px; }
                .schedule-matrix td:not(.day-header):hover { background: rgba(56, 189, 248, 0.05); cursor: pointer; }
                
                .day-header { font-weight: 800; color: #f8fafc !important; font-size: 0.9rem; background: #111827; }
                
                .matrix-cell-empty { display: flex; align-items: center; justify-content: center; height: 100%; color: #475569; font-size: 1.2rem; opacity: 0; transition: 0.2s; }
                .schedule-matrix td:hover .matrix-cell-empty { opacity: 1; color: #38bdf8; }
                
                .matrix-cell-filled { background: rgba(99, 102, 241, 0.15); border-left: 4px solid #6366f1; height: 100%; border-radius: 4px; padding: 6px; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; }
                .matrix-class-name { font-weight: 800; color: #f8fafc; font-size: 0.9rem; margin-bottom: 2px; }
                .matrix-class-subj { color: #818cf8; font-size: 0.75rem; font-weight: 600; }
                
                .btn-delete-slot { position: absolute; top: 2px; right: 2px; background: rgba(239, 68, 68, 0.8); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; cursor: pointer; opacity: 0; transition: 0.2s; }
                .matrix-cell-filled:hover .btn-delete-slot { opacity: 1; }
                .btn-delete-slot:hover { background: #ef4444; transform: scale(1.1); }

                /* Modal Stilleri */
                .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(5px); display: none; align-items: center; justify-content: center; z-index: 1000; opacity: 0; transition: opacity 0.3s; }
                .modal-overlay.active { display: flex; opacity: 1; }
                .modal-content { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 2rem; width: 400px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); transform: translateY(20px); transition: transform 0.3s; }
                .modal-overlay.active .modal-content { transform: translateY(0); }
                .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid #334155; padding-bottom: 1rem; }
                .modal-header h3 { margin: 0; color: #38bdf8; font-size: 1.3rem; }
                .btn-close-modal { background: none; border: none; color: #94a3b8; font-size: 1.5rem; cursor: pointer; transition: 0.2s; }
                .btn-close-modal:hover { color: white; }
                
                .form-group { margin-bottom: 1.2rem; }
                .form-group label { display: block; font-size: 0.85rem; color: #cbd5e1; margin-bottom: 6px; font-weight: 600; }
                .form-input { width: 100%; padding: 12px; background: #0f172a; border: 1px solid #334155; color: white; border-radius: 8px; font-size: 0.95rem; }
                .form-input:focus { border-color: #38bdf8; outline: none; }
                .btn-submit { background: #38bdf8; color: #0f172a; border: none; padding: 12px; width: 100%; border-radius: 8px; font-weight: 800; cursor: pointer; margin-top: 10px; transition: 0.2s; font-size: 1rem; }
                .btn-submit:hover { background: #0ea5e9; transform: translateY(-2px); }
            </style>

            <button id="btn-admin-back" class="btn-back">
                &larr; Öğretmenler Listesine Dön
            </button>

            <div style="margin-bottom: 1.5rem;">
                <h1 style="font-size: 2.2rem; color: #f8fafc; margin: 0 0 5px;">${teacherName}</h1>
                <div style="color: #38bdf8; font-size: 1.05rem; font-weight: 600;">📚 ${branch} | Haftalık Ders Matrisi</div>
                <p style="color: #94a3b8; font-size: 0.9rem; margin-top: 8px;">Ders atamak istediğiniz hücreye tıklayın. (Değişiklikler anında öğretmenin programına yansır)</p>
            </div>

            <div style="overflow-x: auto; padding-bottom: 2rem;">
                <table class="schedule-matrix">
                    <thead>
                        <tr>
                            <th style="width: 120px; background:#0f172a; border-color:#1e293b;"></th>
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
                
                document.getElementById('modal-title').innerHTML = `Ders Ekle <br><span style="font-size:0.8rem; color:#94a3b8; font-weight:normal;">${modalState.day} - ${modalState.time}</span>`;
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
