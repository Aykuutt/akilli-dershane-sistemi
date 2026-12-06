/**
 * DERSHANE KİMLİĞİ — yeni bir dershaneye demo hazırlarken SADECE bu dosyayı değiştir.
 *
 *  ad         : Giriş ekranı, sol menü, sekme başlığı ve raporlarda görünen ad
 *  altBaslik  : Giriş ekranında adın altında görünen kısa açıklama
 *  logo       : Giriş ekranı ve sol menüdeki simge (emoji)
 *  renk       : Ana renk (butonlar, seçili menü). Boş bırakılırsa varsayılan mavi.
 *               Örnek: '#2563EB' (mavi), '#E11D48' (kırmızı), '#16A34A' (yeşil)
 *  tema       : 'kurumsal' → açık zemin + lacivert sol menü
 *               'cam'      → yarı saydam (Apple tarzı) görünüm
 *  menuRengi  : Kurumsal temada sol menünün rengi (boşsa lacivert)
 *
 * Not: Yönetici, Sistem › Ayarlar'dan dershane adını ayrıca değiştirebilir;
 * oradaki ayar bu dosyadaki adın önüne geçer.
 */
export const DERSHANE = {
    ad: 'Fark Akademi',
    altBaslik: 'Öğrenci Takip ve Analiz Sistemi',
    logo: '🎓',
    renk: '#2563EB',
    tema: 'kurumsal',
    menuRengi: '#14213D'
};

const isHex = (v) => /^#[0-9a-f]{3,8}$/i.test(v || '');

// Sayfa açılırken sekme başlığını, temayı ve renkleri uygular
export function applyBranding() {
    const root = document.documentElement;
    document.title = `${DERSHANE.ad} · ${DERSHANE.altBaslik}`;
    if (DERSHANE.tema === 'kurumsal') root.dataset.skin = 'kurumsal';
    else delete root.dataset.skin;
    if (isHex(DERSHANE.renk)) root.style.setProperty('--accent', DERSHANE.renk);
    if (isHex(DERSHANE.menuRengi)) root.style.setProperty('--nav-bg', DERSHANE.menuRengi);
}
