package expo.modules.appblocker

import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AppBlockerModule : Module() {
  private var isLocked: Boolean = false
  private var blockedPackages: List<String> = emptyList()
  
  override fun definition() = ModuleDefinition {
    Name("AppBlocker")

    Events("onLockStateChange", "onNfcTagScanned")

    AsyncFunction("startBlocking") { packageNames: List<String> ->
      blockedPackages = packageNames
      isLocked = true
      Log.d("AppBlocker", "Blocking started for: $packageNames")
        
      sendEvent("onLockStateChange", mapOf(
        "isLocked" to true
      ))
      return@AsyncFunction true
    }
    
    AsyncFunction("stopBlocking") {
      blockedPackages = emptyList()
      isLocked = false
      Log.d("AppBlocker", "Blocking stopped")
      
      sendEvent("onLockStateChange", mapOf("isLocked" to false))
      return@AsyncFunction true
    }
  }
}
