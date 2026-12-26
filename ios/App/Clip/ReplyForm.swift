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
                        .onChange(of: draft.partySize) { _, size in
                            draft.guests = Array(draft.guests.prefix(max(0, size - 1)))
                        }
                    if draft.partySize > 1 {
                        Section("Who’s coming with you? (optional)") {
                            ForEach(0..<(draft.partySize - 1), id: \.self) { index in
                                TextField("Guest \(index + 2)’s name", text: companion(index))
                                    .textContentType(.name)
                            }
                        }
                    }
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

    /// The name field for companion `index`; blanks are dropped when sending.
    private func companion(_ index: Int) -> Binding<String> {
        Binding(
            get: { index < draft.guests.count ? draft.guests[index] : "" },
            set: { value in
                while draft.guests.count <= index { draft.guests.append("") }
                draft.guests[index] = value
            }
        )
    }

    private func submit() {
        isSending = true
        // The server's limits; trimming here beats refusing the reply.
        let coming = draft.status == .no ? [] : draft.guests
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
            .prefix(max(0, draft.partySize - 1))
            .map { String($0.prefix(60)) }
        let reply = Reply(name: String(name.prefix(60)), status: draft.status,
                          partySize: draft.status == .no ? 1 : draft.partySize, note: String(draft.note.prefix(280)),
                          guests: Array(coming))
        Task {
            problem = await send(reply)
            isSending = false
            if problem == nil { dismiss() }
        }
    }
}
