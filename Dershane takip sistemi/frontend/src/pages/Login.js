import { navigateTo } from '../app.js';
import { AuthService } from '../services/AuthService.js';

export const Login = {
    render: () => {
        return `
            <div class="glass-card">
                <h2 class="title">Giriş Yap</h2>
                <div id="login-alert" class="alert hidden"></div>
                <form id="login-form">
                    <div class="form-group">
                        <label for="email">E-posta Adresi</label>
                        <input type="email" id="email" required placeholder="ornek@email.com">
                    </div>
                    <div class="form-group">
                        <label for="password">Şifre</label>
                        <input type="password" id="password" required placeholder="••••••••">
                    </div>
                    <button type="submit" class="btn-primary">Giriş Yap</button>
                </form>
                <div class="toggle-links">
                    <span>Hesabın yok mu? <a id="go-to-register">Kayıt Ol</a></span>
                </div>
            </div>
        `;
    },

    attachEvents: () => {
        const formElement = document.getElementById('login-form');
        const registerLink = document.getElementById('go-to-register');
        const alertBox = document.getElementById('login-alert');

        registerLink.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('/register');
        });

        formElement.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            const response = AuthService.login(email, password);

            if (response.success) {
                alertBox.className = 'alert alert-success';
                alertBox.innerHTML = 'Giriş Başarılı, Yönlendiriliyorsunuz...';

                setTimeout(() => {
                    if (response.user.role === 'teacher') {
                        navigateTo('/teacher');
                    } else if (response.user.role === 'student') {
                        navigateTo('/student');
                    }
                }, 1000);
            } else {
                alertBox.className = 'alert alert-error';
                alertBox.innerHTML = response.message;
            }
        });
    }
};
