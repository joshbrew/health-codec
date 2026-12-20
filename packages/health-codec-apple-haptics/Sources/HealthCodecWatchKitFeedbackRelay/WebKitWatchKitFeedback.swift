#if os(iOS) && !targetEnvironment(macCatalyst)
import Foundation
import WebKit
import WatchConnectivity

/// Phone WebKit attachment,not a watch browser. No implicit session activation or delegate replacement.
@MainActor
public final class WebKitWatchKitFeedback: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    public struct Origin: Hashable { public let scheme: String; public let host: String; public let port: Int
        public init(scheme: String, host: String, port: Int = 0) { self.scheme = scheme; self.host = host; self.port = port } }
    public let relay: WatchKitFeedbackRelay
    private weak var webView: WKWebView?
    private let allowedOrigins: Set<Origin>
    private var active = true, installed = true
    private var ready: Bool
    private var epoch = 0
    private var sessionID: String?
    private static let name = "healthCodecWatchKitFeedback"
    public init(webView: WKWebView, session: WCSession, allowedOrigins: Set<Origin>) {
        precondition(!allowedOrigins.isEmpty); self.webView = webView; self.allowedOrigins = allowedOrigins; self.ready = !webView.isLoading
        self.relay = WatchKitFeedbackRelay(session: session); super.init()
        webView.configuration.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: Self.name)
    }
    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard installed, message.webView === webView, message.frameInfo.isMainFrame,
              allowedOrigins.contains(Origin(scheme: origin.protocol, host: origin.host, port: origin.port)) else { replyHandler(nil, "Watch relay origin/frame not authorized"); return }
        guard let body = message.body as? [String: Any], body.count == 2, let method = body["method"] as? String, method.utf8.count <= 16,
              let request = body["request"] as? [String: Any], request.count <= 3 else { replyHandler(nil, "Invalid watch relay request"); return }
        guard (active && ready) || method == "close" else { replyHandler(nil, "Watch relay inactive or navigation pending"); return }
        let generation = epoch, requestURL = message.frameInfo.request.url
        relay.request(method: method, request: request) { [self] response in
            if method == "open", response["ok"] as? Bool == true, let value = response["value"] as? [String: Any], let id = value["session"] as? String {
                if self.installed && self.active && self.ready && self.epoch == generation && requestURL != nil && self.webView?.url == requestURL { self.sessionID = id }
                else {
                    self.relay.release(session: id)
                    replyHandler(["ok":false,"error":["domain":"HealthCodec.WatchKitRelay","code":2,"description":"Setup invalidated before delivery"]],nil); return
                }
            }
            if method == "close", response["ok"] as? Bool == true, request["session"] as? String == self.sessionID { self.sessionID = nil }
            replyHandler(response, nil)
        }
    }
    public func invalidate() { epoch &+= 1; if let id = sessionID { sessionID = nil; relay.release(session: id) } }
    public func setActive(_ value: Bool) { active = value; if !value { invalidate() } }
    public func detach() { guard installed else { return }; installed = false; webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.name, contentWorld: .page); invalidate() }
    public func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { ready = false; invalidate() }
    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { ready = true }
    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { ready = false; invalidate() }
}
#endif
