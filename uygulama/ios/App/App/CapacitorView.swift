import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        ShootlaViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Uygulamanın kendi eklentisi burada tanıtılır (npm paketinde olmadığı için cap sync onu bulamaz)
class ShootlaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShootlaYedekPlugin())
    }
}
