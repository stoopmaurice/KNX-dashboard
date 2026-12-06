import React, { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { ui, colors } from '../theme';
import { newId, Tile, useStore } from '../store';
import { useTunnel } from '../knx/tunnel';
import { Button, ConnectionBanner } from '../components/common';
import { TileCard } from '../components/TileCard';
import { TileEditor } from '../components/TileEditor';

export function DashboardScreen() {
  const store = useStore();
  const knx = useTunnel();
  const [editing, setEditing] = useState<Tile | null>(null);
  const [isNew, setIsNew] = useState(false);

  const readAll = () => store.statusAddresses().forEach((ga) => knx.read(ga));

  return (
    <View style={ui.screen}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 }}>
        <Text style={ui.title}>KNX</Text>
        <Button
          title="+ Tegel"
          onPress={() => {
            setIsNew(true);
            setEditing({ id: newId(), name: 'Nieuwe tegel', kind: 'toggle', writeAddress: '', statusAddress: '', dpt: '1.001', unit: '' });
          }}
        />
      </View>
      <ScrollView
        refreshControl={<RefreshControl refreshing={false} onRefresh={readAll} tintColor={colors.muted} />}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <ConnectionBanner />
        {store.tiles.length === 0 && (
          <Text style={[ui.muted, { textAlign: 'center', marginTop: 60 }]}>Nog geen tegels. Tik op + Tegel.</Text>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 16 }}>
          {store.tiles.map((t) => (
            <TileCard key={t.id} tile={t} onLongPress={() => { setIsNew(false); setEditing(t); }} />
          ))}
        </View>
        <Text style={[ui.muted, { textAlign: 'center' }]}>Lang drukken op een tegel om te bewerken · trek omlaag om alles te lezen</Text>
      </ScrollView>

      <TileEditor
        tile={editing}
        visible={!!editing}
        onClose={() => setEditing(null)}
        onSave={store.upsertTile}
        onDelete={isNew ? undefined : (t) => store.removeTile(t.id)}
      />
    </View>
  );
}
