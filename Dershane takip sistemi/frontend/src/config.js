/**
 * DERSHANE KİMLİĞİ — yeni bir dershaneye demo hazırlarken SADECE bu dosyayı değiştir.
 *
 *  ad         : Giriş ekranı, sol menü, sekme başlığı ve çıktılarda görünen ad
 *  altBaslik  : Giriş ekranında adın altında görünen kısa açıklama
 *  logo       : Giriş ekranı ve sol menüdeki simge (emoji)
 *  renk       : Ana renk (butonlar, seçili menü). Boş bırakılırsa varsayılan mavi.
 *               Örnek: '#E11D48' (kırmızı), '#16A34A' (yeşil), '#7C3AED' (mor)
 *
 * Not: Yönetici, Sistem › Ayarlar'dan dershane adını ayrıca değiştirebilir;
 * oradaki ayar bu dosyadaki adın önüne geçer.
 */
export const DERSHANE = {
    ad: 'Akıllı Dershane',
    altBaslik: 'Etüt ve Analiz Sistemi',
    logo: '🎓',
    renk: ''
};

// Sayfa açılırken sekme başlığını ve ana rengi uygular
export function applyBranding() {
    document.title = `${DERSHANE.ad} · ${DERSHANE.altBaslik}`;
    if (/^#[0-9a-f]{3,8}$/i.test(DERSHANE.renk || '')) {
        document.documentElement.style.setProperty('--accent', DERSHANE.renk);
    }
}
