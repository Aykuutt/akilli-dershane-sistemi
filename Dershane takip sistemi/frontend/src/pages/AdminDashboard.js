import { UserService } from '../services/UserService.js';
import { AppointmentService } from '../services/AppointmentService.js';

export const AdminDashboard = {
    render: () => {
        // Tüm veriler servislerden geliyor — sayfa localStorage'a dokunmuyor
        const students = UserService.count('student');
        const teachers = UserService.count('teacher');
        const stats = AppointmentService.getStats();
        const users = UserService.getAll();

        return `
            <div class="dashboard-container">
                <div class="dashboard-header">
                    <h1>Yönetici Paneli</h1>
                    <p>Sistemdeki tüm veriler aşağıda gerçek zamanlı olarak listelenmektedir.</p>
                </div>

                <div class="stats-grid">
                    ${AdminDashboard.card('Kayıtlı Öğrenci', students, '#4F46E5')}
                    ${AdminDashboard.card('Kayıtlı Öğretmen', teachers, '#10B981')}
                    ${AdminDashboard.card('Alınan Randevu', stats.booked, '#DC2626')}
                    ${AdminDashboard.card('Boş Saat Dilimi', stats.available, '#F59E0B')}
                </div>

                <div class="panel-card" style="margin-top: 2rem;">
                    <h3 style="margin-bottom: 1rem; color: #333;">Kayıtlı Kullanıcılar</h3>
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Email</th>
                                <th>Rol</th>
                                <th>Öğrenci No</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${users.length === 0
                ? `<tr><td colspan="3" style="text-align:center; color:#999; padding:1rem;">Kayıtlı kullanıcı yok.</td></tr>`
                : users.map(u => `
                                    <tr>
                                        <td>${u.email}</td>
                                        <td><span class="role-badge role-${u.role}">${u.role === 'student' ? 'Öğrenci' : u.role === 'teacher' ? 'Öğretmen' : 'Yönetici'}</span></td>
                                        <td>${u.studentNo || '-'}</td>
                                    </tr>`).join('')
            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    card: (label, count, color) => `
        <div class="stat-card" style="background:${color};">
            <div class="stat-number">${count}</div>
            <div class="stat-label">${label}</div>
        </div>`,

    attachEvents: () => { }
};
