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
        } catch {
            return [];
        }
    }

    static getByRole(role) {
        return this.getAll().filter(u => u.role === role);
    }

    static count(role = null) {
        return role ? this.getByRole(role).length : this.getAll().length;
    }
}
