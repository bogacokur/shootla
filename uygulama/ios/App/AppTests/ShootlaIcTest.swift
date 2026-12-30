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
        guard let p = pencereler().last(where: { $0.rootViewController?.presentedViewController != nil }) ?? sayfa.window else { return }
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

    // MARK: - Ekranlar

    func testEkranlar() async throws {
        try await js("(await import('/dil.js')).dilSec('tr'); return '';")
        try await Task.sleep(nanoseconds: 4_000_000_000)
        resim("1-ana-sayfa")
        try await js("document.getElementById('evAyar').click(); return '';")
        try await Task.sleep(nanoseconds: 2_000_000_000)
        resim("2-ayarlar")
        try await js("document.querySelector('#pAyar [data-kapat]').click(); return '';")

        // oyun: saat ilk şutla yürür, uygulama arkaya gidince oyun durur
        try await js("document.getElementById('oyna').click(); return '';")
        let kip = try await bekle(10, "!document.getElementById('pKip').hidden")
        XCTAssertTrue(kip, "Kip listesi açılmadı")
        try await Task.sleep(nanoseconds: 1_000_000_000)
        resim("3-kipler")
        try await js("document.querySelector('[data-kip=ana]').click(); return '';")
        if try await bekle(4, "!document.getElementById('pTanit').hidden") { try await js("document.getElementById('tanBasla').click(); return '';") }
        let basladi = try await bekle(15, "!document.getElementById('oyunUst').hidden && document.getElementById('ev').hidden")
        XCTAssertTrue(basladi, "Oyun başlamadı")
        var yurudu = false
        for _ in 0..<45 where !yurudu {      // ilk ipucu, basket olana ya da 40 sn geçene kadar saati tutar
            try await js("""
            const c = document.getElementById('c'), x = innerWidth * .5, y = innerHeight * .6, o = (t, a, b) => c.dispatchEvent(new PointerEvent(t, {pointerId: 7, clientX: a, clientY: b, bubbles: true, isPrimary: true, pointerType: 'touch'}));
            o('pointerdown', x, y); for (let i = 1; i < 9; i++) { o('pointermove', x - 7 * i, y + 18 * i); await new Promise(r => setTimeout(r, 40)); } o('pointerup', x - 56, y + 144); return '';
            """)
            try await Task.sleep(nanoseconds: 2_500_000_000)
            yurudu = try await js("return parseFloat(document.getElementById('sure').textContent) < 24 ? 'evet' : 'hayir';") == "evet"
        }
        resim("4-oyun")
        try await bildir("oyun, saat ve puan", "return document.getElementById('sure').textContent + ' | ' + document.getElementById('puan').textContent;")
        XCTAssertTrue(yurudu, "Şut atıldı ama saat yürümedi")
        NotificationCenter.default.post(name: UIApplication.willResignActiveNotification, object: UIApplication.shared)
        let durdu = try await bekle(10, "!document.getElementById('pDur').hidden")
        NotificationCenter.default.post(name: UIApplication.didBecomeActiveNotification, object: UIApplication.shared)
        try await Task.sleep(nanoseconds: 1_000_000_000)
        resim("5-durdu")
        XCTAssertTrue(durdu, "Uygulama arkaya giderken oyun durmadı")
        try await js("document.getElementById('durEv').click(); return '';")
        try await hazirBekle()

        // yan çevirme. Sayfaya boy haberinin hangi ölçülerle geldiği de yazılır
        try await js("""
        window.donme = []; const y = ad => { const r = document.getElementById('evOrta').getBoundingClientRect(); window.donme.push([ad, Math.round(performance.now() % 1e6), innerWidth, innerHeight, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join(' ')); };
        for (const o of ['resize', 'orientationchange']) addEventListener(o, () => { y(o); setTimeout(() => y(o + '+250'), 250); }); new ResizeObserver(() => y('düzen')).observe(document.getElementById('evOrta')); return '';
        """)
        for (yon, ad) in [(UIInterfaceOrientationMask.landscapeRight, "6-yatay"), (.portrait, "7-dikey")] {
            sayfa.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: yon))
            let dondu = try await bekle(20, yon == .portrait ? "innerHeight > innerWidth" : "innerWidth > innerHeight")
            try await Task.sleep(nanoseconds: 3_000_000_000)
            resim(ad)
            try await bildir(ad, "const d = window.donme; window.donme = []; return d;")
            XCTAssertTrue(dondu, "\(ad): sayfa dönmedi")
        }
        try await js("document.getElementById('bDukkan').click(); return '';")
        try await Task.sleep(nanoseconds: 4_000_000_000)
        resim("8-dukkan")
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
        if !cevap { throw XCTSkip("Google'ın izin sunucusu 40 saniyede cevap vermedi, bakılamadı") }
        let uygun = try await js("const b = (await import('/reklam.js')).bak(); return b.izin.canRequestAds || !b.odullu && !b.gecis ? 'evet' : 'hayir';")
        XCTAssertEqual(uygun, "evet", "Onaydan önce reklam yüklenmiş")
    }

    // MARK: - Kayıt: üçü ayrı ayrı koşar, aralarında uygulama kapanır; üçüncüden önce uygulama silinip yeniden kurulur

    private static let iz = 512

    func testKayit1Yaz() async throws {
        let n = try await elmas()
        try await js("(await import('/forma-kayit.js')).F.elmasEkle(\(Self.iz - n)); return '';")
        let indi = try await js("return String(await (await import('/depo.js')).bosalt());")
        try await bildir("yazılan kayıt", "return (await import('/depo.js')).depoDurum();")
        XCTAssertEqual(indi, "true", "Kayıt kalıcı depoya inmedi")
    }

    /// Yeniden açılınca durur. Sayfanın kendi deposu silinse de (iOS yer açarken silebilir) telefonun deposundan gelir
    func testKayit2Durur() async throws {
        let n = try await elmas()
        try await bildir("yeniden açılınca", "return (await import('/depo.js')).depoDurum();")
        XCTAssertEqual(n, Self.iz)
        try await js("setTimeout(() => { localStorage.clear(); location.reload(); }, 50); return '';")
        try await Task.sleep(nanoseconds: 3_000_000_000)
        try await hazirBekle()
        let m = try await elmas()
        try await bildir("sayfa deposu silinince", "return (await import('/depo.js')).depoDurum();")
        XCTAssertEqual(m, Self.iz)
    }

    func testKayit3SilipKurunca() async throws {
        let n = try await elmas()
        try await bildir("silip kurunca", "return (await import('/depo.js')).depoDurum();")
        yaz("silip kurunca elmas: \(n)")
        XCTAssertEqual(n, Self.iz, "Kayıt Anahtar Zinciri'nden dönmedi")
    }

    // MARK: - Reklam, uçtan uca (Google'ın deneme kimliği). Ayrı işte koşar

    private func pencereler() -> [UIWindow] {
        return UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap { $0.windows }.filter { !$0.isHidden }
    }

    private func hepsi(_ g: UIView) -> [UIView] { return [g] + g.subviews.flatMap { hepsi($0) } }

    /// Oyunun sayfası dışında ekranda duran sayfalar: Google'ın izin formu ya da reklam
    private func baskaSayfalar() -> [WKWebView] {
        return pencereler().flatMap { hepsi($0) }.compactMap { $0 as? WKWebView }.filter { $0 !== sayfa && $0.bounds.width > 100 && $0.window != nil && !$0.isHidden && $0.alpha > 0 }
    }

    /// Adı verilen kalıba uyan düğmeye basar, basılanın adını döndürür. Önce telefonun kendi düğmeleri, sonra sayfaların içi
    private func bas(_ kalip: String) async -> String? {
        for g in pencereler().flatMap({ hepsi($0) }) where !g.isHidden && g.window != nil && !hepsi(sayfa).contains(g) {
            let ad = [g.accessibilityLabel, g.accessibilityIdentifier, (g as? UIButton)?.currentTitle].compactMap { $0 }.joined(separator: " ")
            if ad.range(of: kalip, options: [.regularExpression, .caseInsensitive]) == nil { continue }
            if let d = g as? UIControl { d.sendActions(for: .touchUpInside); return "telefon düğmesi: \(ad)" }
            if g.accessibilityActivate() { return "telefon parçası: \(ad)" }
        }
        for w in baskaSayfalar() {
            let c = try? await w.callAsyncJavaScript("""
            const r = new RegExp(k, 'i'), L = [...document.querySelectorAll('button, a, [role=button], [aria-label], [id*=close], [class*=close]')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 4 && b.height > 4 && getComputedStyle(e).visibility != 'hidden'; });
            const e = L.find(e => r.test([e.getAttribute('aria-label'), e.id, (e.textContent || '').trim().slice(0, 40)].filter(Boolean).join(' '))); if (!e) return ''; e.click(); return (e.getAttribute('aria-label') || e.textContent.trim() || e.id).slice(0, 60);
            """, arguments: ["k": kalip], in: nil, contentWorld: .page) as? String
            if let c, !c.isEmpty { return "sayfa düğmesi: \(c)" }
        }
        return nil
    }

    /// Reklam ve izin pencereleri bizim değil: içinde ne olduğunu yazar
    private func dokum(_ ad: String) async {
        for p in pencereler() {
            var c = p.rootViewController, yol: [String] = []
            while let v = c { yol.append(String(describing: type(of: v))); c = v.presentedViewController }
            yaz("\(ad) pencere: \(type(of: p)) \(yol.joined(separator: " > "))")
            for g in hepsi(p) where !hepsi(sayfa).contains(g) && (g is UIControl || g.accessibilityLabel != nil || g.accessibilityIdentifier != nil) {
                yaz("\(ad) parça: \(type(of: g)) \(g.frame) \(g.accessibilityLabel ?? "") \(g.accessibilityIdentifier ?? "")")
            }
        }
        for w in baskaSayfalar() {
            let m = try? await w.evaluateJavaScript("location.href.slice(0, 80) + ' | ' + [...document.querySelectorAll('button, a, [role=button], [aria-label], iframe, video, [id*=close]')].slice(0, 25).map(e => e.tagName + '#' + e.id + ' ' + (e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 30))).join(' ; ')") as? String
            yaz("\(ad) sayfa: \(w.frame) \(m ?? "okunamadı")")
        }
    }

    private func reklamAcik() -> Bool {
        return pencereler().contains { ($0.rootViewController?.presentedViewController) != nil }
    }

    /// Elmas sayfasından reklamı açar; görünene kadar bekler
    private func reklamiAc() async throws -> Bool {
        guard try await bekle(90, "(await import('/reklam.js')).bak().odullu && !document.getElementById('satReklam').hidden && !document.getElementById('satReklam').disabled") else { return false }
        try await js("document.getElementById('satReklam').click(); return '';")
        for _ in 0..<30 {
            if reklamAcik() { return true }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        return false
    }

    /// İzleme izni iş akışında önceden verilir (sistem penceresine uygulamanın içinden basılamaz)
    func testReklamUctanUca() async throws {
        try await js("const r = await import('/reklam.js'); if (!r.bak().d.mac) r.macSonu(false, () => {}); return '';")
        // 1. izinler: ilk maçtan sonra, ana sayfa sakinken kendiliğinden sorulur
        var tamam = false
        for i in 0..<60 where !tamam {
            try await Task.sleep(nanoseconds: 1_500_000_000)
            if reklamAcik() {
                try await Task.sleep(nanoseconds: 1_500_000_000)
                resim("30-izin-\(i)")
                await dokum("izin")
                yaz("izin ekranı, basılan: \(await bas("^(continue|consent|devam( et)?|izin ver|onaylıyorum|kabul et|accept( all)?)\\b") ?? "yok")")
            }
            tamam = try await js("const b = (await import('/reklam.js')).bak(); return b.izin?.canRequestAds && !b.acik ? 'evet' : 'hayir';") == "evet"
        }
        try await bildir("izinden sonra", "return (await import('/reklam.js')).bak();")
        XCTAssertTrue(tamam, "İzin adımı bitmedi")

        // 2. sonuna kadar izle: 1 elmas
        try await js("(await import('/satis.js')).satisAc(); return '';")
        let once = try await elmas()
        let acildi = try await reklamiAc()
        try await Task.sleep(nanoseconds: 4_000_000_000)
        resim("31-reklam-acik")
        await dokum("reklam-basi")
        XCTAssertTrue(acildi, "Ödüllü deneme reklamı açılmadı")
        let acikken = try await elmas()
        XCTAssertEqual(acikken, once, "Reklam bitmeden elmas verildi")
        try await Task.sleep(nanoseconds: 40_000_000_000)
        resim("32-reklam-sonu")
        await dokum("reklam-sonu")
        for _ in 0..<20 where reklamAcik() {
            yaz("reklam sonu, basılan: \(await bas("close|kapat|dismiss|^x$") ?? "yok")")
            try await Task.sleep(nanoseconds: 3_000_000_000)
        }
        resim("33-reklamdan-sonra")
        let kapandi = !reklamAcik()
        let sonra = try await elmas()
        yaz("sonuna kadar izlenen reklam: elmas \(once) -> \(sonra)")
        try await bildir("reklamdan sonra yazan", "return document.getElementById('satNot').textContent;")
        XCTAssertTrue(kapandi, "Reklam kapanmadı")
        XCTAssertEqual(sonra, once + 1)

        // 3. yarıda kapat: elmas yok
        let ikinci = try await reklamiAc()
        XCTAssertTrue(ikinci, "İkinci reklam açılmadı")
        try await Task.sleep(nanoseconds: 2_500_000_000)
        for _ in 0..<8 where reklamAcik() {
            yaz("yarıda, basılan: \(await bas("close|kapat|dismiss|^x$") ?? "yok")")
            try await Task.sleep(nanoseconds: 1_000_000_000)
            await dokum("yarida")
        }
        resim("34-yarida")
        try await Task.sleep(nanoseconds: 2_000_000_000)
        let yarida = try await elmas()
        try await bildir("yarıda kapatınca yazan", "return document.getElementById('satNot').textContent;")
        yaz("yarıda kapatılan reklam: elmas \(sonra) -> \(yarida)")
        XCTAssertFalse(reklamAcik(), "İkinci reklam kapanmadı")
        XCTAssertEqual(yarida, sonra)
    }
}
