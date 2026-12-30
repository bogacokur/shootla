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
}
