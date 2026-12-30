import XCTest

/// Dışarıdan, gerçek dokunuşla: uygulama açılır, oyun başlar, ana ekrana gidip dönülür. Ekran kartı olmayan bulut Mac'te arada zaman aşımına uğrar,
/// bu yüzden işi düşürmez; asıl denemeler AppTests'te, uygulamanın içinden koşar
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
}
