import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';

export const TeacherDashboard = {
    render: () => `
        <div class="dashboard-container">
            <header class="admin-header">
                <h1>Öğretmen Çalışma Paneli</h1>
                <p style="color: var(--label-2);">Yönetici tarafından adınıza tanımlanan haftalık randevu trafiği</p>
            </header>

            <!-- Özet Kartları -->
            <div id="teacher-summary" class="stats-grid" style="display:grid; grid-template-columns:repeat(3,1fr); gap:1.5rem; margin-bottom:2rem;"></div>

            <div class="panel-card page-fade-in" style="background: var(--surface); padding: 1.5rem; border-radius: 12px; border: 1px solid var(--separator);">
                <h3 style="color:var(--accent); margin-bottom:1.5rem; font-size:1.1rem; display:flex; align-items:center; gap:8px;">
                    🗓️ Randevularım ve Slotlar
                </h3>
                
                <div id="teacher-schedule-list" style="display: flex; flex-direction: column; gap: 12px;">
                    <!-- Slotlar dinamik olarak buraya gelecek -->
                </div>
            </div>
        </div>
        <style>
            .status-tag { padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
            .tag-available { background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent); border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent); }
            .tag-pending { background: color-mix(in srgb, var(--orange) 15%, transparent); color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 30%, transparent); }
            .tag-approved { background: color-mix(in srgb, var(--green) 15%, transparent); color: var(--green); border: 1px solid color-mix(in srgb, var(--green) 30%, transparent); }
            
            .teacher-slot-item { 
                background: var(--fill); border: 1px solid var(--separator); border-radius: 12px; 
                padding: 1rem 1.25rem; display: flex; align-items: center; justify-content: space-between;
                transition: transform 0.2s;
            }
            .teacher-slot-item:hover { transform: translateX(5px); border-color: var(--label-3); }

            .stat-item { 
                background: var(--fill); border: 1px solid var(--separator); border-left: 5px solid var(--indigo);
                padding: 1.5rem; border-radius: 12px; text-align: center;
            }
            .stat-val { font-size: 2rem; font-weight: 800; color: var(--label); }
            .stat-lab { color: var(--label-2); font-size: 0.85rem; margin-top: 5px; font-weight: 600; text-transform: uppercase; }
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
                ['Açık Slotlar', available.length, 'var(--accent)'],
                ['Onay Bekleyen', pending.length, 'var(--orange)'],
                ['Kesinleşenler', approved.length, 'var(--green)']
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
                    <div style="text-align:center; padding:3rem; color:var(--label-3); background:var(--fill); border-radius:12px; border:2px dashed var(--separator);">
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
                            borderStyle = 'border-left: 5px solid var(--accent)';
                        } else if (s.status === 'pending') {
                            statusTag = '<span class="status-tag tag-pending">ONAY BEKLİYOR</span>';
                            borderStyle = 'border-left: 5px solid var(--orange)';
                        } else if (s.status === 'approved') {
                            statusTag = '<span class="status-tag tag-approved">DOLU / ONAYLI</span>';
                            borderStyle = 'border-left: 5px solid var(--green)';
                        } else {
                            statusTag = `<span class="status-tag" style="color:var(--red)">${s.status}</span>`;
                            borderStyle = 'border-left: 5px solid var(--red)';
                        }

                        return `
                            <div class="teacher-slot-item" style="${borderStyle}">
                                <div>
                                    <div style="font-weight:700; font-size:1rem; color:var(--label);">${s.dayName || ''} · ${s.date}</div>
                                    <div style="color:var(--label-2); font-size:0.9rem; margin-top:2px;">⏰ ${s.time} seansı</div>
                                    ${s.studentName ? `<div style="margin-top:8px; font-size:0.85rem; color:var(--accent);">👤 Öğrenci: ${s.studentName}</div>` : ''}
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
