/**
 * Toast Notification Utility
 * Kullanım: Toast.show('Mesaj', 'success' | 'error' | 'info')
 */
export const Toast = {
    show(message, type = 'success', duration = 3000) {
        // Container'ı yoksa oluştur
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        // Apple tarzı sade simgeler — renkleri CSS'ten (.toast-success .toast-icon vb.)
        const icons = { success: '✓', error: '✕', info: 'ⓘ' };
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span class="toast-icon">${icons[type] || '💬'}</span><span>${message}</span>`;
        container.appendChild(toast);

        // Animasyon için kısa gecikme
        setTimeout(() => toast.classList.add('toast-visible'), 10);

        // Otomatik kaldır
        setTimeout(() => {
            toast.classList.remove('toast-visible');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
};
