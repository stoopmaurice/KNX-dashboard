import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { colors, ui } from '../theme';
import { Tile, TILE_KINDS, TileKind } from '../store';
import { DPTS } from '../knx/dpt';
import { parseGroupAddress } from '../knx/groupAddress';
import { Button, Chips } from './common';

export function TileEditor({ tile, visible, onSave, onDelete, onClose }: {
  tile: Tile | null; visible: boolean; onSave: (t: Tile) => void; onDelete?: (t: Tile) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<Tile | null>(tile);
  useEffect(() => setDraft(tile), [tile]);
  if (!draft) return null;

  const set = (patch: Partial<Tile>) => setDraft({ ...draft, ...patch });
  const setKind = (kind: TileKind) => {
    const k = TILE_KINDS.find((x) => x.id === kind)!;
    set({ kind, dpt: k.dpt, unit: k.unit });
  };

  const writeOk = !draft.writeAddress || parseGroupAddress(draft.writeAddress) !== null;
  const statusOk = !draft.statusAddress || parseGroupAddress(draft.statusAddress) !== null;
  const needed = draft.kind === 'sensor'
    ? parseGroupAddress(draft.statusAddress) !== null
    : parseGroupAddress(draft.writeAddress) !== null;
  const canSave = !!draft.name.trim() && writeOk && statusOk && needed;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16 }}>
          <Button ghost title="Annuleer" onPress={onClose} />
          <Button title="Bewaar" disabled={!canSave} onPress={() => { onSave(draft); onClose(); }} />
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={ui.section}>Tegel</Text>
          <View style={{ paddingHorizontal: 16 }}>
            <Text style={ui.label}>Naam</Text>
            <TextInput style={ui.input} value={draft.name} onChangeText={(name) => set({ name })} placeholderTextColor={colors.muted} />
            <Text style={[ui.label, { marginTop: 12 }]}>Type</Text>
            <Chips options={TILE_KINDS.map((k) => ({ id: k.id, label: `${k.icon} ${k.label}` }))} value={draft.kind} onChange={setKind} />
          </View>

          <Text style={ui.section}>Groepsadressen</Text>
          <View style={{ paddingHorizontal: 16 }}>
            {draft.kind !== 'sensor' && (
              <AddressInput label="Commando-adres" placeholder="bv. 1/1/1" value={draft.writeAddress} ok={writeOk}
                onChange={(writeAddress) => set({ writeAddress })} />
            )}
            {draft.kind !== 'button' && draft.kind !== 'blind' && (
              <AddressInput label={draft.kind === 'sensor' ? 'Sensor-adres' : 'Status-adres (optioneel)'} placeholder="bv. 1/1/2"
                value={draft.statusAddress} ok={statusOk} onChange={(statusAddress) => set({ statusAddress })} />
            )}
            <Text style={ui.muted}>Gebruik de adressen uit je ETS-project.</Text>
          </View>

          <Text style={ui.section}>Datapunt</Text>
          <View style={{ paddingHorizontal: 16 }}>
            <Chips options={DPTS} value={draft.dpt} onChange={(dpt) => set({ dpt })} />
            <Text style={[ui.label, { marginTop: 8 }]}>Eenheid</Text>
            <TextInput style={ui.input} value={draft.unit} onChangeText={(unit) => set({ unit })} placeholder="°C, %, W…" placeholderTextColor={colors.muted} />
          </View>

          {onDelete && (
            <View style={{ padding: 16, marginTop: 12 }}>
              <Button danger title="Tegel verwijderen" onPress={() => { onDelete(draft); onClose(); }} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function AddressInput({ label, placeholder, value, ok, onChange }: {
  label: string; placeholder: string; value: string; ok: boolean; onChange: (v: string) => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        style={[ui.input, !ok && { borderColor: colors.red }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
        autoCapitalize="none"
      />
    </View>
  );
}
