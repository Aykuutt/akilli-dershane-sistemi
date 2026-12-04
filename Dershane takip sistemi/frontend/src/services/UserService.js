/**
 * UserService
 * Tüm kullanıcı (users) localStorage okuma/yazma işlemleri buradan yönetilir.
 * Sayfa dosyaları (pages/) doğrudan localStorage'a DOKUNMAZ.
 */
export class UserService {
    static DB_KEY = 'users';

    static getAll() {
        try {
            return JSON.parse(localStorage.getItem(this.DB_KEY)) || [];
        } catch { return []; }
    }

    static async fetchAndSync() {
        try {
            const res = await fetch('http://localhost:5000/api/auth/users', {
                headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` }
            });
            const data = await res.json();
            if (data.success) {
                // Profilim'den elle düzenlenen branş korunur; yoksa backend'deki branş kullanılır
                const previous = new Map(this.getAll().map(u => [u.email, u]));
                const backendBranch = b => (b && b !== 'Belirtilmedi' ? b : '');
                const normalizedUsers = data.users.map(u => ({
                    ...u,
                    name: `${u.ad} ${u.soyad}`,
                    role: u.rol, // Frontend 'role' bekliyor
                    branch: previous.get(u.email)?.branch || backendBranch(u.brans)
                }));
                localStorage.setItem(this.DB_KEY, JSON.stringify(normalizedUsers));
                return true;
            }
        } catch (e) { console.error('Sync error:', e); }
        return false;
    }

    static getByRole(role) {
        if (role === 'teacher' || role === 'ogretmen') {
            return this.getAll().filter(u => u.role === 'teacher' || u.rol === 'teacher' || u.role === 'ogretmen' || u.rol === 'ogretmen');
        }
        if (role === 'student' || role === 'ogrenci') {
            return this.getAll().filter(u => u.role === 'student' || u.rol === 'student' || u.role === 'ogrenci' || u.rol === 'ogrenci');
        }
        return this.getAll().filter(u => u.role === role || u.rol === role);
    }

    static count(role = null) {
        return role ? this.getByRole(role).length : this.getAll().length;
    }
}
