import XCTest

/// Drives the App Clip the way a guest would: open the link, say Going, name a friend, send.
/// Run with TEST_RUNNER_CLIP_URL=https://… pointing at a live invite (the fake dev server in CI).
final class ClipUITests: XCTestCase {
    func testGuestRepliesGoingWithAFriend() throws {
        let link = ProcessInfo.processInfo.environment["CLIP_URL"] ?? ""
        try XCTSkipIf(link.isEmpty, "CLIP_URL not set")
        let app = XCUIApplication(bundleIdentifier: "com.johncorser.yall.Clip")
        app.launchEnvironment["_XCAppClipURL"] = link
        app.launch()

        let going = app.buttons["Going"]
        if !going.waitForExistence(timeout: 30) {
            add(XCTAttachment(screenshot: app.screenshot()))
            XCTFail("the invite never loaded: \(app.debugDescription.prefix(3000))")
        }
        pause(2)
        app.swipeUp(velocity: .slow)
        pause(1.5)
        going.tap()

        let name = app.textFields["Your name"]
        XCTAssertTrue(name.waitForExistence(timeout: 10))
        pause(0.8)
        name.tap()
        name.typeText("Rae Kim")
        app.steppers.firstMatch.buttons["Increment"].tap()
        pause(0.6)
        let friend = app.textFields["Guest 2’s name"]
        XCTAssertTrue(friend.waitForExistence(timeout: 5))
        friend.tap()
        friend.typeText("Sam Lee")
        pause(0.8)
        app.buttons["Send reply"].tap()

        XCTAssertTrue(app.staticTexts["You’re going. See you there!"].waitForExistence(timeout: 15))
        pause(2)
        app.buttons["Add to calendar"].firstMatch.tap()
        pause(3)
        app.screenshot()
    }

    /// A second invite from another host: the name typed on the first one is already there.
    /// Run after `testGuestRepliesGoingWithAFriend`, with TEST_RUNNER_CLIP_URL_2 set.
    func testRemembersTheGuestOnAnotherInvite() throws {
        let link = ProcessInfo.processInfo.environment["CLIP_URL_2"] ?? ""
        try XCTSkipIf(link.isEmpty, "CLIP_URL_2 not set")
        let app = XCUIApplication(bundleIdentifier: "com.johncorser.yall.Clip")
        app.launchEnvironment["_XCAppClipURL"] = link
        app.launch()
        XCTAssertTrue(app.buttons["Maybe"].waitForExistence(timeout: 30))
        app.buttons["Maybe"].tap()
        let name = app.textFields["Your name"]
        XCTAssertTrue(name.waitForExistence(timeout: 10))
        XCTAssertEqual(name.value as? String, "Rae Kim")
        app.buttons["Send reply"].tap()
        XCTAssertTrue(app.staticTexts["You’re a maybe. Change it any time."].waitForExistence(timeout: 15))
    }

    private func pause(_ seconds: TimeInterval) {
        RunLoop.current.run(until: Date(timeIntervalSinceNow: seconds))
    }
}
