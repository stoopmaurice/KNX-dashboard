import React from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors, ui } from '../theme';
import { useTunnel } from '../knx/tunnel';
import { useStore } from '../store';

export function Button({ title, onPress, disabled, ghost, danger, style }: {
  title: string; onPress: () => void; disabled?: boolean; ghost?: boolean; danger?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        ghost ? ui.buttonGhost : ui.button,
        danger && { backgroundColor: colors.red },
        { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Text style={ui.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: { id: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {options.map((o) => (
        <Pressable key={o.id} onPress={() => onChange(o.id)} style={[ui.chip, o.id === value && ui.chipOn]}>
          <Text style={ui.chipText}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ConnectionBanner() {
  const knx = useTunnel();
  const { settings } = useStore();
  const color = { connected: colors.green, connecting: colors.orange, disconnected: colors.muted, failed: colors.red }[knx.status];
  const title = { connected: 'Verbonden', connecting: 'Verbinden…', disconnected: 'Niet verbonden', failed: 'Fout' }[knx.status];
  const subtitle =
    knx.status === 'connected' ? `${settings.host} · adres ${knx.individualAddress}`
    : knx.status === 'failed' ? knx.message
    : `${settings.host}:${settings.port}`;

  return (
    <View style={[ui.card, { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16 }]}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginRight: 10 }} />
      <View style={{ flex: 1 }}>
        <Text style={[ui.text, { fontWeight: '600' }]}>{title}</Text>
        <Text style={ui.muted} numberOfLines={2}>{subtitle}</Text>
      </View>
      <Button
        ghost
        title={knx.isConnected ? 'Verbreek' : 'Verbind'}
        disabled={knx.status === 'connecting'}
        onPress={() => (knx.isConnected ? knx.disconnect() : knx.connect(settings.host, settings.port))}
      />
    </View>
  );
}
