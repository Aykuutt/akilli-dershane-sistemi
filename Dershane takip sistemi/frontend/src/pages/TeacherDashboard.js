import { AppointmentService } from '../services/AppointmentService.js';
import { AuthService } from '../services/AuthService.js';

export const TeacherDashboard = {
    render: () => `
        <div class="dashboard-container">
            <h1 style="color:var(--secondary);text-align:center;margin-bottom:1rem;">Öğretmen Paneli</h1>

            <!-- Özet Kartları -->
            <div id="teacher-summary" class="stats-grid"></div>

            <!-- Saat Ekleme -->
            <div class="panel-card" style="margin-bottom:1.5rem;">
                <h2 style="font-size:1.1rem;margin-bottom:1rem;color:#333;">Takvime Yeni Saat Ekle</h2>
                <form id="add-schedule-form" style="display:flex;gap:10px;flex-wrap:wrap;">
                    <input type="date" id="schedule-date" required class="input-field">
                    <input type="time" id="schedule-time" required class="input-field">
                    <button type="submit" class="btn-add">+ Ekle</button>
                </form>
                <div id="schedule-message" style="margin-top:0.75rem;font-weight:bold;min-height:1.2rem;"></div>
            </div>

            <!-- Boş Saatlerim -->
            <div class="panel-card" style="margin-bottom:1.5rem;">
                <h3 style="color:#555;margin-bottom:1rem;font-size:1rem;">📅 Boş Saatlerim</h3>
                <ul id="teacher-free-list" style="list-style:none;padding:0;"></ul>
            </div>

            <!-- Alınan Randevular -->
            <div class="panel-card">
                <h3 style="color:#555;margin-bottom:1rem;font-size:1rem;">🎉 Alınan Randevular</h3>
                <ul id="teacher-booked-list" style="list-style:none;padding:0;"></ul>
            </div>
        </div>
    `,

    attachEvents: () => {
        const form = document.getElementById('add-schedule-form');
        const msgDiv = document.getElementById('schedule-message');
        const user = AuthService.getCurrentUser();

        if (!user) {
            console.error('[TeacherDashboard] currentUser bulunamadı!');
            return;
        }

        // Öğretmen ID'si = email (sabit, değişmez)
        const teacherEmail = user.email;
        console.log('[TeacherDashboard] Giriş yapan öğretmen email:', teacherEmail);

        form?.addEventListener('submit', e => {
            e.preventDefault();
            const date = document.getElementById('schedule-date').value;
            const time = document.getElementById('schedule-time').value;

            const res = AppointmentService.addAvailability(teacherEmail, user.name || 'Öğretmen', date, time);
            msgDiv.style.color = res.success ? 'green' : 'red';
            msgDiv.innerText = res.message;
            if (res.success) { form.reset(); TeacherDashboard.loadSchedules(); }
            setTimeout(() => msgDiv.innerText = '', 3000);
        });

        TeacherDashboard.loadSchedules();
    },

    loadSchedules: () => {
        const user = AuthService.getCurrentUser();
        if (!user) return;

        const teacherEmail = user.email;
        const allSchedules = AppointmentService.getTeacherAppointments(teacherEmail);

        const freeList = document.getElementById('teacher-free-list');
        const bookedList = document.getElementById('teacher-booked-list');
        const summary = document.getElementById('teacher-summary');

        const bookedSlots = allSchedules.filter(s => s.status === 'booked');
        const freeSlots = allSchedules.filter(s => s.status === 'available');

        // --- Özet Kartları ---
        if (summary) {
            summary.innerHTML = [
                ['Toplam Saat', allSchedules.length, '#6366F1'],
                ['Gelen Randevu', bookedSlots.length, '#10B981'],
                ['Boş Saat', freeSlots.length, '#F59E0B']
            ].map(([label, count, color]) =>
                `<div class="stat-card" style="background:${color};">
                    <div class="stat-number">${count}</div>
                    <div class="stat-label">${label}</div>
                </div>`
            ).join('');
        }

        // --- Boş Saatler ---
        if (freeList) {
            if (freeSlots.length === 0) {
                freeList.innerHTML = `<li class="empty-state">Boş saatiniz yok.</li>`;
            } else {
                freeSlots
                    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                    .forEach(s => {
                        const li = document.createElement('li');
                        li.className = 'slot-row slot-available';
                        li.innerHTML = `
                        <div>
                            <strong>${s.date}</strong> · <strong>${s.time}</strong>
                        </div>
                        <span class="status-pill pill-free">Boş</span>`;
                        freeList.appendChild(li);
                    });
            }
        }

        // --- Alınan Randevular ---
        if (bookedList) {
            if (bookedSlots.length === 0) {
                bookedList.innerHTML = `<li class="empty-state">Henüz randevu alınmadı.</li>`;
            } else {
                bookedSlots
                    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                    .forEach(s => {
                        const li = document.createElement('li');
                        li.className = 'slot-row slot-booked';
                        li.innerHTML = `
                        <div>
                            <strong>${s.date}</strong> · <strong>${s.time}</strong>
                            <div style="margin-top:4px;font-size:0.9rem;">👤 ${s.studentName} (${s.studentId})</div>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                            <span class="status-pill pill-booked">Dolu</span>
                            <button class="btn-cancel" data-appt-id="${s.id}">İptal Et</button>
                        </div>`;
                        bookedList.appendChild(li);
                    });

                // İptal butonlarını bağla
                bookedList.querySelectorAll('.btn-cancel').forEach(btn => {
                    btn.addEventListener('click', () => {
                        if (!confirm('Bu randevuyu iptal etmek istiyor musunuz? Saat tekrar boşa düşecek.')) return;
                        const res = AppointmentService.cancelAppointment(btn.getAttribute('data-appt-id'));
                        alert(res.message);
                        if (res.success) TeacherDashboard.loadSchedules(); // Anlık yenile
                    });
                });
            }
        }
    }
};
