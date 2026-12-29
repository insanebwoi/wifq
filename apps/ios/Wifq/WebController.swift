import LocalAuthentication
import UIKit
import UserNotifications
import WebKit

/// The Wifq website in a web view, plus what a page cannot do by itself. See public/theme.js.
final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, UITabBarDelegate {
    private var web: WKWebView!
    private let cover = UIStackView()
    private let back = UIView()
    private let shield = UIView()
    private let tabs = UITabBar() // Apple's own bar, glass on iOS 26. The page says what it shows; see tellBar in public/app.js
    private let strip = UIView() // keeps the page from sliding under the clock while typing
    private let saved = UserDefaults.standard
    private var failed = false, locked = false, asking = false, light = false
    private var askOnReturn = true // ask once each time the app is opened, not again after a cancelled Face ID
    private var leftAt: Date?

    override var preferredStatusBarStyle: UIStatusBarStyle { light ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Page")
        let setup = WKWebViewConfiguration()
        setup.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "wifq")
        // On an iPad the page keeps its own bar, at the top.
        if UIDevice.current.userInterfaceIdiom == .phone {
            setup.userContentController.addUserScript(WKUserScript(source: "window.phoneBar = true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        web = WKWebView(frame: .zero, configuration: setup)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.allowsBackForwardNavigationGestures = true
        web.scrollView.contentInsetAdjustmentBehavior = .never // the page keeps clear of the notch itself
        web.scrollView.keyboardDismissMode = .interactive
        #if DEBUG
        web.isInspectable = true
        #endif

        back.backgroundColor = UIColor(named: "Page")
        cover.axis = .vertical; cover.alignment = .center; cover.spacing = 12
        shield.backgroundColor = UIColor(named: "Page"); shield.isHidden = true
        let mark = UIImageView(image: UIImage(named: "Logo"))
        fill(web)
        strip.backgroundColor = UIColor(named: "Page"); strip.isHidden = true
        strip.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(strip)
        NSLayoutConstraint.activate([
            strip.topAnchor.constraint(equalTo: view.topAnchor), strip.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            strip.leadingAnchor.constraint(equalTo: view.leadingAnchor), strip.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        addTabs()
        for (name, away) in [(UIResponder.keyboardWillShowNotification, false), (UIResponder.keyboardWillHideNotification, true)] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { self?.strip.isHidden = away }
            }
        }
        for v in [back, shield] { fill(v) }
        for (v, home) in [(cover as UIView, back), (mark as UIView, shield)] {
            v.translatesAutoresizingMaskIntoConstraints = false
            home.addSubview(v)
            NSLayoutConstraint.activate([
                v.centerXAnchor.constraint(equalTo: home.centerXAnchor), v.centerYAnchor.constraint(equalTo: home.centerYAnchor),
                v.widthAnchor.constraint(lessThanOrEqualTo: home.widthAnchor, constant: -64),
            ])
        }
        locked = saved.bool(forKey: "lock")
        load()
        if locked { lockScreen() } else { say(nil, nil, nil) {} }
    }

    private func fill(_ v: UIView) {
        v.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(v)
        NSLayoutConstraint.activate([
            v.topAnchor.constraint(equalTo: view.topAnchor), v.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            v.leadingAnchor.constraint(equalTo: view.leadingAnchor), v.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
    }

    // MARK: The bar at the bottom

    private static let tabNames = ["home", "matches", "answers", "settings"]

    private func addTabs() {
        // Matches wears Wifq's own two leaves.
        let leaves = UIImage(named: "Logo").map { logo in
            // The leaves fill x 28 to 228 and y 52 to 204 of the logo's 256 by 256 square. Drawn 27 wide, without that margin.
            let k = 27.0 / 200
            return UIGraphicsImageRenderer(size: CGSize(width: 27, height: 152 * k)).image { _ in logo.draw(in: CGRect(x: -28 * k, y: -52 * k, width: 256 * k, height: 256 * k)) }.withRenderingMode(.alwaysTemplate)
        }
        let icons = [UIImage(systemName: "house.fill"), leaves, UIImage(systemName: "checklist"), UIImage(systemName: "gearshape.fill")]
        tabs.items = icons.enumerated().map { UITabBarItem(title: nil, image: $1, tag: $0) }
        tabs.tintColor = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0x5F / 255, green: 0xE3 / 255, blue: 0xB1 / 255, alpha: 1) : UIColor(red: 0, green: 0x5A / 255, blue: 0x41 / 255, alpha: 1) }
        tabs.delegate = self
        tabs.isHidden = true
        tabs.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(tabs)
        NSLayoutConstraint.activate([
            tabs.leadingAnchor.constraint(equalTo: view.leadingAnchor), tabs.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            tabs.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
    }

    private func showTabs(_ m: [String: Any]) {
        let at = m["at"] as? Int ?? -1, names = m["names"] as? [String] ?? [], marks = m["marks"] as? [String] ?? []
        guard let items = tabs.items, items.indices.contains(at), names.count == items.count, marks.count == items.count else { tabs.isHidden = true; return }
        for (i, item) in items.enumerated() {
            if item.title != names[i] { item.title = names[i] }
            let mark = marks[i].isEmpty ? nil : marks[i]
            if item.badgeValue != mark { item.badgeValue = mark }
        }
        if tabs.selectedItem !== items[at] { tabs.selectedItem = items[at] }
        tabs.isHidden = false
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        web.evaluateJavaScript("window.phoneTab?.('\(Self.tabNames[item.tag])')")
    }

    private func load() {
        failed = false
        web.load(URLRequest(url: Site.url.appendingPathComponent("/"), cachePolicy: .reloadIgnoringLocalCacheData))
    }

    // MARK: Moving between pages

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let to = action.request.url else { return decisionHandler(.cancel) }
        if Site.owns(to) { return decisionHandler(.allow) }
        if action.navigationType == .linkActivated, ["https", "mailto", "tel"].contains(to.scheme ?? "") { UIApplication.shared.open(to) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void) {
        if response.isForMainFrame, let r = response.response as? HTTPURLResponse, r.statusCode >= 500 { offline(); return decisionHandler(.cancel) }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { tabs.isHidden = true }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { if !failed, !locked { hide() } }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { stopped(error) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { stopped(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }

    private func stopped(_ error: Error) {
        if failed || (error as NSError).code == NSURLErrorCancelled || (error as NSError).domain == "WebKitErrorDomain" { return }
        offline()
    }

    private func offline(_ title: String = "Wifq could not open", _ text: String = "Please check your internet and try again.") {
        failed = true
        if !locked { say(title, text, "Try again") { [weak self] in self?.say(nil, nil, nil) {}; self?.load() } }
    }

    // Only while the site is a private preview.
    func webView(_ webView: WKWebView, didReceive challenge: URLAuthenticationChallenge, completionHandler: @escaping @MainActor (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        let space = challenge.protectionSpace
        guard space.authenticationMethod == NSURLAuthenticationMethodHTTPBasic else { return completionHandler(.performDefaultHandling, nil) }
        guard space.host == Site.url.host, space.realm == Site.realm else { return completionHandler(.cancelAuthenticationChallenge, nil) }
        if challenge.previousFailureCount == 0, let known = URLCredentialStorage.shared.defaultCredential(for: space) { return completionHandler(.useCredential, known) }
        let box = UIAlertController(title: "Private preview", message: "Type the preview password.", preferredStyle: .alert)
        box.addTextField { $0.isSecureTextEntry = true; $0.placeholder = "Password" }
        box.addAction(UIAlertAction(title: "Cancel", style: .cancel) { [weak self] _ in
            completionHandler(.cancelAuthenticationChallenge, nil)
            self?.offline("This preview needs its password", "Ask the person who gave you the app.")
        })
        box.addAction(UIAlertAction(title: "Open", style: .default) { _ in
            let typed = URLCredential(user: "wifq", password: box.textFields?.first?.text ?? "", persistence: .permanent)
            URLCredentialStorage.shared.setDefaultCredential(typed, for: space)
            completionHandler(.useCredential, typed)
        })
        present(box, animated: true)
    }

    // MARK: Messages from the page

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor (Any?, String?) -> Void) {
        let from = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, from.protocol == Site.url.scheme, from.host == Site.url.host, from.port == Site.url.port ?? 0,
              let m = message.body as? [String: Any] else { return replyHandler(nil, "Not allowed") }
        let reply: @MainActor ([String: Any]) -> Void = { replyHandler($0, nil) }
        let on = m["on"] as? Bool ?? false
        switch m["do"] as? String {
        case "theme":
            light = m["dark"] as? Bool ?? false
            setNeedsStatusBarAppearanceUpdate()
            tabs.overrideUserInterfaceStyle = light ? .dark : .light
            reply([:])
        case "tabs": showTabs(m); reply([:])
        case "failed": offline(); reply([:])
        case "seen": Alerts.seen = m["ids"] as? [String] ?? []; Alerts.signedIn = true; reply([:])
        case "status":
            Task { @MainActor in
                let allowed = await Alerts.allowed()
                reply(["alerts": Alerts.on && allowed, "lock": saved.bool(forKey: "lock"), "canLock": canLock])
            }
        case "alerts":
            guard on else { Alerts.stop(); return reply(["alerts": false]) }
            Task { @MainActor in
                asking = true
                let yes = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false
                asking = false
                Alerts.on = yes
                Alerts.schedule()
                if yes { reply(["alerts": true]) } else { reply(["error": "Your phone is blocking notifications. Allow them for Wifq in the phone’s settings, then try again."]) }
            }
        case "lock":
            guard on else { saved.set(false, forKey: "lock"); return reply(["lock": false]) }
            Task { @MainActor in
                let yes = await confirm()
                if yes { saved.set(true, forKey: "lock") }
                if yes { reply(["lock": true]) } else { reply(["error": "App lock was not turned on."]) }
            }
        case "save": save(m["text"] as? String ?? "", reply)
        default: replyHandler(nil, "Not known")
        }
    }

    private func save(_ text: String, _ done: @escaping @MainActor ([String: Any]) -> Void) {
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("my-wifq-data.json")
        do { try Data(text.utf8).write(to: file, options: [.atomic, .completeFileProtection]) } catch { return done(["error": "The file could not be saved."]) }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.completionWithItemsHandler = { _, ok, _, _ in
            try? FileManager.default.removeItem(at: file)
            done(["saved": ok])
        }
        present(sheet, animated: true)
    }

    // MARK: App lock: Face ID, Touch ID or the phone's passcode

    private var canLock: Bool { LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil) }

    private func confirm() async -> Bool {
        asking = true
        defer { asking = false }
        return (try? await LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Confirm it is you")) ?? false
    }

    private func lockScreen() {
        locked = true
        say("Wifq is locked", nil, "Unlock") { [weak self] in self?.unlock() }
    }

    private func unlock() {
        guard !asking else { return }
        guard canLock else {
            // The phone no longer has a passcode, so there is nothing to check against. Forget the sign-in instead of opening.
            saved.set(false, forKey: "lock"); Alerts.stop()
            WKWebsiteDataStore.default().removeData(ofTypes: [WKWebsiteDataTypeCookies], modifiedSince: .distantPast) { [weak self] in
                self?.locked = false; self?.say(nil, nil, nil) {}; self?.load()
            }
            return
        }
        Task { @MainActor in
            guard await confirm() else { return }
            locked = false
            if failed { offline() } else { hide() }
        }
    }

    func hideFromSwitcher() { if !asking { shield.isHidden = false } }
    func left() { leftAt = Date(); askOnReturn = true }
    func cameBack() {
        shield.isHidden = true
        Alerts.clear()
        // Coming back from Face ID also lands here, so only a real absence asks again.
        guard !asking, askOnReturn else { return }
        askOnReturn = false
        let away = leftAt.map { Date().timeIntervalSince($0) } ?? 0
        leftAt = nil
        if !locked, away > 30, saved.bool(forKey: "lock") { lockScreen() }
        if locked { unlock() }
    }

    // MARK: Our own simple screens

    private func hide() { back.isHidden = true; web.isHidden = false }

    /// Covers the page. With no title it is the opening screen.
    private func say(_ title: String?, _ text: String?, _ button: String?, press: @escaping () -> Void) {
        web.isHidden = true
        back.isHidden = false
        cover.arrangedSubviews.forEach { $0.removeFromSuperview() }
        cover.addArrangedSubview(UIImageView(image: UIImage(named: "Logo")))
        for (line, style) in [(title, UIFont.TextStyle.title1), (text, .body)] {
            guard let line else { continue }
            let l = UILabel()
            l.text = line; l.numberOfLines = 0; l.textAlignment = .center; l.adjustsFontForContentSizeCategory = true
            l.font = .preferredFont(forTextStyle: style)
            if style == .title1 { l.accessibilityTraits = .header }
            cover.addArrangedSubview(l)
        }
        guard let button else { return }
        var look = UIButton.Configuration.filled()
        look.title = button; look.cornerStyle = .capsule; look.buttonSize = .large
        look.baseBackgroundColor = UIColor(red: 0, green: 0x70 / 255, blue: 0x52 / 255, alpha: 1); look.baseForegroundColor = .white
        let b = UIButton(configuration: look, primaryAction: UIAction { _ in press() })
        cover.addArrangedSubview(b)
        cover.setCustomSpacing(28, after: cover.arrangedSubviews[cover.arrangedSubviews.count - 2])
    }
}
