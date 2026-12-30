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

        // pencereyi hangi sistem parçasının çizdiği iOS sürümüne göre değişir
        let yerler = [app!, sistem, XCUIApplication(bundleIdentifier: "com.apple.ios.StoreKitUIService")]
        fiyat.tap()
        sleep(25)
        resim("12-magaza-penceresi")
        for (i, y) in yerler.enumerated() where y.state != .notRunning { dokum("magaza\(i)", y) }
        let vazgec = bul(["Cancel", "Close", "xmark", "Dismiss"], yerler.filter { $0.state != .notRunning }, sn: 40)
        XCTAssertNotNil(vazgec, "Mağaza penceresinde vazgeç düğmesi bulunamadı")
        vazgec?.tap()
        let vazgecildi = yazi("vazgeçtin").waitForExistence(timeout: 20)
        resim("12b-vazgecildi")
        XCTAssertTrue(vazgecildi, "Vazgeçildiği yazılmadı")
        XCTAssertEqual(m.allTransactions().filter { $0.state != .failed }.count, ilk)

        fiyat.tap()
        let al = bul(["Purchase", "Buy", "Confirm"], yerler.filter { $0.state != .notRunning }, sn: 60)
        XCTAssertNotNil(al, "Mağaza penceresinde satın al düğmesi bulunamadı")
        al?.tap()
        sleep(4)
        resim("12c-onay")
        bul(["OK", "Done"], yerler.filter { $0.state != .notRunning }, sn: 10)?.tap()
        let alindi = yazi("+100 elmas").waitForExistence(timeout: 30)
        resim("12d-alindi")
        yaz("mağaza penceresi: işlem \(m.allTransactions().count)")
        XCTAssertTrue(alindi, "Alınan elmas yazılmadı")
    }
}
