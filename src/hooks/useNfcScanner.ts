import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AppBlocker from '../../modules/app-blocker/src/AppBlockerModule';

export function useNfcScanner(
    enabled: boolean, 
    onTagScanned: (tagId: string) => void
) {
    const [nfcSupported] = useState(() => AppBlocker.isNfcAvailable());
    const [nfcEnabled, setNfcEnabled] = useState(() => AppBlocker.isNfcEnabled());
    const [lastTagId, setLastTagId] = useState<string | null>(null);

    const callbackRef = useRef(onTagScanned);
    
    useEffect(() => {
        if (!nfcSupported || !enabled) return;
        
        const startReader = () => {
            const active = AppBlocker.isNfcEnabled();
            setNfcEnabled(active);
            if (active) {
                AppBlocker.startNfcScan();
            }
        };

        startReader();

        const tagSub = AppBlocker.addListener('onNfcTagScanned', ({ tagId }) => {
            setLastTagId(tagId);
            callbackRef.current(tagId);
        });

        const appStateSub = AppState.addEventListener('change', (state) => {
            if (state == 'active') {
                startReader();
            } else {
                AppBlocker.stopNfcScan();
            }
        });

        return () => {
            tagSub.remove();
            appStateSub.remove();
            AppBlocker.stopNfcScan();
        }; 
    }, [enabled, nfcSupported, onTagScanned]);

    return { nfcSupported, nfcEnabled, lastTagId };
}