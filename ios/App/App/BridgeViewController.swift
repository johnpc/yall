import Capacitor

/// The web view that runs the app, plus the plugins that live in this project.
final class BridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppleSignInPlugin())
        bridge?.registerPluginInstance(ContactPickerPlugin())
    }
}
