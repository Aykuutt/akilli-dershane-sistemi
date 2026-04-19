import { navigateTo } from '../app.js';
import { AuthService } from '../services/AuthService.js';

export const Register = {
    render: () => {
        return `
            <div class="glass-card">
                <h2 class="title">Kayıt Ol</h2>
                <div class="tab-container" id="register-tabs">
                    <div class="tab active" data-role="student">Öğrenci</div>
                    <div class="tab" data-role="teacher">Öğretmen</div>
                </div>
                <div id="register-alert" class="alert hidden"></div>
                <form id="register-form">
                    <!-- Dynamic form content based on role -->
                    <div class="form-group">
                        <label for="reg-name">Ad Soyad</label>
                        <input type="text" id="reg-name" required placeholder="Adınız Soyadınız">
                    </div>
                    <div class="form-group">
                        <label for="reg-email">E-posta</label>
                        <input type="email" id="reg-email" required placeholder="ornek@email.com">
                    </div>
                    <div class="form-group" id="student-no-group">
                        <label for="reg-student-no">Öğrenci Numarası</label>
                        <input type="text" id="reg-student-no" placeholder="Örn: 1001">
                        <small style="color:var(--text-light); font-size:0.8rem; display:block; margin-top:0.25rem;">Zorunlu Alan</small>
                    </div>
                    <div class="form-group hidden" id="teacher-code-group">
                        <label for="reg-teacher-code">Kurum Kodu</label>
                        <input type="text" id="reg-teacher-code" placeholder="DERSHANEXXXX">
                        <small style="color:var(--text-light); font-size:0.8rem; display:block; margin-top:0.25rem;">Zorunlu Alan</small>
                    </div>
                    <div class="form-group">
                        <label for="reg-password">Şifre</label>
                        <input type="password" id="reg-password" required placeholder="••••••••">
                    </div>
                    
                    <button type="submit" class="btn-primary">Kayıt Ol</button>
                </form>
                <div class="toggle-links">
                    <span>Zaten hesabın var mı? <a id="go-to-login">Giriş Yap</a></span>
                </div>
            </div>
        `;
    },

    attachEvents: () => {
        let currentRole = 'student';

        const tabs = document.querySelectorAll('.tab');
        const studentGroup = document.getElementById('student-no-group');
        const teacherGroup = document.getElementById('teacher-code-group');
        const alertBox = document.getElementById('register-alert');

        const snInput = document.getElementById('reg-student-no');
        const tcInput = document.getElementById('reg-teacher-code');

        // Tab switching logic
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentRole = tab.getAttribute('data-role');

                if (currentRole === 'teacher') {
                    studentGroup.classList.add('hidden');
                    teacherGroup.classList.remove('hidden');
                    snInput.removeAttribute('required');
                    tcInput.setAttribute('required', 'true');
                } else {
                    teacherGroup.classList.add('hidden');
                    studentGroup.classList.remove('hidden');
                    tcInput.removeAttribute('required');
                    snInput.setAttribute('required', 'true');
                }
            });
        });

        // Initialize requirement for student tab
        snInput.setAttribute('required', 'true');

        // Login switch
        const loginLink = document.getElementById('go-to-login');
        loginLink.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('/login');
        });

        // Registration setup
        const formElement = document.getElementById('register-form');
        formElement.addEventListener('submit', (e) => {
            e.preventDefault();

            const userObj = {
                role: currentRole,
                name: document.getElementById('reg-name').value,
                email: document.getElementById('reg-email').value,
                password: document.getElementById('reg-password').value,
                studentNo: snInput.value,
                code: tcInput.value
            };

            const response = AuthService.register(userObj);

            if (response.success) {
                alertBox.className = 'alert alert-success';
                alertBox.innerHTML = response.message;

                setTimeout(() => {
                    navigateTo('/login');
                }, 1500);
            } else {
                alertBox.className = 'alert alert-error';
                alertBox.innerHTML = response.message;
            }
        });
    }
};
