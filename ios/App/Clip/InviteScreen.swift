import SwiftUI

struct InviteScreen: View {
    let model: InviteModel

    var body: some View {
        switch model.phase {
        case .loading:
            ProgressView("Opening your invite")
        case .failed(let message):
            ContentUnavailableView {
                Label("Couldn’t open this invite", systemImage: "envelope.open")
            } description: {
                Text(message)
            } actions: {
                Button("Try again") { Task { await model.load() } }
            }
        case .ready(let live):
            InviteCard(live: live, model: model)
        }
    }
}
