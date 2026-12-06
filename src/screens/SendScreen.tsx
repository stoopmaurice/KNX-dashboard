import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { colors, ui } from '../theme';
import { useTunnel } from '../knx/tunnel';
import { DPT, DPTS, format } from '../knx/dpt';
import { formatGroupAddress, parseGroupAddress } from '../knx/groupAddress';
import { Button, Chips } from '../components/common';

/** Losse commando's sturen en waardes uitlezen. */
export function SendScreen() {
  const knx = useTunnel();
  const [address, setAddress] = useState('1/1/1');
  const [dpt, setDpt] = useState<DPT>('1.001');
  const [valueText, setValueText] = useState('1');

  const ga = parseGroupAddress(address);
  const value = Number(valueText.replace(',', '.'));
  const valueOk = valueText.trim() !== '' && !Number.isNaN(value);
  const raw = ga !== null ? knx.values.get(ga) : undefined;

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>Verzenden</Text>

      <Text style={ui.section}>Groepsadres</Text>
      <View style={{ paddingHorizontal: 16 }}>
        <TextInput style={[ui.input, ga === null && { borderColor: colors.red }]} value={address} onChangeText={setAddress}
          keyboardType="numbers-and-punctuation" autoCorrect={false} placeholder="1/1/1" placeholderTextColor={colors.muted} />
      </View>

      <Text style={ui.section}>Datapunt</Text>
      <View style={{ paddingHorizontal: 16 }}>
        <Chips options={DPTS} value={dpt} onChange={setDpt} />
      </View>

      <Text style={ui.section}>Waarde</Text>
      <View style={{ paddingHorizontal: 16 }}>
        {dpt === '1.001' ? (
          <Chips options={[{ id: '0', label: 'Uit (0)' }, { id: '1', label: 'Aan (1)' }]}
            value={valueText === '0' ? '0' : '1'} onChange={setValueText} />
        ) : (
          <TextInput style={ui.input} value={valueText} onChangeText={setValueText} keyboardType="numbers-and-punctuation" />
        )}
      </View>

      <View style={{ padding: 16, gap: 10 }}>
        <Button title="Schrijven (GroupValueWrite)" disabled={!knx.isConnected || ga === null || !valueOk}
          onPress={() => ga !== null && knx.write(ga, dpt, value)} />
        <Button ghost title="Lezen (GroupValueRead)" disabled={!knx.isConnected || ga === null}
          onPress={() => ga !== null && knx.read(ga)} />
      </View>

      {ga !== null && raw && (
        <View style={[ui.card, { marginHorizontal: 16 }]}>
          <Text style={ui.muted}>Laatste waarde op {formatGroupAddress(ga)}</Text>
          <Text style={[ui.text, { fontSize: 24, fontWeight: '700', marginTop: 4 }]}>{format(dpt, raw)}</Text>
          <Text style={[ui.muted, { fontFamily: 'Menlo' }]}>{raw.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')}</Text>
        </View>
      )}

      {!knx.isConnected && <Text style={[ui.muted, { padding: 16 }]}>Niet verbonden. Verbind eerst via het dashboard.</Text>}
    </ScrollView>
  );
}
