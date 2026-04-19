import { AuthService } from '../services/AuthService.js';
import { navigateTo } from '../app.js';

export const Navbar = {
    render: () => {
        return `
            <a href="#" class="nav-brand" id="nav-brand-link">Akıllı Dershane</a>
            <div class="nav-links">
                <span id="nav-greeting" style="margin-right: 1rem; color: var(--text-dark); font-weight: 500;"></span>
                <button id="logout-btn">Çıkış Yap</button>
            </div>
        `;
    },

    attachEvents: () => {
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                AuthService.logout();
                navigateTo('/login');
            });
        }

        const brandLink = document.getElementById('nav-brand-link');
        if (brandLink) {
            brandLink.addEventListener('click', (e) => {
                e.preventDefault();
                const currentUser = AuthService.getCurrentUser();
                if (currentUser) {
                    navigateTo(currentUser.role === 'teacher' ? '/teacher' : '/student');
                } else {
                    navigateTo('/login');
                }
            });
        }
    },

    updateNav: (user) => {
        const greeting = document.getElementById('nav-greeting');
        if (greeting && user) {
            greeting.innerText = `Merhaba, ${user.name} (${user.role === 'teacher' ? 'Öğretmen' : 'Öğrenci'})`;
        }
    }
};
