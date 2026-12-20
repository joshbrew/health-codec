#if os(macOS)
import AppKit
import WebKit

/// Independent AppKit-only WebKit host. No Core Haptics/HealthKit/Capacitor target dependency.
@MainActor
public final class WebKitAppKitFeedback: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    public struct Origin: Hashable {
        public let scheme: String; public let host: String; public let port: Int
        public init(scheme: String, host: String, port: Int = 0) { self.scheme = scheme; self.host = host; self.port = port }
    }
    public let native: AppKitFeedbackSession
    private weak var webView: WKWebView?
    private let allowedOrigins: Set<Origin>
    private var active = true
    private var ready: Bool
    private var installed = true
    private static let name = "healthCodecAppKitFeedback"
    public init(webView: WKWebView, feedbackView: NSView? = nil, allowedOrigins: Set<Origin>, authorizeFeedback: @escaping () -> Bool) {
        precondition(!allowedOrigins.isEmpty)
        self.webView = webView; self.allowedOrigins = allowedOrigins; self.ready = !webView.isLoading
        self.native = AppKitFeedbackSession(view: feedbackView ?? webView, authorizeFeedback: authorizeFeedback)
        super.init()
        webView.configuration.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: Self.name)
    }
    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard installed, message.webView === webView, message.frameInfo.isMainFrame,
              allowedOrigins.contains(Origin(scheme: origin.protocol, host: origin.host, port: origin.port)) else { replyHandler(nil, "AppKit feedback origin/frame not authorized"); return }
        guard let body = message.body as? [String: Any], body.count == 2, let method = body["method"] as? String, method.utf8.count <= 32,
              let request = body["request"] as? [String: Any], request.count <= 2 else { replyHandler(nil, "Invalid AppKit feedback request"); return }
        guard (active && ready) || method == "close" else { replyHandler(nil, "AppKit host inactive or navigation pending"); return }
        // AppKit generators and replies run synchronously on the main actor. No task or dispatch queue per cue.
        replyHandler(native.request(method: method, request: request), nil)
    }
    public func setActive(_ value: Bool) { active = value; if !value { native.invalidate() } }
    public func detach() {
        guard installed else { return }; installed = false
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.name, contentWorld: .page)
        native.invalidate()
    }
    public func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { ready = false; native.invalidate() }
    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { ready = true }
    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { ready = false; native.invalidate() }
}
#endif
