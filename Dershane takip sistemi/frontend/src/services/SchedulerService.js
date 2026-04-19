export class SchedulerService {
    static getSchedules() {
        return JSON.parse(localStorage.getItem('schedules')) || [];
    }

    static saveSchedules(schedules) {
        localStorage.setItem('schedules', JSON.stringify(schedules));
    }

    // Öğretmen tarafından yeni müsait saat ekleme
    static addAvailability(teacherId, teacherName, date, time) {
        const schedules = this.getSchedules();

        // Aynı saatte daha önce ekleme yapılmış mı kontrolü
        const existing = schedules.find(s => s.teacherId === teacherId && s.date === date && s.time === time);
        if (existing) {
            return { success: false, message: "Bu tarih ve saat zaten takviminizde mevcut." };
        }

        schedules.push({
            id: Date.now().toString(),
            teacherId,
            teacherName,
            date,
            time,
            status: 'available', // 'available' or 'booked'
            studentId: null,
            studentName: null
        });

        this.saveSchedules(schedules);
        return { success: true, message: "Saat başarıyla eklendi." };
    }

    // Öğrenci tarafından boş saat randevu alma
    static bookAppointment(scheduleId, studentId, studentName) {
        const schedules = this.getSchedules();
        const scheduleIndex = schedules.findIndex(s => s.id === scheduleId);

        if (scheduleIndex === -1) {
            return { success: false, message: "Randevu saati bulunamadı." };
        }

        if (schedules[scheduleIndex].status === 'booked') {
            return { success: false, message: "Bu saat başka bir öğrenci tarafından rezerve edilmiş." };
        }

        schedules[scheduleIndex].status = 'booked';
        schedules[scheduleIndex].studentId = studentId;
        schedules[scheduleIndex].studentName = studentName;

        this.saveSchedules(schedules);
        return { success: true, message: "Randevu başarıyla alındı!" };
    }

    // Bir öğretmenin kendi oluşturduğu tüm takvimi görmesi
    static getTeacherSchedules(teacherId) {
        return this.getSchedules().filter(s => s.teacherId === teacherId);
    }

    // Belirli bir öğretmenin veya tüm öğretmenlerin boş saatleri (Öğrenciler için)
    static getAvailableSchedules() {
        return this.getSchedules().filter(s => s.status === 'available');
    }

    // Bir öğrencinin aldığı randevuları görüntülemesi
    static getStudentAppointments(studentId) {
        return this.getSchedules().filter(s => s.studentId === studentId);
    }
}
