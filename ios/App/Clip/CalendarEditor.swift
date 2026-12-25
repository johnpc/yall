import EventKitUI
import SwiftUI

/// Apple's own "New Event" sheet, filled in with both reminders. It needs no calendar permission.
struct CalendarEditor: UIViewControllerRepresentable {
    let invite: Invite
    @Environment(\.dismiss) private var dismiss

    func makeUIViewController(context: Context) -> EKEventEditViewController {
        let store = EKEventStore()
        let event = EKEvent(eventStore: store)
        event.title = invite.title
        event.location = invite.place
        event.notes = invite.description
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
