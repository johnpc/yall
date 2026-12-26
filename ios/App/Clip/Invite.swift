import Foundation

enum ReplyStatus: String, Codable, CaseIterable, Identifiable {
    case going, maybe, no

    var id: String { rawValue }

    var label: String {
        switch self {
        case .going: "Going"
        case .maybe: "Maybe"
        case .no: "Can’t go"
        }
    }

    var summary: String {
        switch self {
        case .going: "You’re going. See you there!"
        case .maybe: "You’re a maybe. Change it any time."
        case .no: "You can’t go. Change it any time."
        }
    }
}

struct Reply: Codable, Equatable {
    var name = ""
    var status = ReplyStatus.going
    /// Everyone this reply speaks for, the guest included.
    var partySize = 1
    var note = ""
    /// Names of the others, when given: at most `partySize - 1`.
    var guests: [String] = []

    enum CodingKeys: CodingKey { case name, status, partySize, note, guests }

    init(name: String = "") { self.name = name }

    init(name: String, status: ReplyStatus, partySize: Int, note: String, guests: [String]) {
        self.name = name; self.status = status; self.partySize = partySize; self.note = note; self.guests = guests
    }

    /// Replies saved before guests could name who they bring have no `guests`.
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        name = try c.decode(String.self, forKey: .name)
        status = try c.decode(ReplyStatus.self, forKey: .status)
        partySize = try c.decode(Int.self, forKey: .partySize)
        note = try c.decode(String.self, forKey: .note)
        guests = try c.decodeIfPresent([String].self, forKey: .guests) ?? []
    }
}

struct Invite: Decodable {
    let slug: String
    let title: String
    let hostName: String
    let description: String
    let locationName: String
    let address: String
    let callLink: String
    let startsAt: Date
    let endsAt: Date
    let timeZone: String
    let canceled: Bool
    let version: Int
    let showGuestList: Bool
    let goingCount: Int
    /// Names of who's going and who might; empty when the host keeps the list private.
    let guests: [String]
    /// Servers from before the full list send none.
    let maybes: [String]?
    /// On the host's guest list and still to answer.
    let invited: [String]?
    /// What the host left for after the party; servers from before the feature send neither.
    let afterNote: String?
    let afterLink: String?

    var place: String { [locationName, address].filter { !$0.isEmpty }.joined(separator: ", ") }

    /// "Saturday, January 16, 7:00 PM EST", on the event's own clock.
    var when: String {
        var style = Date.FormatStyle.dateTime.weekday(.wide).month(.wide).day().hour().minute().timeZone()
        style.timeZone = TimeZone(identifier: timeZone) ?? .current
        return startsAt.formatted(style)
    }

    /// The video call to join, when the host gave one.
    var callURL: URL? { callLink.isEmpty ? nil : URL(string: callLink) }

    /// The host's link for after the party, when it is a web address.
    var afterURL: URL? {
        guard let afterLink, let url = URL(string: afterLink), ["http", "https"].contains(url.scheme ?? "") else { return nil }
        return url
    }

    /// The details with their web addresses tappable.
    var linkedDescription: AttributedString {
        var text = AttributedString(description)
        guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else { return text }
        let whole = NSRange(description.startIndex..., in: description)
        for match in detector.matches(in: description, range: whole) {
            guard let url = match.url, url.scheme?.hasPrefix("http") == true,
                  let range = Range(match.range, in: description),
                  let attributed = Range(range, in: text) else { continue }
            text[attributed].link = url
            text[attributed].underlineStyle = .single
        }
        return text
    }
}

struct Palette: Decodable {
    let bg: String
    let ink: String
    let accent: String
    let onAccent: String
}

/// Where the event is in its life, as the server decided it (`shared/phase.ts`): the Clip only shows it.
struct InvitePhase: Decodable {
    /// upcoming, happening, over or canceled.
    let state: String
    /// Whether replies are still taken.
    let open: Bool
    /// The line above the details: how soon it is, or why it's closed.
    let label: String
}

/// What `GET /api/invites/:slug` answers.
struct LiveInvite: Decodable {
    let invite: Invite
    let reply: Reply?
    let palette: Palette
    let phase: InvitePhase
}
