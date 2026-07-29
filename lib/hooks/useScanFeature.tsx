import { useCallback, useEffect, useState } from 'react';

const LOCAL_STORAGE_KEY = 'enableScanFeature';

export default function useScanFeature(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabledState] = useState<boolean>(false);

  useEffect(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored !== null) {
      setEnabledState(stored === 'true');
    }
  }, []);

  const setEnabled = useCallback((value: boolean) => {
    setEnabledState(value);
    localStorage.setItem(LOCAL_STORAGE_KEY, value ? 'true' : 'false');
  }, []);

  return [enabled, setEnabled];
}
