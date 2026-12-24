package com.delogen.wifq

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Base64
import android.webkit.CookieManager
import android.webkit.WebViewDatabase
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

val Context.saved get() = getSharedPreferences("app", Context.MODE_PRIVATE)!!

/**
 * Looks for something new about every 15 minutes (Android decides exactly when) and shows one
 * fixed line. It asks the Wifq server directly, so no other company is told anything.
 */
class Alerts : JobService() {
    override fun onStartJob(job: JobParameters): Boolean {
        // Read here, on the main thread, as the web view wants.
        val cookie = CookieManager.getInstance().getCookie(BuildConfig.URL)
        val login = WebViewDatabase.getInstance(this).getHttpAuthUsernamePassword(Uri.parse(BuildConfig.URL).host, REALM)
        thread {
            runCatching { look(cookie, login) }
            jobFinished(job, false)
        }
        return true
    }

    override fun onStopJob(job: JobParameters) = false

    private fun look(cookie: String?, login: Array<String>?) {
        val c = URL("${BuildConfig.URL}/api/news").openConnection() as HttpURLConnection
        c.connectTimeout = 15_000; c.readTimeout = 15_000; c.instanceFollowRedirects = false; c.useCaches = false
        if (cookie != null) c.setRequestProperty("Cookie", cookie)
        if (login != null) c.setRequestProperty("Authorization", "Basic " + Base64.encodeToString("${login[0]}:${login[1]}".toByteArray(), Base64.NO_WRAP))
        val text = try { if (c.responseCode != 200) return; c.inputStream.bufferedReader().readText() } finally { c.disconnect() }
        val list = JSONObject(text).optJSONArray("news")
        if (!saved.getBoolean("alerts", false) || open) return // turned off meanwhile, or they are looking at the page now
        if (list == null) { // the sign-in ran out: say so once, or alerts would stop without a word
            if (saved.getBoolean("in", false)) { saved.edit().putBoolean("in", false).apply(); show(this, "Open Wifq and sign in to keep getting notifications.") }
            return
        }
        val now = (0 until list.length()).map(list::getString).toSet()
        val fresh = now - saved.getStringSet("seen", emptySet())!!
        saved.edit().putStringSet("seen", now).commit() // written before the alert, so it never comes twice
        if (fresh.isNotEmpty()) show(this, "There is something new on your page.")
    }

    companion object {
        const val REALM = "Wifq preview"
        private const val JOB = 1
        @Volatile var open = false // Wifq is on the screen

        fun allowed(c: Context) = c.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
        fun on(c: Context) = c.saved.getBoolean("alerts", false) && allowed(c)

        fun set(c: Context, on: Boolean) {
            c.saved.edit().putBoolean("alerts", on).apply()
            val jobs = c.getSystemService(JobScheduler::class.java)
            if (!on) { jobs.cancel(JOB); clear(c); return }
            if (jobs.getPendingJob(JOB) == null) jobs.schedule(JobInfo.Builder(JOB, ComponentName(c, Alerts::class.java)).setPeriodic(15 * 60_000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build())
        }

        fun clear(c: Context) = c.getSystemService(NotificationManager::class.java).cancelAll()

        // No names, codes or results: family may see a locked phone.
        private fun show(c: Context, text: String) {
            val notes = c.getSystemService(NotificationManager::class.java)
            notes.createNotificationChannel(NotificationChannel("news", "Something new", NotificationManager.IMPORTANCE_DEFAULT))
            val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            notes.notify(1, Notification.Builder(c, "news").setSmallIcon(R.drawable.ic_note).setColor(0xFF007052.toInt())
                .setContentTitle("Wifq").setContentText(text).setContentIntent(open).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PUBLIC).build())
        }
    }
}
