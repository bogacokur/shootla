import Capacitor
import Foundation
import Security

/// Kaydın yedeği: uygulama silinse de kalır. İki yere yazar.
///   zincir  Anahtar Zinciri. Yalnız bu telefonda durur, uygulama silinince genellikle kalır.
///   bulut   iCloud anahtar-değer deposu (en çok 1 MB, 1024 anahtar). Oyuncunun yeni telefonuna da gider.
///           Her telefon kendi yuvasına yazar; böylece iki telefon birbirinin yedeğini ezmez.
/// Hangi kopyanın sağlam olduğuna depo.js karar verir (özet denetimi orada). Burada tek kural var: eski sürüm yeninin üstüne yazılmaz.
///
///   yaz({anahtar, deger, surum, bulut}) -> {zincir: bool, bulut: bool, surum}
///   oku({anahtar, bekle}) -> {cihaz, zincirOkundu, zincir?: {surum, deger}, bulut: [{cihaz, surum, deger, zaman}]}   bekle: bulut boşsa en çok bu kadar ms beklenir
///   zincirOkundu false: Anahtar Zinciri o an okunamadı (boş olduğu bilinmiyor)
@objc(ShootlaYedekPlugin)
public class ShootlaYedekPlugin: CAPInstancePlugin, CAPBridgedPlugin {
    public let identifier = "ShootlaYedekPlugin"
    public let jsName = "ShootlaYedek"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "yaz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "oku", returnType: CAPPluginReturnPromise)
    ]

    /// iCloud'un toplam sınırı 1 MB: en çok 5 telefon, her biri en çok 150 KB
    private static let enCokYuva = 5
    private static let enCokBoy = 150_000
    private let sira = DispatchQueue(label: "shootla.yedek")
    private let zincir = Zincir(servis: "shootla.yedek")
    private let bulut = NSUbiquitousKeyValueStore.default

    @objc func yaz(_ call: CAPPluginCall) {
        guard let anahtar = call.getString("anahtar"), let deger = call.getString("deger"), let surum = call.getInt("surum") else {
            call.reject("anahtar, deger ve surum gerekli")
            return
        }
        let buluta = call.getBool("bulut") ?? true
        sira.async { [self] in
            let eski = zincirdeki(anahtar)
            var zincirOldu = false
            if (eski?.surum ?? -1) <= surum {
                zincirOldu = zincir.yaz(anahtar, Data("\(surum)\n\(deger)".utf8))
            }
            let bulutOldu = buluta && bulutaYaz(anahtar, deger, surum)
            call.resolve(["zincir": zincirOldu, "bulut": bulutOldu, "surum": max(surum, eski?.surum ?? 0)])
        }
    }

    @objc func oku(_ call: CAPPluginCall) {
        guard let anahtar = call.getString("anahtar") else {
            call.reject("anahtar gerekli")
            return
        }
        let bekle = Double(min(max(call.getInt("bekle") ?? 0, 0), 5000)) / 1000
        sira.async { [self] in
            bulut.synchronize()
            buluttanOku(call, anahtar, son: Date().addingTimeInterval(bekle))
        }
    }

    /// Yeni kurulumda iCloud birkaç saniye geç gelebilir: gelene ya da süre dolana kadar beşte bir saniyede bir bakılır
    private func buluttanOku(_ call: CAPPluginCall, _ anahtar: String, son: Date) {
        let yuvalar = buluttakiler(anahtar)
        if yuvalar.isEmpty && Date() < son {
            sira.asyncAfter(deadline: .now() + 0.2) { [self] in buluttanOku(call, anahtar, son: son) }
            return
        }
        var cevap: [String: Any] = ["cihaz": cihaz(), "bulut": yuvalar, "zincirOkundu": zincir.okunur(anahtar)]
        if let z = zincirdeki(anahtar) {
            cevap["zincir"] = ["surum": z.surum, "deger": z.deger] as [String: Any]
        }
        call.resolve(cevap)
    }

    // MARK: - Anahtar Zinciri

    private func zincirdeki(_ anahtar: String) -> (surum: Int, deger: String)? {
        guard let veri = zincir.oku(anahtar), let yazi = String(data: veri, encoding: .utf8), let ayrac = yazi.firstIndex(of: "\n"),
              let surum = Int(yazi[..<ayrac]) else { return nil }
        return (surum, String(yazi[yazi.index(after: ayrac)...]))
    }

    /// Bu telefonun kimliği: rastgeledir, kimseye gönderilmez, yalnız iCloud'daki yuvayı ayırır.
    /// Zincirde yoksa YENİ kimlik üretilir. UserDefaults'taki eskisi kullanılmaz: iPhone yedeğiyle öteki telefona taşınır ve iki telefon aynı yuvaya yazardı.
    /// UserDefaults yalnız zincir okunamadığında ya da yazılamadığında devreye girer
    private func cihaz() -> String {
        let ad = "cihaz", yerel = UserDefaults.standard, yedekAd = "shootla.cihaz"
        if let veri = zincir.oku(ad), let kimlik = String(data: veri, encoding: .utf8), !kimlik.isEmpty { return kimlik }
        if zincir.okunur(ad) {
            let yeni = UUID().uuidString
            if zincir.yaz(ad, Data(yeni.utf8)) {
                yerel.set(yeni, forKey: yedekAd)
                return yeni
            }
        }
        let kimlik = yerel.string(forKey: yedekAd) ?? UUID().uuidString
        yerel.set(kimlik, forKey: yedekAd)
        return kimlik
    }

    // MARK: - iCloud

    private func onEk(_ anahtar: String) -> String { return "yedek.\(anahtar)." }

    private func bulutaYaz(_ anahtar: String, _ deger: String, _ surum: Int) -> Bool {
        guard deger.utf8.count <= Self.enCokBoy else { return false }
        let ad = onEk(anahtar) + cihaz()
        if let eski = bulut.dictionary(forKey: ad)?["s"] as? Int, eski > surum { return false }
        bulut.set(["s": surum, "d": deger, "z": Date().timeIntervalSince1970] as [String: Any], forKey: ad)
        // çok telefon değiştirmiş oyuncuda en eski yuvalar silinir
        let digerleri = yuvaAdlari(anahtar).filter { $0 != ad }.sorted { zaman($0) > zaman($1) }
        for fazla in digerleri.dropFirst(Self.enCokYuva - 1) { bulut.removeObject(forKey: fazla) }
        return bulut.synchronize()
    }

    private func yuvaAdlari(_ anahtar: String) -> [String] {
        return bulut.dictionaryRepresentation.keys.filter { $0.hasPrefix(onEk(anahtar)) }
    }

    private func zaman(_ ad: String) -> Double {
        return bulut.dictionary(forKey: ad)?["z"] as? Double ?? 0
    }

    private func buluttakiler(_ anahtar: String) -> [[String: Any]] {
        return yuvaAdlari(anahtar).compactMap { ad -> [String: Any]? in
            guard let yuva = bulut.dictionary(forKey: ad), let surum = yuva["s"] as? Int, let deger = yuva["d"] as? String else { return nil }
            return ["cihaz": String(ad.dropFirst(onEk(anahtar).count)), "surum": surum, "deger": deger, "zaman": yuva["z"] as? Double ?? 0]
        }
    }
}

/// Anahtar Zinciri'nin küçük sarmalayıcısı. Kayıt telefon ilk kez açıldıktan sonra okunabilir ve başka telefona taşınmaz
private struct Zincir {
    let servis: String

    private func sorgu(_ ad: String) -> [String: Any] {
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: servis,
            kSecAttrAccount as String: ad
        ]
    }

    func oku(_ ad: String) -> Data? {
        var istek = sorgu(ad)
        istek[kSecReturnData as String] = true
        istek[kSecMatchLimit as String] = kSecMatchLimitOne
        var sonuc: CFTypeRef?
        guard SecItemCopyMatching(istek as CFDictionary, &sonuc) == errSecSuccess else { return nil }
        return sonuc as? Data
    }

    /// Zincir şu an cevap veriyor mu: "kayıt yok" da geçerli bir cevaptır
    func okunur(_ ad: String) -> Bool {
        let durum = SecItemCopyMatching(sorgu(ad) as CFDictionary, nil)
        return durum == errSecSuccess || durum == errSecItemNotFound
    }

    func yaz(_ ad: String, _ veri: Data) -> Bool {
        let yeni: [String: Any] = [
            kSecValueData as String: veri,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        let durum = SecItemUpdate(sorgu(ad) as CFDictionary, yeni as CFDictionary)
        if durum == errSecSuccess { return true }
        guard durum == errSecItemNotFound else { return false }
        return SecItemAdd(sorgu(ad).merging(yeni) { _, son in son } as CFDictionary, nil) == errSecSuccess
    }
}
