import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-18 left-3 right-3 z-40 mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-medium text-amber-50 shadow-lg sm:left-auto sm:right-4 sm:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Modalità offline attiva · Dati salvati sul dispositivo</span>
    </div>
  );
};
