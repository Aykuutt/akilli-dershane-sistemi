import { navigate } from '../app.js';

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

            <div class="auth-card" style="max-width:520px;">
                <div class="auth-logo"><span class="auth-logo-icon">🎓</span></div>
                <h1 class="auth-title">Hesap Oluştur</h1>
                <p class="auth-subtitle">Bilgilerini doldur, kayıt ol</p>

                <form id="signup-form" class="auth-form">
                    <!-- ROL SEÇİMİ -->
                    <div class="auth-field">
                        <label class="auth-label">Ben bir...</label>
                        <select id="signup-role" class="auth-input">
                            <option value="ogrenci">👨‍🎓 Öğrenciyim</option>
                            <option value="ogretmen">👨‍🏫 Öğretmenim</option>
                        </select>
                    </div>

                    <!-- AD SOYAD -->
                    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;">
                        <div class="auth-field">
                            <label class="auth-label" for="signup-ad">Ad</label>
                            <input type="text" id="signup-ad" class="auth-input" placeholder="Adınız" required>
                        </div>
                        <div class="auth-field">
                            <label class="auth-label" for="signup-soyad">Soyad</label>
                            <input type="text" id="signup-soyad" class="auth-input" placeholder="Soyadınız" required>
                        </div>
                    </div>

                    <!-- ÖĞRENCİYE ÖZEL ALANLAR -->
                    <div id="ogrenci-fields">
                        <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;">
                            <div class="auth-field">
                                <label class="auth-label">Sınıf</label>
                                <select id="signup-sinif" class="auth-input">
                                    <option value="9">9. Sınıf</option>
                                    <option value="10">10. Sınıf</option>
                                    <option value="11">11. Sınıf</option>
                                    <option value="12">12. Sınıf</option>
                                </select>
                            </div>
                            <div class="auth-field">
                                <label class="auth-label">Bölüm</label>
                                <select id="signup-bolum" class="auth-input">
                                    <option value="Sayısal">📐 Sayısal</option>
                                    <option value="Sözel">📖 Sözel</option>
                                    <option value="Eşit Ağırlık">⚖️ Eşit Ağırlık</option>
                                    <option value="Dil">🌍 Dil</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- ÖĞRETMENE ÖZEL ALANLAR -->
                    <div id="ogretmen-fields" style="display:none;">
                        <div class="auth-field">
                            <label class="auth-label">Branş</label>
                            <input type="text" id="signup-brans" class="auth-input" placeholder="Örn: Matematik, Fizik...">
                        </div>
                    </div>

                    <!-- EMAİL -->
                    <div class="auth-field">
                        <label class="auth-label" for="signup-email">E-posta Adresi</label>
                        <input type="email" id="signup-email" class="auth-input" placeholder="ornek@mail.com" required>
                    </div>

                    <!-- ŞİFRE -->
                    <div class="auth-field">
                        <label class="auth-label" for="signup-sifre">Şifre</label>
                        <div class="pw-toggle-wrap">
                        <input type="password" id="signup-sifre" class="auth-input" placeholder="En az 6 karakter" required>
                        <button type="button" class="pw-toggle" data-target="signup-sifre" aria-label="Şifreyi göster">Göster</button>
                        </div>
                    </div>

                    <div id="signup-message" class="auth-message"></div>
                    <button type="submit" class="auth-btn" id="auth-submit-btn">Kayıt Ol</button>
                </form>

                <p class="auth-switch">
                    Zaten hesabın var mı?
                    <a href="#" id="go-login-link">Giriş Yap</a>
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

        const form = document.getElementById('signup-form');
        const msgDiv = document.getElementById('signup-message');
        const roleSelect = document.getElementById('signup-role');

        if (!form) return;

        // Rol değişince ilgili alanları göster/gizle
        roleSelect.addEventListener('change', () => {
            const isOgrenci = roleSelect.value === 'ogrenci';
            document.getElementById('ogrenci-fields').style.display = isOgrenci ? 'block' : 'none';
            document.getElementById('ogretmen-fields').style.display = isOgrenci ? 'none' : 'block';
        });

        // Giriş yap linki
        const goLogin = document.getElementById('go-login-link');
        if (goLogin) goLogin.addEventListener('click', (e) => { e.preventDefault(); navigate('/login'); });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = document.getElementById('auth-submit-btn');
            btn.innerText = 'Kaydediliyor...';
            btn.disabled = true;
            msgDiv.className = 'auth-message';
            msgDiv.innerText = '';

            const rol = roleSelect.value;
            const ad = document.getElementById('signup-ad').value.trim();
            const soyad = document.getElementById('signup-soyad').value.trim();
            const email = document.getElementById('signup-email').value.trim();
            const sifre = document.getElementById('signup-sifre').value;
            const sinif_seviyesi = rol === 'ogrenci' ? document.getElementById('signup-sinif').value : null;
            const bolum = rol === 'ogrenci' ? document.getElementById('signup-bolum').value : null;
            const brans = rol === 'ogretmen' ? (document.getElementById('signup-brans')?.value.trim() || '') : null;

            try {
                const res = await fetch('http://localhost:5000/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ad, soyad, email, sifre, rol, sinif_seviyesi, bolum, brans })
                });

                const data = await res.json();

                if (data.success) {
                    msgDiv.className = 'auth-message auth-msg-success';
                    msgDiv.innerHTML = `✅ Kayıt başarılı! <strong>E-posta adresinize</strong> bir onay linki gönderdik. Lütfen mailinizi kontrol edin.`;
                    // Geliştirme ortamında mailler gerçek kutuya gitmez (Ethereal test servisi):
                    // backend'in verdiği önizleme linkini göster ki hesap onaylanabilsin
                    const preview = typeof data.dev_mail_preview === 'string' && /^https:\/\//.test(data.dev_mail_preview) ? data.dev_mail_preview : '';
                    if (preview) {
                        const link = document.createElement('a');
                        link.href = preview;
                        link.target = '_blank';
                        link.rel = 'noopener';
                        link.textContent = 'Test mailini aç ve hesabını onayla ›';
                        Object.assign(link.style, { color: '#fff', fontWeight: '700', textDecoration: 'underline' });
                        const p = document.createElement('p');
                        p.style.marginTop = '0.5rem';
                        p.append('Geliştirme modu: ', link);
                        msgDiv.append(p);
                    }
                    form.reset();
                } else {
                    msgDiv.className = 'auth-message auth-msg-error';
                    msgDiv.innerText = '❌ ' + data.message;
                }
            } catch (err) {
                msgDiv.className = 'auth-message auth-msg-error';
                msgDiv.innerText = '❌ Sunucuya bağlanılamadı. Backend çalışıyor mu?';
            }

            btn.innerText = 'Kayıt Ol';
            btn.disabled = false;
        });
    }
};
