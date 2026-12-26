import AuthenticationServices
import Capacitor

/// Sign in with Apple through the system sheet. The web side is `src/features/auth/apple/native.ts`.
@objc(AppleSignInPlugin)
final class AppleSignInPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AppleSignInPlugin"
    let jsName = "AppleSignIn"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)
    ]
    private var pending: CAPPluginCall?

    @objc func authorize(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard pending == nil else { return call.reject("Already asking") }
            pending = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    private func finish(_ answer: (CAPPluginCall) -> Void) {
        if let pending { answer(pending) }
        pending = nil
    }
}

extension AppleSignInPlugin: ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let token = credential.identityToken.flatMap({ String(data: $0, encoding: .utf8) })
        else { return finish { $0.reject("Apple sent no identity token") } }
        // Apple shares the name only the first time someone signs in.
        let name = credential.fullName.map { PersonNameComponentsFormatter().string(from: $0) } ?? ""
        let code = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        finish { $0.resolve(["token": token, "name": name, "code": code]) }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let isClosed = (error as? ASAuthorizationError)?.code == .canceled
        finish { isClosed ? $0.resolve(["token": "", "name": "", "code": ""]) : $0.reject(error.localizedDescription) }
    }
}
