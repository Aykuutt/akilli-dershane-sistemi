import { App } from './App.js';

function migrateStorage() {
    const DB_KEY = 'appointments_db';

    const LEGACY_KEYS = [
        'appointments', 'all_appointments',
        'isLoggedIn', 'kullaniciAdi', 'sifre',
        'user_session', 'loggedUser',
    ];

    let current = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(DB_KEY));
        if (Array.isArray(parsed)) current = parsed;
    } catch { current = []; }

    const existingIds = new Set(current.map(a => a?.id).filter(Boolean));

    ['appointments', 'all_appointments'].forEach(key => {
        try {
            const old = JSON.parse(localStorage.getItem(key));
            if (Array.isArray(old)) {
                old.forEach(a => {
                    if (a?.id && !existingIds.has(a.id)) { current.push(a); existingIds.add(a.id); }
                });
            }
        } catch { /* ignore */ }
    });

    LEGACY_KEYS.forEach(key => localStorage.removeItem(key));
    localStorage.setItem(DB_KEY, JSON.stringify(current));
    console.log(`[Migration] Tamamlandı. appointments_db'de ${current.length} kayıt var.`);
}

function getInitialRoute() {
    try {
        const user = JSON.parse(localStorage.getItem('currentUser'));
        if (!user || !user.role) return '/';
        return { student: '/student-dashboard', teacher: '/teacher-dashboard', admin: '/admin-dashboard' }[user.role] || '/';
    } catch { return '/'; }
}

document.addEventListener('DOMContentLoaded', () => {
    try { migrateStorage(); } catch (e) { console.warn('[index] migrateStorage hatası:', e); }

    const rootElement = document.getElementById('app-container');
    if (!rootElement) { console.error("'app-container' bulunamadı!"); return; }

    const initialRoute = getInitialRoute();
    rootElement.innerHTML = App.render(initialRoute);
    App.attachEvents(initialRoute);
});
