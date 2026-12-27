package expo.modules.appblocker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat

class BlockerService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private var blockedPackages: Set<String> = emptySet()
    private var lastKnownForegroundApp: String? = null
    
    companion object {
        const val CHANNEL_ID = "app_blocker_channel"
        const val NOTIFICATION_ID = 1001
        const val EXTRA_BLOCKED_PACKAGES = "blocked_packages"
        private const val POLL_INTERVAL_MS = 500L
    }
    
    private val watcherRunnable = object : Runnable {
        override fun run() {
            checkForegroundApp()
            handler.postDelayed(this, POLL_INTERVAL_MS)
        }
    }
    
    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification())
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val packages = intent?.getStringArrayListExtra(EXTRA_BLOCKED_PACKAGES)
        blockedPackages = if (packages != null) {
            packages.toSet()
        } else {
            BlockerPrefs.getBlockedPackages(this)
        }
        
        Log.d("AppBlocker", "BlockerService active for: $blockedPackages")
        handler.removeCallbacks(watcherRunnable)
        handler.post(watcherRunnable)
        
        return START_STICKY
    }
    
    override fun onDestroy() {
        handler.removeCallbacks(watcherRunnable)
        Log.d("AppBlocker", "BlockerService stopped")
        super.onDestroy()
    }
    
    override fun onBind(intent:Intent?): IBinder? = null
    
    private fun checkForegroundApp() {
        if (!BlockerPrefs.hasActiveSession(this)) {
            stopSelf()
            return
        }
        
        val detected = getForegroundPackageName(this)
        if (detected != null) {
            lastKnownForegroundApp = detected
        }
        
        val currentApp = lastKnownForegroundApp ?: return
        if (currentApp != packageName && blockedPackages.contains(currentApp)) {
            Log.d("AppBlocker", "Blocked app detected: $currentApp - launching override")
            launchOverrideScreen()
        }
        
    }
        
    private fun getForegroundPackageName(context: Context): String? {
        val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val endTime = System.currentTimeMillis()
        // Look back 10 secs to catch the most recent app transition
        val beginTime = endTime - 10000
        val usageEvents = usageStatsManager.queryEvents(beginTime, endTime)
        val event = UsageEvents.Event()
        var currentForegroundApp: String? = null
        
        // Iterate forward through all events in the window so the last match wins
        while (usageEvents.hasNextEvent()) {
            usageEvents.getNextEvent(event)
            
            if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                currentForegroundApp = event.packageName
            }
        }
        return currentForegroundApp
    }
    
    private fun launchOverrideScreen() {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }
        
        if (launchIntent != null) {
            startActivity(launchIntent)
        }
    }
    
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID, 
                "App Blocker Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps app blocking active in the background"
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }
    
    private fun buildNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Focus Session Active")
            .setContentText("Blocked apps are currently restricted")
            .setSmallIcon(android.R.drawable.ic_lock_lock)
            .setOngoing(true)
            .build()
    }    
}
