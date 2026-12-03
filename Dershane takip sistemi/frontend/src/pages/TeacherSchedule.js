import { ClassScheduleService } from '../services/ClassScheduleService.js';
import { AuthService } from '../services/AuthService.js';

export const TeacherSchedule = {
    render: () => `
        <div class="dashboard-container">
            <header class="admin-header" style="margin-bottom: 2rem;">
                <h1 style="display:flex; align-items:center; gap:8px;">📅 Ders Programım</h1>
                <p style="color: #94a3b8;">Yönetici tarafından adınıza tanımlanan sabit haftalık ders programı</p>
            </header>

            <div class="panel-card page-fade-in" style="background: transparent; border: none; padding: 0;">
                <div id="teacher-schedule-matrix-container">
                    <!-- Ders tablosu buraya gelecek -->
                </div>
            </div>
        </div>

        <style>
            .schedule-matrix { width: 100%; border-collapse: collapse; background: #1e293b; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
            .schedule-matrix th, .schedule-matrix td { border: 1px solid #334155; text-align: center; }
            .schedule-matrix th { background: #111827; color: #94a3b8; font-size: 0.85rem; padding: 12px 6px; }
            .schedule-matrix td { height: 75px; position: relative; padding: 4px; min-width: 90px; }
            
            .day-header { font-weight: 800; color: #f8fafc !important; font-size: 0.9rem; background: #111827; }
            
            .matrix-cell-empty { display: flex; align-items: center; justify-content: center; height: 100%; color: #334155; font-size: 0.8rem; }
            
            .matrix-cell-filled { background: rgba(56, 189, 248, 0.15); border-left: 4px solid #38bdf8; height: 100%; border-radius: 4px; padding: 6px; display: flex; flex-direction: column; justify-content: center; align-items: center; }
            .matrix-class-name { font-weight: 800; color: #f8fafc; font-size: 0.9rem; margin-bottom: 2px; }
            .matrix-class-subj { color: #38bdf8; font-size: 0.75rem; font-weight: 600; }
        </style>
    `,

    attachEvents: () => {
        TeacherSchedule.loadSchedules();
    },

    loadSchedules: () => {
        const user = AuthService.getCurrentUser();
        if (!user) return;

        const schedules = ClassScheduleService.getByTeacher(user.email);
        const container = document.getElementById('teacher-schedule-matrix-container');

        if (container) {
            if (schedules.length === 0) {
                container.innerHTML = `
                    <div style="text-align:center; padding:5rem; color:#64748b; background:#1e293b; border-radius:12px; border:2px dashed #334155;">
                        <div style="font-size:4rem; margin-bottom:1rem;">📭</div>
                        <h3 style="color:#94a3b8; margin:0 0 0.5rem;">Programınız Boş</h3>
                        Yöneticiniz henüz sizin adınıza ders tanımlamamış.
                    </div>`;
                return;
            }

            const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
            const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

            const tableHtml = `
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
                                                <td>
                                                    <div class="matrix-cell-filled">
                                                        <div class="matrix-class-name">${slot.className}</div>
                                                        <div class="matrix-class-subj">${slot.subject}</div>
                                                    </div>
                                                </td>
                                            `;
                                        } else {
                                            return `
                                                <td>
                                                    <div class="matrix-cell-empty">-</div>
                                                </td>
                                            `;
                                        }
                                    }).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            
            container.innerHTML = tableHtml;
        }
    }
};
