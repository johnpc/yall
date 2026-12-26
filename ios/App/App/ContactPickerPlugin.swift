import Capacitor
import ContactsUI

/// The system contact picker, several at a time. The web side is `src/features/guests/contacts.ts`.
/// The picker runs outside the app, so no Contacts permission is asked for: the app learns only the
/// names and numbers the host taps.
@objc(ContactPickerPlugin)
final class ContactPickerPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ContactPickerPlugin"
    let jsName = "ContactPicker"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise)
    ]
    private var pending: CAPPluginCall?

    @objc func pick(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard pending == nil else { return call.reject("Already picking") }
            guard let presenter = bridge?.viewController else { return call.reject("No window") }
            pending = call
            let picker = CNContactPickerViewController()
            picker.delegate = self
            picker.predicateForEnablingContact = NSPredicate(format: "phoneNumbers.@count > 0")
            picker.displayedPropertyKeys = [CNContactPhoneNumbersKey]
            presenter.present(picker, animated: true)
        }
    }

    private func finish(_ contacts: [CNContact]) {
        let formatter = CNContactFormatter()
        formatter.style = .fullName
        let picked = contacts.compactMap { contact -> [String: String]? in
            guard let name = formatter.string(from: contact), !name.isEmpty,
                  let phone = contact.phoneNumbers.first?.value.stringValue else { return nil }
            return ["name": name, "phone": phone]
        }
        pending?.resolve(["contacts": picked])
        pending = nil
    }
}

extension ContactPickerPlugin: CNContactPickerDelegate {
    func contactPicker(_ picker: CNContactPickerViewController, didSelect contacts: [CNContact]) {
        finish(contacts)
    }

    func contactPickerDidCancel(_ picker: CNContactPickerViewController) {
        finish([])
    }
}
