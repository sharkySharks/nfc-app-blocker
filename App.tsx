import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AppBlocker from './modules/app-blocker/src/AppBlockerModule';

export default function App() {
  const [isLocked, setIsLocked] = useState(false);
  

  useEffect(() => {
    const subscription = AppBlocker.addListener('onLockStateChange', (event) => {
      setIsLocked(event.isLocked);
    });
    return () => subscription.remove();
  }, []);
  const handleToggleLock = async () => {
    try {
      if (!isLocked) {
        await AppBlocker.startBlocking(['com.facebook.katana', 'com.instagram.android']);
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
      <Text style={styles.status}>
        {isLocked ? 'Status: LOCKED' : 'Status: UNLOCKED'}
      </Text>
      <Pressable style={[styles.button, isLocked ? styles.unlockButton : styles.lockButton]} onPress={handleToggleLock}>
        <Text style={styles.buttonText}>
          {isLocked ? 'UNLOCK APPS' : 'LOCK APPS'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  containerLocked: {
    backgroundColor: '#1a1a1a',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#888',
  },
  status: {
    fontSize: 28,
    fontWeight: '800',
    color: '#d9534f',
  },
  button: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 10,
    marginTop: 12,
  },
  lockButton: {
    backgroundColor: '#111',
  },
  unlockButton: {
    backgroundColor: '#2e7d32',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
