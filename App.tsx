import React, { useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MultiSelect } from 'react-native-element-dropdown';
import AppBlocker from './modules/app-blocker/src/AppBlockerModule';
import { InstalledApp } from './modules/app-blocker/src/AppBlocker.types';

export default function App() {
  const [isLocked, setIsLocked] = useState(false);
  const [hasUsageAccess, setHasUsageAccess] = useState(false);
  const [hasOverlay, setHasOverlay] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);

  const checkPermissions = async () => {
    const usage = await AppBlocker.hasUsageStatsPermission();
    const overlay = await AppBlocker.hasOverlayPermission();
    setHasUsageAccess(usage);
    setHasOverlay(overlay);
  };

  useEffect(() => {
    checkPermissions();

    AppBlocker.getInstalledApps()
      .then(setInstalledApps)
      .catch((err) => console.error('Failed to load installed apps:', err));
    
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkPermissions();
      }
    });
    
    const lockSub = AppBlocker.addListener('onLockStateChange', (event) => {
      setIsLocked(event.isLocked);
    });

    return () => {
      appStateSub.remove();
      lockSub.remove();
    };
  }, []);

  const handleToggleLock = async () => {
    try {
      if (!isLocked) {
        if (selectedPackages.length === 0) return;

        if (Platform.OS === 'android' && Platform.Version >= 33) {
          await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        }
        await AppBlocker.startBlocking(selectedPackages, 5000);
      } else {
        await AppBlocker.stopBlocking();
      }
    } catch (error) { 
      console.error('Failed to toggle blocker:', error);
    }
  };

  return (
    <View style={[styles.container, isLocked && styles.containerLocked]}>
      <Text style={styles.title}>App Blocker</Text>

      {/* Permission Check & Setup Controls */}
      <View style={styles.permissionsBox}>
        <Text style={styles.permText}>Permissions</Text>
        <Text style={styles.permText}>
          Usage Access: {hasUsageAccess ? 'GRANTED' : 'MISSING'}
        </Text>
        
        <Pressable style={styles.permButton} onPress={() => AppBlocker.openUsageStatsSettings()}>
          <Text style={styles.buttonText}> {hasUsageAccess ? 'Ungrant' : 'Grant'} Usage Access</Text>
        </Pressable>

        <Text style={styles.permText}>
          Display Over Apps: {hasOverlay ? 'GRANTED' : 'MISSING'}
        </Text>
        <Pressable style={styles.permButton} onPress={() => AppBlocker.openOverlaySettings()}>
          <Text style={styles.buttonText}>{hasOverlay ? 'Ungrant' : 'Grant'} Overlay Permission</Text>
        </Pressable>
      </View>
      
      {/* Multi-Select App Picker (disabled while locked) */}
      <View style={styles.dropdownWrapper}>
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
          value={selectedPackages}
          onChange={(items) => setSelectedPackages(items)}
          selectedStyle={styles.selectedChip}
        />
      </View>
      
      <Text style={styles.status}>
        {isLocked ? 'Status: LOCKED' : 'Status: UNLOCKED'}
      </Text>
      {/* Always allow locking from the UI; only allow button-unlocking in dev builds */}
      {(!isLocked || __DEV__) && (
      <Pressable style={[styles.button, isLocked ? styles.unlockButton : styles.lockButton]} onPress={handleToggleLock}>
        <Text style={styles.buttonText}>
          {isLocked ? 'UNLOCK APPS' : 'LOCK APPS'}
        </Text>
      </Pressable>  
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  containerLocked: { backgroundColor: '#1a1a1a' },
  title: { fontSize: 24, fontWeight: '700', color: '#888' },
  permissionsBox: { width: '100%', padding: 16, backgroundColor: '#fff', borderRadius: 10, gap: 10, alignItems: 'center' },
  permText: { fontSize: 16, fontWeight: '600', color: '#333' },
  permButton: { backgroundColor: '#0277bd', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  dropdownWrapper: { width: '100%' },
  dropdown: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: '#ddd' },
  placeholderStyle: { fontSize: 16, color: '#888' },
  selectedTextStyle: { fontSize: 13, color: '#111' },
  inputSearchStyle: { height: 40, fontSize: 15, borderRadius: 8 },
  selectedChip: { borderRadius: 8, backgroundColor: '#e0e0e0' },
  status: { fontSize: 28, fontWeight: '800', color: '#d9534f' },
  button: { paddingHorizontal: 28, paddingVertical: 16, borderRadius: 10 },
  lockButton: { backgroundColor: '#111' },
  unlockButton: { backgroundColor: '#2e7d32' },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});