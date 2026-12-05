import { PrefsService } from './PrefsService.js';

/**
 * AppointmentService
 * Depolama anahtarı: Dershane_Master_Data
 */
export class AppointmentService {
    static DB_KEY = 'Dershane_Master_Data';

    // Durum Sabitleri
    static STATUS = {
        AVAILABLE: 'available',
        PENDING: 'pending',
        APPROVED: 'approved',
        REJECTED: 'rejected'
    };

    static getStartOfWeek(date) {
        const d = new Date(date);
        const day = d.getDay(); // 0: Pazar, 1: Pazartesi...
        // Pazartesiye gitmek için kaç gün geri gitmeliyiz?
        const diffToMonday = (day === 0 ? 6 : day - 1);

        const start = new Date(d);
        start.setDate(d.getDate() - diffToMonday);
        start.setHours(0, 0, 0, 0);
        return start;
    }

    static getAll() {
        try {
            const parsed = JSON.parse(localStorage.getItem(this.DB_KEY));
            if (!Array.isArray(parsed)) throw new Error('Dizi değil');
            return parsed;
        } catch (e) {
            console.warn('AppointmentService: Bozuk veri temizlendi.', e.message);
            localStorage.removeItem(this.DB_KEY);
            return [];
        }
    }

    static saveAll(data) {
        localStorage.setItem(this.DB_KEY, JSON.stringify(data));
    }

    // YÖNETİCİ: Slot Açma (Slot Tanımlama)
    static addSlot(teacherEmail, teacherName, date, time, teacherBranch = 'Genel') {
        const data = this.getAll();

        const duplicate = data.find(a =>
            a.teacherId === teacherEmail && a.date === date && a.time === time
        );
        if (duplicate) return { success: false, message: `Hoca için bu saatte (${time}) zaten bir kayıt var!` };

        const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
        const dayName = dayNames[new Date(date).getDay()];

        data.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            teacherId: teacherEmail,
            teacherName: teacherName,
            teacherBranch,
            date,
            time,
            dayName, // Gün ismi senkronizasyonu için
            status: this.STATUS.AVAILABLE,
            studentId: null,
            studentName: null,
            requestTimestamp: null
        });

        this.saveAll(data);
        return { success: true, message: 'Slot başarıyla açıldı.' };
    }

    // YÖNETİCİ: Slot Silme
    static deleteSlot(slotId) {
        let data = this.getAll();
        const slot = data.find(s => s.id === slotId);
        if (slot && (slot.status === this.STATUS.APPROVED || slot.status === this.STATUS.PENDING)) {
            return { success: false, message: 'Üzerinde işlem olan slot silinemez.' };
        }
        data = data.filter(s => s.id !== slotId);
        this.saveAll(data);
        return { success: true, message: 'Slot silindi.' };
    }

    // ÖĞRENCİ: Randevu Talep Et (Pending System)
    static requestAppointment(slotId, studentId, studentName) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === slotId);

        if (idx === -1) return { success: false, message: 'Slot bulunamadı.' };
        if (data[idx].status !== this.STATUS.AVAILABLE) {
            return { success: false, message: 'Bu slot şu an müsait değil veya başkası tarafından talep edilmiş.' };
        }

        // Geçmiş slot kontrolü — sadece geçmiş slotlar engellensin
        const slotDateTime = new Date(`${data[idx].date}T${data[idx].time}`);
        if (slotDateTime <= new Date()) {
            return { success: false, message: 'Bu slot geçmiş bir tarihte, randevu alınamaz.' };
        }

        // Haftalık etüt hakkı (yönetici Sistem › Ayarlar'dan belirler)
        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        if (limit > 0 && this.countStudentWeek(studentId, data[idx].date, data) >= limit) {
            return { success: false, message: `Bu hafta için etüt hakkın doldu (${limit} etüt). Gelecek haftadan seçebilirsin.` };
        }

        data[idx] = {
            ...data[idx],
            status: this.STATUS.PENDING,
            studentId,
            studentName,
            requestTimestamp: Date.now()
        };

        this.saveAll(data);
        return { success: true, message: 'Randevu talebiniz alındı, yönetici onayı bekleniyor.' };
    }

    // YÖNETİCİ: Boş slota öğrenci ata (onay beklemeden doğrudan onaylı olur).
    // Haftalık etüt hakkı yöneticiyi bağlamaz; aşılırsa mesajda belirtilir.
    static assignStudent(slotId, studentId, studentName) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === slotId);
        if (idx === -1) return { success: false, message: 'Slot bulunamadı.' };
        if (!studentId) return { success: false, message: 'Lütfen bir öğrenci seçin.' };
        if (data[idx].status !== this.STATUS.AVAILABLE) {
            return { success: false, message: 'Bu slot artık boş değil, sayfayı yenileyip tekrar deneyin.' };
        }
        if (new Date(`${data[idx].date}T${data[idx].time}`) <= new Date()) {
            return { success: false, message: 'Geçmiş tarihli slota öğrenci atanamaz.' };
        }

        const limit = PrefsService.getSystem().haftalikEtutLimiti;
        const used = this.countStudentWeek(studentId, data[idx].date, data);

        data[idx] = {
            ...data[idx],
            status: this.STATUS.APPROVED,
            studentId,
            studentName,
            requestTimestamp: Date.now(),
            assignedBy: 'admin'
        };
        this.saveAll(data);

        const over = limit > 0 && used >= limit;
        return {
            success: true,
            message: over
                ? `${studentName} atandı. Not: bu hafta ${used + 1}. etüdü (hak: ${limit}).`
                : `${studentName} etüde atandı ve onaylandı.`
        };
    }

    // Öğrencinin, verilen tarihin haftasındaki (Pzt–Paz) bekleyen + onaylı etüt sayısı
    static countStudentWeek(studentId, dateStr, data = this.getAll()) {
        const start = this.getStartOfWeek(new Date(`${dateStr}T12:00`));
        const end = new Date(start); end.setDate(start.getDate() + 7);
        return data.filter(a => {
            if (a.studentId !== studentId) return false;
            if (a.status !== this.STATUS.PENDING && a.status !== this.STATUS.APPROVED) return false;
            const d = new Date(`${a.date}T${a.time || '00:00'}`);
            return d >= start && d < end;
        }).length;
    }

    // YÖNETİCİ: Talepleri Listele
    static getPendingRequests() {
        return this.getAll().filter(a => a.status === this.STATUS.PENDING);
    }

    // YÖNETİCİ: Talebi Onayla/Reddet
    static processRequest(slotId, action) { // action: 'approve' | 'reject'
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === slotId);

        if (idx === -1) return { success: false, message: 'Talep bulunamadı.' };

        if (action === 'approve') {
            data[idx].status = this.STATUS.APPROVED;
        } else {
            // RED: Öğrencinin görmesi için status REDDEDİLDİ yapılır ama slot hala bu öğrencide kalır
            data[idx].status = this.STATUS.REJECTED;
        }

        this.saveAll(data);
        return { success: true, message: action === 'approve' ? 'Randevu onaylandı.' : 'Randevu reddedildi.' };
    }

    // YÖNETİCİ: Slotu Sıfırla (Tekrar Müsait Yap)
    // Bu sayede reddedilen veya iptal edilen slot tekrar 'available' olur
    static resetSlot(slotId) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === slotId);
        if (idx === -1) return { success: false, message: 'Slot bulunamadı.' };

        data[idx].status = this.STATUS.AVAILABLE;
        data[idx].studentId = null;
        data[idx].studentName = null;
        data[idx].requestTimestamp = null;
        data[idx].teacherNote = null;
        data[idx].attendance = null;

        this.saveAll(data);
        return { success: true, message: 'Slot sıfırlandı ve tekrar kullanıma açıldı.' };
    }

    // ÖĞRENCİ: Kendi Taleplerini Getir
    static getStudentRequests(studentId) {
        return this.getAll().filter(a => a.studentId === studentId);
    }

    // ÖĞRENCİ: Tüm Müsait Slotlar (gelecekteki tüm müsait slotlar)
    static getAllAvailableSlots() {
        const now = new Date();
        return this.getAll().filter(a => {
            const slotDate = new Date(`${a.date}T${a.time}`);
            return a.status === this.STATUS.AVAILABLE && slotDate > now;
        });
    }

    // YARDIMCI: Haftalık Kısıtlama Mantığı (Pazar gece yarısına kadar)
    static isWithinCurrentWeek(dateStr) {
        const targetDate = new Date(dateStr);
        const now = new Date();

        // Bugünün haftanın kaçıncı günü olduğunu bulalım (0: Pazar, 1: Pazartesi...)
        // Pazar'ı haftanın sonu (7) olarak görelim
        const currentDay = now.getDay() === 0 ? 7 : now.getDay();
        const daysUntilSunday = 7 - currentDay;

        const sundayOffset = new Date(now);
        sundayOffset.setDate(now.getDate() + daysUntilSunday);
        sundayOffset.setHours(23, 59, 59, 999);

        // Pazartesi başına gidelim (Haftanın başı)
        const mondayOffset = new Date(now);
        mondayOffset.setDate(now.getDate() - (currentDay - 1));
        mondayOffset.setHours(0, 0, 0, 0);

        return targetDate >= mondayOffset && targetDate <= sundayOffset;
    }

    // Randevu İptal (Hem öğrenci hem admin kullanabilir)
    static cancelAppointment(slotId) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === slotId);
        if (idx === -1) return { success: false, message: 'Randevu bulunamadı.' };

        data[idx] = {
            ...data[idx],
            status: this.STATUS.AVAILABLE,
            studentId: null,
            studentName: null,
            requestTimestamp: null,
            teacherNote: null,
            attendance: null
        };
        this.saveAll(data);
        return { success: true, message: 'İşlem iptal edildi, slot tekrar boşa çıktı.' };
    }

    // ÖĞRETMEN: Etüde not / ödev yaz (öğrenci Randevularım'da görür)
    static setTeacherNote(slotId, note) {
        const data = this.getAll();
        const slot = data.find(a => a.id === slotId);
        if (!slot) return { success: false, message: 'Etüt bulunamadı.' };
        slot.teacherNote = String(note || '').trim().slice(0, 500) || null;
        this.saveAll(data);
        return { success: true, message: slot.teacherNote ? 'Etüt notu kaydedildi.' : 'Etüt notu silindi.' };
    }

    // ÖĞRETMEN: Yoklama — 'present' | 'absent' | null
    static setAttendance(slotId, value) {
        const data = this.getAll();
        const slot = data.find(a => a.id === slotId);
        if (!slot) return { success: false, message: 'Etüt bulunamadı.' };
        if (slot.status !== this.STATUS.APPROVED) return { success: false, message: 'Yoklama yalnızca onaylı etütler için alınır.' };
        slot.attendance = value === 'present' || value === 'absent' ? value : null;
        this.saveAll(data);
        return { success: true, message: value === 'present' ? 'Katıldı olarak işaretlendi.' : value === 'absent' ? 'Gelmedi olarak işaretlendi.' : 'Yoklama temizlendi.' };
    }

    // GENEL STATS (Admin Paneli İçin)
    static getStats() {
        const all = this.getAll();
        return {
            totalSlots: all.length,
            pending: all.filter(a => a.status === this.STATUS.PENDING).length,
            approved: all.filter(a => a.status === this.STATUS.APPROVED).length,
            available: all.filter(a => a.status === this.STATUS.AVAILABLE).length
        };
    }
}
