import EventKitUI
import SwiftUI

/// Apple's own "New Event" sheet, filled in with both reminders. It needs no calendar permission.
struct CalendarEditor: UIViewControllerRepresentable {
    let invite: Invite
    /// The invite's own address, so the calendar entry leads back to it.
    let link: URL
    @Environment(\.dismiss) private var dismiss

    func makeUIViewController(context: Context) -> EKEventEditViewController {
        let store = EKEventStore()
        let event = EKEvent(eventStore: store)
        event.title = invite.title
        event.location = invite.place
        // The same notes the web calendar file carries: details, the call, and the way back.
        event.notes = [invite.description, invite.callLink, link.absoluteString].filter { !$0.isEmpty }.joined(separator: "\n\n")
        event.url = invite.callURL ?? link
        event.startDate = invite.startsAt
        event.endDate = invite.endsAt
        event.timeZone = TimeZone(identifier: invite.timeZone)
        event.alarms = [EKAlarm(relativeOffset: -86_400), EKAlarm(relativeOffset: -7_200)]
        let editor = EKEventEditViewController()
        editor.eventStore = store
        editor.event = event
        editor.editViewDelegate = context.coordinator
        return editor
    }

    func updateUIViewController(_ editor: EKEventEditViewController, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator(close: { dismiss() }) }

    final class Coordinator: NSObject, EKEventEditViewDelegate {
        let close: () -> Void
        init(close: @escaping () -> Void) { self.close = close }

        func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
            close()
        }
    }
}
