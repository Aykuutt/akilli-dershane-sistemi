/**
 * PrefsService — kişisel tercihler ve dershane geneli sistem ayarları.
 *
 * localStorage["prefs:<email>"]   → { theme, notes, bio, plan: [...], goal: { hedef, tytNet, aytNet } }
 * localStorage["system_settings"] → { dershaneAdi, yksTarihi, etutSuresi, haftalikEtutLimiti, duyuru }
 */
import { DERSHANE } from '../config.js';

export class PrefsService {
    static SYSTEM_KEY = 'system_settings';

    static SYSTEM_DEFAULTS = {
        dershaneAdi: DERSHANE.ad,
        // ÖSYM tarihi açıklayınca yönetici Sistem › Ayarlar'dan günceller
        yksTarihi: '2027-06-19',
        etutSuresi: 40,
        haftalikEtutLimiti: 3,
        duyuru: ''
    };

    static USER_DEFAULTS = {
        theme: 'auto',
        notes: '',
        bio: '',
        plan: [], // öğrenci çalışma planı: { id, date, ders, konu, soru, cozulen, done }
        goal: { hedef: '', tytNet: '', aytNet: '' }
    };

    static #read(key, fallback) {
        try {
            const v = JSON.parse(localStorage.getItem(key));
            return v && typeof v === 'object' ? v : fallback;
        } catch { return fallback; }
    }

    // ── Kişisel tercihler ────────────────────────────────────────
    static getUser(email) {
        const saved = this.#read(`prefs:${email}`, {});
        return { ...this.USER_DEFAULTS, ...saved, goal: { ...this.USER_DEFAULTS.goal, ...(saved.goal || {}) } };
    }

    static setUser(email, patch) {
        const next = { ...this.getUser(email), ...patch };
        localStorage.setItem(`prefs:${email}`, JSON.stringify(next));
        return next;
    }

    // ── Tema ─────────────────────────────────────────────────────
    static applyTheme(theme) {
        const root = document.documentElement;
        if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
        // Kurumsal temanın varsayılanı açık mod; koyu modu kullanıcı Profil'den seçebilir
        else if (root.dataset.skin === 'kurumsal') root.dataset.theme = 'light';
        else delete root.dataset.theme;
    }

    static applySavedTheme() {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            this.applyTheme(user?.email ? this.getUser(user.email).theme : 'auto');
        } catch { this.applyTheme('auto'); }
    }

    // ── Sistem ayarları ──────────────────────────────────────────
    // Eski sürümlerin her kayıtta yazdığı varsayılan ad; config.js'teki adın önüne geçmesin
    static #LEGACY_DEFAULT_NAME = 'Akıllı Dershane';

    static getSystem() {
        const saved = { ...this.#read(this.SYSTEM_KEY, {}) };
        if (!saved.dershaneAdi || saved.dershaneAdi === PrefsService.#LEGACY_DEFAULT_NAME) delete saved.dershaneAdi;
        return { ...this.SYSTEM_DEFAULTS, ...saved };
    }

    static setSystem(patch) {
        const next = { ...this.getSystem(), ...patch };
        const toSave = { ...next };
        // Ad, config.js'tekiyle aynıysa kaydetme: config değişince yeni ad görünsün.
        // Yönetici farklı bir ad yazarsa o kaydedilir ve config'in önüne geçer.
        if (toSave.dershaneAdi === this.SYSTEM_DEFAULTS.dershaneAdi) delete toSave.dershaneAdi;
        localStorage.setItem(this.SYSTEM_KEY, JSON.stringify(toSave));
        return next;
    }

    // YKS'ye kalan gün (geçmişse 0)
    static daysToYks() {
        const target = new Date(`${this.getSystem().yksTarihi}T09:00:00`);
        const diff = Math.ceil((target - new Date()) / 86400000);
        return Number.isFinite(diff) ? Math.max(0, diff) : null;
    }
}
