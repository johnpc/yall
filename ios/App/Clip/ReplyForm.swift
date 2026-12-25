import SwiftUI

struct ReplyForm: View {
    @State var draft: Reply
    let send: (Reply) async -> String?
    @State private var problem: String?
    @State private var isSending = false
    @Environment(\.dismiss) private var dismiss

    private var name: String { draft.name.trimmingCharacters(in: .whitespaces) }

    var body: some View {
        NavigationStack {
            Form {
                TextField("Your name", text: $draft.name).textContentType(.name)
                if draft.status != .no {
                    Stepper("Party of \(draft.partySize)", value: $draft.partySize, in: 1...20)
                }
                TextField("Note to the host (optional)", text: $draft.note, axis: .vertical).lineLimit(2...4)
                if let problem { Text(problem).foregroundStyle(.red) }
            }
            .navigationTitle(draft.status.label)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Not yet") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Send reply", action: submit).disabled(name.isEmpty || isSending)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func submit() {
        isSending = true
        // The server's limits; trimming here beats refusing the reply.
        let reply = Reply(name: String(name.prefix(60)), status: draft.status,
                          partySize: draft.status == .no ? 1 : draft.partySize, note: String(draft.note.prefix(280)))
        Task {
            problem = await send(reply)
            isSending = false
            if problem == nil { dismiss() }
        }
    }
}
