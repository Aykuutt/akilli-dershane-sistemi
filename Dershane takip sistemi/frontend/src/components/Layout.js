import { navigate } from '../app.js';
import { AuthService } from '../services/AuthService.js';
import { AppointmentService } from '../services/AppointmentService.js';
import { ClassScheduleService } from '../services/ClassScheduleService.js';
import { PrefsService } from '../services/PrefsService.js';
import { DERSHANE } from '../config.js';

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

        // Sidebar'da sadece bugünün dersleri; haftanın tamamı "Ders Programım" sayfasında
        const today = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][new Date().getDay()];
        const todays = ClassScheduleService.getByTeacher(teacherEmail)
            .filter(s => s.day === today)
            .sort((a, b) => a.time.localeCompare(b.time));

        if (todays.length === 0) {
            slotsEl.innerHTML = `<div style="text-align:center; padding:0.6rem 0; color:var(--label-3); font-size:0.78rem;">Bugün dersin yok 🎉</div>`;
            return;
        }

        const e = Layout.escape;
        slotsEl.innerHTML = todays.map(c => `
            <div style="background:var(--fill); border-radius:6px; padding:7px 10px; border-left:3px solid var(--accent); margin-bottom:5px;">
                <div style="font-weight:700; color:var(--label); font-size:0.8rem;">⏰ ${e(c.time)} · ${e(c.className)}</div>
                <div style="font-size:0.7rem; color:var(--label-3); margin-top:2px;">📚 ${e(c.subject)}</div>
            </div>`).join('');
    },

    render(pageContent, activePage = '') {
        PrefsService.applySavedTheme();
        const user = AuthService.getCurrentUser() || {};
        const roleLabel = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici', ogrenci: 'Öğrenci', ogretmen: 'Öğretmen' };

        // Role göre menü öğeleri
        const menuItems = Layout.getMenu(user.role, activePage);

        return `
        <div class="layout">
            <!-- Sol Sidebar -->
            <aside class="sidebar">
                <div class="sidebar-brand">
                    <span class="brand-icon">${Layout.escape(DERSHANE.logo)}</span>
                    <span class="brand-text">${Layout.escape(PrefsService.getSystem().dershaneAdi)}</span>
                </div>

                <div class="sidebar-avatar" data-route="/profile" title="Profilime git">
                    <div class="avatar">${Layout.avatar(user.name)}</div>
                    <div class="avatar-info">
                        <span class="avatar-name">${user.name}</span>
                        <span class="avatar-role">${roleLabel[user.role] || user.role}</span>
                    </div>
                </div>

                <nav class="sidebar-nav">
                    ${menuItems}
                </nav>

                ${(user.role === 'teacher' || user.role === 'ogretmen') ? `
                <div class="sidebar-today" style="margin-top:0.75rem; max-height:35vh; overflow-y:auto;">
                    <div style="font-size:0.68rem; font-weight:800; color:var(--label-3); text-transform:uppercase; padding:0 4px; margin-bottom:6px;">Bugünkü Derslerim</div>
                    <div id="sidebar-schedule-slots"></div>
                </div>` : ''}

                <button id="sidebar-logout" class="sidebar-logout">
                    <span class="nav-icon">⎋</span> Çıkış Yap
                </button>
            </aside>
            <div class="sidebar-backdrop" id="sidebar-backdrop"></div>

            <!-- Sağ İçerik -->
            <div class="layout-main">
                <!-- Üst Bar -->
                <header class="topbar">
                    <button class="sidebar-toggle" id="sidebar-toggle" aria-label="Menüyü aç">☰</button>
                    <div class="topbar-title" id="topbar-title">${Layout.pageTitle(activePage)}</div>
                    <span class="topbar-date">${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                    <div class="topbar-user" data-route="/profile" title="Profilime git">
                        <div class="avatar avatar-sm">${Layout.avatar(user.name)}</div>
                        <span class="topbar-username">${user.name}</span>
                    </div>
                </header>

                ${Layout.announcement()}

                <!-- Sayfa İçeriği -->
                <main class="page-content page-fade-in">
                    ${pageContent}
                </main>
            </div>
        </div>
        <div id="toast-container"></div>`;
    },

    escape(s = '') {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    // Yöneticinin Sistem › Ayarlar'dan yazdığı duyuru (tüm rollere görünür)
    announcement() {
        const text = (PrefsService.getSystem().duyuru || '').trim();
        if (!text) return '';
        const safe = Layout.escape(text);
        return `<div class="announce" role="status"><span class="announce-icon">📣</span><div><strong>Duyuru</strong><p>${safe}</p></div></div>`;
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
        return { student: '/student-dashboard', ogrenci: '/student-dashboard', teacher: '/teacher-dashboard', ogretmen: '/teacher-dashboard', admin: '/admin-home' }[role] || '/';
    },

    pageTitle(activePage) {
        const titles = {
            'dashboard': 'Ana Sayfa',
            'profile': 'Profilim',
            'admin': 'Sistem Yönetimi',
            'weekly': 'Haftalık Takvim',
            'schedule': 'Ders Programım'
        };
        return titles[activePage] || PrefsService.getSystem().dershaneAdi;
    },

    attachEvents() {
        // Layout kalıcıdır; SPA geçişlerinde dinleyiciler tekrar eklenmesin
        const layoutEl = document.querySelector('.layout');
        if (layoutEl && !layoutEl.dataset.bound) {
            layoutEl.dataset.bound = '1';
            const sidebar = document.querySelector('.sidebar');
            const closeSidebar = () => sidebar?.classList.remove('sidebar-open');

            // Sidebar nav linkleri, avatar ve üst bar kullanıcı kısayolu
            document.querySelectorAll('.nav-item[data-route], .sidebar-avatar[data-route], .topbar-user[data-route]').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    closeSidebar();
                    navigate(link.getAttribute('data-route'));
                });
            });

            // Çıkış
            document.getElementById('sidebar-logout')?.addEventListener('click', () => {
                AuthService.logout();
                navigate('/');
            });

            // Mobil sidebar aç/kapat
            document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
                sidebar?.classList.toggle('sidebar-open');
            });
            document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);
            document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });
        }

        // Öğretmen: sidebar ders programını yükle
        const user = AuthService.getCurrentUser() || {};
        if (user.role === 'teacher' || user.role === 'ogretmen') {
            Layout.loadTeacherSidebarSchedule(user.email);
        }
    }
};
