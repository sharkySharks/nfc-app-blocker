import React, { useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MultiSelect } from 'react-native-element-dropdown';
import AppBlocker from './modules/app-blocker/src/AppBlockerModule';
import { InstalledApp } from './modules/app-blocker/src/AppBlocker.types';
import { useProfiles } from './src/hooks/useProfiles';
import { DURATION_OPTIONS } from './src/types/profile';
import { useNfcScanner } from './src/hooks/useNfcScanner';
import { styles } from './src/styles/appStyles';

const EMERGENCY_WAIT_SECONDS = 60;

export default function App() {
  const { 
    profiles, 
    activeProfile,
    selectProfile, 
    updateActiveProfile, 
    createProfile,
    deleteActiveProfile,
    hydrateLockedPackages 
  } = useProfiles();

  const [isLinkingTag, setIsLinkingTag] = useState(false);

  const [showNewProfileModal, setShowNewProfileModal] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  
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
        if (activeProfile.blockedPackages.length === 0) return;

        if (Platform.OS === 'android' && Platform.Version >= 33) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
        }

        const durationMs =
          activeProfile.durationMinutes !== null
            ? activeProfile.durationMinutes * 60 * 1000
            : null;

        await AppBlocker.startBlocking(activeProfile.blockedPackages, durationMs);
        await syncNativeState();
      } else {
        await AppBlocker.stopBlocking();
      }
    } catch (error) {
      console.error('Failed to toggle blocker:', error);
    }
  };

  const handleTagScanned = async (tagId: string) => {
    // Mode 1: Linking a physical NFC tag to the currently selected profile
    if (isLinkingTag) {
      setIsLinkingTag(false);
      if (activeProfile.tagIds.includes(tagId)) {
        Alert.alert('Already Linked', `Tag ${tagId} is already linked to "${activeProfile.name}"`);
        return;
      }
      updateActiveProfile({ tagIds: [...activeProfile.tagIds, tagId] });
      Alert.alert('NFC Tag Linked', `Tag ${tagId} is now linked to "${activeProfile.name}"`);
      return;
    }

    // Mode 2: Currently LOCKED -> unlock if this tag belongs to ANY saved profile
    if (isLocked) {
      const matchingProfile = profiles.find((p) => p.tagIds.includes(tagId));
      if (matchingProfile) {
        await AppBlocker.stopBlocking();
      } else {
        Alert.alert('Unrecognized Tag', `Tag ${tagId} is not linked to any profile.`);
      }
      return;
    }

    //Mode 3: Currently UNLOCKED -> select and lock the matching profile
    const targetProfile = profiles.find((p) => p.tagIds.includes(tagId));
    if (!targetProfile) {
      Alert.alert('Unlinked Tag', `Tag "Link NFC Tag" first to bind tag ${tagId} to a profile`);
      return;
    }
    if (targetProfile.blockedPackages.length === 0) {
      Alert.alert('No Apps Selected', `Profile "${targetProfile.name}" has no apps selected to block.`);
      return;
    }

    selectProfile(targetProfile.id);

    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }

    const durationMs = targetProfile.durationMinutes !== null ? targetProfile.durationMinutes * 60 * 1000 : null;

    await AppBlocker.startBlocking(targetProfile.blockedPackages, durationMs);
    await syncNativeState();
  };

  const { nfcSupported, nfcEnabled } = useNfcScanner(!showNewProfileModal, handleTagScanned)

  return (
    <View style={[styles.container, isLocked && styles.containerLocked]}>
      {/* Profile Selector Bar */}
      <View style={styles.profileBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.profileScroll}
        >
          {profiles.map((p) => {
            const selected = p.id === activeProfile.id;
            return (
              <Pressable
                key={p.id}
                disabled={isLocked}
                onPress={() => selectProfile(p.id)}
                style={[
                  styles.profileChip,
                  selected && styles.profileChipActive,
                  isLocked && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.profileChipText,
                    selected && styles.profileChipTextActive,
                  ]}
                >
                  {p.name}
                </Text>
              </Pressable>
            );
          })}

          {!isLocked && (
            <Pressable
              style={styles.addProfileChip}
              onPress={() => setShowNewProfileModal(true)}
            >
              <Text style={styles.addProfileText}>+ New Profile</Text>
            </Pressable>
          )}
        </ScrollView>

        {!isLocked && activeProfile.id !== 'default' && (
          <Pressable onPress={deleteActiveProfile}>
            <Text style={styles.deleteProfileText}>Delete "{activeProfile.name}"</Text>
          </Pressable>
        )}
      </View>

      {/* New Profile Modal */}
      <Modal
        visible={showNewProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewProfileModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Profile</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., Work, Sleep, Study"
              placeholderTextColor="#777"
              value={newProfileName}
              onChangeText={setNewProfileName}
              autoFocus
            />
            <View style={styles.modalRow}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setNewProfileName('');
                  setShowNewProfileModal(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveButton}
                onPress={() => {
                  createProfile(newProfileName);
                  setNewProfileName('');
                  setShowNewProfileModal(false);
                }}
              >
                <Text style={styles.buttonText}>Create</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
          value={activeProfile.blockedPackages}
          onChange={(items) => updateActiveProfile({ blockedPackages: items })}
          selectedStyle={styles.selectedChip}
        />
      </View>

      {/* Duration Pills */}
      <View style={styles.durationRow}>
        {DURATION_OPTIONS.map((opt) => {
          const active = activeProfile.durationMinutes === opt.minutes;
          return (
            <Pressable
              key={opt.label}
              disabled={isLocked}
              onPress={() => updateActiveProfile({ durationMinutes: opt.minutes })}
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
      
      {/* NFC Tag Linking & Status */}
      {nfcSupported && (
        <View style={styles.nfcBox}>
          {!nfcEnabled ? (
            <Text style={styles.nfcWarning}>
              NFC is turned off in Android Settings. Turn it on to scan tags.
            </Text>
          ) : (
            <>
              <Text style={styles.nfcInfo}>
                Linked NFC Tags: {activeProfile.tagIds.length}
              </Text>

              {!isLocked && (
                <View style={styles.nfcButtonRow}>
                  <Pressable
                    style={[styles.nfcButton, isLinkingTag && styles.nfcButtonActive]}
                    onPress={() => setIsLinkingTag((prev) => !prev)}
                  >
                    <Text style={styles.buttonText}>
                      {isLinkingTag ? 'Hold NFC Tag to Phone... (Cancel)' : 'Link NFC Tag'}
                    </Text>
                  </Pressable>

                  {activeProfile.tagIds.length > 0 && (
                    <Pressable
                      style={styles.clearTagsButton}
                      onPress={() => updateActiveProfile({ tagIds: [] })}
                    >
                      <Text style={styles.clearTagsText}>Clear</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </>
          )}
        </View>
      )}
      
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
            !isLocked && activeProfile.blockedPackages.length === 0 && styles.buttonDisabled,
          ]}
          disabled={!isLocked && activeProfile.blockedPackages.length === 0}
          onPress={handleToggleLock}
        >
          <Text style={styles.buttonText}>
            {isLocked ? 'DEV: Instant Unlock' : `LOCK APPS (${activeProfile.blockedPackages.length})`}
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
