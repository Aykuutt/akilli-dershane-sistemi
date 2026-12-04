import { Login } from './pages/Login.js';
import { Signup } from './pages/Signup.js';
import { StudentDashboard } from './pages/StudentDashboard.js';
import { TeacherDashboard } from './pages/TeacherDashboard.js';
import { TeacherSchedule } from './pages/TeacherSchedule.js';
import { AdminDashboard } from './pages/AdminDashboard.js';
import { AdminHome } from './pages/AdminHome.js';
import { Profile } from './pages/Profile.js';
import { AuthService } from './services/AuthService.js';
import { Layout } from './components/Layout.js';
import { UserService } from './services/UserService.js';

let currentRoute = '/';

export const navigate = (path) => {
    currentRoute = path;
    const isAuth = AuthService.isAuthenticated();
    const layoutElem = document.querySelector('.layout');

    // Eğer giriş yapılmamışsa veya layout henüz yoksa tam render yap
    if (!isAuth || !layoutElem) {
        const root = document.getElementById('app-container');
        if (root) {
            root.innerHTML = App.render(path);
            App.attachEvents(path);
        }
        return;
    }

    // SPA Mantığı: Sadece içerik alanını güncelle
    const { pageContent, activePage } = App.getPageData(path);
    const contentArea = document.querySelector('.page-content');
    const titleArea = document.getElementById('topbar-title');

    if (contentArea) {
        window.scrollTo(0, 0);
        contentArea.classList.remove('page-fade-in');

        // Reflow (animasyon tetiklemek için)
        void contentArea.offsetWidth;

        contentArea.innerHTML = pageContent;
        contentArea.classList.add('page-fade-in');

        if (titleArea) titleArea.innerText = Layout.pageTitle(activePage);

        // Sidebar aktifliğini güncelle
        document.querySelectorAll('.nav-item').forEach(item => {
            const itemRoute = item.getAttribute('data-route');
            item.classList.toggle('nav-active', itemRoute === path);
        });

        App.attachEvents(path);
    }
};

export const App = {
    getPageData(route) {
        const isAuth = AuthService.isAuthenticated();
        const protectedRoutes = ['/student-dashboard', '/teacher-dashboard', '/teacher-schedule', '/admin-dashboard', '/admin-home', '/admin-weekly', '/profile'];

        let path = route;
        if (protectedRoutes.includes(path) && !isAuth) path = '/';

        let pageContent = '';
        let activePage = 'dashboard';

        switch (path) {
            case '/student-dashboard': pageContent = StudentDashboard.render(); activePage = 'dashboard'; break;
            case '/teacher-dashboard': pageContent = TeacherDashboard.render(); activePage = 'dashboard'; break;
            case '/teacher-schedule': pageContent = TeacherSchedule.render(); activePage = 'schedule'; break;
            case '/admin-home': {
                if (!window._usersSynced) {
                    window._usersSynced = true;
                    UserService.fetchAndSync().then(success => { 
                        if (success && document.querySelector('.page-content')) { 
                            document.querySelector('.page-content').innerHTML = AdminHome.render();
                            AdminHome.attachEvents();
                        } 
                    });
                }
                pageContent = AdminHome.render();
                activePage = 'dashboard';
                break;
            }
            case '/admin-dashboard': {
                if (!window._usersSynced) {
                    window._usersSynced = true;
                    UserService.fetchAndSync().then(success => { 
                        if (success && document.querySelector('.page-content')) { 
                            document.querySelector('.page-content').innerHTML = AdminDashboard.render('overview');
                            AdminDashboard.attachEvents();
                        } 
                    });
                }
                pageContent = AdminDashboard.render('overview');
                activePage = 'admin';
                break;
            }
            case '/admin-weekly': pageContent = AdminDashboard.render('weekly'); activePage = 'weekly'; break;
            case '/profile': pageContent = Profile.render(); activePage = 'profile'; break;
            default: {
                const user = AuthService.getCurrentUser();
                if (user?.rol === 'ogretmen' || user?.role === 'teacher') { path = '/teacher-dashboard'; pageContent = TeacherDashboard.render(); }
                else if (user?.rol === 'admin' || user?.role === 'admin') { 
                    path = '/admin-home'; 
                    if (!window._usersSynced) {
                        window._usersSynced = true;
                        UserService.fetchAndSync().then(success => { 
                            if (success && document.querySelector('.page-content')) { 
                                document.querySelector('.page-content').innerHTML = AdminHome.render();
                                AdminHome.attachEvents();
                            } 
                        });
                    }
                    pageContent = AdminHome.render(); 
                }
                else { path = '/student-dashboard'; pageContent = StudentDashboard.render(); }
                activePage = 'dashboard';
            }
        }
        return { pageContent, activePage };
    },

    render(initialRoute = null) {
        if (initialRoute) currentRoute = initialRoute;
        const isAuth = AuthService.isAuthenticated();

        if (!isAuth) {
            if (currentRoute === '/signup') return Signup.render();
            return Login.render();
        }

        const { pageContent, activePage } = App.getPageData(currentRoute);
        return Layout.render(pageContent, activePage);
    },

    attachEvents(initialRoute = null) {
        if (initialRoute) currentRoute = initialRoute;

        const isAuth = AuthService.isAuthenticated();
        if (!isAuth) {
            if (currentRoute === '/signup') { Signup.attachEvents(); }
            else { Login.attachEvents(); }
            return;
        }

        Layout.attachEvents();

        switch (currentRoute) {
            case '/student-dashboard': StudentDashboard.attachEvents(); break;
            case '/teacher-dashboard': TeacherDashboard.attachEvents(); break;
            case '/teacher-schedule': TeacherSchedule.attachEvents(); break;
            case '/admin-home': AdminHome.attachEvents(); break;
            case '/admin-dashboard': AdminDashboard.attachEvents(); break;
            case '/admin-weekly': AdminDashboard.attachEvents(); break;
            case '/profile': Profile.attachEvents(); break;
            default: {
                // '/' gibi adreslerde getPageData role göre panel çizer; olayları da aynı role göre bağla
                const user = AuthService.getCurrentUser();
                if (user?.rol === 'ogretmen' || user?.role === 'teacher' || user?.role === 'ogretmen') TeacherDashboard.attachEvents();
                else if (user?.rol === 'admin' || user?.role === 'admin') AdminHome.attachEvents();
                else StudentDashboard.attachEvents();
            }
        }
    }
};
