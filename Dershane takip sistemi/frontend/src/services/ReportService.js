import { AnalysisService } from './AnalysisService.js';
import { AppointmentService } from './AppointmentService.js';
import { PrefsService } from './PrefsService.js';
import { UserService } from './UserService.js';
import { LineChart } from '../components/LineChart.js';
import { DERSHANE } from '../config.js';

/**
 * ReportService — öğrenci gelişim raporu (sadece okur, hiçbir şey yazmaz).
 * Yeni bir pencerede yazdırılabilir sayfa açar; tarayıcının "PDF olarak kaydet"
 * seçeneğiyle PDF'e dönüşür. Veriler: deneme netleri, etüt ve yoklama,
 * öğretmen notları, analiz uyarıları ve YKS hedefi.
 */
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const trDate = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(`${d}T12:00`).toLocaleDateString('tr-TR', opts);

export class ReportService {
    // Rapor için gereken tüm özet bilgi (ekranda da kullanılabilir)
    static summary(email, fallbackUser = null) {
        const user = UserService.getAll().find(u => u.email === email) || fallbackUser || {};
        const exams = AnalysisService.getStudentResults(email);
        const slots = AppointmentService.getAll().filter(a => a.studentId === email);
        const approved = slots.filter(a => a.status === 'approved');
        const present = approved.filter(a => a.attendance === 'present').length;
        const absent = approved.filter(a => a.attendance === 'absent').length;
        const first = exams[0], last = exams[exams.length - 1];
        return {
            email,
            name: user.name || `${user.ad || ''} ${user.soyad || ''}`.trim() || email,
            sinif: user.sinif_seviyesi ? `${user.sinif_seviyesi}. sınıf` : '',
            bolum: user.bolum || (last ? AnalysisService.ALAN_META[last.alan]?.label : '') || '',
            exams,
            lastTyt: last?.tytTotal ?? null,
            lastAyt: last?.aytTotal ?? null,
            tytChange: first && last && exams.length > 1 ? +(last.tytTotal - first.tytTotal).toFixed(2) : null,
            etutCount: approved.length,
            present, absent,
            attendanceRate: present + absent ? Math.round((present / (present + absent)) * 100) : null,
            notes: approved.filter(a => a.teacherNote).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
            analysis: AnalysisService.analyze(email),
            goal: PrefsService.getUser(email).goal
        };
    }

    // Raporu yeni pencerede açar ve yazdırma penceresini getirir.
    // Açılır pencere engellenirse raporu gizli bir çerçevede yazdırır.
    static open(email, fallbackUser = null) {
        const win = window.open('', '_blank');
        if (!win) return this.#printInFrame(this.html(this.summary(email, fallbackUser)));
        win.document.open();
        win.document.write(this.html(this.summary(email, fallbackUser)));
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch { /* pencere kapatıldı */ } }, 500);
        return true;
    }

    static #printInFrame(html) {
        try {
            document.getElementById('report-print-frame')?.remove();
            const frame = document.createElement('iframe');
            frame.id = 'report-print-frame';
            frame.setAttribute('aria-hidden', 'true');
            frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
            document.body.appendChild(frame);
            const doc = frame.contentWindow.document;
            doc.open(); doc.write(html); doc.close();
            setTimeout(() => { try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch { /* yazdırma iptal */ } }, 400);
            return true;
        } catch { return false; }
    }

    static html(s) {
        const accent = /^#[0-9a-f]{3,8}$/i.test(DERSHANE.renk || '') ? DERSHANE.renk : '#2563EB';
        const school = PrefsService.getSystem().dershaneAdi;
        const today = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
        const chart = s.exams.length > 1
            ? LineChart.render(s.exams.map(e => ({ label: trDate(e.date, { day: 'numeric', month: 'short' }), value: e.tytTotal })), { max: 120, height: 200, inline: true, color: accent, unit: ' net' })
            : '<p class="muted">Grafik için en az 2 deneme sonucu gerekir.</p>';
        const insights = [...s.analysis.tytInsights, ...s.analysis.aytInsights];
        const levelText = { critical: 'Kritik', warning: 'Dikkat', good: 'İyi', info: 'Bilgi' };
        const change = s.tytChange == null ? '' : `${s.tytChange >= 0 ? '+' : ''}${s.tytChange} net (ilk denemeye göre)`;

        return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="UTF-8">
<title>${esc(s.name)} · Gelişim Raporu</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Inter, Arial, sans-serif; color: #1D2433; margin: 0; padding: 32px 40px; font-size: 13px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${accent}; padding-bottom: 14px; margin-bottom: 18px; }
  h1 { margin: 0; font-size: 22px; } h2 { font-size: 15px; margin: 22px 0 8px; color: ${accent}; }
  .school { font-weight: 700; font-size: 15px; } .muted { color: #6B7280; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .kpi { border: 1px solid #E3E7EE; border-radius: 10px; padding: 10px 12px; }
  .kpi b { display: block; font-size: 20px; } .kpi span { color: #6B7280; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #EEF1F5; }
  th { font-size: 11px; color: #6B7280; text-transform: uppercase; letter-spacing: .03em; }
  .tag { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
  .critical { color: #B91C1C; background: #FEE2E2; } .warning { color: #B45309; background: #FEF3C7; }
  .good { color: #15803D; background: #DCFCE7; } .info { color: #1D4ED8; background: #DBEAFE; }
  ul { margin: 0; padding-left: 18px; } li { margin: 4px 0; }
  footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #E3E7EE; color: #9CA3AF; font-size: 11px; display: flex; justify-content: space-between; }
  .no-print { margin-bottom: 16px; } .no-print button { background: ${accent}; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
  @media print { .no-print { display: none; } body { padding: 0; } @page { margin: 16mm; } }
</style></head><body>
<div class="no-print"><button onclick="window.print()">PDF olarak kaydet / Yazdır</button></div>
<header>
  <div><div class="school">${esc(DERSHANE.logo)} ${esc(school)}</div><div class="muted">Öğrenci Gelişim Raporu</div></div>
  <div style="text-align:right"><h1>${esc(s.name)}</h1><div class="muted">${[s.sinif, s.bolum].filter(Boolean).map(esc).join(' · ')}</div><div class="muted">${today}</div></div>
</header>

<div class="kpis">
  <div class="kpi"><span>Son TYT neti</span><b>${s.lastTyt ?? '—'}</b><span>${esc(change)}</span></div>
  <div class="kpi"><span>Son AYT neti</span><b>${s.lastAyt ?? '—'}</b><span>${s.exams.length} deneme</span></div>
  <div class="kpi"><span>Katıldığı etüt</span><b>${s.etutCount}</b><span>${s.present} katıldı · ${s.absent} gelmedi</span></div>
  <div class="kpi"><span>Devam oranı</span><b>${s.attendanceRate != null ? `%${s.attendanceRate}` : '—'}</b><span>etüt yoklamalarına göre</span></div>
</div>

${s.goal?.hedef ? `<h2>Hedef</h2><p>${esc(s.goal.hedef)}${s.goal.tytNet ? ` · TYT hedefi: <b>${esc(s.goal.tytNet)}</b> net` : ''}${s.goal.aytNet ? ` · AYT hedefi: <b>${esc(s.goal.aytNet)}</b> net` : ''}</p>` : ''}

<h2>TYT net gelişimi</h2>
${chart}

<h2>Deneme sonuçları</h2>
${s.exams.length ? `<table><thead><tr><th>Tarih</th><th>Mat</th><th>Türkçe</th><th>Fen</th><th>Sosyal</th><th>TYT</th><th>AYT</th></tr></thead><tbody>
${s.exams.slice().reverse().map(e => `<tr><td>${trDate(e.date)}</td><td>${e.tyt?.mat_tyt ?? '-'}</td><td>${e.tyt?.turkce ?? '-'}</td><td>${e.tyt?.fen_tyt ?? '-'}</td><td>${e.tyt?.sosyal_tyt ?? '-'}</td><td><b>${e.tytTotal}</b></td><td><b>${e.aytTotal}</b></td></tr>`).join('')}
</tbody></table>` : '<p class="muted">Henüz deneme sonucu girilmemiş.</p>'}

<h2>Analiz ve öneriler</h2>
<ul>${insights.map(i => `<li><span class="tag ${esc(i.level)}">${levelText[i.level] || 'Bilgi'}</span> ${esc(i.message)}${i.action ? ` <span class="muted">→ ${esc(i.action)} etüdü önerilir.</span>` : ''}</li>`).join('')}</ul>

<h2>Öğretmen notları</h2>
${s.notes.length ? `<ul>${s.notes.map(n => `<li><b>${trDate(n.date, { day: 'numeric', month: 'short' })} · ${esc(n.teacherBranch || '')} (${esc(n.teacherName || '')}):</b> ${esc(n.teacherNote)}</li>`).join('')}</ul>` : '<p class="muted">Henüz öğretmen notu yok.</p>'}

<footer><span>${esc(school)} · ${esc(DERSHANE.altBaslik)}</span><span>Oluşturulma: ${today}</span></footer>
</body></html>`;
    }
}
