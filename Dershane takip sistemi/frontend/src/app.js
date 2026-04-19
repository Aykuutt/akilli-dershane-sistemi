import { Signup } from './pages/Signup.js';
import { StudentDashboard } from './pages/StudentDashboard.js';
import { TeacherDashboard } from './pages/TeacherDashboard.js';
import { AdminDashboard } from './pages/AdminDashboard.js';
import { Profile } from './pages/Profile.js';
import { AuthService } from './services/AuthService.js';
import { Layout } from './components/Layout.js';

let currentRoute = '/';

export const navigate = (path) => {
    currentRoute = path;
    const root = document.getElementById('app-container');
    if (!root) return;
    root.innerHTML = App.render(path);
    App.attachEvents(path);
};

export const App = {
    render(initialRoute = null) {
        if (initialRoute) currentRoute = initialRoute;

        const isAuth = AuthService.isAuthenticated();

        const protectedRoutes = ['/student-dashboard', '/teacher-dashboard', '/admin-dashboard', '/profile'];
        if (protectedRoutes.includes(currentRoute) && !isAuth) {
            currentRoute = '/';
        }

        if (!isAuth) return Signup.render();

        let pageContent = '';
        let activePage = 'dashboard';

        switch (currentRoute) {
            case '/student-dashboard': pageContent = StudentDashboard.render(); activePage = 'dashboard'; break;
            case '/teacher-dashboard': pageContent = TeacherDashboard.render(); activePage = 'dashboard'; break;
            case '/admin-dashboard': pageContent = AdminDashboard.render(); activePage = 'admin'; break;
            case '/profile': pageContent = Profile.render(); activePage = 'profile'; break;
            default: {
                const user = AuthService.getCurrentUser();
                if (user?.role === 'teacher') { currentRoute = '/teacher-dashboard'; pageContent = TeacherDashboard.render(); }
                else if (user?.role === 'admin') { currentRoute = '/admin-dashboard'; pageContent = AdminDashboard.render(); }
                else { currentRoute = '/student-dashboard'; pageContent = StudentDashboard.render(); }
                activePage = 'dashboard';
            }
        }

        return Layout.render(pageContent, activePage);
    },

    attachEvents(initialRoute = null) {
        if (initialRoute) currentRoute = initialRoute;

        const isAuth = AuthService.isAuthenticated();
        if (!isAuth) { Signup.attachEvents(); return; }

        Layout.attachEvents();

        switch (currentRoute) {
            case '/student-dashboard': StudentDashboard.attachEvents(); break;
            case '/teacher-dashboard': TeacherDashboard.attachEvents(); break;
            case '/admin-dashboard': AdminDashboard.attachEvents(); break;
            case '/profile': Profile.attachEvents(); break;
            default: break;
        }
    }
};
