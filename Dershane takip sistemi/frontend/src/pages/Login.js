import { navigate } from '../app.js';
import { DemoDataService } from '../services/DemoDataService.js';

export const Login = {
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
                <p class="auth-subtitle">Hesabına giriş yap</p>

                <form id="login-form" class="auth-form">
                    <div class="auth-field">
                        <label class="auth-label" for="login-email">E-posta Adresi</label>
                        <input type="email" id="login-email" class="auth-input" 
                               placeholder="ornek@mail.com" required autocomplete="email">
                    </div>
                    <div class="auth-field">
                        <label class="auth-label" for="login-sifre">Şifre</label>
                        <div class="pw-toggle-wrap">
                        <input type="password" id="login-sifre" class="auth-input" 
                               placeholder="••••••••" required autocomplete="current-password">
                        <button type="button" class="pw-toggle" data-target="login-sifre" aria-label="Şifreyi göster">Göster</button>
                        </div>
                    </div>

                    <div id="login-message" class="auth-message"></div>
                    <button type="submit" class="auth-btn" id="login-submit-btn">Giriş Yap</button>
                </form>

                <p class="auth-switch">
                    Hesabın yok mu?
                    <a href="#" id="go-signup-link">Kayıt Ol</a>
                </p>
            </div>
        </div>
    `,

    attachEvents: () => {
        document.querySelectorAll(".pw-toggle").forEach(btn => {
            btn.addEventListener("click", () => {
                const input = document.getElementById(btn.dataset.target);
                const show = input.type === "password";
                input.type = show ? "text" : "password";
                btn.textContent = show ? "Gizle" : "Göster";
                btn.setAttribute("aria-label", show ? "Şifreyi gizle" : "Şifreyi göster");
            });
        });

        const form = document.getElementById('login-form');
        const msgDiv = document.getElementById('login-message');
        const goSignup = document.getElementById('go-signup-link');

        if (!form) return;

        if (goSignup) {
            goSignup.addEventListener('click', (e) => {
                e.preventDefault();
                navigate('/signup');
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = document.getElementById('login-submit-btn');
            btn.innerText = 'Giriş yapılıyor...';
            btn.disabled = true;
            msgDiv.className = 'auth-message';
            msgDiv.innerText = '';

            const email = document.getElementById('login-email').value.trim();
            const sifre = document.getElementById('login-sifre').value;

            try {
                const res = await fetch('http://localhost:5000/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, sifre })
                });

                const data = await res.json();

                if (data.success) {
                    msgDiv.className = 'auth-message auth-msg-success';
                    msgDiv.innerText = '✅ Giriş başarılı, yönlendiriliyorsunuz...';

                    // Token ve kullanıcı bilgisini kaydet
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.kullanici));
                    // Demo hesabıyla giriş: bu tarayıcıda demo verisi yoksa yükle
                    try { DemoDataService.autoSeedFor(data.kullanici?.email); } catch (e) { console.warn('Demo verisi yüklenemedi:', e); }

                    setTimeout(() => {
                        const rol = data.kullanici.rol;
                        if (rol === 'admin') navigate('/admin-dashboard');
                        else if (rol === 'ogretmen') navigate('/teacher-dashboard');
                        else navigate('/student-dashboard');
                    }, 800);

                } else {
                    msgDiv.className = 'auth-message auth-msg-error';
                    msgDiv.innerText = '❌ ' + data.message;
                }
            } catch (err) {
                msgDiv.className = 'auth-message auth-msg-error';
                msgDiv.innerText = '❌ Sunucuya bağlanılamadı. Backend çalışıyor mu?';
            }

            btn.innerText = 'Giriş Yap';
            btn.disabled = false;
        });
    }
};
