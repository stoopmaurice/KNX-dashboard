import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { colors, ui } from '../theme';
import { Tile, TILE_KINDS, statusGA, writeGA } from '../store';
import { useTunnel } from '../knx/tunnel';
import { decode, format } from '../knx/dpt';
import { Button } from './common';

export function TileCard({ tile, onLongPress }: { tile: Tile; onLongPress: () => void }) {
  const knx = useTunnel();
  const sGA = statusGA(tile);
  const wGA = writeGA(tile);
  const raw = sGA !== null ? knx.values.get(sGA) : undefined;
  const value = raw ? decode(tile.dpt, raw) : null;
  const isOn = (tile.kind === 'toggle' || tile.kind === 'dimmer') && !!value;
  const kind = TILE_KINDS.find((k) => k.id === tile.kind)!;
  const canSend = knx.isConnected && wGA !== null;

  const send = (v: number) => {
    if (wGA !== null) knx.write(wGA, tile.dpt, v);
  };

  const showValue = tile.kind !== 'button' && tile.kind !== 'blind';
  const valueText = raw ? `${format(tile.dpt, raw)}${tile.unit ? ' ' + tile.unit : ''}` : '–';

  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={350}
      style={[ui.card, { width: '48%', minHeight: 140, marginBottom: 12, opacity: knx.isConnected ? 1 : 0.55 },
        isOn && { backgroundColor: colors.cardOn, borderColor: colors.accent }]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Text style={{ fontSize: 24 }}>{kind.icon}</Text>
        {showValue && (
          <Text style={[ui.text, { fontWeight: '700', fontSize: tile.kind === 'sensor' ? 22 : 16, fontVariant: ['tabular-nums'] }]}>
            {valueText}
          </Text>
        )}
      </View>
      <Text style={[ui.text, { fontWeight: '600', marginTop: 8 }]} numberOfLines={2}>{tile.name}</Text>
      <View style={{ flex: 1 }} />
      <View style={{ marginTop: 10 }}>
        {tile.kind === 'toggle' && (
          <Switch value={isOn} onValueChange={(v) => send(v ? 1 : 0)} disabled={!canSend}
            trackColor={{ true: colors.accent, false: colors.border }} />
        )}
        {tile.kind === 'dimmer' && <Dimmer value={value ?? 0} disabled={!canSend} onCommit={send} />}
        {tile.kind === 'button' && <Button title="Verstuur" onPress={() => send(1)} disabled={!canSend} />}
        {tile.kind === 'blind' && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button ghost title="▲" onPress={() => send(0)} disabled={!canSend} style={{ flex: 1 }} />
            <Button ghost title="▼" onPress={() => send(1)} disabled={!canSend} style={{ flex: 1 }} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function Dimmer({ value, disabled, onCommit }: { value: number; disabled: boolean; onCommit: (v: number) => void }) {
  const [local, setLocal] = useState(value);
  const dragging = useRef(false);
  useEffect(() => {
    if (!dragging.current) setLocal(value);
  }, [value]);
  return (
    <View>
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={1}
        value={local}
        disabled={disabled}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.border}
        onSlidingStart={() => { dragging.current = true; }}
        onValueChange={setLocal}
        onSlidingComplete={(v) => { dragging.current = false; setLocal(v); onCommit(v); }}
      />
      <Text style={ui.muted}>{Math.round(local)} %</Text>
    </View>
  );
}
