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
        resim("1-ana-sayfa")
        XCTAssertTrue(geldi, "Ana sayfa 90 saniyede gelmedi")
        izinPenceresi()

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
        c.tap()
        XCTAssertTrue(dugme("Satın almaları geri yükle").waitForExistence(timeout: 10), "Elmas sayfası açılmadı")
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

    // MARK: - Gerçek mağaza penceresi (yerel deneme mağazası)

    func testMagazaPenceresi() throws {
        let m = try SKTestSession(configurationFileNamed: "Shootla")
        m.resetToDefaultState()
        m.clearTransactions()
        m.disableDialogs = false
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        elmasSayfasi()
        let fiyat = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS '1,00' OR label CONTAINS '1.00'")).firstMatch
        let geldi = fiyat.waitForExistence(timeout: 30)
        resim("11-fiyatlar")
        XCTAssertTrue(geldi, "Fiyat gelmedi")
        fiyat.tap()
        sleep(6)
        resim("12-magaza-penceresi")
        let sistem = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        dokum("magaza-sistem", sistem)
        dokum("magaza-uygulama", app)
    }

    // MARK: - Reklam (Google'ın deneme reklamı)

    func testReklam() throws {
        app.launch()
        XCTAssertTrue(dugme("Oyna").waitForExistence(timeout: 90))
        elmasSayfasi()
        let izle = dugme("Reklam izle, 1 elmas")
        let geldi = izle.waitForExistence(timeout: 75)
        resim("13-reklam-teklifi")
        XCTAssertTrue(geldi, "Ödüllü deneme reklamı yüklenmedi")
        izle.tap()
        sleep(5)
        resim("14-reklam-acik")
        dokum("reklam-basi", app)
        sleep(35)
        resim("15-reklam-sonu")
        dokum("reklam-sonu", app)
    }
}
