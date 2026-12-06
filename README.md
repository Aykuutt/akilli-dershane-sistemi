# 🎓 Akıllı Dershane — Etüt ve Analiz Sistemi

Dershanelerde etüt randevularını, yoklamayı, deneme sonuçlarını ve ders programını takip etmek için geliştirilmiş web uygulaması.

## ✨ Özellikler
* **Üç rol:** Yönetici, Öğretmen ve Öğrenci panelleri.
* **Etüt sistemi:** Yönetici öğretmenlere etüt saati (slot) açar; öğrenci talep eder, yönetici onaylar. Yönetici boş bir slota doğrudan öğrenci de atayabilir.
* **Haftalık takvim:** Tüm etütleri haftalık görme, filtreleme, sonraki haftaya kopyalama ve yazdırma.
* **Öğretmen paneli:** Yoklama, etüt notu/ödev, bugünkü dersler.
* **Öğrenci paneli:** Etüt alma, deneme netleri ve grafikleri, haftalık çalışma planı, YKS hedefi.
* **Hesap güvenliği:** E-posta onaylı kayıt, şifreli giriş (JWT), şifre değiştirme.

## 🛠️ Teknolojiler
* **Frontend:** Düz JavaScript (ES modülleri), HTML, CSS — derleme gerektirmez.
* **Backend:** Node.js, Express, Sequelize, PostgreSQL, JWT, Nodemailer.

## 🚀 Kurulum
Gerekenler: [Node.js](https://nodejs.org) ve [PostgreSQL](https://www.postgresql.org).

1. PostgreSQL'de bir veritabanı oluştur (örn. `dershanedb`).
2. `Dershane takip sistemi/backend/.env.example` dosyasını aynı klasöre `.env` adıyla kopyala ve doldur (veritabanı şifresi, `JWT_SECRET` için uzun rastgele bir metin).
3. Backend:
   ```powershell
   cd "Dershane takip sistemi/backend"
   npm install
   node create_admin.js        # yönetici hesabı
   node create_demo_users.js   # (isteğe bağlı) demo öğretmen ve öğrenciler
   node index.js               # http://localhost:5000
   ```
4. Frontend (ayrı bir pencerede):
   ```powershell
   cd "Dershane takip sistemi"
   npx serve . -p 5500         # http://localhost:5500
   ```

### Demo hesaplar
Yerelde (`localhost`) giriş ekranında listelenir; tıklayınca alanlar dolar.

| Rol | E-posta | Şifre |
|---|---|---|
| Yönetici | admin@dershane.com | admin123 |
| Öğretmen | ogretmen@dershane.com | ogretmen123 |
| Öğrenci | ogrenci@dershane.com | ogrenci123 |

> ⚠️ Gerçek kullanıma geçmeden önce demo hesapları silin veya şifrelerini değiştirin.

## 🏫 Yeni bir dershane için demo hazırlama
1. **`Dershane takip sistemi/frontend/src/config.js`** dosyasını aç ve doldur:
   ```js
   export const DERSHANE = {
       ad: 'Örnek Fen Dershanesi',          // giriş ekranı, menü, sekme başlığı
       altBaslik: 'Etüt ve Analiz Sistemi',
       logo: '🔬',                           // emoji
       renk: '#16A34A'                       // ana renk; boş bırakılırsa mavi
   };
   ```
2. **`backend/.env`** içindeki `DERSHANE_ADI` değerini aynı ad yap (onay maillerinde görünür).
3. Her dershaneye **ayrı bir veritabanı** ver (`.env` içindeki `DB_NAME`), böylece kullanıcılar birbirine karışmaz.

Yönetici, *Sistem › Ayarlar* ekranından adı ayrıca değiştirebilir; oradaki ad `config.js`'in önüne geçer.

## 🌐 Tanıtım sürümü (GitHub Pages)
`main`'e her push'ta `.github/workflows/pages.yml` arayüzü GitHub Pages'e yayınlar (backend yayınlanmaz).
Yayındaki site **tanıtım modunda** çalışır (`frontend/src/services/Api.js`):
* Sunucu gerekmez; demo hesaplarıyla giriş tarayıcının içinde yapılır, giriş ekranında hesaplar listelenir.
* Örnek veriler ilk girişte otomatik yüklenir; her ziyaretçinin verisi kendi tarayıcısında kalır.
* Yeni kayıt ve şifre değiştirme kapalıdır.

Yerelde (`localhost`) her şey eskisi gibi Node sunucusuna gider. Gerçek bir sunucu yayına alınınca `Api.js`'teki `API_URL` ve `DEMO_MODU` güncellenir.

## 📌 Bilinen sınırlamalar
* Kullanıcılar ve giriş bilgileri veritabanında tutulur. **Etütler, denemeler, ders programı ve duyurular ise şimdilik tarayıcıda (`localStorage`) saklanır.** Bu yüzden farklı bilgisayarlardaki kullanıcılar birbirinin etüt verisini göremez. Çok kullanıcılı gerçek kullanım için bu verilerin backend'e taşınması gerekiyor.
* E-posta onayı geliştirme modunda gerçek posta kutusuna gitmez (Ethereal test servisi); kayıt ekranı onay linkini gösterir.
