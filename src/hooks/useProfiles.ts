import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { BlockingProfile, DEFAULT_PROFILE } from '../types/profile';

export const PROFILES_STORAGE_KEY = '@blocking_profiles_v1';
export const ACTIVE_ID_STORAGE_KEY = '@active_profile_id_v1';

export function useProfiles() {
  const [profiles, setProfiles] = useState<BlockingProfile[]>([DEFAULT_PROFILE]);
  const [activeProfileId, setActiveProfileId] = useState<string>('default');

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? DEFAULT_PROFILE;

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PROFILES_STORAGE_KEY),
      AsyncStorage.getItem(ACTIVE_ID_STORAGE_KEY),
    ])
      .then(([rawProfiles, savedActiveId]) => {
        if (rawProfiles) {
          const parsed = JSON.parse(rawProfiles);
          const list: BlockingProfile[] = Array.isArray(parsed) ? parsed : [parsed];
          if (list.length > 0) {
            setProfiles(list.map(p => ({ ...DEFAULT_PROFILE, ...p })))
          }
        }
        if (savedActiveId) {
          setActiveProfileId(savedActiveId);
        }
      })
      .catch((err) => console.error('Failed to load profiles:', err));
  }, []);

  const persistProfiles = (nextProfiles: BlockingProfile[]) => {
    setProfiles(nextProfiles);
    AsyncStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(nextProfiles))
      .catch((err) => console.error('Failed to save profiles:', err));
  };

  const selectProfile = (id: string) => {
    setActiveProfileId(id);
    AsyncStorage.setItem(ACTIVE_ID_STORAGE_KEY, id).catch((err) =>
      console.error('Failed to save active prodile Id:', err)
    );
  };

  const updateActiveProfile = (updates: Partial<BlockingProfile>) => {
    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id ? { ...p, ...updates } : p
    );
    persistProfiles(nextProfiles);
  };

  const createProfile = (name: string) => {
    const trimmed = name.trim();
    if(!trimmed) return;
    const created: BlockingProfile = {
      id: Date.now().toString(),
      name: trimmed,
      blockedPackages: [],
      durationMinutes: null,
      tagIds: [],
    };

    persistProfiles([...profiles, created]);
    selectProfile(created.id);
  };

  const deleteActiveProfile = () => {
    if (activeProfile.id === 'default') return;
    const remaining = profiles.filter((p) => p.id !== activeProfile.id);
    persistProfiles(remaining);
    selectProfile(remaining[0]?.id ?? 'default');
  }


  const hydrateLockedPackages = (lockedPackages: string[]) => {
    if (lockedPackages.length === 0) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfileId ? { ...p, blockedPackages: lockedPackages } : p
      )
    );
  };

  return { 
    profiles, 
    activeProfile,
    selectProfile,
    updateActiveProfile,
    createProfile,
    deleteActiveProfile,
    hydrateLockedPackages,
  };
}
