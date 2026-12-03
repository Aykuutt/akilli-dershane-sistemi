import { navigate } from '../app.js';
import { AuthService } from '../services/AuthService.js';
import { AppointmentService } from '../services/AppointmentService.js';
import { ClassScheduleService } from '../services/ClassScheduleService.js';

/**
 * Layout — Sol sidebar + üst bar.
 * Wrap: <div id="layout"> içine sayfa içeriği gömülür.
 */
export const Layout = {
    // Kullanıcı baş harflerinden Avatar
    avatar(name = '?') {
        const initials = name.trim().split(' ')
            .map(w => w[0].toUpperCase()).slice(0, 2).join('');
        return initials || '?';
    },

    loadTeacherSidebarSchedule(teacherEmail) {
        const slotsEl = document.getElementById('sidebar-schedule-slots');
        if (!slotsEl) return;

        const schedules = ClassScheduleService.getByTeacher(teacherEmail);
        
        if (schedules.length === 0) {
            slotsEl.innerHTML = `<div style="text-align:center; padding:1rem 0; color:#334155; font-size:0.78rem;">📭 Ders yok</div>`;
            return;
        }

        const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        let html = '';

        days.forEach(day => {
            const dayClasses = schedules.filter(s => s.day === day).sort((a, b) => a.time.localeCompare(b.time));
            if (dayClasses.length > 0) {
                html += `
                    <div style="margin-bottom:10px;">
                        <div style="font-size:0.68rem; font-weight:800; color:#475569; text-transform:uppercase; padding:0 4px; margin-bottom:4px;">
                            ${day}
                        </div>
                        ${dayClasses.map(c => `
                            <div style="
                                background:#111827; border-radius:6px; padding:8px 10px;
                                border-left:3px solid #38bdf8; margin-bottom:5px;
                            ">
                                <div style="font-weight:700; color:#f8fafc; font-size:0.8rem;">⏰ ${c.time}</div>
                                <div style="font-size:0.75rem; color:#cbd5e1; margin-top:2px;">🏫 ${c.className}</div>
                                <div style="font-size:0.65rem; color:#64748b; margin-top:2px;">📚 ${c.subject}</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        });

        slotsEl.innerHTML = html;
    },

    render(pageContent, activePage = '') {
        const user = AuthService.getCurrentUser() || {};
        const roleLabel = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici', ogrenci: 'Öğrenci', ogretmen: 'Öğretmen' };

        // Role göre menü öğeleri
        const menuItems = Layout.getMenu(user.role, activePage);

        return `
        <div class="layout">
            <!-- Sol Sidebar -->
            <aside class="sidebar">
                <div class="sidebar-brand">
                    <span class="brand-icon">🎓</span>
                    <span class="brand-text">Akıllı Dershane</span>
                </div>

                <div class="sidebar-avatar">
                    <div class="avatar">${Layout.avatar(user.name)}</div>
                    <div class="avatar-info">
                        <span class="avatar-name">${user.name}</span>
                        <span class="avatar-role">${roleLabel[user.role] || user.role}</span>
                    </div>
                </div>

                <nav class="sidebar-nav">
                    ${menuItems}
                </nav>

                <button id="sidebar-logout" class="sidebar-logout">
                    <span>🚪</span> Çıkış Yap
                </button>
            </aside>

            <!-- Sağ İçerik -->
            <div class="layout-main">
                <!-- Üst Bar -->
                <header class="topbar">
                    <button class="sidebar-toggle" id="sidebar-toggle">☰</button>
                    <div class="topbar-title" id="topbar-title">${Layout.pageTitle(activePage)}</div>
                    <div class="topbar-user">
                        <div class="avatar avatar-sm">${Layout.avatar(user.name)}</div>
                        <span class="topbar-username">${user.name}</span>
                    </div>
                </header>

                <!-- Sayfa İçeriği -->
                <main class="page-content page-fade-in">
                    ${pageContent}
                </main>
            </div>
        </div>
        <div id="toast-container"></div>`;
    },

    getMenu(role, active) {
        const all = [
            { key: 'dashboard', icon: '🏠', label: 'Ana Sayfa', route: Layout.dashRoute(role) },
        ];

        if (role === 'teacher' || role === 'ogretmen') {
            all.push({ key: 'schedule', icon: '📅', label: 'Ders Programım', route: '/teacher-schedule' });
        }

        all.push({ key: 'profile', icon: '👤', label: 'Profilim', route: '/profile' });

        if (role === 'admin') {
            all.splice(1, 0, { key: 'admin', icon: '⚙️', label: 'Sistem', route: '/admin-dashboard' });
            all.splice(2, 0, { key: 'weekly', icon: '🗓️', label: 'Haftalık Takvim', route: '/admin-weekly' });
        }

        return all.map(item => `
            <a class="nav-item ${active === item.key ? 'nav-active' : ''}"
               data-route="${item.route}">
                <span class="nav-icon">${item.icon}</span>
                <span>${item.label}</span>
            </a>`).join('');
    },

    dashRoute(role) {
        return { student: '/student-dashboard', teacher: '/teacher-dashboard', admin: '/admin-home' }[role] || '/';
    },

    pageTitle(activePage) {
        const titles = {
            'dashboard': 'Panel',
            'profile': 'Profilim',
            'admin': 'Sistem Yönetimi'
        };
        return titles[activePage] || 'Akıllı Dershane';
    },

    attachEvents() {
        // Sidebar nav linkleri
        document.querySelectorAll('.nav-item[data-route]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                navigate(link.getAttribute('data-route'));
            });
        });

        // Çıkış
        document.getElementById('sidebar-logout')?.addEventListener('click', () => {
            AuthService.logout();
            navigate('/');
        });

        // Mobil sidebar toggle
        document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
            document.querySelector('.sidebar')?.classList.toggle('sidebar-open');
        });

        // Öğretmen: sidebar ders programını yükle
        const user = AuthService.getCurrentUser() || {};
        if (user.role === 'teacher' || user.role === 'ogretmen') {
            Layout.loadTeacherSidebarSchedule(user.email);
        }
    }
};
