import SwiftUI

struct ReplyBar: View {
    let reply: Reply?
    let colors: InviteColors
    let choose: (ReplyStatus) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(reply?.status.summary ?? "Can you make it?").font(.headline)
            HStack(spacing: 8) {
                ForEach(ReplyStatus.allCases) { status in
                    let isChosen = reply?.status == status
                    Button(status.label) { choose(status) }
                        .buttonStyle(FilledButton(
                            fill: isChosen ? colors.accent : colors.background,
                            text: isChosen ? colors.onAccent : colors.ink
                        ))
                        .accessibilityAddTraits(isChosen ? .isSelected : [])
                }
            }
        }
        .padding(16)
        .background(colors.ink)
        .foregroundStyle(colors.background)
    }
}

struct FilledButton: ButtonStyle {
    let fill: Color
    let text: Color

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.semibold))
            .frame(maxWidth: .infinity, minHeight: 50)
            .background(fill, in: .rect(cornerRadius: 14))
            .foregroundStyle(text)
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}
