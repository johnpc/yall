import SwiftUI

/// Opens an invite link as a native card: see the event, reply, save the date.
@main
struct ClipApp: App {
    @State private var model = InviteModel()

    var body: some Scene {
        WindowGroup {
            InviteScreen(model: model)
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    guard let url = activity.webpageURL else { return }
                    Task { await model.open(url) }
                }
                .task { await openDebugLink() }
        }
    }

    /// Xcode passes the test link in the environment instead of a browsing activity.
    private func openDebugLink() async {
        #if DEBUG
        guard let link = ProcessInfo.processInfo.environment["_XCAppClipURL"], let url = URL(string: link) else { return }
        await model.open(url)
        #endif
    }
}
