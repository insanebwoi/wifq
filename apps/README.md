# Wifq phone apps

Two small apps that open the Wifq website full screen and add what a web page cannot do by itself:

- **Notifications.** The app itself asks the Wifq server for news now and then and shows one fixed line. No Google or Apple
  push service is used, so nobody else is told anything. The price is delay: Android looks about every 15 minutes, iPhone
  only when iOS allows it, often hours apart and never after the person swipes the app away.
- **App lock** with the phone's own fingerprint, face or PIN. It asks again after 30 seconds away.
- Hidden in the list of open apps (Android 13 and newer, every iPhone).
- "Download my data" through the phone's own save screen, the Android Back button, an offline screen, and the preview password.

Changes to the website show in the apps at once. A new app version is needed only when something in this folder changes.
The page talks to the apps through `window.phone` in `public/theme.js`. Only the Wifq address can open inside; other links open outside.

## Android (`android/`)

Needs JDK 17 and the Android SDK (both are on this Mac). `local.properties` says where the SDK is.

    export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
    ./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk

A test build with no `wifqUrl` opens http://localhost:4600. For an emulator or a phone on a cable, first run
`adb reverse tcp:4600 tcp:4600`. Once the site is online, put its address in `gradle.properties` (`wifqUrl=https://…`).

To try it on a real phone over the home Wi-Fi: `./gradlew assembleDebug -PwifqUrl=http://<this Mac's address>:4611`. The server must
listen on the Wi-Fi too; by default it answers only on this Mac. Test builds allow http, store builds do not.

For the Play Store:
1. Set `wifqUrl`. A release build refuses to run without an `https://` address.
2. Make an upload key with `keytool -genkeypair -v -keystore wifq.jks -alias wifq -keyalg RSA -keysize 4096 -validity 10000`, and write
   `keystore.properties` with `file=wifq.jks`, `alias=wifq`, `password=…`. Git ignores both. Keep copies somewhere safe.
3. Google Play takes new apps only if they target Android 16 (API 36) since 31 August 2026. Install platform 36, move to an Android
   Gradle plugin that supports it, set `compileSdk` and `targetSdk` to 36, and test again. It targets 35 now.
4. `./gradlew bundleRelease`, then upload `app/build/outputs/bundle/release/app-release.aab`.

Tested on an Android 15 emulator on 24 December 2026: every line of the test list below, and a shrunk build like the store one.
Not tested: a real phone, older Android versions, the preview password, and Google's lint check (the first release build must be made
without `--offline`, so that Gradle can download it).

## iPhone (`ios/`)

Built and tried on 24 Dec 2026 with Xcode 26.3 in the iPhone 17 simulator (iOS 26.3): sign-in, result, alerts permission, Face ID lock,
WhatsApp link, no connection. Not yet on a real iPhone. For the simulator: `WIFQ_URL=http://localhost:4611` after `xcodebuild … build`.

Needs Xcode 16 or newer. Open `ios/Wifq.xcodeproj`, choose a simulator and press Run. The address is `WIFQ_URL` in `Settings.xcconfig`.
For a real iPhone, choose your team under Signing & Capabilities. For the App Store: Product > Archive. Needs iOS 17.5 or newer.


## Mac (`mac/`)

    ./build.sh https://the-address      # build/Wifq.app and build/Wifq.dmg, and copies the dmg to downloads/

Needs no Xcode. With no address it opens the test site at http://localhost:4611. macOS 14 or newer. It uses the same `window.phone`
bridge as Android; news is looked for every 5 minutes while the app is open. There is no app lock, and the preview password is not supported.
It is not signed by Apple, so other Macs block the first opening until the person allows it in System Settings, Privacy & Security.
A paid Apple Developer account removes that step (sign, then notarise).

## Download page (`/download`)

`public/download.*` and `lib/downloads.mjs`. A button turns on by itself when the file exists: `downloads/Wifq.dmg`, `downloads/Wifq.apk`
(signed release build only, never the debug one). For iPhone set `IOS_LINK` to the App Store address. Until then the page says "Coming soon".

## Test list

Sign in, close and reopen (still signed in); notifications on, a new request arrives, the line shows; app lock on, leave for 30 seconds,
unlock, and cancel once; save data; Back from a question; "Send on WhatsApp" opens outside; flight mode shows "Try again"; light and dark.

## Before the first store upload

- `com.delogen.wifq` is the app's permanent id in both stores. Change it now or never.
- Apple refuses apps that are only a website in a frame (guideline 4.2). Notifications, app lock and saving help, but approval is not certain.
- Both stores ask for a privacy page address and what data is collected (phone number, name, religious answers), and reviewers need a way
  to sign in without your WhatsApp.

## The bar at the bottom

On an iPhone it is Apple's own `UITabBar` (glass on iOS 26, like WhatsApp's). `WebController.swift` draws it, and the page tells it the names, badges
and open tab (`tellBar` in `public/app.js`); the page's own bar is hidden there. The website, Android, iPad and Mac use the page's bar (`.tabs` in
`public/style.css`), which has the same size and place and look-alike icons. Change an icon in both places.
