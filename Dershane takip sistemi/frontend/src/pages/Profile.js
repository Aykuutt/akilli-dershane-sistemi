import { AuthService } from '../services/AuthService.js';
import { Toast } from '../components/Toast.js';
import { Layout } from '../components/Layout.js';

export const Profile = {
    render() {
        const user = AuthService.getCurrentUser() || {};
        const roleLabel = { student: 'Öğrenci', teacher: 'Öğretmen', admin: 'Yönetici' };
        const initials = (user.name || '?').trim().split(' ').map(w => w[0].toUpperCase()).slice(0, 2).join('');

        return `
        <div style="max-width:600px;margin:0 auto;">
            <!-- Profil Kartı -->
            <div class="profile-card">
                <div class="profile-avatar-lg">${initials}</div>
                <div class="profile-info">
                    <h2 class="profile-name">${user.name || 'İsimsiz Kullanıcı'}</h2>
                    <span class="role-badge role-${user.role}">${roleLabel[user.role] || user.role}</span>
                    <div class="profile-details">
                        <div class="detail-row">
                            <span class="detail-label">📧 E-posta</span>
                            <span class="detail-val">${user.email || '-'}</span>
                        </div>
                        ${user.role === 'student' ? `
                        <div class="detail-row">
                            <span class="detail-label">🎫 Öğrenci No</span>
                            <span class="detail-val">${user.studentNo || '-'}</span>
                        </div>` : ''}
                        ${user.role === 'teacher' ? `
                        <div class="detail-row">
                            <span class="detail-label">📚 Branş</span>
                            <span class="detail-val" id="branch-display">${user.branch || 'Belirtilmemiş'}</span>
                        </div>
                        <div class="detail-row" style="align-items:flex-start;">
                            <span class="detail-label">✏️ Branşı Düzenle</span>
                            <div style="display:flex;gap:8px;flex:1;">
                                <input type="text" id="branch-input" placeholder="Matematik, Fizik..."
                                       value="${user.branch || ''}"
                                       style="flex:1;padding:6px 10px;border:1px solid #ccc;border-radius:6px;">
                                <button id="save-branch-btn" class="btn-add" style="padding:6px 12px;">Kaydet</button>
                            </div>
                        </div>` : ''}
                    </div>
                </div>
            </div>

            <!-- Şifre Değiştir -->
            <div class="panel-card" style="margin-top:1.5rem;">
                <h3 style="margin-bottom:1rem;color:#333;">🔐 Şifre Değiştir</h3>
                <form id="change-pass-form" style="display:flex;flex-direction:column;gap:12px;">
                    <input type="password" id="new-password" placeholder="Yeni şifre"
                           style="padding:10px;border:1px solid #ccc;border-radius:8px;font-size:1rem;" required minlength="4">
                    <input type="password" id="confirm-password" placeholder="Şifreyi tekrarla"
                           style="padding:10px;border:1px solid #ccc;border-radius:8px;font-size:1rem;" required minlength="4">
                    <button type="submit" class="btn-primary" style="margin-top:0;">Şifreyi Güncelle</button>
                </form>
            </div>
        </div>`;
    },

    attachEvents() {
        const user = AuthService.getCurrentUser() || {};

        // Branş kaydetme (sadece öğretmen)
        document.getElementById('save-branch-btn')?.addEventListener('click', () => {
            const branch = document.getElementById('branch-input').value.trim();
            if (!branch) return Toast.show('Branş alanı boş olamaz.', 'error');

            const users = JSON.parse(localStorage.getItem('users')) || [];
            const idx = users.findIndex(u => u.email === user.email);
            if (idx !== -1) {
                users[idx].branch = branch;
                localStorage.setItem('users', JSON.stringify(users));

                // Session'ı da güncelle
                const updated = { ...user, branch };
                localStorage.setItem('currentUser', JSON.stringify(updated));

                document.getElementById('branch-display').innerText = branch;
                Toast.show('Branş bilgisi güncellendi!', 'success');
            }
        });

        // Şifre değiştir
        document.getElementById('change-pass-form')?.addEventListener('submit', e => {
            e.preventDefault();
            const newPass = document.getElementById('new-password').value;
            const confPass = document.getElementById('confirm-password').value;

            if (newPass !== confPass) return Toast.show('Şifreler eşleşmiyor!', 'error');
            if (newPass.length < 4) return Toast.show('Şifre en az 4 karakter olmalı.', 'error');

            const users = JSON.parse(localStorage.getItem('users')) || [];
            const idx = users.findIndex(u => u.email === user.email);
            if (idx !== -1) {
                users[idx].password = newPass;
                localStorage.setItem('users', JSON.stringify(users));
                document.getElementById('change-pass-form').reset();
                Toast.show('Şifre başarıyla güncellendi!', 'success');
            }
        });
    }
};
