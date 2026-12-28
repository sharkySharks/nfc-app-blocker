import React, { useEffect, useState } from 'react';
import {
  AppState,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { MultiSelect } from 'react-native-element-dropdown';
import AppBlocker from './modules/app-blocker/src/AppBlockerModule';
import { InstalledApp } from './modules/app-blocker/src/AppBlocker.types';
import { useProfiles } from './src/hooks/useProfiles';
import { DURATION_OPTIONS } from './src/types/profile';
import { styles } from './src/styles/appStyles';

const EMERGENCY_WAIT_SECONDS = 60;

export default function App() {
  const { profile, updateProfile, hydrateLockedPackages } = useProfiles();

  const [isLocked, setIsLocked] = useState(false);
  const [endTimeMs, setEndTimeMs] = useState<number | null>(null);
  const [remainingText, setRemainingText] = useState<string>('');

  const [hasUsageAccess, setHasUsageAccess] = useState(false);
  const [hasOverlay, setHasOverlay] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);

  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencySecondsLeft, setEmergencySecondsLeft] = useState(EMERGENCY_WAIT_SECONDS);

  const syncNativeState = async () => {
    const [usage, overlay, status] = await Promise.all([
      AppBlocker.hasUsageStatsPermission(),
      AppBlocker.hasOverlayPermission(),
      AppBlocker.getLockStatus(),
    ]);
    setHasUsageAccess(usage);
    setHasOverlay(overlay);
    setIsLocked(status.isLocked);
    setEndTimeMs(status.endTimeWallClockMs);

    if (status.isLocked && status.blockedPackages.length > 0) {
      hydrateLockedPackages(status.blockedPackages);
    }
  };

  useEffect(() => {
    AppBlocker.getInstalledApps()
      .then(setInstalledApps)
      .catch((err) => console.error('Failed to load installed apps:', err));

    syncNativeState();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncNativeState();
      }
    });

    const lockSub = AppBlocker.addListener('onLockStateChange', (event) => {
      setIsLocked(event.isLocked);
      if (!event.isLocked) setEndTimeMs(null);
    });

    return () => {
      appStateSub.remove();
      lockSub.remove();
    };
  }, []);

  // 1-second countdown display when a timed session is active
  useEffect(() => {
    if (!isLocked || !endTimeMs) {
      setRemainingText('');
      return;
    }

    const updateCountdown = () => {
      const diffMs = endTimeMs - Date.now();
      if (diffMs <= 0) {
        setRemainingText('00:00');
        syncNativeState();
        return;
      }
      const totalSeconds = Math.ceil(diffMs / 1000);
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      setRemainingText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [isLocked, endTimeMs]);

  // 60-second friction countdown for the Emergency Hatch
  useEffect(() => {
    if (!showEmergencyModal) {
      setEmergencySecondsLeft(EMERGENCY_WAIT_SECONDS);
      return;
    }

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        setEmergencySecondsLeft(EMERGENCY_WAIT_SECONDS);
      }
    });

    const interval = setInterval(() => {
      setEmergencySecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setShowEmergencyModal(false);
          AppBlocker.stopBlocking();
          return EMERGENCY_WAIT_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [showEmergencyModal]);

  const handleToggleLock = async () => {
    try {
      if (!isLocked) {
        if (profile.blockedPackages.length === 0) return;

        if (Platform.OS === 'android' && Platform.Version >= 33) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
        }

        const durationMs =
          profile.durationMinutes !== null
            ? profile.durationMinutes * 60 * 1000
            : null;

        await AppBlocker.startBlocking(profile.blockedPackages, durationMs);
        await syncNativeState();
      } else {
        await AppBlocker.stopBlocking();
      }
    } catch (error) {
      console.error('Failed to toggle blocker:', error);
    }
  };

  return (
    <View style={[styles.container, isLocked && styles.containerLocked]}>
      <Text style={styles.title}>Profile: {profile.name}</Text>

      {(!hasUsageAccess || !hasOverlay) && (
        <View style={styles.permissionsBox}>
          {!hasUsageAccess && (
            <Pressable
              style={styles.permButton}
              onPress={() => AppBlocker.openUsageStatsSettings()}
            >
              <Text style={styles.buttonText}>Grant Usage Access</Text>
            </Pressable>
          )}
          {!hasOverlay && (
            <Pressable
              style={styles.permButton}
              onPress={() => AppBlocker.openOverlaySettings()}
            >
              <Text style={styles.buttonText}>Grant Overlay Permission</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Multi-Select App Picker */}
      <View style={styles.section}>
        <MultiSelect
          style={styles.dropdown}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          inputSearchStyle={styles.inputSearchStyle}
          data={installedApps}
          labelField="label"
          valueField="packageName"
          placeholder="Select apps to block"
          searchPlaceholder="Search apps..."
          search
          disable={isLocked}
          value={profile.blockedPackages}
          onChange={(items) => updateProfile({ blockedPackages: items })}
          selectedStyle={styles.selectedChip}
        />
      </View>

      {/* Duration Pills */}
      <View style={styles.durationRow}>
        {DURATION_OPTIONS.map((opt) => {
          const active = profile.durationMinutes === opt.minutes;
          return (
            <Pressable
              key={opt.label}
              disabled={isLocked}
              onPress={() => updateProfile({ durationMinutes: opt.minutes })}
              style={[
                styles.pill,
                active && styles.pillActive,
                isLocked && styles.buttonDisabled,
              ]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.status}>
        {isLocked ? 'Status: LOCKED' : 'Status: UNLOCKED'}
      </Text>

      {isLocked && (
        <Text style={styles.timerText}>
          {endTimeMs ? `Time Remaining: ${remainingText}` : 'Locked until NFC scan'}
        </Text>
      )}

      {/* Primary Action: Lock button (or instant unlock while in __DEV__ mode) */}
      {(!isLocked || __DEV__) && (
        <Pressable
          style={[
            styles.button,
            isLocked ? styles.unlockButton : styles.lockButton,
            !isLocked && profile.blockedPackages.length === 0 && styles.buttonDisabled,
          ]}
          disabled={!isLocked && profile.blockedPackages.length === 0}
          onPress={handleToggleLock}
        >
          <Text style={styles.buttonText}>
            {isLocked ? 'DEV: Instant Unlock' : `LOCK APPS (${profile.blockedPackages.length})`}
          </Text>
        </Pressable>
      )}

      {/* Production Emergency Hatch: Always available when locked */}
      {isLocked && (
        <Pressable
          style={styles.emergencyButton}
          onPress={() => setShowEmergencyModal(true)}
        >
          <Text style={styles.emergencyText}>Emergency Unlock</Text>
        </Pressable>
      )}

      {/* 60-Second Friction Modal */}
      <Modal
        visible={showEmergencyModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmergencyModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Emergency Unlock</Text>
            <Text style={styles.modalBody}>
              Stay on this screen until the timer finishes. Leaving or canceling resets the clock.
            </Text>
            <Text style={styles.modalCountdown}>{emergencySecondsLeft}s</Text>

            <Pressable
              style={styles.cancelButton}
              onPress={() => setShowEmergencyModal(false)}
            >
              <Text style={styles.cancelButtonText}>Never Mind, Stay Locked</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
