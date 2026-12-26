import SwiftUI

/// The invite: the same poster iMessage shows, the details, and the reply bar.
struct InviteCard: View {
    let live: LiveInvite
    let model: InviteModel
    @State private var draft: Reply?
    @State private var isSavingDate = false

    private var invite: Invite { live.invite }
    private var colors: InviteColors { InviteColors(live.palette) }

    var body: some View {
        ScrollView {
            AsyncImage(url: model.poster) { $0.resizable().scaledToFit() } placeholder: {
                colors.background.aspectRatio(1200 / 630, contentMode: .fit)
            }
            .accessibilityLabel(invite.title)
            details
        }
        .background(colors.background)
        .foregroundStyle(colors.ink)
        .safeAreaInset(edge: .bottom) {
            if invite.takesReplies {
                ReplyBar(reply: model.reply, colors: colors) { status in
                    draft = model.reply ?? Reply(name: GuestToken.name)
                    draft?.status = status
                }
            }
        }
        .sheet(item: $draft) { ReplyForm(draft: $0, send: model.send) }
        .sheet(isPresented: $isSavingDate) { CalendarEditor(invite: invite, link: model.link) }
        .sensoryFeedback(.success, trigger: model.reply)
    }

    private var details: some View {
        VStack(alignment: .leading, spacing: 20) {
            if !invite.takesReplies {
                Text(invite.canceled ? "This event is canceled" : "This event has ended").font(.title3.bold())
            }
            Label(invite.when, systemImage: "calendar").font(.title3.weight(.semibold))
            if !invite.place.isEmpty {
                Label(invite.place, systemImage: "mappin.and.ellipse").font(.title3)
            }
            if let call = invite.callURL {
                Label { Link("Join at \(call.host ?? call.absoluteString)", destination: call) } icon: { Image(systemName: "video") }
                    .font(.title3)
            }
            if !invite.description.isEmpty { Text(invite.linkedDescription) }
            if invite.showGuestList, invite.goingCount > 0 {
                Label("\(invite.goingCount) going", systemImage: "person.2")
            }
            if invite.takesReplies {
                Button("Add to calendar", systemImage: "calendar.badge.plus") { isSavingDate = true }
                    .buttonStyle(FilledButton(fill: colors.accent, text: colors.onAccent))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
    }
}

extension Reply: Identifiable {
    var id: ReplyStatus { status }
}
