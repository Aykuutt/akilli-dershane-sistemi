/**
 * Api — backend çağrılarının tek kapısı.
 *
 * Yerelde (localhost) istekler Node/Express sunucusuna gider.
 * Site yayındayken (ör. GitHub Pages) sunucu yoktur: "tanıtım modu" devreye girer,
 * demo hesaplarıyla giriş tarayıcının içinde yapılır. Etüt, deneme, program gibi
 * veriler zaten tarayıcıda (localStorage) tutulduğu için üç panel de çalışır.
 * Gerçek bir sunucu yayına alınınca API_URL'i o adrese çevirip DEMO_MODU'nu false yapın.
 */
import { DEMO_TEACHERS, DEMO_STUDENTS } from './DemoDataService.js';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
export const IS_LOCAL = LOCAL_HOSTS.includes(location.hostname);
export const API_URL = 'http://localhost:5000';
export const DEMO_MODU = !IS_LOCAL;

const SINIF = { 'mehmet.ozturk@dershane.com': 11, 'emre.sahin@dershane.com': 11 };
const BOLUM = { sayisal: 'Sayısal', esit_agirlik: 'Eşit Ağırlık', sozel: 'Sözel', dil: 'Dil' };
const split = (name) => { const p = name.split(' '); return { ad: p.slice(0, -1).join(' ') || name, soyad: p.length > 1 ? p[p.length - 1] : '' }; };

// Tanıtım modundaki hesaplar (backend/create_demo_users.js ile aynı kişiler ve şifreler).
// Fonksiyon: modüller arası döngüsel import'ta liste henüz hazır değilken okunmasın.
const demoAccounts = () => [
    { id: 1, ad: 'Sistem', soyad: 'Yöneticisi', email: 'admin@dershane.com', rol: 'admin', sifre: 'admin123' },
    ...DEMO_TEACHERS.map((t, i) => ({ id: 100 + i, ...split(t.name), email: t.email, rol: 'ogretmen', brans: t.branch, sifre: 'ogretmen123' })),
    ...DEMO_STUDENTS.map((s, i) => ({ id: 200 + i, ...split(s.name), email: s.email, rol: 'ogrenci', sinif_seviyesi: SINIF[s.email] || 12, bolum: BOLUM[s.alan] || '', sifre: 'ogrenci123' }))
];

const publicUser = ({ sifre, ...u }) => ({ ...u, is_verified: true, sinif_seviyesi: u.sinif_seviyesi ?? null, bolum: u.bolum ?? null, brans: u.brans ?? null });
const KAPALI = 'Tanıtım sürümünde bu işlem kapalı. Demo hesaplarıyla giriş yapabilirsiniz.';

const demoHandlers = {
    'POST /api/auth/login': ({ email, sifre }) => {
        const acc = demoAccounts().find(a => a.email === String(email || '').trim().toLowerCase());
        if (!acc || acc.sifre !== sifre) return { success: false, message: 'E-posta veya şifre hatalı.' };
        const { id, ad, soyad, rol } = acc;
        return { success: true, message: 'Giriş başarılı!', token: 'demo', kullanici: { id, ad, soyad, email: acc.email, rol } };
    },
    'GET /api/auth/users': () => ({ success: true, users: demoAccounts().map(publicUser) }),
    'POST /api/auth/register': () => ({ success: false, message: KAPALI }),
    'POST /api/auth/change-password': () => ({ success: false, message: KAPALI })
};

/** Backend'e istek atar, JSON cevabı döndürür. Tanıtım modunda cevabı tarayıcıda üretir. */
export async function api(path, { method = 'GET', body = null, auth = false } = {}) {
    if (DEMO_MODU) {
        const handler = demoHandlers[`${method} ${path}`];
        return handler ? handler(body || {}) : { success: false, message: KAPALI };
    }
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = `Bearer ${localStorage.getItem('token') || ''}`;
    const res = await fetch(`${API_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return res.json();
}
