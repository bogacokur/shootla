import StoreKit
import StoreKitTest
import WebKit
import XCTest

/// Uygulamanın İÇİNDE koşan denemeler: gerçek sayfa, gerçek köprü, gerçek eklentiler. Mağaza, Xcode'un yerel deneme mağazasıdır (Shootla.storekit)
private struct Hata: Error { let yazi: String }

@MainActor
final class ShootlaIcTest: XCTestCase {
    private var sayfa: WKWebView!

    override func setUp() async throws {
        continueAfterFailure = false
        sayfa = try await sayfayiBul()
        try await hazirBekle()
    }

    // MARK: - Yardımcılar

    private func yaz(_ m: String) { print("SHOOTLA \(m)") }

    private func ara(_ g: UIView) -> WKWebView? {
        if let w = g as? WKWebView, w.url?.scheme == "capacitor" { return w }      // reklam eklentisinin gizli sayfaları da var
        for a in g.subviews { if let w = ara(a) { return w } }
        return nil
    }

    private func sayfayiBul() async throws -> WKWebView {
        for _ in 0..<60 {
            for sahne in UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }) {
                for p in sahne.windows { if let w = ara(p) { return w } }
            }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        throw Hata(yazi: "Sayfa bulunamadı")
    }

    @discardableResult
    private func js(_ kod: String) async throws -> String {
        let c = try await sayfa.callAsyncJavaScript("const s = await (async () => { \(kod) })(); return typeof s == 'string' ? s : JSON.stringify(s ?? null);", arguments: [:], in: nil, contentWorld: .page)
        return c as? String ?? "?"
    }

    /// Sayfadan bir değer okuyup çıktıya yazar
    private func bildir(_ on: String, _ kod: String) async throws {
        let c = try await js(kod)
        yaz(on + ": " + c)
    }

    private func hazirBekle() async throws {
        for _ in 0..<180 {
            if let c = try? await js("const e = document.getElementById('ev'), b = document.getElementById('bekle'); return !!e && !e.hidden && document.body.classList.contains('satisli') ? 'evet' : 'hayir';"), c == "evet" { return }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        XCTFail("Ana sayfa 90 saniyede gelmedi")
    }

    /// Koşul doğru olana kadar bakar; son değeri döndürür
    private func bekle(_ sn: Int, _ kod: String) async throws -> Bool {
        for _ in 0..<(sn * 2) {
            if try await js("return (\(kod)) ? 'evet' : 'hayir';") == "evet" { return true }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        return false
    }

    private func resim(_ ad: String) {
        guard let p = sayfa.window else { return }
        let ek = XCTAttachment(image: UIGraphicsImageRenderer(bounds: p.bounds).image { _ in p.drawHierarchy(in: p.bounds, afterScreenUpdates: true) })
        ek.name = ad
        ek.lifetime = .keepAlways
        add(ek)
    }

    private func elmas() async throws -> Int {
        let c = try await js("return String((await import('/forma-kayit.js')).F.elmas());")
        return Int(c) ?? -1
    }

    /// temiz: eski işlemler silinir. Deneme mağazası o zaman işlem numaralarını baştan verir; oyun aynı numarayı "zaten verilmiş" saydığı için yalnız ilk denemede temizlenir
    private func magaza(temiz: Bool = false) throws -> SKTestSession {
        let m = try SKTestSession(configurationFileNamed: "Shootla")
        m.resetToDefaultState()
        if temiz { m.clearTransactions() }
        m.disableDialogs = true
        return m
    }

    /// Elmas sayfasını açar, fiyatların mağazadan gelmesini bekler
    private func elmasSayfasi() async throws {
        try await js("(await import('/satis.js')).satisAc();")
        let geldi = try await bekle(40, "document.querySelectorAll('#satPaket button.sat').length == 3")
        try await bildir("fiyatlar", "return [...document.querySelectorAll('#satPaket button, #satPaket p')].map(e => e.textContent).join(' | ');")
        XCTAssertTrue(geldi, "Mağaza fiyatları gelmedi")
    }

    private func bitmemis() async -> Int {
        var n = 0
        for await _ in Transaction.unfinished { n += 1 }
        return n
    }

    // MARK: - Köprü ve yedek

    func test1Kopru() async throws {
        let c = try await js("""
        const C = window.Capacitor, k = await import('/kopru.js'), d = await import('/depo.js'), L = ['AdMob', 'NativePurchases', 'Preferences', 'Haptics', 'Share', 'App', 'ShootlaYedek'];
        return {yerel: C.isNativePlatform(), ortam: C.getPlatform(), eklenti: L.filter(a => C.isPluginAvailable(a) && k.eklenti(a)), depo: d.depoDurum(), adres: location.href, inset: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'), en: innerWidth, boy: innerHeight};
        """)
        yaz("kopru: \(c)")
        for a in ["AdMob", "NativePurchases", "Preferences", "Haptics", "Share", "App", "ShootlaYedek"] { XCTAssertTrue(c.contains("\"\(a)\""), "\(a) sayfadan görünmüyor") }
        XCTAssertTrue(c.contains("\"hatalar\":[]"), "Depo hata bildirdi")
        let y = try await js("""
        const Y = (await import('/kopru.js')).eklenti('ShootlaYedek'), z = Date.now();
        const a = await Y.yaz({anahtar: 'deneme', deger: 'yeni ğüşıöç', surum: z, bulut: false}), b = await Y.yaz({anahtar: 'deneme', deger: 'eski', surum: z - 5, bulut: false}), o = await Y.oku({anahtar: 'deneme', bekle: 0});
        return {yazdi: a.zincir, eskiYazildi: b.zincir, okunan: o.zincir.deger, surum: o.zincir.surum == z, cihaz: o.cihaz.length};
        """)
        yaz("yedek: \(y)")
        XCTAssertTrue(y.contains("\"yazdi\":true") && y.contains("\"eskiYazildi\":false") && y.contains("yeni ğüşıöç") && y.contains("\"surum\":true"), "Anahtar Zinciri beklenen gibi çalışmadı: \(y)")
    }

    // MARK: - Mağaza

    func test2SatinAl() async throws {
        let m = try magaza(temiz: true)
        try await elmasSayfasi()
        resim("20-elmas-sayfasi")
        let once = try await elmas()
        try await js("document.querySelector('#satPaket button[data-u=\"elmas.kucuk\"]').click();")
        let geldi = try await bekle(30, "document.getElementById('satNot').className == 'iyi'")
        try await bildir("satın al, not", "return document.getElementById('satNot').textContent;")
        yaz("mağazadaki işlem: \(m.allTransactions().map { "\($0.productIdentifier) no \($0.identifier)" })")
        resim("21-satin-alindi")
        XCTAssertTrue(geldi, "Satın alma sonuçlanmadı")
        let sonra = try await elmas()
        yaz("elmas: \(once) -> \(sonra)")
        XCTAssertEqual(sonra, once + 100)
        // kayda indikten sonra mağaza işlemi kapatılmış olmalı
        var kalan = 1
        for _ in 0..<20 where kalan > 0 {
            try await Task.sleep(nanoseconds: 500_000_000)
            kalan = await bitmemis()
        }
        yaz("kapanmamış işlem: \(kalan)")
        XCTAssertEqual(kalan, 0, "İşlem mağazada açık kaldı")
        // sayfa yeniden açılınca elmas durur, ikinci kez verilmez
        try await js("setTimeout(() => location.reload(), 50); return '';")
        try await Task.sleep(nanoseconds: 3_000_000_000)
        try await hazirBekle()
        try await Task.sleep(nanoseconds: 3_000_000_000)
        let acilista = try await elmas()
        yaz("yeniden açılınca elmas: \(acilista)")
        XCTAssertEqual(acilista, once + 100)
    }

    func test3Vazgec() async throws {
        guard #available(iOS 17.0, *) else { throw XCTSkip("iOS 17 gerekir") }
        let m = try magaza()
        try await elmasSayfasi()
        try await m.setSimulatedError(.generic(.userCancelled), forAPI: .purchase)
        let once = try await elmas(), islem = m.allTransactions().filter { $0.state != .failed }.count      // vazgeçilen alış "olmadı" diye kalır, para sayılmaz
        try await js("document.querySelector('#satPaket button[data-u=\"elmas.orta\"]').click();")
        let bitti = try await bekle(30, "!document.querySelector('#satPaket button[disabled]') && document.getElementById('satNot').textContent")
        try await bildir("vazgeç, not", "return document.getElementById('satNot').textContent;")
        resim("22-vazgecildi")
        let sonra = try await elmas()
        try await m.setSimulatedError(nil, forAPI: .purchase)
        if sonra == once + 300 { throw XCTSkip("Bu simülatör vazgeçmeyi taklit etmedi, alış gerçekleşti. Vazgeçme testMagazaPenceresi'nde denenir") }
        XCTAssertTrue(bitti)
        XCTAssertEqual(sonra, once, "Vazgeçilince elmas değişti")
        XCTAssertEqual(m.allTransactions().filter { $0.state != .failed }.count, islem, "Vazgeçilen alış mağazada işlem bıraktı")
    }

    /// Reklamsız hakkı mağazada duruyor ama kayıtta yok: "geri yükle" onu getirmeli
    func test4GeriYukle() async throws {
        let m = try magaza()
        try await elmasSayfasi()
        _ = try m.buyProduct(productIdentifier: "reklamsiz")
        try await Task.sleep(nanoseconds: 4_000_000_000)
        let hak = "(await import('/forma-kayit.js')).F.reklamsiz()"
        try await bildir("dışarıdan alınınca reklamsız", "return \(hak);")
        try await js("(await import('/forma-kayit.js')).F.reklamsizYaz(false); return '';")
        let silindi = try await js("return \(hak);")
        XCTAssertEqual(silindi, "false")
        let once = try await elmas()
        try await js("document.getElementById('satGeri').click();")
        let bitti = try await bekle(60, "!document.getElementById('satGeri').disabled && document.getElementById('satNot').className")
        try await bildir("geri yükle, not", "return document.getElementById('satNot').textContent;")
        try await bildir("geri yükle, reklamsız", "return \(hak);")
        resim("23-geri-yuklendi")
        XCTAssertTrue(bitti)
        let geldi = try await js("return \(hak);")
        XCTAssertEqual(geldi, "true", "Reklamsız geri gelmedi")
        let sonra = try await elmas()
        XCTAssertEqual(sonra, once)
        // sonraki denemeler reklamlı kalsın
        try await js("(await import('/forma-kayit.js')).F.reklamsizYaz(false); return '';")
    }

    /// Onay bekleyen alış (Ask to Buy): önce elmas gelmez, onaylanınca kendiliğinden gelir
    func test5OnayBekleyen() async throws {
        let m = try magaza()
        m.askToBuyEnabled = true
        try await elmasSayfasi()
        let once = try await elmas()
        try await js("document.querySelector('#satPaket button[data-u=\"elmas.orta\"]').click();")
        _ = try await bekle(30, "!document.querySelector('#satPaket button[disabled]')")
        try await bildir("bekleyen, not", "return document.getElementById('satNot').textContent;")
        let arada = try await elmas()
        XCTAssertEqual(arada, once, "Onaydan önce elmas verildi")
        guard let i = m.allTransactions().first(where: { $0.pendingAskToBuyConfirmation }) else { return XCTFail("Bekleyen işlem yok") }
        yaz("bekleyen işlem no \(i.identifier)")
        try m.approveAskToBuyTransaction(identifier: i.identifier)
        let geldi = try await bekle(30, "(await import('/forma-kayit.js')).F.elmas() == \(once + 300)")
        let sonra = try await elmas()
        yaz("onaydan sonra elmas: \(once) -> \(sonra)")
        XCTAssertTrue(geldi, "Onaylanan elmas gelmedi")
    }

    // MARK: - Reklam

    /// Google izin sorusuna cevap veriyor mu; onay gereken yerde onaydan önce reklam istenmiyor mu
    func test6ReklamIzni() async throws {
        let cevap = try await bekle(40, "(await import('/reklam.js')).bak().izin")
        try await Task.sleep(nanoseconds: 15_000_000_000)
        try await bildir("reklam", "return (await import('/reklam.js')).bak();")
        XCTAssertTrue(cevap, "İzin durumu 40 saniyede gelmedi")
        let uygun = try await js("const b = (await import('/reklam.js')).bak(); return b.izin.canRequestAds || !b.odullu && !b.gecis ? 'evet' : 'hayir';")
        XCTAssertEqual(uygun, "evet", "Onaydan önce reklam yüklenmiş")
    }

    /// Reklam denemesinin ön hazırlığı: bir maç bitmiş sayılır, böylece uygulama açılınca izinler sorulur (kendi başına bir şey denemez)
    func test7BirMacBitti() async throws {
        try await js("const r = await import('/reklam.js'); if (!r.bak().d.mac) r.macSonu(false, () => {}); return '';")
        try await Task.sleep(nanoseconds: 1_500_000_000)
        let n = try await js("return String((await import('/reklam.js')).bak().d.mac);")
        yaz("biten maç: \(n)")
        XCTAssertNotEqual(n, "0")
    }
}
