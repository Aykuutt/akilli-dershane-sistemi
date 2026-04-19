/**
 * AppointmentService
 * Depolama anahtarı: appointments_db
 * teacherId: kullanıcının sabit email'i — giriş yaptıkça aynı kalır.
 */
export class AppointmentService {
    static DB_KEY = 'appointments_db';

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

    // ÖĞRETMEN: müsait saat ekle
    // teacherId = user.email (sabit, değişmez)
    static addAvailability(teacherEmail, teacherName, date, time) {
        const data = this.getAll();

        const duplicate = data.find(a =>
            a.teacherId === teacherEmail && a.date === date && a.time === time
        );
        if (duplicate) return { success: false, message: 'Bu saat zaten mevcut.' };

        data.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            teacherId: teacherEmail,   // Email'e göre eşleşme
            teacherName: teacherName,
            date,
            time,
            status: 'available',
            studentId: null,
            studentName: null
        });

        this.saveAll(data);
        console.log(`[AppointmentService] Saat eklendi → teacherId="${teacherEmail}" ${date} ${time}`);
        return { success: true, message: 'Saat takvime eklendi.' };
    }

    // ÖĞRETMEN: kendi saatlerini getir (email üzerinden)
    static getTeacherAppointments(teacherEmail) {
        const all = this.getAll();
        const result = all.filter(a => a.teacherId === teacherEmail);
        console.log(`[AppointmentService] getTeacherAppointments("${teacherEmail}") → ${result.length} kayıt bulundu`);
        return result;
    }

    // ÖĞRENCİ: tüm boş saatler
    static getAllAvailableSlots() {
        return this.getAll().filter(a => a.status === 'available');
    }

    // ÖĞRENCİ: belirli bir öğretmenin boş saatleri
    static getAvailableSlots(teacherEmail) {
        return this.getAll().filter(a => a.teacherId === teacherEmail && a.status === 'available');
    }

    // ÖĞRENCİ: randevu al
    static bookAppointment(appointmentId, studentId, studentName) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === appointmentId);
        if (idx === -1) return { success: false, message: 'Randevu bulunamadı.' };
        if (data[idx].status === 'booked') return { success: false, message: 'Bu saat zaten dolu.' };

        data[idx] = { ...data[idx], status: 'booked', studentId, studentName };
        this.saveAll(data);
        return { success: true, message: 'Randevunuz başarıyla alındı!' };
    }

    // ÖĞRENCİ: kendi randevularını getir
    static getStudentBookings(studentId) {
        return this.getAll().filter(a => a.status === 'booked' && a.studentId === studentId);
    }

    // İPTAL: status → 'available', öğrenci bilgisi temizlenir
    static cancelAppointment(appointmentId) {
        const data = this.getAll();
        const idx = data.findIndex(a => a.id === appointmentId);
        if (idx === -1) return { success: false, message: 'Randevu bulunamadı.' };

        data[idx] = { ...data[idx], status: 'available', studentId: null, studentName: null };
        this.saveAll(data);
        return { success: true, message: 'Randevu iptal edildi, saat tekrar boşa düştü.' };
    }

    // ADMIN
    static getStats() {
        const all = this.getAll();
        return {
            total: all.length,
            booked: all.filter(a => a.status === 'booked').length,
            available: all.filter(a => a.status === 'available').length
        };
    }
}
