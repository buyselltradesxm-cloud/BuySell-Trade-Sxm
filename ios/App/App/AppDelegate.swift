import UIKit
import Capacitor
import BigoADS
import PangleAdapter
import VungleAdsSDK
import UnityAds
import FBAudienceNetwork
import AppTrackingTransparency

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // English is the default: Google's consent form (UMP) follows the app's preferred language, not the in-app FR/EN toggle.
        // shortcut: forces English for this app only (iOS system prompts too); upgrade to follow the toggle if French-first users complain.
        UserDefaults.standard.set(["en"], forKey: "AppleLanguages")
        // Home photos: Apple's default cache (512 KB memory, 10 MB disk) drops them almost at once,
        // so they were downloaded again. Photos are stored "immutable", so a bigger cache is always right.
        URLCache.shared = URLCache(memoryCapacity: 40 * 1024 * 1024, diskCapacity: 200 * 1024 * 1024, directory: nil)
        // "Do not sell" for everyone (US privacy laws): set before the ads SDK starts. 0 = Pangle "no consent".
        BigoAdSdk.setUserConsentWithOption(BigoConsentOptionsCCPA, consent: false)
        GADMediationAdapterPangle.setPAConsent(0)
        VunglePrivacySettings.setCCPAStatus(false) // Liftoff: false = opted out
        let unityPrivacy = UADSMetaData()
        unityPrivacy.set("privacy.consent", value: false)
        unityPrivacy.commit()
        // Meta: Limited Data Use, applied by Meta in the US states that require it (0, 0 = by location)
        FBAdSettings.setDataProcessingOptions(["LDU"], country: 0, state: 0)
        // Meta reads this flag only below iOS 17; true only if the user already allowed tracking
        if #available(iOS 14, *) {
            let trackingAllowed = ATTrackingManager.trackingAuthorizationStatus == .authorized
            FBAdSettings.setAdvertiserTrackingEnabled(trackingAllowed)
        }
        return true
    }

    // Apple answers a push registration here; SXMNativePlugin listens for it.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
