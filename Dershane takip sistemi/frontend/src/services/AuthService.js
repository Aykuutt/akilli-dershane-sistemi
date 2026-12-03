export class AuthService {

    static isAuthenticated() {
        try {
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user'));
            return !!(token && user && user.rol);
        } catch { return false; }
    }

    static getCurrentUser() {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (!user) return null;
            
            // Normalizasyon: Backend (ad, soyad, rol) -> Frontend (name, role)
            return {
                ...user,
                name: user.name || (user.ad ? `${user.ad} ${user.soyad}` : 'Kullanıcı'),
                role: user.role || user.rol || 'student'
            };
        } catch { return null; }
    }

    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }

    static getToken() {
        return localStorage.getItem('token');
    }
}
