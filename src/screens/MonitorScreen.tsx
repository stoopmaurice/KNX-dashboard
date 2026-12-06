import React, { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { colors, ui } from '../theme';
import { Telegram, useTunnel } from '../knx/tunnel';
import { formatGroupAddress } from '../knx/groupAddress';
import { Button } from '../components/common';

/** Busmonitor met filter en pauze. */
export function MonitorScreen() {
  const knx = useTunnel();
  const [filter, setFilter] = useState('');
  const [frozen, setFrozen] = useState<Telegram[] | null>(null);

  const source = frozen ?? knx.log;
  const rows = useMemo(() => {
    const list = [...source].reverse();
    if (!filter) return list;
    return list.filter((t) => formatGroupAddress(t.destination).startsWith(filter) || t.source.includes(filter));
  }, [source, filter]);

  return (
    <View style={ui.screen}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 }}>
        <Text style={ui.title}>Busmonitor</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button ghost title={frozen ? 'Hervat' : 'Pauze'} onPress={() => setFrozen(frozen ? null : knx.log)} />
          <Button ghost title="Wis" onPress={() => { knx.clearLog(); setFrozen(null); }} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <TextInput style={ui.input} value={filter} onChangeText={setFilter} placeholder="Filter op adres (bv. 1/1)"
          placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(t) => String(t.id)}
        ListEmptyComponent={<Text style={[ui.muted, { textAlign: 'center', marginTop: 40 }]}>Nog geen telegrammen</Text>}
        renderItem={({ item: t }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: t.outgoing ? colors.blue : colors.green, fontSize: 16, width: 22 }}>{t.outgoing ? '↑' : '↓'}</Text>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[ui.text, { fontFamily: 'Menlo', fontWeight: '600' }]}>{formatGroupAddress(t.destination)}</Text>
                <Text style={{ color: kindColor(t.kind), fontSize: 12, fontWeight: '600' }}>{t.kind}</Text>
              </View>
              <Text style={ui.muted}>{time(t.date)} · van {t.source}</Text>
            </View>
            <Text style={[ui.text, { fontFamily: 'Menlo' }]}>
              {t.data.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const kindColor = (k: Telegram['kind']) => (k === 'Write' ? colors.orange : k === 'Read' ? colors.blue : colors.green);

function time(ms: number) {
  const d = new Date(ms);
  const p = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}
