import UIKit
import WebKit

/// Store shell. It opens the installable web app, including the offline shell the service worker already caches.
class ViewController: UIViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        let web = WKWebView(frame: view.bounds)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(web)
        if let url = URL(string: "https://nsurely.diva-it.in/") {
            web.load(URLRequest(url: url))
        }
    }
}
