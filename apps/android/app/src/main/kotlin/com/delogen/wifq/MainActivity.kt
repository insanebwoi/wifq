package com.delogen.wifq

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.KeyguardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.text.InputType
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.CookieManager
import android.webkit.HttpAuthHandler
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebViewDatabase
import android.window.OnBackInvokedDispatcher
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject

/** The Wifq website in a web view, plus what a page cannot do by itself. See public/theme.js. */
class MainActivity : Activity() {
    private lateinit var root: FrameLayout
    private lateinit var cover: LinearLayout
    private var web: WebView? = null
    private val home = Uri.parse(BuildConfig.URL)
    private var failed = false
    private var locked = false
    private var asking = false // a screen of the phone itself is open on top of ours
    private var leftAt = 0L
    private var waiting = 0 // the page's message that is waiting for an answer from the person
    private var file = ""
    private var under = 0 // how much of the page's bottom the phone's own bar covers, in pixels

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        // The list of open apps never shows what was on the page.
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false)
        root = FrameLayout(this)
        cover = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; isClickable = true; val p = dp(32); setPadding(p, p, p, p) }
        root.addView(cover, MATCH_PARENT, MATCH_PARENT)
        setContentView(root)
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, ::back)
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            root.setOnApplyWindowInsetsListener { v, i ->
                val e = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
                // As on the iPhone, the page runs to the bottom edge and is told how much of it the phone's own bar covers.
                val typing = i.isVisible(WindowInsets.Type.ime())
                v.setPadding(e.left, e.top, e.right, if (typing) e.bottom else 0)
                val now = if (typing) 0 else e.bottom
                if (now != under) { under = now; bottom() }; WindowInsets.CONSUMED
            }
        }
        paint(resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES)
        val version = WebView.getCurrentWebViewPackage()?.versionName?.substringBefore('.')?.toIntOrNull()
        if (version == null || version < 123) {
            return say("Please update your phone’s web viewer", "Wifq needs a newer “Android System WebView” or Chrome. Update it in the Play Store, then open Wifq again.", "Open Play Store") { view("https://play.google.com/store/apps/details?id=com.google.android.webview") }
        }
        locked = saved.getBoolean("lock", false)
        open()
        if (saved.getBoolean("alerts", false)) Alerts.set(this, true)
    }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    private fun open() {
        failed = false
        val w = WebView(this).also { web = it }
        w.setBackgroundColor(Color.TRANSPARENT)
        w.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true
            allowFileAccess = false; allowContentAccess = false; setGeolocationEnabled(false); setSupportZoom(false)
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            safeBrowsingEnabled = false // only our own site can open here, so Google need not check its addresses
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, false)
        w.webViewClient = client
        w.addJavascriptInterface(this, "WifqAndroid")
        root.addView(w, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        w.loadUrl(BuildConfig.URL + "/")
        if (locked) lockScreen() else say(null, null, null) {}
    }

    private fun ours(u: Uri?) = u != null && u.scheme == home.scheme && u.host == home.host && u.port == home.port

    private val client = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (ours(r.url)) return false
            if (r.hasGesture() && r.url.scheme in setOf("https", "mailto", "tel")) view(r.url.toString())
            return true
        }
        override fun onPageFinished(v: WebView, url: String?) { bottom(); if (!failed && !locked) hide() }
        override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) offline() }
        override fun onReceivedHttpError(v: WebView, r: WebResourceRequest, e: WebResourceResponse) { if (r.isForMainFrame && e.statusCode >= 500) offline() }
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { restart(); return true }
        // Only while the site is a private preview.
        override fun onReceivedHttpAuthRequest(v: WebView, h: HttpAuthHandler, host: String, realm: String) {
            if (host != home.host || realm != Alerts.REALM) return h.cancel()
            val store = WebViewDatabase.getInstance(this@MainActivity)
            store.getHttpAuthUsernamePassword(host, realm)?.takeIf { h.useHttpAuthUsernamePassword() }?.let { return h.proceed(it[0], it[1]) }
            val box = EditText(this@MainActivity).apply { inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD; hint = "Password" }
            val frame = FrameLayout(this@MainActivity).apply { setPadding(dp(20), dp(8), dp(20), 0); addView(box) }
            AlertDialog.Builder(this@MainActivity).setTitle("Private preview").setMessage("Type the preview password.").setView(frame).setCancelable(false)
                .setPositiveButton("Open") { _, _ -> store.setHttpAuthUsernamePassword(host, realm, "wifq", box.text.toString()); h.proceed("wifq", box.text.toString()) }
                .setNegativeButton("Cancel") { _, _ -> h.cancel(); offline("This preview needs its password", "Ask the person who gave you the app.") }.show()
        }
    }

    private fun offline(title: String = "Wifq could not open", text: String = "Please check your internet and try again.") {
        failed = true
        if (!locked) say(title, text, "Try again", ::restart)
    }

    private fun restart() { web?.let { root.removeView(it); it.destroy() }; open() }

    // --- Messages from the page ---

    @JavascriptInterface
    fun post(text: String) = runOnUiThread {
        if (!ours(web?.url?.let(Uri::parse))) return@runOnUiThread
        val m = runCatching { JSONObject(text) }.getOrNull() ?: return@runOnUiThread
        val id = m.optInt("id"); val on = m.optBoolean("on")
        when (m.optString("do")) {
            "theme" -> { paint(m.optBoolean("dark")); reply(id) }
            "failed" -> { offline(); reply(id) }
            // The glass on the bottom bar crossed a tab. The phone's own light tick, which needs no permission and follows its touch-feedback setting.
            "tick" -> { web?.performHapticFeedback(if (Build.VERSION.SDK_INT >= 34) HapticFeedbackConstants.SEGMENT_TICK else HapticFeedbackConstants.CLOCK_TICK); reply(id) }
            "seen" -> {
                val ids = m.optJSONArray("ids")
                saved.edit().putStringSet("seen", (0 until (ids?.length() ?: 0)).map { ids!!.getString(it) }.toSet()).putBoolean("in", true).apply(); reply(id)
            }
            "status" -> reply(id, "alerts" to Alerts.on(this), "lock" to saved.getBoolean("lock", false), "canLock" to keyguard.isDeviceSecure)
            "alerts" -> if (on && !Alerts.allowed(this)) {
                if (Build.VERSION.SDK_INT >= 33 && waiting == 0) { waiting = id; requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), ALERTS) } else reply(id, "error" to BLOCKED)
            } else { Alerts.set(this, on); reply(id, "alerts" to on) }
            "lock" -> if (!on) { saved.edit().putBoolean("lock", false).apply(); reply(id, "lock" to false) } else if (waiting == 0) { waiting = id; if (!confirm(LOCK)) { waiting = 0; reply(id, "error" to "First set a screen lock in your phone’s settings.") } }
            "save" -> if (waiting == 0) {
                waiting = id; file = m.optString("text"); asking = true
                runCatching { startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, m.optString("name")), SAVE) }
                    .onFailure { asking = false; waiting = 0; reply(id, "error" to "This phone has no place to save files.") }
            }
        }
    }

    private fun bottom() { web?.evaluateJavascript("document.documentElement.style.setProperty('--bottom', 'max(.8rem, ${(under / resources.displayMetrics.density).toInt()}px)')", null) }
    private fun reply(id: Int, vararg data: Pair<String, Any>) { web?.evaluateJavascript("window.phoneReply?.($id, ${JSONObject(data.toMap())})", null) }
    private fun answer(vararg data: Pair<String, Any>) { reply(waiting, *data); waiting = 0 }

    override fun onRequestPermissionsResult(code: Int, names: Array<String>, results: IntArray) {
        if (code != ALERTS) return
        if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) { Alerts.set(this, true); answer("alerts" to true) } else answer("error" to BLOCKED)
    }

    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        asking = false
        val ok = result == RESULT_OK
        when (code) {
            UNLOCK -> if (ok) { locked = false; if (failed) offline() else hide() }
            LOCK -> { if (ok) saved.edit().putBoolean("lock", true).apply(); if (ok) answer("lock" to true) else answer("error" to "App lock was not turned on.") }
            SAVE -> {
                val done = ok && data?.data != null && runCatching { contentResolver.openOutputStream(data.data!!, "wt")!!.use { it.write(file.toByteArray()) } }.isSuccess
                file = ""
                if (ok && !done) answer("error" to "The file could not be saved.") else answer("saved" to done)
            }
        }
    }

    // --- App lock: the phone's own fingerprint, face, PIN or pattern ---

    private val keyguard get() = getSystemService(KeyguardManager::class.java)

    @Suppress("DEPRECATION") // the newer screen needs Android 11; this one works on every version we support
    private fun confirm(code: Int): Boolean {
        val i = keyguard.createConfirmDeviceCredentialIntent("Wifq", "Confirm it is you") ?: return false
        asking = true; startActivityForResult(i, code); return true
    }

    private fun lockScreen() { locked = true; say("Wifq is locked", null, "Unlock", ::unlock) }

    private fun unlock() {
        if (confirm(UNLOCK)) return
        // The phone no longer has a screen lock, so there is nothing to check against. Forget the sign-in instead of opening.
        saved.edit().putBoolean("lock", false).apply(); Alerts.set(this, false); locked = false
        CookieManager.getInstance().removeAllCookies { restart() }
    }

    override fun onStart() {
        super.onStart()
        Alerts.open = true; Alerts.clear(this)
        if (web == null) return
        if (!asking && !locked && saved.getBoolean("lock", false) && SystemClock.elapsedRealtime() - leftAt > 30_000) lockScreen()
        if (locked && !asking) unlock()
    }

    override fun onStop() { super.onStop(); Alerts.open = false; if (!asking) leftAt = SystemClock.elapsedRealtime(); CookieManager.getInstance().flush() }
    override fun onPause() { super.onPause(); web?.onPause() }
    override fun onResume() { super.onResume(); web?.onResume() }
    override fun onDestroy() { web?.destroy(); web = null; super.onDestroy() }

    @Deprecated("Deprecated in Java") // still how Android 12 and older say it
    override fun onBackPressed() = back()

    private fun back() {
        val w = web
        if (w == null || locked || failed) { moveTaskToBack(true); return }
        if (w.canGoBack()) return w.goBack()
        w.evaluateJavascript("!!window.phoneBack?.()") { if (it != "true") moveTaskToBack(true) }
    }

    // --- Our own simple screens ---

    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()
    private fun view(address: String) { runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(address)).addCategory(Intent.CATEGORY_BROWSABLE)) } }
    private fun hide() { cover.visibility = View.GONE; web?.visibility = View.VISIBLE }

    /** Covers the page. With no title it is the opening screen. */
    private fun say(title: String?, text: String?, button: String?, press: () -> Unit) {
        web?.visibility = View.INVISIBLE
        cover.visibility = View.VISIBLE; cover.removeAllViews()
        fun line(t: String, size: Float, top: Int) = cover.addView(TextView(this).apply { this.text = t; textSize = size; setTextColor(getColor(R.color.ink)); gravity = Gravity.CENTER; if (size > 20) { typeface = android.graphics.Typeface.DEFAULT_BOLD; if (Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true } }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(top) })
        cover.addView(ImageView(this).apply { setImageResource(R.drawable.ic_logo) })
        title?.let { line(it, 24f, 20) }; text?.let { line(it, 16f, 8) }
        button?.let { cover.addView(Button(this).apply {
            this.text = it; isAllCaps = false; textSize = 17f; setTextColor(getColor(R.color.on_main)); setPadding(dp(32), 0, dp(32), 0); stateListAnimator = null
            background = GradientDrawable().apply { cornerRadius = dp(26).toFloat(); color = ColorStateList.valueOf(getColor(R.color.main)) }
            setOnClickListener { press() }
        }, LinearLayout.LayoutParams(WRAP_CONTENT, dp(52)).apply { topMargin = dp(28) }) }
    }

    @Suppress("DEPRECATION")
    private fun paint(dark: Boolean) {
        val page = if (dark) 0xFF07140F.toInt() else Color.WHITE
        root.setBackgroundColor(page); window.statusBarColor = page; window.navigationBarColor = if (Build.VERSION.SDK_INT >= 30) Color.TRANSPARENT else page
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        if (Build.VERSION.SDK_INT >= 30) {
            val both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if (dark) 0 else both, both)
        } else window.decorView.systemUiVisibility = if (dark) 0 else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        // The page may be light on a dark phone, so our own screens keep the phone's colours.
        cover.setBackgroundColor(getColor(R.color.page))
    }

    private companion object {
        const val ALERTS = 1; const val UNLOCK = 2; const val LOCK = 3; const val SAVE = 4
        const val BLOCKED = "Your phone is blocking notifications. Allow them for Wifq in the phone’s settings, then try again."
    }
}
