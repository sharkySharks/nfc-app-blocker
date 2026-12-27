import ExpoModulesCore

public class AppBlockerModule: Module {
  private var isLocked: Bool = false
  private var blockedPackages: [String] = []
  
  public func definition() -> ModuleDefinition {
    Name("AppBlocker")

    Events("onLockStateChange", "onNfcTagScanned")

    AsyncFunction("startBlocking") { (packageNames: [String], durationMs: Int) -> Bool in
      self.blockedPackages = packageNames
      print("Duration: \(durationMs)")
      self.isLocked = true
      print("AppBlocker: Blocking started, duration: \(durationMs), for: \(packageNames)")
      
      self.sendEvent("onLockStateChange", [
        "isLocked": true
      ])
      return true
    }

    AsyncFunction("stopBlocking") { () -> Bool in
      self.blockedPackages = []
      self.isLocked = false
      print("AppBlocker: Blocking stopped")

      self.sendEvent("onLockStateChange", ["isLocked": false])
      return true
    }
  }
}
