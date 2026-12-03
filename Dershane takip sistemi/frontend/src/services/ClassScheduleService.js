export class ClassScheduleService {
    static DB_KEY = 'class_schedules';

    static getAll() {
        try {
            return JSON.parse(localStorage.getItem(this.DB_KEY)) || [];
        } catch { return []; }
    }

    static getByTeacher(teacherId) {
        return this.getAll().filter(s => s.teacherId === teacherId);
    }

    static addSchedule(data) {
        const schedules = this.getAll();
        const newSchedule = {
            id: Date.now().toString(),
            teacherId: data.teacherId,
            day: data.day, // 'Pazartesi', 'Salı' vb.
            time: data.time,
            className: data.className,
            subject: data.subject
        };
        schedules.push(newSchedule);
        localStorage.setItem(this.DB_KEY, JSON.stringify(schedules));
        return true;
    }

    static deleteSchedule(id) {
        let schedules = this.getAll();
        schedules = schedules.filter(s => s.id !== id);
        localStorage.setItem(this.DB_KEY, JSON.stringify(schedules));
    }
}
