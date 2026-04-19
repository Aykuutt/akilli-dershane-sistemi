import { navigate } from '../App.js';
import { AuthService } from '../services/AuthService.js';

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

    render(pageContent, activePage = '') {
        const user = AuthService.getCurrentUser() || {};
        const roleLabel = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici' };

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
                        <span class="avatar-name">${user.name || 'Kullanıcı'}</span>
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
                        <span class="topbar-username">${user.name || 'Kullanıcı'}</span>
                    </div>
                </header>

                <!-- Sayfa İçeriği -->
                <main class="page-content">
                    ${pageContent}
                </main>
            </div>
        </div>
        <div id="toast-container"></div>`;
    },

    getMenu(role, active) {
        const all = [
            { key: 'dashboard', icon: '🏠', label: 'Ana Sayfa', route: Layout.dashRoute(role) },
            { key: 'profile', icon: '👤', label: 'Profilim', route: '/profile' },
        ];
        if (role === 'admin') {
            all.splice(1, 0, { key: 'admin', icon: '⚙️', label: 'Sistem', route: '/admin-dashboard' });
        }

        return all.map(item => `
            <a class="nav-item ${active === item.key ? 'nav-active' : ''}"
               data-route="${item.route}">
                <span class="nav-icon">${item.icon}</span>
                <span>${item.label}</span>
            </a>`).join('');
    },

    dashRoute(role) {
        return { student: '/student-dashboard', teacher: '/teacher-dashboard', admin: '/admin-dashboard' }[role] || '/';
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
            link.addEventListener('click', () => navigate(link.getAttribute('data-route')));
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
    }
};
