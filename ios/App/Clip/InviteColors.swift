import SwiftUI

struct InviteColors {
    let background: Color
    let ink: Color
    let accent: Color
    let onAccent: Color

    init(_ palette: Palette) {
        background = Color(hex: palette.bg)
        ink = Color(hex: palette.ink)
        accent = Color(hex: palette.accent)
        onAccent = Color(hex: palette.onAccent)
    }
}

extension Color {
    /// "#c8371f"
    init(hex: String) {
        let value = UInt32(hex.dropFirst(), radix: 16) ?? 0
        let channel = { (shift: UInt32) in Double((value >> shift) & 0xff) / 255 }
        self.init(red: channel(16), green: channel(8), blue: channel(0))
    }
}
