import SwiftUI

/// The invite: the same poster iMessage shows, the details, and the reply bar.
struct InviteCard: View {
    let live: LiveInvite
    let model: InviteModel
    @State private var draft: Reply?
    @State private var isSavingDate = false

    private var invite: Invite { live.invite }
    private var colors: InviteColors { InviteColors(live.palette) }
    private var open: Bool { live.phase.open }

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
            if open {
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
            Text(live.phase.label).font(open ? .headline : .title3.bold())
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
            if invite.showGuestList { EveryoneList(invite: invite) }
            if live.phase.state == "over", let note = invite.afterNote, !note.isEmpty || invite.afterURL != nil {
                VStack(alignment: .leading, spacing: 10) {
                    Text("After the party").font(.title3.bold())
                    if !note.isEmpty { Text(note) }
                    if let url = invite.afterURL {
                        Link("Open \(url.host ?? url.absoluteString)", destination: url)
                            .buttonStyle(FilledButton(fill: colors.accent, text: colors.onAccent))
                    }
                }
            }
            if open {
                Button("Add to calendar", systemImage: "calendar.badge.plus") { isSavingDate = true }
                    .buttonStyle(FilledButton(fill: colors.accent, text: colors.onAccent))
                if let link = model.friendLink {
                    ShareLink(item: link) { Label("Invite a friend", systemImage: "person.badge.plus") }
                        .buttonStyle(FilledButton(fill: colors.ink, text: colors.background))
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
    }
}

/// Every name, one tap away: who's going, who might, and who has yet to say.
private struct EveryoneList: View {
    let invite: Invite

    var body: some View {
        let maybes = invite.maybes ?? []
        let invited = invite.invited ?? []
        if !invite.guests.isEmpty || !maybes.isEmpty || !invited.isEmpty {
            DisclosureGroup("See everyone") {
                VStack(alignment: .leading, spacing: 8) {
                    names("Going", invite.guests, unnamed: invite.goingCount - invite.guests.count)
                    names("Maybe", maybes)
                    names("Invited", invited)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.top, 8)
            }
            .fontWeight(.semibold)
        }
    }

    @ViewBuilder
    private func names(_ title: String, _ names: [String], unnamed: Int = 0) -> some View {
        if !names.isEmpty {
            Text(title).font(.headline)
            ForEach(Array(names.enumerated()), id: \.offset) { Text($0.element).fontWeight(.regular) }
            if unnamed > 0 { Text("and \(unnamed) more").fontWeight(.regular) }
        }
    }
}

extension Reply: Identifiable {
    var id: ReplyStatus { status }
}
