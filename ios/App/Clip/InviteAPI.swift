import Foundation

enum InviteError: LocalizedError {
    case notFound, closed, offline

    var errorDescription: String? {
        switch self {
        case .notFound: "This invite no longer exists."
        case .closed: "This event isn’t taking replies any more."
        case .offline: "That didn’t go through. Check your connection and try again."
        }
    }
}

/// The same endpoints the invite page uses.
struct InviteAPI {
    let link: URL
    let slug: String
    let token: String

    /// Nil unless the link looks like https://yall.jpc.io/e/<slug>.
    init?(link: URL, token: String) {
        let path = link.pathComponents
        guard path.count >= 3, path[1] == "e" else { return nil }
        self.link = link
        self.slug = path[2]
        self.token = token
    }

    /// The invite without the host's personal key, for passing on: a friend must not reply as this guest.
    var plainLink: URL? {
        URL(string: "/e/\(slug)", relativeTo: link)?.absoluteURL
    }

    func poster(version: Int) -> URL? {
        URL(string: "/og/\(slug)/\(version).png", relativeTo: link)
    }

    func load() async throws -> LiveInvite {
        let decoder = JSONDecoder()
        // Times arrive with milliseconds, which the built-in `.iso8601` strategy refuses.
        decoder.dateDecodingStrategy = .custom { decoder in
            try Date(decoder.singleValueContainer().decode(String.self), strategy: .iso8601.year().month().day().time(includingFractionalSeconds: true))
        }
        return try decoder.decode(LiveInvite.self, from: try await send(request("/api/invites/\(slug)")))
    }

    func submit(_ reply: Reply) async throws {
        var call = request("/api/invites/\(slug)/rsvp")
        call.httpMethod = "POST"
        call.setValue("application/json", forHTTPHeaderField: "content-type")
        call.httpBody = try JSONEncoder().encode(reply)
        _ = try await send(call)
    }

    /// The key in a host's personal link (`?g=`), which names the guest and ties their reply to the list.
    private var guestKey: String? {
        URLComponents(url: link, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == "g" }?.value
    }

    private func request(_ path: String) -> URLRequest {
        var request = URLRequest(url: URL(string: path, relativeTo: link) ?? link)
        request.setValue(token, forHTTPHeaderField: "x-guest-token")
        if let guestKey { request.setValue(guestKey, forHTTPHeaderField: "x-guest-key") }
        return request
    }

    private func send(_ request: URLRequest) async throws -> Data {
        guard let (data, response) = try? await URLSession.shared.data(for: request) else { throw InviteError.offline }
        switch (response as? HTTPURLResponse)?.statusCode {
        case 200: return data
        case 404: throw InviteError.notFound
        case 409: throw InviteError.closed
        default: throw InviteError.offline
        }
    }
}
