package expo.modules.appblocker

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Process
import android.provider.Settings
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AppBlockerModule : Module() {
  private var isLocked: Boolean = false
  private var blockedPackages: List<String> = emptyList()
  private var duration: Int = 0
  
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React context missing" }
  
  override fun definition() = ModuleDefinition {
    Name("AppBlocker")

    Events("onLockStateChange", "onNfcTagScanned")

    AsyncFunction("startBlocking") { packageNames: List<String>, durationMs: Int ->
      blockedPackages = packageNames
      duration = durationMs
      isLocked = true
      Log.d("AppBlocker", "Blocking started, duration: $durationMs, for: $packageNames")
        
      val serviceIntent = Intent(context, BlockerService::class.java).apply {
        putStringArrayListExtra(BlockerService.EXTRA_BLOCKED_PACKAGES, ArrayList(packageNames))
      }
      
      context.startForegroundService(serviceIntent)
      
      sendEvent("onLockStateChange", mapOf("isLocked" to true))
      return@AsyncFunction true
    }
    
    AsyncFunction("stopBlocking") {
      blockedPackages = emptyList()
      isLocked = false
      Log.d("AppBlocker", "Blocking stopped")
      
      val serviceIntent = Intent(context, BlockerService::class.java)
      context.stopService(serviceIntent)
      
      sendEvent("onLockStateChange", mapOf("isLocked" to false))
      return@AsyncFunction true
    }

    AsyncFunction("hasUsageStatsPermission") {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      val mode = appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      )
      return@AsyncFunction mode == AppOpsManager.MODE_ALLOWED
    }

    AsyncFunction("openUsageStatsSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)      
    }

    AsyncFunction("hasOverlayPermission") {
      return@AsyncFunction Settings.canDrawOverlays(context)
    }

    AsyncFunction("openOverlaySettings") {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION, 
        Uri.parse("package:" + context.packageName)
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
    }
  }
}
