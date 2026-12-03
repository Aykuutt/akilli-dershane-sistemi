/**
 * AnalysisService — YKS Odaklı Deneme Analiz Servisi
 *
 * Veri yapısı (localStorage["exam_results"]):
 * [{
 *   id, studentId, date, alan: "sayisal"|"esit_agirlik",
 *   tyt: { matematik, turkce, fen, sosyal },
 *   ayt: { matematik, fen? (sayısal) | edebiyat, tarih1, cografya1? (EA) }
 * }]
 */
export class AnalysisService {
    static DB_KEY = 'exam_results';

    // ─── Meta: Alan bilgileri ──────────────────────────────────────
    static ALAN_META = {
        sayisal: {
            label: 'Sayısal',
            aytDersler: [
                { key: 'mat_ayt', label: 'AYT Matematik', max: 40, kritikEsik: 15 },
                { key: 'fen_ayt', label: 'AYT Fen Bil.', max: 40, kritikEsik: 15 }
            ]
        },
        esit_agirlik: {
            label: 'Eşit Ağırlık',
            aytDersler: [
                { key: 'mat_ayt', label: 'AYT Matematik', max: 40, kritikEsik: 15 },
                { key: 'edebiyat', label: 'Edebiyat', max: 24, kritikEsik: 10 },
                { key: 'tarih1', label: 'Tarih-1', max: 10, kritikEsik: 4 },
                { key: 'cografya1', label: 'Coğrafya-1', max: 6, kritikEsik: 2 }
            ]
        }
    };

    static TYT_DERSLER = [
        { key: 'mat_tyt', label: 'TYT Matematik', max: 40, kritikEsik: 15 },
        { key: 'turkce', label: 'Türkçe', max: 40, kritikEsik: 15 },
        { key: 'fen_tyt', label: 'TYT Fen', max: 20, kritikEsik: 10 },
        { key: 'sosyal_tyt', label: 'TYT Sosyal', max: 20, kritikEsik: 10 }
    ];

    // ─── CRUD ──────────────────────────────────────────────────────
    static getAll() {
        try {
            const d = JSON.parse(localStorage.getItem(this.DB_KEY));
            return Array.isArray(d) ? d : [];
        } catch { return []; }
    }

    static saveAll(data) {
        localStorage.setItem(this.DB_KEY, JSON.stringify(data));
    }

    static getStudentResults(studentId) {
        return this.getAll()
            .filter(r => r.studentId === studentId)
            .sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    static getLastN(studentId, n = 3) {
        return this.getStudentResults(studentId).slice(-n);
    }

    static addExamResult(studentId, payload) {
        const all = this.getAll();
        const p = n => Math.max(0, parseFloat(n) || 0);

        const entry = {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            studentId,
            date: payload.date || new Date().toISOString().split('T')[0],
            alan: payload.alan || 'sayisal',
            tyt: {
                mat_tyt: p(payload.mat_tyt),
                turkce: p(payload.turkce),
                fen_tyt: p(payload.fen_tyt),
                sosyal_tyt: p(payload.sosyal_tyt)
            },
            ayt: payload.alan === 'esit_agirlik'
                ? {
                    mat_ayt: p(payload.mat_ayt),
                    edebiyat: p(payload.edebiyat),
                    tarih1: p(payload.tarih1),
                    cografya1: p(payload.cografya1)
                }
                : {
                    mat_ayt: p(payload.mat_ayt),
                    fen_ayt: p(payload.fen_ayt)
                }
        };

        entry.tytTotal = +(Object.values(entry.tyt).reduce((s, v) => s + v, 0)).toFixed(2);
        entry.aytTotal = +(Object.values(entry.ayt).reduce((s, v) => s + v, 0)).toFixed(2);

        all.push(entry);
        this.saveAll(all);
        return entry;
    }

    static deleteResult(id) {
        this.saveAll(this.getAll().filter(r => r.id !== id));
    }

    // ─── ANALİZ ────────────────────────────────────────────────────
    /**
     * @returns {
     *   tytInsights: [{key, label, level, message, action}],
     *   aytInsights: [...],
     *   lastExams: [...],
     *   alan: 'sayisal'|'esit_agirlik'
     * }
     */
    static analyze(studentId) {
        const last3 = this.getLastN(studentId, 3);
        const alan = last3.length > 0 ? last3[last3.length - 1].alan : 'sayisal';

        const empty = (msg) => ({
            tytInsights: [{ key: 'genel', label: 'Genel', level: 'info', message: msg, action: null }],
            aytInsights: [],
            lastExams: [],
            alan
        });

        if (last3.length < 2) return empty('Analiz için en az 2 deneme sonucu gereklidir. İlk denemeni ekle!');

        const tytInsights = [];
        const aytInsights = [];

        // ── TYT ───────────────────────────────────────────────────
        for (const ders of this.TYT_DERSLER) {
            const nets = last3.map(e => e.tyt?.[ders.key] ?? 0);
            this._checkDers(ders, nets, tytInsights);
        }

        // ── AYT ───────────────────────────────────────────────────
        const aytDersler = this.ALAN_META[alan]?.aytDersler || [];
        for (const ders of aytDersler) {
            const nets = last3.map(e => e.ayt?.[ders.key] ?? 0);
            this._checkDers(ders, nets, aytInsights);

            // EA özel: Edebiyat düşüş eğilimi
            if (alan === 'esit_agirlik' && ders.key === 'edebiyat' && nets.length >= 3) {
                if (nets[0] > nets[1] && nets[1] > nets[2]) {
                    aytInsights.push({
                        key: 'edebiyat_trend',
                        label: 'Edebiyat',
                        level: 'warning',
                        message: `Edebiyat netlerin düşüş eğiliminde (${nets[0]} → ${nets[1]} → ${nets[2]}). Sözel çalışmanı artırmalısın!`,
                        action: 'edebiyat'
                    });
                }
            }
        }

        // Hiç uyarı yoksa olumlu mesaj
        if (tytInsights.length === 0) tytInsights.push({ key: 'genel', label: 'TYT Genel', level: 'good', message: 'TYT performansın dengeli ve istikrarlı. Devam et! 🎉', action: null });
        if (aytInsights.length === 0) aytInsights.push({ key: 'genel', label: 'AYT Genel', level: 'good', message: 'AYT performansın dengeli görünüyor. Böyle devam! 🎉', action: null });

        return {
            tytInsights,
            aytInsights,
            lastExams: this.getLastN(studentId, 5),
            alan
        };
    }

    static _checkDers(ders, nets, target) {
        const criticalCount = nets.filter(n => n < ders.kritikEsik).length;

        // Kritik düşüş: son ≥2 denemede eşiğin altında
        if (criticalCount >= 2) {
            target.push({
                key: ders.key,
                label: ders.label,
                level: 'critical',
                message: `${ders.label}'de son ${nets.length} denemede ${criticalCount}'inde ${ders.kritikEsik} netin altında — kritik düşüş!`,
                action: this._toActionKey(ders.key)
            });
            return;
        }

        // Sürekli düşüş (en az 3 deneme)
        if (nets.length >= 3 && nets[0] > nets[1] && nets[1] > nets[2]) {
            const drop = (nets[0] - nets[2]).toFixed(1);
            target.push({
                key: ders.key,
                label: ders.label,
                level: 'warning',
                message: `${ders.label}'de sürekli düşüş ↘ (−${drop} net). Erkenden önlem al!`,
                action: this._toActionKey(ders.key)
            });
            return;
        }

        // Güzel artış
        if (nets.length >= 2 && nets[nets.length - 1] - nets[0] > 2) {
            const rise = (nets[nets.length - 1] - nets[0]).toFixed(1);
            target.push({
                key: ders.key,
                label: ders.label,
                level: 'good',
                message: `${ders.label}'de +${rise} net artış var — harika! 🚀`,
                action: null
            });
        }
    }

    // Ders anahtarını öğretmen branş adına çevir
    static _toActionKey(dersKey) {
        const map = {
            mat_tyt: 'Matematik', mat_ayt: 'Matematik',
            turkce: 'Türkçe', fen_tyt: 'Fen',
            fen_ayt: 'Fen', sosyal_tyt: 'Sosyal',
            edebiyat: 'Edebiyat', tarih1: 'Tarih',
            cografya1: 'Coğrafya'
        };
        return map[dersKey] || null;
    }
}
