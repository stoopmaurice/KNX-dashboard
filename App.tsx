import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from './src/store';
import { tunnel } from './src/knx/tunnel';
import { colors } from './src/theme';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { SendScreen } from './src/screens/SendScreen';
import { MonitorScreen } from './src/screens/MonitorScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '▦' },
  { id: 'send', label: 'Verzenden', icon: '➤' },
  { id: 'monitor', label: 'Monitor', icon: '≋' },
  { id: 'settings', label: 'Instellingen', icon: '⚙︎' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const store = useStore();
  const [tab, setTab] = useState<TabId>('dashboard');
  const storeRef = useRef(store);
  storeRef.current = store;

  // Na verbinden: alle status-adressen uitlezen
  useEffect(() => {
    tunnel.onConnected = () => storeRef.current.statusAddresses().forEach((ga) => tunnel.read(ga));
  }, []);

  // Automatisch verbinden bij opstart en bij terugkeren naar de app
  useEffect(() => {
    if (!store.loaded) return;
    const s = storeRef.current.settings;
    if (s.autoConnect && tunnel.status !== 'connected') tunnel.connect(s.host, s.port);

    const sub = AppState.addEventListener('change', (state) => {
      const cur = storeRef.current.settings;
      if (state === 'active' && cur.autoConnect && tunnel.status !== 'connected' && tunnel.status !== 'connecting') {
        tunnel.connect(cur.host, cur.port);
      } else if (state === 'background') {
        tunnel.disconnect(); // iOS pauzeert UDP op de achtergrond
      }
    });
    return () => sub.remove();
  }, [store.loaded]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
        {tab === 'dashboard' && <DashboardScreen />}
        {tab === 'send' && <SendScreen />}
        {tab === 'monitor' && <MonitorScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border }}>
        <View style={{ flexDirection: 'row' }}>
          {TABS.map((t) => (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
              <Text style={{ fontSize: 20, color: tab === t.id ? colors.accent : colors.muted }}>{t.icon}</Text>
              <Text style={{ fontSize: 11, color: tab === t.id ? colors.accent : colors.muted }}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}
