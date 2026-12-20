import XCTest
@testable import HealthCodecAppleHaptics
final class ContractTests: XCTestCase {
    func testInvalidOptionsDoNotConsumeExternalEngineFactory() {
        var calls = 0
        let native = CoreHapticsSession(engineFactory: { calls += 1; throw NSError(domain: "Fixture", code: 1) }, capabilities: [:])
        let done = expectation(description: "invalid options rejected before factory")
        native.request(method: "open", request: ["mutedForHaptics": "invalid"]) { reply in
            XCTAssertEqual(reply["ok"] as? Bool, false)
            XCTAssertEqual((reply["error"] as? [String: Any])?["code"] as? Int, 1)
            XCTAssertEqual(calls, 0); done.fulfill()
        }
        wait(for: [done], timeout: 5)
    }
    func testExternalCapabilitiesDoNotConsumeFactoryOrReadHostCapabilities() {
        var calls = 0
        let native = CoreHapticsSession(engineFactory: { calls += 1; throw NSError(domain: "Fixture", code: 1) }, capabilities: ["scope": "controller-locality", "supportsAudio": "unknown"])
        let done = expectation(description: "external capabilities")
        native.request(method: "capabilities", request: [:]) { reply in
            let caps = reply["value"] as? [String: Any]
            XCTAssertEqual(caps?["scope"] as? String, "controller-locality")
            XCTAssertEqual(caps?["supportsAudio"] as? String, "unknown")
            XCTAssertEqual(caps?["maxPlayers"] as? Int, 16)
            XCTAssertEqual(calls, 0); done.fulfill()
        }
        wait(for: [done], timeout: 5)
    }
    func testCapabilitiesDoesNotRequireAnEngineOrOutput() {
        let native = CoreHapticsSession(), done = expectation(description: "capabilities")
        native.request(method: "capabilities", request: [:]) { reply in
            XCTAssertEqual(reply["ok"] as? Bool, true)
            let caps = reply["value"] as? [String: Any]
            XCTAssertEqual(caps?["scope"] as? String, "device")
            XCTAssertNotNil(caps?["supportsHaptics"] as? Bool)
            done.fulfill()
        }
        wait(for: [done], timeout: 5)
    }
    func testForeignSessionCannotCloseOrStartAnEngine() {
        let native = CoreHapticsSession(), done = expectation(description: "owner rejected")
        native.request(method: "play", request: ["session": "foreign", "player": "foreign", "generation": 0]) { reply in
            XCTAssertEqual(reply["ok"] as? Bool, false)
            let error = reply["error"] as? [String: Any]
            XCTAssertEqual(error?["domain"] as? String, "HealthCodec.CoreHaptics")
            XCTAssertEqual(error?["code"] as? Int, 2)
            done.fulfill()
        }
        wait(for: [done], timeout: 5)
    }
}
