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
    var partySize = 1
    var note = ""
}

struct Invite: Decodable {
    let slug: String
    let title: String
    let hostName: String
    let description: String
    let locationName: String
    let address: String
    let startsAt: Date
    let endsAt: Date
    let timeZone: String
    let canceled: Bool
    let version: Int
    let showGuestList: Bool
    let goingCount: Int

    var place: String { [locationName, address].filter { !$0.isEmpty }.joined(separator: ", ") }
    var takesReplies: Bool { !canceled && endsAt > .now }

    /// "Saturday, January 16, 7:00 PM EST", on the event's own clock.
    var when: String {
        var style = Date.FormatStyle.dateTime.weekday(.wide).month(.wide).day().hour().minute().timeZone()
        style.timeZone = TimeZone(identifier: timeZone) ?? .current
        return startsAt.formatted(style)
    }
}

struct Palette: Decodable {
    let bg: String
    let ink: String
    let accent: String
    let onAccent: String
}

/// What `GET /api/invites/:slug` answers.
struct LiveInvite: Decodable {
    let invite: Invite
    let reply: Reply?
    let palette: Palette
}
