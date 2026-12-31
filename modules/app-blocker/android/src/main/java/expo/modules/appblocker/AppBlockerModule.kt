package expo.modules.appblocker

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.nfc.NfcAdapter
import android.nfc.Tag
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

    AsyncFunction("startBlocking") { packageNames: List<String>, durationMs: Double? ->
      Log.d("AppBlocker", "Blocking started, duration: $durationMs, for: $packageNames")
      
      BlockerPrefs.saveSession(context, packageNames, durationMs?.toLong())
        
      val serviceIntent = Intent(context, BlockerService::class.java).apply {
        putStringArrayListExtra(BlockerService.EXTRA_BLOCKED_PACKAGES, ArrayList(packageNames))
      }
      
      context.startForegroundService(serviceIntent)
      
      sendEvent("onLockStateChange", mapOf("isLocked" to true))
      return@AsyncFunction true
    }
    
    AsyncFunction("stopBlocking") {
      Log.d("AppBlocker", "Blocking stopped")
      
      BlockerPrefs.clearSession(context)
      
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
    
    AsyncFunction("getLockStatus") {
      val active = BlockerPrefs.hasActiveSession(context)
      if (!active) {
        context.stopService(Intent(context, BlockerService::class.java))
      }
      
      return@AsyncFunction mapOf(
        "isLocked" to active,
        "blockedPackages" to if (active) BlockerPrefs.getBlockedPackages(context).toList() else emptyList<String>(),
        "endTimeWallClockMs" to if (active) BlockerPrefs.getEndWallMs(context) else null
      )
    }
    
    AsyncFunction("getInstalledApps") {
      val pm = context.packageManager
      val intent = Intent(Intent.ACTION_MAIN, null).apply {
        addCategory(Intent.CATEGORY_LAUNCHER)
      }
      val resolveInfos = pm.queryIntentActivities(intent, 0)
      Log.d("AppBlocker", "Total launchable apps found: ${resolveInfos.size}")
      val summary = resolveInfos.joinToString("\n") { info ->
        "${info.loadLabel(pm)} -> ${info.activityInfo?.packageName}"
      }
      Log.d("AppBlocker", "Apps:\n$summary")
      
      val apps = resolveInfos
        .mapNotNull { info ->
          val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
          if (pkg == context.packageName) return@mapNotNull null
          
          mapOf(
            "label" to info.loadLabel(pm).toString(),
            "packageName" to pkg
          )
        }
        .distinctBy { it["packageName"] }
        .sortedBy { it["label"]?.lowercase() }
      
      return@AsyncFunction apps
    }
    
    Function("isNfcAvailable") {
      val context = appContext.reactContext ?: return@Function false
      NfcAdapter.getDefaultAdapter(context) != null
    }
    
    Function("isNfcEnabled") {
      val context = appContext.reactContext ?: return@Function false
      NfcAdapter.getDefaultAdapter(context)?.isEnabled == true
    }
    
    Function("startNfcScan") {
      val activity = appContext.currentActivity ?: return@Function false
      val adapter = NfcAdapter.getDefaultAdapter(activity) ?: return@Function false
      
      val flags = NfcAdapter.FLAG_READER_NFC_A or
        NfcAdapter.FLAG_READER_NFC_B or
        NfcAdapter.FLAG_READER_NFC_F or
        NfcAdapter.FLAG_READER_NFC_V
        
        adapter.enableReaderMode(
          activity, 
          { tag: Tag ->
            val hexId = tag.id.joinToString(":") { "%02X".format(it) }
            sendEvent("onNfcTagScanned", mapOf("tagId" to hexId))
          },
          flags, 
          null
        )
        true
    }
    
    Function("stopNfcScan") {
      val activity = appContext.currentActivity ?: return@Function false
      val adapter = NfcAdapter.getDefaultAdapter(activity) ?: return@Function false
      adapter.disableReaderMode(activity)
      true 
    }
  }
}
