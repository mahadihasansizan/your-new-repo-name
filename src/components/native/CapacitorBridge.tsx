'use client';

import { useEffect, useState, createContext, useContext } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { App } from '@capacitor/app';
import { Network, ConnectionStatus } from '@capacitor/network';
import { Keyboard } from '@capacitor/keyboard';

interface CapacitorContextType {
  isNative: boolean;
  platform: string;
  isOnline: boolean;
  keyboardHeight: number;
}

const CapacitorContext = createContext<CapacitorContextType>({
  isNative: false,
  platform: 'web',
  isOnline: true,
  keyboardHeight: 0,
});

export const useCapacitor = () => useContext(CapacitorContext);

interface CapacitorBridgeProps {
  children: React.ReactNode;
}

export default function CapacitorBridge({ children }: CapacitorBridgeProps) {
  const [isNative] = useState(() => Capacitor.isNativePlatform());
  const [platform] = useState(() => Capacitor.getPlatform());
  const [isOnline, setIsOnline] = useState(true);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const initializeCapacitor = async () => {
      if (!isNative) {
        setInitialized(true);
        return;
      }

      try {
        await StatusBar.setStyle({ style: Style.Light });
        await StatusBar.setBackgroundColor({ color: '#2F855A' });
      } catch (e) {
        console.log('StatusBar not available:', e);
      }

      try {
        const status = await Network.getStatus();
        setIsOnline(status.connected);
        Network.addListener('networkStatusChange', (status: ConnectionStatus) => {
          setIsOnline(status.connected);
        });
      } catch (e) {
        console.log('Network plugin not available:', e);
      }

      try {
        Keyboard.addListener('keyboardWillShow', (info) => {
          setKeyboardHeight(info.keyboardHeight);
        });
        Keyboard.addListener('keyboardWillHide', () => {
          setKeyboardHeight(0);
        });
      } catch (e) {
        console.log('Keyboard plugin not available:', e);
      }

      try {
        App.addListener('backButton', ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            App.exitApp();
          }
        });
      } catch (e) {
        console.log('App plugin not available:', e);
      }

      try {
        await SplashScreen.hide();
      } catch (e) {
        console.log('SplashScreen not available:', e);
      }

      setInitialized(true);
    };

    initializeCapacitor();

    return () => {
      if (isNative) {
        Network.removeAllListeners();
        Keyboard.removeAllListeners();
        App.removeAllListeners();
      }
    };
  }, [isNative]);

  if (!initialized && isNative) {
    return null;
  }

  return (
    <CapacitorContext.Provider value={{ isNative, platform, isOnline, keyboardHeight }}>
      {!isOnline && isNative && (
        <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-white text-center py-2 z-[99999] text-sm">
          You are offline. Some features may not be available.
        </div>
      )}
      <div style={{ paddingBottom: keyboardHeight > 0 ? keyboardHeight : 0 }}>
        {children}
      </div>
    </CapacitorContext.Provider>
  );
}
