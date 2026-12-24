import BackgroundTasks
import UserNotifications
import WebKit

enum Site {
    static let url = URL(string: Bundle.main.object(forInfoDictionaryKey: "WifqURL") as? String ?? "")!
    static let realm = "Wifq preview"
    static func owns(_ u: URL?) -> Bool { u?.scheme == url.scheme && u?.host == url.host && u?.port == url.port }
}

/// Looks for something new when iOS allows it (it decides when, often hours apart) and shows one
/// fixed line. It asks the Wifq server directly, so no other company is told anything.
enum Alerts {
    private static let task = "com.delogen.wifq.news"
    private static let saved = UserDefaults.standard
    static var on: Bool { get { saved.bool(forKey: "alerts") } set { saved.set(newValue, forKey: "alerts") } }
    static var seen: [String] { get { saved.stringArray(forKey: "seen") ?? [] } set { saved.set(newValue, forKey: "seen") } }
    static var signedIn: Bool { get { saved.bool(forKey: "in") } set { saved.set(newValue, forKey: "in") } }

    static func register() {
        _ = BGTaskScheduler.shared.register(forTaskWithIdentifier: task, using: .main) { job in
            schedule()
            let work = Task { @MainActor in
                await look()
                job.setTaskCompleted(success: !Task.isCancelled)
            }
            job.expirationHandler = { work.cancel() }
        }
    }

    static func schedule() {
        guard on else { return }
        let next = BGAppRefreshTaskRequest(identifier: task)
        next.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
        try? BGTaskScheduler.shared.submit(next)
    }

    static func stop() {
        on = false
        BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: task)
        clear()
    }

    static func clear() { UNUserNotificationCenter.current().removeAllDeliveredNotifications() }

    static func allowed() async -> Bool {
        await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .authorized
    }

    private struct News: Decodable { let news: [String]? }

    @MainActor
    static func look() async {
        let host = Site.url.host ?? ""
        let cookies = await WKWebsiteDataStore.default().httpCookieStore.allCookies().filter { $0.domain == host }
        var ask = URLRequest(url: Site.url.appendingPathComponent("api/news"), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        ask.httpShouldHandleCookies = false
        if let line = HTTPCookie.requestHeaderFields(with: cookies)["Cookie"] { ask.setValue(line, forHTTPHeaderField: "Cookie") }
        guard let (data, answer) = try? await URLSession.shared.data(for: ask), (answer as? HTTPURLResponse)?.statusCode == 200,
              let found = try? JSONDecoder().decode(News.self, from: data), on else { return }
        guard let now = found.news else { // the sign-in ran out: say so once, or alerts would stop without a word
            if signedIn { signedIn = false; await show("Open Wifq and sign in to keep getting notifications.") }
            return
        }
        let fresh = !Set(now).subtracting(seen).isEmpty
        seen = now
        if fresh { await show("There is something new on your page.") }
    }

    // No names, codes or results: family may see a locked phone.
    private static func show(_ text: String) async {
        let note = UNMutableNotificationContent()
        note.title = "Wifq"; note.body = text; note.sound = .default
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "news", content: note, trigger: nil))
    }
}
