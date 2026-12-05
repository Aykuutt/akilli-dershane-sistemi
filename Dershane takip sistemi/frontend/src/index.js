import { App } from './app.js';
import { PrefsService } from './services/PrefsService.js';
import { DemoDataService } from './services/DemoDataService.js';
import { applyBranding } from './config.js';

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

    // Migration: appointments_db -> Dershane_Master_Data
    const oldApptKey = 'appointments_db';
    const newApptKey = 'Dershane_Master_Data';
    try {
        const oldData = localStorage.getItem(oldApptKey);
        if (oldData && !localStorage.getItem(newApptKey)) {
            localStorage.setItem(newApptKey, oldData);
            localStorage.removeItem(oldApptKey);
            console.log(`[Migration] appointments_db -> ${newApptKey} başarıyla taşındı.`);
        }
    } catch (e) { console.warn('Appt Migration Hatası:', e); }

    LEGACY_KEYS.forEach(key => localStorage.removeItem(key));
    localStorage.setItem(DB_KEY, JSON.stringify(current));
    console.log(`[Migration] Tamamlandı. appointments_db'de ${current.length} kayıt var.`);
}

function getInitialRoute() {
    try {
        // Giriş yapan kullanıcı 'user' anahtarında; backend 'rol' (ogrenci/ogretmen/admin) döner
        const user = JSON.parse(localStorage.getItem('user'));
        const role = user?.rol || user?.role;
        if (!role) return '/';
        return {
            ogrenci: '/student-dashboard', student: '/student-dashboard',
            ogretmen: '/teacher-dashboard', teacher: '/teacher-dashboard',
            admin: '/admin-home'
        }[role] || '/';
    } catch { return '/'; }
}

document.addEventListener('DOMContentLoaded', () => {
    applyBranding();
    PrefsService.applySavedTheme();
    try { migrateStorage(); } catch (e) { console.warn('[index] migrateStorage hatası:', e); }
    try { DemoDataService.autoSeedFor(JSON.parse(localStorage.getItem('user'))?.email); } catch (e) { console.warn('[index] demo verisi yüklenemedi:', e); }

    const rootElement = document.getElementById('app-container');
    if (!rootElement) { console.error("'app-container' bulunamadı!"); return; }

    const initialRoute = getInitialRoute();
    rootElement.innerHTML = App.render(initialRoute);
    App.attachEvents(initialRoute);
});
