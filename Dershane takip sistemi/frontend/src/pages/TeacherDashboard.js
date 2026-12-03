import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';

export const TeacherDashboard = {
    render: () => `
        <div class="dashboard-container">
            <header class="admin-header">
                <h1>Öğretmen Çalışma Paneli</h1>
                <p style="color: #94a3b8;">Yönetici tarafından adınıza tanımlanan haftalık randevu trafiği</p>
            </header>

            <!-- Özet Kartları -->
            <div id="teacher-summary" class="stats-grid" style="display:grid; grid-template-columns:repeat(3,1fr); gap:1.5rem; margin-bottom:2rem;"></div>

            <div class="panel-card page-fade-in" style="background: #1e293b; padding: 1.5rem; border-radius: 12px; border: 1px solid #334155;">
                <h3 style="color:#38bdf8; margin-bottom:1.5rem; font-size:1.1rem; display:flex; align-items:center; gap:8px;">
                    🗓️ Randevularım ve Slotlar
                </h3>
                
                <div id="teacher-schedule-list" style="display: flex; flex-direction: column; gap: 12px;">
                    <!-- Slotlar dinamik olarak buraya gelecek -->
                </div>
            </div>
        </div>
        <style>
            .status-tag { padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
            .tag-available { background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); }
            .tag-pending { background: rgba(251, 191, 36, 0.15); color: #fbbf24; border: 1px solid rgba(251, 191, 36, 0.3); }
            .tag-approved { background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); }
            
            .teacher-slot-item { 
                background: #111827; border: 1px solid #334155; border-radius: 12px; 
                padding: 1rem 1.25rem; display: flex; align-items: center; justify-content: space-between;
                transition: transform 0.2s;
            }
            .teacher-slot-item:hover { transform: translateX(5px); border-color: #475569; }

            .stat-item { 
                background: #111827; border: 1px solid #334155; border-left: 5px solid #6366f1;
                padding: 1.5rem; border-radius: 12px; text-align: center;
            }
            .stat-val { font-size: 2rem; font-weight: 800; color: #f8fafc; }
            .stat-lab { color: #94a3b8; font-size: 0.85rem; margin-top: 5px; font-weight: 600; text-transform: uppercase; }
        </style>
    `,

    attachEvents: () => {
        TeacherDashboard.loadSchedules();
    },

    loadSchedules: () => {
        const user = AuthService.getCurrentUser();
        if (!user) return;

        const teacherEmail = user.email;
        const allAppointments = AppointmentService.getAll().filter(s => s.teacherId === teacherEmail);

        const summary = document.getElementById('teacher-summary');
        const scheduleList = document.getElementById('teacher-schedule-list');

        const pending = allAppointments.filter(s => s.status === 'pending');
        const approved = allAppointments.filter(s => s.status === 'approved');
        const available = allAppointments.filter(s => s.status === 'available');

        // --- Özet Kartları ---
        if (summary) {
            summary.innerHTML = [
                ['Açık Slotlar', available.length, '#38bdf8'],
                ['Onay Bekleyen', pending.length, '#fbbf24'],
                ['Kesinleşenler', approved.length, '#10b981']
            ].map(([label, count, color]) =>
                `<div class="stat-item" style="border-left-color: ${color};">
                    <div class="stat-val">${count}</div>
                    <div class="stat-lab">${label}</div>
                </div>`
            ).join('');
        }

        // --- Program Listesi ---
        if (scheduleList) {
            if (allAppointments.length === 0) {
                scheduleList.innerHTML = `
                    <div style="text-align:center; padding:3rem; color:#64748b; background:rgba(255,255,255,0.02); border-radius:12px; border:2px dashed #334155;">
                        📭 Henüz yöneticiniz tarafından sizin adınıza bir slot tanımlanmamış.
                    </div>`;
            } else {
                scheduleList.innerHTML = allAppointments
                    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                    .map(s => {
                        let statusTag = '';
                        let borderStyle = '';

                        if (s.status === 'available') {
                            statusTag = '<span class="status-tag tag-available">BOŞ / AÇIK</span>';
                            borderStyle = 'border-left: 5px solid #38bdf8';
                        } else if (s.status === 'pending') {
                            statusTag = '<span class="status-tag tag-pending">ONAY BEKLİYOR</span>';
                            borderStyle = 'border-left: 5px solid #fbbf24';
                        } else if (s.status === 'approved') {
                            statusTag = '<span class="status-tag tag-approved">DOLU / ONAYLI</span>';
                            borderStyle = 'border-left: 5px solid #10b981';
                        } else {
                            statusTag = `<span class="status-tag" style="color:#ef4444">${s.status}</span>`;
                            borderStyle = 'border-left: 5px solid #ef4444';
                        }

                        return `
                            <div class="teacher-slot-item" style="${borderStyle}">
                                <div>
                                    <div style="font-weight:700; font-size:1rem; color:#f8fafc;">${s.dayName || ''} · ${s.date}</div>
                                    <div style="color:#94a3b8; font-size:0.9rem; margin-top:2px;">⏰ ${s.time} seansı</div>
                                    ${s.studentName ? `<div style="margin-top:8px; font-size:0.85rem; color:#38bdf8;">👤 Öğrenci: ${s.studentName}</div>` : ''}
                                </div>
                                <div>
                                    ${statusTag}
                                </div>
                            </div>`;
                    }).join('');
            }
        }
    }
};
