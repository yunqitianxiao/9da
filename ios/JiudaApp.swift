import SwiftUI
import WebKit

@main
struct JiudaApp: App {
    private let server = URL(string: "https://101.37.210.254/")!
    @State private var connection = UUID()
    @State private var error: String?

    var body: some Scene {
        WindowGroup {
            VStack {
                JiudaWebView(server: server, failure: $error)
                    .id(connection)
                if let error {
                    Text(error).font(.footnote).padding(.horizontal)
                    Button("重试连接") {
                        self.error = nil
                        connection = UUID()
                    }
                    .padding(.bottom, 8)
                }
            }
        }
    }
}

struct JiudaWebView: UIViewRepresentable {
    let server: URL
    @Binding var failure: String?

    func makeCoordinator() -> Coordinator {
        Coordinator(server: server, failure: $failure)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        configuration.applicationNameForUserAgent = "JiudaApp/2.2"
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.load(URLRequest(url: server))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let server: URL
        @Binding var failure: String?

        init(server: URL, failure: Binding<String?>) {
            self.server = server
            self._failure = failure
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let target = action.request.url else {
                decisionHandler(.cancel)
                return
            }
            if target.scheme == "https", target.host?.lowercased() == server.host?.lowercased(),
               (target.port ?? 443) == (server.port ?? 443), target.path != "/admin" {
                decisionHandler(.allow)
                if action.targetFrame == nil { webView.load(action.request) }
                return
            }
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated,
               ["https", "http", "tel"].contains(target.scheme ?? "") {
                UIApplication.shared.open(target)
            }
        }

        func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                     initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                     decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            let sameOrigin = origin.protocol == "https"
                && origin.host.lowercased() == server.host?.lowercased()
                && (origin.port == 0 ? 443 : origin.port) == (server.port ?? 443)
            decisionHandler(sameOrigin && frame.isMainFrame && type == .camera ? .prompt : .deny)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                     withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled {
                failure = error.localizedDescription
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            failure = nil
        }
    }
}
