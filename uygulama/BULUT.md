# Mac olmadan derleme: bulut Mac

GitHub, herkese açık depolara ücretsiz Mac verir (GitHub Actions). Uygulama orada derlenir, imzalanır ve App Store Connect'e yüklenir. Kendi Mac'in gerekmez.

## 1. Kendiliğinden olan: deneme
Depoya her değişiklik gelince "iOS" iş akışı çalışır:
- oyunu paketler, iPhone simülatöründe derler ve açar,
- Son Saniye'yi oynar, uygulama arkaya gidince oyun duruyor mu bakar, yan çevirir,
- uygulamayı kapatıp açar, silip yeniden kurar, kaydın geri geldiğine bakar,
- deneme mağazasından elmas alır, vazgeçer, onay bekletir, geri yükler (para gitmez),
- Google'ın deneme reklamını sonuna kadar izler ve yarıda kapatır, elması denetler,
- gerçek telefon için de imzasız derler, içini denetler,
- ekran görüntülerini saklar.

Sonucu görmek için: GitHub'da depo > **Actions** > **iOS** > en üstteki satır. Yeşil tik iyi demektir. Ekran görüntüleri sayfanın altında, adı **simulator-** ile başlayan dosyalarda.

Bir çalıştırma 40-60 dakika sürer (bulut Mac yavaştır). "Dışarıdan dokunarak" adımı arada zaman aşımına uğrar; turuncu ünlem işi düşürmez.

Bu adım için hesap ya da para gerekmez.

## 2. Mağazaya yükleme: bir kez yapılacak hazırlık
Önce Apple Developer üyeliği (yıllık 99 dolar) gerekir. Üyelik açıldıktan sonra:

1. **Takım kimliği.** developer.apple.com > Account > Membership details. "Team ID" yazan 10 harfli kodu not al.
2. **Uygulama kimliği.** developer.apple.com > Certificates, Identifiers & Profiles > Identifiers > artı > App IDs > App. Bundle ID: `com.bogacokur.shootla`. Listeden **iCloud** kutusunu işaretle (In-App Purchase zaten işaretlidir). Kaydet.
   iCloud, uygulama silinse ya da telefon değişse de kaydın geri gelmesi içindir. CloudKit kapsayıcısı eklemene gerek yok.
3. **Uygulama kaydı.** appstoreconnect.apple.com > Apps > artı > New App. Yukarıdaki kimliği seç.
4. **Yükleme anahtarı.** App Store Connect > Users and Access > Integrations > App Store Connect API > artı. Yetki: **Admin** (sertifikayı buluttan açabilmek için gerekir). Üç şey alırsın:
   - Issuer ID (sayfanın üstünde),
   - Key ID,
   - `.p8` dosyası. Yalnız **bir kez** indirilir, sakla ve kimseye gönderme.
5. **GitHub'a gir.** Depo > Settings > Secrets and variables > Actions > New repository secret. Dört tane ekle:

| Ad | Değer |
|---|---|
| `APPLE_TEAM_ID` | 1. adımdaki kod |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_KEY_ID` | Key ID |
| `ASC_KEY_P8` | `.p8` dosyasını Not Defteri ile aç, içindeki yazının tamamı |

Bunlar yalnız bu ekrana girilir. Dosyaya, sohbete ya da e-postaya yazılmaz. GitHub girdikten sonra kimseye göstermez, çıktılarda da gizler.

## 3. Yüklemek
**Bir kez:** depo > Settings > General > Default branch > `uygulama` seç > Update. GitHub "Run workflow" düğmesini yalnız varsayılan koldaki dosya için gösterir. Oyunun deneme sayfası `main` kolundan yayınlanır; sonra Settings > Pages'te kaynağın hala `main` olduğuna bak.

Depo > **Actions** > **iOS** > **Run workflow** > "Use workflow from" kutusunda **uygulama** > "magaza" seç > Run. 15-30 dakika sürer. Bitince sürüm App Store Connect > TestFlight sayfasına düşer; iPhone'una TestFlight ile kurup denersin.

- İlk denemede henüz AdMob kimliklerin yoksa "Google deneme reklamlarıyla da yükle" kutusunu işaretle. **Bu sürümü mağazaya gönderme**, yalnız TestFlight içindir.
- Mağazaya gidecek sürümde kutu boş kalır. O zaman iş akışı AdMob kimliğini, gizlilik ve destek adresini, sayfalarda boş yer kalıp kalmadığını, gizlilik sayfasının günlük sayaç ayarıyla uyuşup uyuşmadığını, simgeyi denetler; eksik varsa durur ve ne eksik yazar.
- Yapı numarası her çalıştırmada kendiliğinden artar. Sürüm numarası (1.0.0) `uygulama/ayar.json` içindedir.
- Yüklemek göndermek değildir: incelemeye gönderme düğmesine App Store Connect'te sen basarsın.

## Takılırsa
| Yazı | Yapılacak |
|---|---|
| `Your team has no devices` | Apple bu imza için en az bir kayıtlı iPhone ister; yeni hesapta yoktur, bu yüzden yüklemeden önce ekle. developer.apple.com > Devices > artı ile telefonunun UDID'sini ekle. UDID, telefonu Windows'ta Apple Devices uygulamasına bağlayıp seri numarasına tıklayınca görünür |
| `already has an Apple Development signing certificate` ya da `private key is not installed` | Her yükleme yeni bir Mac'te yapılır, eski sertifikanın anahtarı orada yoktur. developer.apple.com > Certificates > adında "Apple Development" ve "Created via API" geçen satırı aç > **Revoke**, sonra işi yeniden çalıştır. Mağazadaki uygulamaya zarar vermez |
| `No profiles for ... were found` ya da `Cloud signing permission error` | Anahtarın yetkisi Admin değil, ya da iCloud kutusu işaretlenmemiş |
| `agreement` geçen bir yazı | App Store Connect > Business: yeni sözleşme onay bekliyor |
| `bundle version must be higher` | İş akışını yeniden çalıştır, numara artar |

## Arkadaşının Mac'i ne zaman gerekir
Normalde gerekmez. Yalnız Xcode'un içinde bakılması gereken beklenmedik bir hata çıkarsa: depoyu indirip `uygulama` klasöründe `npm ci` ve `npm run esitle`, sonra `ios/App/App.xcodeproj` dosyasını açmak yeter. Satın alma denemesi için `Shootla.storekit` projeye bağlıdır (içindeki fiyatlar uydurmadır).
