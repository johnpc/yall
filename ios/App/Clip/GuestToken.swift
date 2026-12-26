import Foundation

/// This device's secret. It finds and edits this guest's replies, and nothing else.
enum GuestToken {
    private static let key = "guestToken"

    static func current(in defaults: UserDefaults = .standard) -> String {
        if let saved = defaults.string(forKey: key) { return saved }
        var generator = SystemRandomNumberGenerator()
        let token = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: .min ... .max, using: &generator)) }.joined()
        defaults.set(token, forKey: key)
        return token
    }

    /// What this guest last replied as, on any invite, so they type it once.
    static var name: String {
        get { UserDefaults.standard.string(forKey: "guestName") ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: "guestName") }
    }
}
