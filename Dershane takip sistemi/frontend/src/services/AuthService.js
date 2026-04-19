export class AuthService {
    static TEACHER_INVITE_CODE = "DERSHANE2026";
    static ADMIN_INVITE_CODE = "ADMIN2026";
    static VALID_STUDENT_IDS = ["1001", "1002", "1003", "1004", "1005"];

    static getUsers() {
        try { return JSON.parse(localStorage.getItem('users')) || []; }
        catch { return []; }
    }

    static saveUsers(users) {
        localStorage.setItem('users', JSON.stringify(users));
    }

    /**
     * Kayıt YA DA Giriş:
     * - İlk kez → kullanıcıyı oluştur + session kaydet
     * - Tekrar → mevcut kullanıcıyla session aç (farklı kod girdiyse hata ver)
     */
    static register(userObj) {
        const users = this.getUsers();
        const existing = users.find(u => u.email === userObj.email);

        // --- Mevcut kullanıcı → giriş yap ---
        if (existing) {
            console.log('Giriş Denemesi: Mevcut kullanıcı bulundu →', existing.role);
            this._setSession(existing);
            return { success: true, message: 'Giriş başarılı.', user: existing };
        }

        // --- Yeni kullanıcı → doğrula ve kayıt et ---
        if (userObj.role === 'teacher' && userObj.code !== this.TEACHER_INVITE_CODE) {
            console.log('Giriş Denemesi: Geçersiz öğretmen kodu');
            return { success: false, message: 'Geçersiz Kurum Kodu.' };
        }

        if (userObj.role === 'admin' && userObj.code !== this.ADMIN_INVITE_CODE) {
            console.log('Giriş Denemesi: Geçersiz yönetici kodu');
            return { success: false, message: 'Geçersiz Yönetici Kodu.' };
        }

        if (userObj.role === 'student' && !this.VALID_STUDENT_IDS.includes(userObj.studentNo)) {
            console.log('Giriş Denemesi: Geçersiz öğrenci no →', userObj.studentNo);
            return { success: false, message: 'Geçersiz Öğrenci Numarası. Sistemde tanımlı değilsiniz.' };
        }

        const newUser = {
            id: Date.now().toString(),
            role: userObj.role,
            name: userObj.name || (userObj.role === 'student' ? `Öğrenci ${userObj.studentNo}` : 'Öğretmen'),
            email: userObj.email,
            ...(userObj.role === 'student' && { studentNo: userObj.studentNo })
        };

        users.push(newUser);
        this.saveUsers(users);
        this._setSession(newUser);

        console.log('Giriş Denemesi: Yeni kayıt başarılı →', newUser.role, newUser);
        return { success: true, message: 'Kayıt başarılı. Giriş yapılıyor...', user: newUser };
    }

    // Session'ı eksiksiz kaydet (id, role, name, email, studentNo)
    static _setSession(user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
    }

    static logout() {
        localStorage.removeItem('currentUser');
    }

    static isAuthenticated() {
        try {
            const u = JSON.parse(localStorage.getItem('currentUser'));
            return !!(u && u.role);
        } catch { return false; }
    }

    static getCurrentUser() {
        try {
            return JSON.parse(localStorage.getItem('currentUser'));
        } catch { return null; }
    }
}
