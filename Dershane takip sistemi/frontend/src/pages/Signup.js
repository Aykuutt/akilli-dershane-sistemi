import { navigate } from '../App.js';
import { AuthService } from '../services/AuthService.js';

export const Signup = {
    render: () => `
        <div class="auth-bg">
            <div class="stationery-layer" aria-hidden="true">
                <span class="item i1">📚</span><span class="item i2">✏️</span>
                <span class="item i3">📐</span><span class="item i4">📏</span>
                <span class="item i5">🖊️</span><span class="item i6">📓</span>
                <span class="item i7">🔬</span><span class="item i8">📌</span>
                <span class="item i9">🖋️</span><span class="item i10">📎</span>
                <span class="item i11">🗂️</span><span class="item i12">📐</span>
                <span class="item i13">✂️</span><span class="item i14">📚</span>
                <span class="item i15">🖍️</span>
            </div>
            <div class="auth-overlay"></div>

            <div class="auth-card">
                <div class="auth-logo"><span class="auth-logo-icon">🎓</span></div>
                <h1 class="auth-title">Akıllı Dershane Sistemi</h1>
                <p class="auth-subtitle">Rolünü seç ve sisteme katıl</p>

                <form id="signup-form" class="auth-form">
                    <div class="auth-field">
                        <label class="auth-label">Rol Seçimi</label>
                        <select id="signup-role" class="auth-input">
                            <option value="student">👨‍🎓 Öğrenci</option>
                            <option value="teacher">👨‍🏫 Öğretmen</option>
                            <option value="admin">🛡️ Yönetici</option>
                        </select>
                    </div>
                    <div class="auth-field">
                        <label class="auth-label" for="signup-code">Güvenlik Kodu / Öğrenci No</label>
                        <input type="text" id="signup-code" class="auth-input"
                               placeholder="Örn: 1001 | DERSHANE2026" required autocomplete="off">
                    </div>
                    <div id="signup-message" class="auth-message"></div>
                    <button type="submit" class="auth-btn" id="auth-submit-btn">Sisteme Gir</button>
                </form>

                <p class="auth-hint">
                    Öğrenci: <code>1001–1005</code> &nbsp;|&nbsp;
                    Öğretmen: <code>DERSHANE2026</code> &nbsp;|&nbsp;
                    Yönetici: <code>ADMIN2026</code>
                </p>
            </div>
        </div>
    `,

    attachEvents: () => {
        const form = document.getElementById('signup-form');
        const msgDiv = document.getElementById('signup-message');

        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const role = document.getElementById('signup-role').value;
            const code = document.getElementById('signup-code').value.trim();

            console.log(`Giriş Denemesi: [${role.toUpperCase()}] kod="${code}"`);

            const response = AuthService.register({
                role,
                email: `${role}_${code}@dershane.local`,
                studentNo: code,
                code: code
            });

            if (response.success) {
                msgDiv.className = 'auth-message auth-msg-success';
                msgDiv.innerText = '✅ Giriş başarılı, yönlendiriliyorsunuz...';

                const btn = document.getElementById('auth-submit-btn');
                if (btn) { btn.innerText = 'Yükleniyor...'; btn.disabled = true; }

                const routeMap = {
                    student: '/student-dashboard',
                    teacher: '/teacher-dashboard',
                    admin: '/admin-dashboard'
                };
                setTimeout(() => navigate(routeMap[role] || '/'), 400);
            } else {
                msgDiv.className = 'auth-message auth-msg-error';
                msgDiv.innerText = '❌ ' + response.message;
            }
        });
    }
};
