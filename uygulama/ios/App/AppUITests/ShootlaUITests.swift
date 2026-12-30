import StoreKitTest
import XCTest

/// Bulut Mac'te koşan küçük duman denemesi: uygulama açılıyor mu, oyun başlıyor mu, kayıt kapanınca duruyor mu. Her adımın ekran görüntüsü sonuç dosyasına girer
final class ShootlaUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"]
    }

    private func resim(_ ad: String) {
        let ek = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        ek.name = ad
        ek.lifetime = .keepAlways
        add(ek)
    }

    private func dugme(_ yazi: String) -> XCUIElement {
        return app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", yazi)).firstMatch
    }

    /// Reklam onayı ya da izleme izni penceresi çıkarsa kapatılır; oyun izinsiz de tam oynanır
    private func izinPenceresi() {
        let sistem = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let uyari = sistem.alerts.firstMatch
        if uyari.waitForExistence(timeout: 4) {
            resim("izin")
            uyari.buttons.element(boundBy: 0).tap()
        }
    }

    func testAcilir() throws {
        app.launch()
        let oyna = dugme("Oyna")
        let geldi = oyna.waitForExistence(timeout: 90)
        XCTAssertTrue(geldi, "Ana sayfa 90 saniyede gelmedi")
        izinPenceresi()
        resim("1-ana-sayfa")

        oyna.tap()
        let son = dugme("Son Saniye")
        XCTAssertTrue(son.waitForExistence(timeout: 10), "Kip listesi açılmadı")
        resim("2-kipler")
        son.tap()
        let basla = dugme("Başla")
        if basla.waitForExistence(timeout: 5) { basla.tap() }
        XCTAssertTrue(dugme("Oyunu duraklat").waitForExistence(timeout: 15), "Oyun başlamadı")
        sleep(3)
        resim("3-oyun")

        XCUIDevice.shared.press(.home)
        sleep(2)
        app.activate()
        sleep(2)
        resim("4-geri-donus")
        XCTAssertEqual(app.state, .runningForeground)
    }

    func testYatay() throws {
        XCUIDevice.shared.orientation = .landscapeLeft
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        sleep(2)
        resim("5-yatay")
        XCUIDevice.shared.orientation = .portrait
    }

    /// Kapatıp açınca kayıt durur: tanıtım ekranı bir kez görülür, ikinci açılışta çıkmaz
    func testKayitDurur() throws {
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        izinPenceresi()
        dugme("Oyna").tap()
        XCTAssertTrue(dugme("Serbest atış").waitForExistence(timeout: 10))
        dugme("Serbest atış").tap()
        if dugme("Başla").waitForExistence(timeout: 5) { dugme("Başla").tap() }
        XCTAssertTrue(dugme("Oyunu duraklat").waitForExistence(timeout: 15))
        sleep(2)
        app.terminate()

        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        dugme("Oyna").tap()
        XCTAssertTrue(dugme("Serbest atış").waitForExistence(timeout: 10))
        dugme("Serbest atış").tap()
        XCTAssertTrue(dugme("Oyunu duraklat").waitForExistence(timeout: 15))
        resim("6-kayit-durdu")
        XCTAssertFalse(dugme("Başla").exists, "Tanıtım yeniden çıktı: kayıt kaybolmuş")
    }

    /// Yalnız iş akışı koşar: testKayitDurur'dan sonra uygulama silinip yeniden kurulur. Kayıt Anahtar Zinciri'nden dönmeli, tanıtım çıkmamalı
    func testSilipKurunca() throws {
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        izinPenceresi()
        dugme("Oyna").tap()
        XCTAssertTrue(dugme("Serbest atış").waitForExistence(timeout: 10))
        dugme("Serbest atış").tap()
        let oyunda = dugme("Oyunu duraklat").waitForExistence(timeout: 15)
        resim("7-silip-kurunca")
        XCTAssertTrue(oyunda, "Kayıt zincirden dönmedi")
    }

    // MARK: - Sayfalar

    private func yaz(_ m: String) { print("SHOOTLA \(m)") }

    /// Ekranda ne olduğunu sonuç dosyasına ve çıktıya yazar (reklam ve mağaza pencereleri bizim değil, adları değişebilir)
    private func dokum(_ ad: String, _ u: XCUIApplication) {
        let m = u.debugDescription
        let ek = XCTAttachment(string: m)
        ek.name = ad + "-agac"
        ek.lifetime = .keepAlways
        add(ek)
        for s in m.split(separator: "\n") where s.contains("label:") || s.contains("Button") { yaz("agac \(ad): \(s.trimmingCharacters(in: .whitespaces).prefix(170))") }
    }

    private func elmasSayfasi() {
        let c = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Elmasların")).firstMatch
        XCTAssertTrue(c.waitForExistence(timeout: 10), "Elmas sayacı bulunamadı")
        let sayfa = dugme("Satın almaları geri yükle")
        for _ in 0..<3 where !sayfa.exists {
            c.tap()
            if sayfa.waitForExistence(timeout: 20) { break }
        }
        if !sayfa.exists { resim("elmas-sayfasi-yok") }
        XCTAssertTrue(sayfa.exists, "Elmas sayfası açılmadı")
    }

    func testSayfalar() throws {
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        dugme("Ayarlar").tap()
        sleep(1)
        resim("8-ayarlar")
        dugme("Kapat").tap()
        elmasSayfasi()
        sleep(3)
        resim("9-elmas")
        dugme("Kapat").tap()
        dugme("Dükkan").tap()
        sleep(3)
        resim("10-dukkan")
    }

    /// Bizim olmayan pencerede (mağaza, izin, reklam) adı bunlardan biri olan ilk düğme
    private func bul(_ adlar: [String], _ yerler: [XCUIApplication], sn: Int) -> XCUIElement? {
        let k = NSCompoundPredicate(orPredicateWithSubpredicates: adlar.map { NSPredicate(format: "label ==[c] %@", $0) }), son = Date().addingTimeInterval(Double(sn))
        repeat {
            for y in yerler {
                let b = y.buttons.matching(k).firstMatch
                if b.waitForExistence(timeout: 2) { return b }
                let d = y.descendants(matching: .any).matching(k).firstMatch
                if d.exists { return d }
            }
        } while Date() < son
        return nil
    }

    private var sistem: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }

    private func yazi(_ m: String) -> XCUIElement {
        return app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", m)).firstMatch
    }

    // MARK: - Gerçek mağaza penceresi (yerel deneme mağazası): önce vazgeç, sonra al

    func testMagazaPenceresi() throws {
        let m = try SKTestSession(configurationFileNamed: "Shootla")
        m.resetToDefaultState()       // işlemler silinmez: numaralar baştan başlarsa oyun onları "zaten verilmiş" sayar
        m.disableDialogs = false
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        sleep(15)      // sayfa ilk saniyelerde ağırdır, dokunuş zaman aşımına uğramasın
        let ilk = m.allTransactions().filter { $0.state != .failed }.count
        elmasSayfasi()
        let fiyat = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS '1,00' OR label CONTAINS '1.00'")).firstMatch
        let geldi = fiyat.waitForExistence(timeout: 40)
        resim("11-fiyatlar")
        XCTAssertTrue(geldi, "Fiyat gelmedi")

        fiyat.tap()
        sleep(6)
        resim("12-magaza-penceresi")
        dokum("magaza", sistem)
        let vazgec = bul(["Cancel", "Close", "Vazgeç", "Kapat", "xmark"], [sistem], sn: 10)
        XCTAssertNotNil(vazgec, "Mağaza penceresinde vazgeç düğmesi bulunamadı")
        vazgec?.tap()
        let vazgecildi = yazi("vazgeçtin").waitForExistence(timeout: 20)
        resim("12b-vazgecildi")
        XCTAssertTrue(vazgecildi, "Vazgeçildiği yazılmadı")
        XCTAssertEqual(m.allTransactions().filter { $0.state != .failed }.count, ilk)

        fiyat.tap()
        let al = bul(["Purchase", "Buy", "Subscribe", "Satın Al", "Confirm"], [sistem], sn: 20)
        XCTAssertNotNil(al, "Mağaza penceresinde satın al düğmesi bulunamadı")
        al?.tap()
        sleep(4)
        resim("12c-onay")
        dokum("magaza-onay", sistem)
        bul(["OK", "Tamam", "Done"], [sistem], sn: 6)?.tap()
        let alindi = yazi("+100 elmas").waitForExistence(timeout: 30)
        resim("12d-alindi")
        yaz("mağaza penceresi: işlem \(m.allTransactions().count)")
        XCTAssertTrue(alindi, "Alınan elmas yazılmadı")
    }

    // MARK: - Reklam (Google'ın deneme reklamı): izinler, elmas sayfası, yarıda kapatma, sonuna kadar izleme

    func testReklam() throws {
        // önce AppTests test7BirMacBitti koşar: izinler ancak ilk maçtan sonra sorulur
        app.launch()
        // Google'ın izin ekranları: açıklama, onay formu ve iPhone'un izleme izni. Sıra ve sayı ülkeye göre değişir, hepsi bitene kadar geçilir
        let evet = ["Continue", "Devam", "Devam et", "Consent", "Onaylıyorum", "İzin ver", "İzin veriyorum", "Kabul et", "Kabul ediyorum", "Onay ver", "Accept", "Accept all"]
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        var gorulen = 0, bos = 0
        while gorulen < 6 && bos < 4 {
            let uyari = sistem.alerts.buttons.firstMatch
            if uyari.exists {
                gorulen += 1
                resim("13-izin-\(gorulen)-iphone")
                yaz("izin \(gorulen), iPhone sordu: \(sistem.alerts.firstMatch.label) | \(sistem.alerts.buttons.allElementsBoundByIndex.map { $0.label })")
                uyari.tap()
                bos = 0
            } else if let b = bul(evet, [app], sn: 5) {
                sleep(1)
                gorulen += 1
                resim("13-izin-\(gorulen)-google")
                yaz("izin \(gorulen), Google ekranı, basılan: \(b.label)")
                b.tap()
                bos = 0
            } else { bos += 1 }
            sleep(3)
        }
        resim("13-izin-sonu")
        if gorulen == 0 { dokum("izin-yok", app) }

        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 60))
        elmasSayfasi()
        let izle = dugme("Reklam izle, 1 elmas")
        let geldi = izle.waitForExistence(timeout: 90)
        resim("14-reklam-teklifi")
        XCTAssertTrue(geldi, "Ödüllü deneme reklamı yüklenmedi")

        // yarıda kapat: elmas gelmemeli
        izle.tap()
        sleep(4)
        resim("15-reklam-acik")
        dokum("reklam-basi", app)
        let kapatAd = ["Close", "Close Ad", "Close ad", "Reklamı kapat", "close-button", "Close button", "X"]
        let elmasGeldi = yazi("+1 elmas"), yarida = yazi("yarıda kaldı")
        if let k = bul(kapatAd, [app], sn: 4) {
            yaz("erken kapatma düğmesi: \(k.label)")
            k.tap()
            sleep(3)
            resim("15b-erken-kapat")
            dokum("reklam-erken", app)
            bul(["Close video", "Close", "Close ad", "Videoyu kapat", "Reklamı kapat", "Exit"], [app], sn: 6)?.tap()
            let y = yarida.waitForExistence(timeout: 15)
            resim("15c-yarida")
            yaz("yarıda kapatınca: \(y ? "elmas gelmedi yazdı" : "yazı görülmedi")")
            XCTAssertFalse(elmasGeldi.exists, "Yarıda kapatılan reklama elmas verildi")
            if izle.waitForExistence(timeout: 90) { izle.tap() }
        } else { yaz("erken kapatma düğmesi yok") }

        // sonuna kadar izle
        sleep(40)
        resim("16-reklam-sonu")
        dokum("reklam-sonu", app)
        bul(kapatAd, [app], sn: 40)?.tap()
        let odul = elmasGeldi.waitForExistence(timeout: 20)
        resim("17-odul")
        yaz("ödül: \(odul)")
        XCTAssertTrue(odul, "Sonuna kadar izlenen reklama elmas gelmedi")
    }
}
