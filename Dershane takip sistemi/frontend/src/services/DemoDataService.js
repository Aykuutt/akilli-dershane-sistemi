import { AppointmentService } from './AppointmentService.js';
import { AnalysisService } from './AnalysisService.js';
import { ClassScheduleService } from './ClassScheduleService.js';
import { PrefsService } from './PrefsService.js';

/**
 * DemoDataService — tanıtım/deneme için gerçekçi veri üretir.
 * Hesaplar backend'de `node create_demo_users.js` ile açılır; bu servis
 * aynı e-postalar için etüt, talep, yoklama, not, deneme, ders programı
 * ve çalışma planı oluşturur. Tarihler bugüne göre hesaplanır.
 * Tüm kayıtların id'si "demo_" ile başlar; temizleme yalnız bunları siler.
 */
const PREFIX = 'demo_';
const FLAG_KEY = 'demo_data_info';
const CLEARED_KEY = 'demo_data_cleared'; // yönetici temizlediyse otomatik yükleme yapılmaz
const DEMO_ADMIN = 'admin@dershane.com';

export const DEMO_TEACHERS = [
    { email: 'ogretmen@dershane.com', name: 'Demo Öğretmen', branch: 'Matematik', days: [1, 3, 5], hours: ['15:00', '16:00', '17:00'] },
    { email: 'elif.yildiz@dershane.com', name: 'Elif Yıldız', branch: 'Fizik', days: [2, 4, 6], hours: ['14:00', '15:00', '16:00'] },
    { email: 'murat.kaya@dershane.com', name: 'Murat Kaya', branch: 'Kimya', days: [1, 4], hours: ['16:00', '17:00', '18:00'] },
    { email: 'zeynep.arslan@dershane.com', name: 'Zeynep Arslan', branch: 'Biyoloji', days: [2, 5], hours: ['15:00', '16:00'] },
    { email: 'can.demir@dershane.com', name: 'Can Demir', branch: 'Edebiyat', days: [3, 6], hours: ['11:00', '14:00', '15:00'] },
    { email: 'selin.aydin@dershane.com', name: 'Selin Aydın', branch: 'Tarih', days: [2, 6], hours: ['10:00', '13:00'] }
];

export const DEMO_STUDENTS = [
    { email: 'ogrenci@dershane.com', name: 'Demo Öğrenci', alan: 'sayisal', level: 0.62, trend: 1.6 },
    { email: 'ali.yilmaz@dershane.com', name: 'Ali Yılmaz', alan: 'sayisal', level: 0.78, trend: 1.0 },
    { email: 'ayse.celik@dershane.com', name: 'Ayşe Çelik', alan: 'esit_agirlik', level: 0.7, trend: 1.4 },
    { email: 'mehmet.ozturk@dershane.com', name: 'Mehmet Öztürk', alan: 'sayisal', level: 0.45, trend: 2.0 },
    { email: 'zehra.koc@dershane.com', name: 'Zehra Koç', alan: 'esit_agirlik', level: 0.55, trend: -0.6 },
    { email: 'emre.sahin@dershane.com', name: 'Emre Şahin', alan: 'sayisal', level: 0.38, trend: 1.2 },
    { email: 'deniz.polat@dershane.com', name: 'Deniz Polat', alan: 'sayisal', level: 0.84, trend: 0.5 }
];

const NOTES = {
    Matematik: ['Türev kuralları tekrar edildi. Ödev: türev testi 1-2 (30 soru).', 'Limit ve süreklilik eksikleri kapatıldı.', 'Problemler: yaş ve işçi problemleri çözüldü, 20 soru ödev.'],
    Fizik: ['Vektörler ve kuvvet tekrar. Ödev: 25 soru.', 'Elektrik devreleri: seri/paralel bağlama çalışıldı.', 'Newton yasaları soru çözümü.'],
    Kimya: ['Mol kavramı tekrar edildi, 20 soru ödev.', 'Asit-baz tepkimeleri çalışıldı.', 'Periyodik tablo eğilimleri özeti çıkarıldı.'],
    Biyoloji: ['Hücre bölünmeleri: mitoz/mayoz karşılaştırması.', 'Kalıtım soruları, soy ağacı çözümü.', 'Sindirim sistemi tekrarı.'],
    Edebiyat: ['Divan edebiyatı nazım biçimleri tekrar edildi.', 'Paragraf: ana düşünce soruları, günde 20 paragraf öneriyorum.', 'Cumhuriyet dönemi romanı özet tablosu verildi.'],
    Tarih: ['Osmanlı kuruluş dönemi kronolojisi çıkarıldı.', 'Kurtuluş Savaşı cepheleri soru çözümü.', 'İnkılap tarihi tekrar, 30 soru ödev.']
};

const SCHEDULE = [
    // [öğretmen sırası, gün, saat, sınıf]
    [0, 'Pazartesi', '09:00', '12-A'], [0, 'Pazartesi', '10:00', '12-B'], [0, 'Salı', '11:00', '11-A'], [0, 'Çarşamba', '09:00', '12-A'], [0, 'Perşembe', '13:00', '11-B'], [0, 'Cuma', '10:00', '12-B'],
    [1, 'Pazartesi', '11:00', '12-A'], [1, 'Çarşamba', '10:00', '11-A'], [1, 'Perşembe', '09:00', '12-B'], [1, 'Cuma', '11:00', '11-B'],
    [2, 'Salı', '09:00', '12-A'], [2, 'Salı', '10:00', '12-B'], [2, 'Perşembe', '11:00', '11-A'], [2, 'Cuma', '13:00', '11-B'],
    [3, 'Pazartesi', '13:00', '11-A'], [3, 'Çarşamba', '11:00', '12-B'], [3, 'Cuma', '09:00', '12-A'],
    [4, 'Pazartesi', '14:00', '12-B'], [4, 'Salı', '13:00', '12-A'], [4, 'Perşembe', '10:00', '11-A'], [4, 'Cuma', '14:00', '11-B'],
    [5, 'Salı', '14:00', '11-A'], [5, 'Çarşamba', '13:00', '12-A'], [5, 'Perşembe', '14:00', '12-B']
];

const PLAN = [
    [0, 'Matematik', 'Türev testi', 40, true], [0, 'Türkçe', 'Paragraf', 30, true],
    [1, 'Fizik', 'Elektrik devreleri', 25, true], [1, 'Kimya', 'Mol kavramı', 20, false],
    [2, 'Matematik', 'Limit tekrar', 30, true], [3, 'Biyoloji', 'Hücre bölünmeleri', 20, false],
    [4, 'Deneme', 'TYT genel deneme', 120, false], [5, 'Geometri', 'Üçgenler', 25, false]
];

// Tekrarlanabilir rastgelelik (her yüklemede aynı dağılım)
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export class DemoDataService {
    static isLoaded() {
        return !!localStorage.getItem(FLAG_KEY);
    }

    static isDemoAccount(email) {
        const e = String(email || '').toLowerCase();
        return e === DEMO_ADMIN || DEMO_TEACHERS.some(t => t.email === e) || DEMO_STUDENTS.some(s => s.email === e);
    }

    // Veriler tarayıcıda (localStorage) tutulduğu için her tarayıcı ayrı başlar.
    // Demo hesabıyla girilen bir tarayıcıda demo verisi yoksa otomatik yükle.
    static autoSeedFor(email) {
        if (!this.isDemoAccount(email) || this.isLoaded() || localStorage.getItem(CLEARED_KEY)) return false;
        this.seed();
        return true;
    }

    static clear() {
        const strip = (key) => {
            try {
                const arr = JSON.parse(localStorage.getItem(key));
                if (Array.isArray(arr)) localStorage.setItem(key, JSON.stringify(arr.filter(x => !String(x.id).startsWith(PREFIX))));
            } catch { /* bozuk veri: dokunma */ }
        };
        strip(AppointmentService.DB_KEY);
        strip(AnalysisService.DB_KEY);
        strip(ClassScheduleService.DB_KEY);

        const prefs = PrefsService.getUser(DEMO_STUDENTS[0].email);
        PrefsService.setUser(DEMO_STUDENTS[0].email, { plan: (prefs.plan || []).filter(p => !String(p.id).startsWith(PREFIX)) });

        try {
            const info = JSON.parse(localStorage.getItem(FLAG_KEY));
            if (info?.duyuru && PrefsService.getSystem().duyuru === info.duyuru) PrefsService.setSystem({ duyuru: '' });
        } catch { /* yok say */ }
        localStorage.removeItem(FLAG_KEY);
    }

    // Yönetici "Temizle"ye bastığında: sil ve otomatik yüklemeyi kapat
    static clearByUser() {
        this.clear();
        localStorage.setItem(CLEARED_KEY, '1');
    }

    static seed() {
        this.clear();
        localStorage.removeItem(CLEARED_KEY);
        const rand = rng(20261204);
        const pick = (arr) => arr[Math.floor(rand() * arr.length)];
        const now = new Date();
        const monday = AppointmentService.getStartOfWeek(now);
        const limit = PrefsService.getSystem().haftalikEtutLimiti || 3;
        const weekUse = new Map(); // `${email}|${haftaBaşı}` → sayı
        const canBook = (email, weekKey) => (weekUse.get(`${email}|${weekKey}`) || 0) < limit;
        const book = (email, weekKey) => weekUse.set(`${email}|${weekKey}`, (weekUse.get(`${email}|${weekKey}`) || 0) + 1);

        // ── Etüt slotları: geçen hafta, bu hafta, gelecek hafta ──
        const slots = [];
        let n = 0;
        for (let w = -1; w <= 1; w++) {
            const weekStart = new Date(monday); weekStart.setDate(monday.getDate() + w * 7);
            const weekKey = ymd(weekStart);
            const weekSlots = [];
            DEMO_TEACHERS.forEach(t => {
                t.days.forEach(dow => {
                    const d = new Date(weekStart); d.setDate(weekStart.getDate() + (dow - 1));
                    t.hours.forEach(time => {
                        const date = ymd(d);
                        weekSlots.push({
                            id: `${PREFIX}${++n}`, teacherId: t.email, teacherName: t.name, teacherBranch: t.branch,
                            date, time, dayName: DAY_NAMES[d.getDay()],
                            status: 'available', studentId: null, studentName: null, requestTimestamp: null
                        });
                    });
                });
            });
            // Öğrencileri karışık sırayla dağıt (yoksa listede önde olan öğretmenler tüm hakları alır)
            const order = weekSlots.map((_, i) => i).sort(() => rand() - 0.5);
            order.forEach(i => {
                        const slot = weekSlots[i];
                        const t = DEMO_TEACHERS.find(x => x.email === slot.teacherId);
                        const when = new Date(`${slot.date}T${slot.time}`);
                        const past = when < now;
                        const r = rand();
                        // Bu hafta ve sonrası için demo öğrenciye öncelik (paneli dolu görünsün)
                        const order = [...DEMO_STUDENTS].sort(() => rand() - 0.5);
                        if (w >= 0 && rand() < 0.35) order.unshift(DEMO_STUDENTS[0]);
                        const student = order.find(s => canBook(s.email, weekKey));
                        const take = past ? r < 0.78 : r < (w === 0 ? 0.6 : 0.4);
                        if (student && take) {
                            book(student.email, weekKey);
                            Object.assign(slot, {
                                studentId: student.email, studentName: student.name,
                                requestTimestamp: when.getTime() - (2 + Math.floor(rand() * 3)) * 86400000
                            });
                            if (past) {
                                slot.status = rand() < 0.08 ? 'rejected' : 'approved';
                                // Son 2 günün etütlerinden bazılarının yoklaması bilerek boş (öğretmene hatırlatma çıksın)
                                const recent = now - when < 2 * 86400000;
                                if (slot.status === 'approved' && !(recent && rand() < 0.6)) slot.attendance = rand() < 0.9 ? 'present' : 'absent';
                                if (slot.status === 'approved' && slot.attendance === 'present' && rand() < 0.65) slot.teacherNote = pick(NOTES[t.branch]);
                            } else {
                                slot.status = rand() < 0.62 ? 'approved' : 'pending';
                                if (slot.status === 'approved' && rand() < 0.3) slot.teacherNote = `Hazırlık: ${pick(NOTES[t.branch]).split('.')[0]}.`;
                            }
                        }
            });
            slots.push(...weekSlots);
        }
        AppointmentService.saveAll([...AppointmentService.getAll(), ...slots]);

        // ── Deneme sonuçları: 2 haftada bir, son 10 hafta ──
        const exams = [];
        const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(v * 4) / 4));
        DEMO_STUDENTS.forEach((s, si) => {
            for (let k = 0; k < 5; k++) {
                const d = new Date(monday); d.setDate(monday.getDate() - 1 - (4 - k) * 14); // Pazar denemeleri
                const g = s.level + (s.trend * k) / 100 + (rand() - 0.5) * 0.08;
                const tyt = {
                    mat_tyt: clamp(40 * g + (rand() - 0.5) * 4, 40),
                    turkce: clamp(40 * (g + 0.06) + (rand() - 0.5) * 4, 40),
                    fen_tyt: clamp(20 * (g - 0.08) + (rand() - 0.5) * 3, 20),
                    sosyal_tyt: clamp(20 * (g + 0.02) + (rand() - 0.5) * 3, 20)
                };
                const ayt = s.alan === 'esit_agirlik'
                    ? { mat_ayt: clamp(40 * (g - 0.12), 40), edebiyat: clamp(24 * (g + 0.05), 24), tarih1: clamp(10 * g, 10), cografya1: clamp(6 * g, 6) }
                    : { mat_ayt: clamp(40 * (g - 0.1) + (rand() - 0.5) * 4, 40), fen_ayt: clamp(40 * (g - 0.15) + (rand() - 0.5) * 4, 40) };
                const sum = o => +Object.values(o).reduce((a, b) => a + b, 0).toFixed(2);
                exams.push({ id: `${PREFIX}exam_${si}_${k}`, studentId: s.email, date: ymd(d), alan: s.alan, tyt, ayt, tytTotal: sum(tyt), aytTotal: sum(ayt) });
            }
        });
        AnalysisService.saveAll([...AnalysisService.getAll(), ...exams]);

        // ── Sabit haftalık ders programı ──
        const lessons = SCHEDULE.map(([ti, day, time, className], i) => ({
            id: `${PREFIX}cls_${i}`, teacherId: DEMO_TEACHERS[ti].email, day, time, className,
            subject: `${DEMO_TEACHERS[ti].branch}${className.startsWith('12') ? ' (YKS)' : ''}`
        }));
        localStorage.setItem(ClassScheduleService.DB_KEY, JSON.stringify([...ClassScheduleService.getAll(), ...lessons]));

        // ── Demo öğrencinin bu haftaki çalışma planı ──
        const todayIdx = (now.getDay() + 6) % 7;
        const plan = PLAN.map(([offset, ders, konu, soru, done], i) => {
            const d = new Date(monday); d.setDate(monday.getDate() + Math.min(6, offset + Math.max(0, todayIdx - 2)));
            const isPast = ymd(d) < ymd(now);
            const finished = done && (isPast || ymd(d) === ymd(now));
            return { id: `${PREFIX}plan_${i}`, date: ymd(d), ders, konu, soru, cozulen: finished ? soru : isPast ? Math.round(soru * 0.5) : 0, done: finished };
        });
        const prefs = PrefsService.getUser(DEMO_STUDENTS[0].email);
        PrefsService.setUser(DEMO_STUDENTS[0].email, {
            plan: [...(prefs.plan || []), ...plan],
            goal: prefs.goal?.hedef ? prefs.goal : { hedef: 'Bilgisayar Mühendisliği', tytNet: '95', aytNet: '60' }
        });

        // ── Duyuru (yoksa) ──
        let duyuru = '';
        if (!PrefsService.getSystem().duyuru) {
            duyuru = 'Bu Cumartesi 10:00\'da TYT genel deneme sınavı var. 12. sınıfların katılımı zorunludur.';
            PrefsService.setSystem({ duyuru });
        }

        localStorage.setItem(FLAG_KEY, JSON.stringify({ at: Date.now(), duyuru }));
        return {
            slots: slots.length,
            booked: slots.filter(s => s.studentId).length,
            pending: slots.filter(s => s.status === 'pending').length,
            exams: exams.length,
            lessons: lessons.length
        };
    }
}
