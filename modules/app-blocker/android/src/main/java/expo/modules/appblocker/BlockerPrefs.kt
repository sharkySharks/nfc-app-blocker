package expo.modules.appblocker

import android.content.Context
import android.os.SystemClock

object BlockerPrefs {
    private const val PREFS_NAME = "app_blocker_prefs"
    private const val KEY_IS_LOCKED = "is_locked"
    private const val KEY_PACKAGES = "blocked_packages"
    private const val KEY_END_ELAPSED_MS = "end_elapsed_ms"
    private const val KEY_END_WALL_MS = "end_wall_ms"
    
    fun saveSession(context: Context, packages: List<String>, durationMs: Long?) {
        val endElapsed = if (durationMs != null && durationMs > 0) {
            SystemClock.elapsedRealtime() + durationMs
        } else -1L
        val endWall = if (durationMs != null && durationMs > 0) {
            System.currentTimeMillis() + durationMs
        } else -1L
        
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
            .putBoolean(KEY_IS_LOCKED, true)
            .putStringSet(KEY_PACKAGES, packages.toSet())
            .putLong(KEY_END_ELAPSED_MS, endElapsed)
            .putLong(KEY_END_WALL_MS, endWall)
            .apply()
    }
    
    fun clearSession(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        .putBoolean(KEY_IS_LOCKED, false)
        .remove(KEY_PACKAGES)
        .putLong(KEY_END_ELAPSED_MS, -1L)
        .putLong(KEY_END_WALL_MS, -1L)
        .apply()
    }
    
    fun isLocked(context: Context): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_IS_LOCKED, false)
    }
    
    fun hasActiveSession(context: Context): Boolean {
        if (!isLocked(context)) return false
        
        val endElapsed = getEndElapsedMs(context)
        if (endElapsed != null && SystemClock.elapsedRealtime() >= endElapsed) {
            clearSession(context)
            return false
        }
        return true 
    }
    
    fun getBlockedPackages(context: Context): Set<String> {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getStringSet(KEY_PACKAGES, emptySet()) ?: emptySet()
    }
    
    fun getEndElapsedMs(context: Context): Long? {
        val value = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_END_ELAPSED_MS, -1L)
        return if (value > 0) value else null
    }
    
    fun getEndWallMs(context: Context): Long? {
        val value = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_END_WALL_MS, -1L)
        return if (value > 0) value else null
    }
}