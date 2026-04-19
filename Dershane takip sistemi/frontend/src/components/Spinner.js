/**
 * Spinner — Global yükleme göstergesi
 *
 * Kullanım:
 *   Spinner.show()          → Tam ekran spinner gösterir (max 1500ms sonra otomatik kapanır)
 *   Spinner.show('Bekle')   → Mesajla birlikte
 *   Spinner.hide()          → Manuel kapatır
 *   Spinner.inline('msg')   → Inline HTML döner
 */
export const Spinner = {
    _id: 'global-spinner',
    _safeTimer: null,            // Güvenlik zamanlayıcısı

    show(message = '', maxMs = 1500) {
        this.hide(); // Varsa eskisini temizle + önceki timer'ı iptal et

        const el = document.createElement('div');
        el.id = this._id;
        el.className = 'spinner-overlay';
        el.innerHTML = `
            <div class="spinner-box">
                <div class="spinner-ring">
                    <div></div><div></div><div></div><div></div>
                </div>
                ${message ? `<p class="spinner-msg">${message}</p>` : ''}
            </div>`;

        document.body.appendChild(el);
        requestAnimationFrame(() => el.classList.add('spinner-visible'));

        // Güvenlik kilidi: maxMs sonra zorla kapat — askıda kalmasın
        this._safeTimer = setTimeout(() => {
            console.warn('[Spinner] Güvenlik kilidi devreye girdi, zorla kapatılıyor.');
            this.hide();
        }, maxMs);
    },

    hide() {
        // Güvenlik zamanlayıcısını iptal et
        if (this._safeTimer) {
            clearTimeout(this._safeTimer);
            this._safeTimer = null;
        }

        const el = document.getElementById(this._id);
        if (!el) return;
        el.classList.remove('spinner-visible');
        setTimeout(() => el.remove(), 300);
    },

    /** Bir içerik alanına inline mini spinner basar */
    inline(message = 'Yükleniyor...') {
        return `
            <div class="spinner-inline">
                <div class="spinner-ring spinner-sm">
                    <div></div><div></div><div></div><div></div>
                </div>
                <span class="spinner-inline-msg">${message}</span>
            </div>`;
    }
};
