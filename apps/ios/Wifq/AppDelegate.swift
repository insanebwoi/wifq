import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        #if !DEBUG
        precondition(Site.url.scheme == "https", "Set WIFQ_URL in Settings.xcconfig to the https address of the website.")
        #endif
        Alerts.register()
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let page = WebController()

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: scene)
        window?.rootViewController = page
        window?.makeKeyAndVisible()
    }
    func sceneDidBecomeActive(_ scene: UIScene) { page.cameBack() }
    func sceneWillResignActive(_ scene: UIScene) { page.hideFromSwitcher() }
    func sceneDidEnterBackground(_ scene: UIScene) { page.left(); Alerts.schedule() }
}
