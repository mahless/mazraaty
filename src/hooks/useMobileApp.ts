import { useEffect, useState } from 'react';

export const useMobileApp = (
  _activeTab: string,
  _setActiveTab: (tab: any) => void,
  _modalsOpen: boolean,
  _closeModals: () => void
) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
};
