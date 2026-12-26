import Observation
import Foundation

@MainActor
@Observable
final class InviteModel {
    enum Phase {
        case loading
        case failed(String)
        case ready(LiveInvite)
    }

    private(set) var phase = Phase.loading
    private(set) var reply: Reply?
    private(set) var poster: URL?
    /// The invite link this clip was opened with.
    private(set) var link = URL(string: "https://yall.jpc.io")!
    /// The invite link a guest can pass on.
    var friendLink: URL? { api?.plainLink }
    private var api: InviteAPI?

    func open(_ link: URL) async {
        self.link = link
        api = InviteAPI(link: link, token: GuestToken.current())
        await load()
    }

    func load() async {
        guard let api else {
            phase = .failed("Open this from an invite link.")
            return
        }
        do {
            let live = try await api.load()
            reply = live.reply
            if GuestToken.name.isEmpty { GuestToken.name = live.reply?.name ?? "" }
            poster = api.poster(version: live.invite.version)
            phase = .ready(live)
        } catch {
            phase = .failed(error.localizedDescription)
        }
    }

    /// Returns a message for the guest when the reply didn't go through.
    func send(_ draft: Reply) async -> String? {
        guard let api else { return nil }
        do {
            try await api.submit(draft)
            reply = draft
            GuestToken.name = draft.name
            return nil
        } catch {
            return error.localizedDescription
        }
    }
}
