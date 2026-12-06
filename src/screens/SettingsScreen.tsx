import React, { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import { colors, ui } from '../theme';
import { SAMPLE_TILES, Tile, useStore } from '../store';
import { Button, ConnectionBanner } from '../components/common';

export function SettingsScreen() {
  const store = useStore();
  const [host, setHost] = useState(store.settings.host);
  const [port, setPort] = useState(String(store.settings.port));
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  useEffect(() => {
    setHost(store.settings.host);
    setPort(String(store.settings.port));
  }, [store.settings.host, store.settings.port]);

  const save = () => {
    const p = parseInt(port, 10);
    store.setSettings({ ...store.settings, host: host.trim(), port: Number.isFinite(p) ? p : 3671 });
  };

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText) as Tile[];
      if (!Array.isArray(parsed)) throw new Error();
      store.setTiles(parsed);
      setImportOpen(false);
      setImportText('');
    } catch {
      Alert.alert('Ongeldige JSON');
    }
  };

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>Instellingen</Text>

      <Text style={ui.section}>KNX IP-interface</Text>
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <Text style={ui.label}>IP-adres</Text>
        <TextInput style={ui.input} value={host} onChangeText={setHost} onEndEditing={save}
          keyboardType="numbers-and-punctuation" autoCorrect={false} autoCapitalize="none" />
        <Text style={ui.label}>Poort</Text>
        <TextInput style={ui.input} value={port} onChangeText={setPort} onEndEditing={save} keyboardType="number-pad" />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={ui.text}>Automatisch verbinden</Text>
          <Switch value={store.settings.autoConnect}
            onValueChange={(autoConnect) => store.setSettings({ ...store.settings, autoConnect })} />
        </View>
        <Text style={ui.muted}>
          Standaardpoort is 3671. De interface moet tunneling ondersteunen en een vrije tunnelverbinding hebben (sluit ETS als die verbonden is).
        </Text>
      </View>

      <Text style={ui.section}>Status</Text>
      <ConnectionBanner />

      <Text style={ui.section}>Dashboard</Text>
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <Button ghost title="Exporteren (JSON delen)" onPress={() => Share.share({ message: JSON.stringify(store.tiles, null, 2) })} />
        <Button ghost title="Importeren (JSON plakken)" onPress={() => setImportOpen(true)} />
        <Button danger title="Voorbeeldtegels herstellen" onPress={() =>
          Alert.alert('Herstellen?', 'Je huidige tegels worden vervangen.', [
            { text: 'Annuleer', style: 'cancel' },
            { text: 'Herstel', style: 'destructive', onPress: () => store.setTiles(SAMPLE_TILES) },
          ])} />
      </View>

      <Text style={[ui.muted, { padding: 16 }]}>KNXnet/IP tunneling over UDP · {store.tiles.length} tegels</Text>

      <Modal visible={importOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setImportOpen(false)}>
        <View style={[ui.screen, { padding: 16 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Button ghost title="Annuleer" onPress={() => setImportOpen(false)} />
            <Button title="Importeer" onPress={doImport} />
          </View>
          <TextInput style={[ui.input, { flex: 1, textAlignVertical: 'top', fontFamily: 'Menlo', fontSize: 13 }]}
            multiline value={importText} onChangeText={setImportText} placeholder="Plak hier de JSON"
            placeholderTextColor={colors.muted} autoCorrect={false} autoCapitalize="none" />
        </View>
      </Modal>
    </ScrollView>
  );
}
