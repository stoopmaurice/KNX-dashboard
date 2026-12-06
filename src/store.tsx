import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DPT } from './knx/dpt';
import { parseGroupAddress } from './knx/groupAddress';

export type TileKind = 'toggle' | 'dimmer' | 'sensor' | 'button' | 'blind';

export const TILE_KINDS: { id: TileKind; label: string; icon: string; dpt: DPT; unit: string }[] = [
  { id: 'toggle', label: 'Schakelaar', icon: '💡', dpt: '1.001', unit: '' },
  { id: 'dimmer', label: 'Dimmer', icon: '🔆', dpt: '5.001', unit: '%' },
  { id: 'sensor', label: 'Sensor', icon: '🌡️', dpt: '9.001', unit: '°C' },
  { id: 'button', label: 'Knop / scène', icon: '👆', dpt: '1.001', unit: '' },
  { id: 'blind', label: 'Rolluik', icon: '🪟', dpt: '1.001', unit: '' },
];

export type Tile = {
  id: string;
  name: string;
  kind: TileKind;
  writeAddress: string;
  statusAddress: string;
  dpt: DPT;
  unit: string;
};

export type Settings = { host: string; port: number; autoConnect: boolean };

export const writeGA = (t: Tile) => parseGroupAddress(t.writeAddress);
export const statusGA = (t: Tile) => parseGroupAddress(t.statusAddress) ?? parseGroupAddress(t.writeAddress);

export const newId = () => Math.random().toString(36).slice(2, 10);

export const SAMPLE_TILES: Tile[] = [
  { id: 's1', name: 'Woonkamer licht', kind: 'toggle', writeAddress: '1/1/1', statusAddress: '1/1/2', dpt: '1.001', unit: '' },
  { id: 's2', name: 'Eettafel dimmer', kind: 'dimmer', writeAddress: '1/2/1', statusAddress: '1/2/2', dpt: '5.001', unit: '%' },
  { id: 's3', name: 'Temperatuur', kind: 'sensor', writeAddress: '', statusAddress: '3/1/1', dpt: '9.001', unit: '°C' },
  { id: 's4', name: 'Rolluik living', kind: 'blind', writeAddress: '2/1/1', statusAddress: '', dpt: '1.001', unit: '' },
];

type Store = {
  loaded: boolean;
  tiles: Tile[];
  settings: Settings;
  setTiles: (t: Tile[]) => void;
  upsertTile: (t: Tile) => void;
  removeTile: (id: string) => void;
  setSettings: (s: Settings) => void;
  statusAddresses: () => number[];
};

const Ctx = createContext<Store | null>(null);
const KEY_TILES = 'knx.tiles';
const KEY_SETTINGS = 'knx.settings';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [tiles, setTilesState] = useState<Tile[]>(SAMPLE_TILES);
  const [settings, setSettingsState] = useState<Settings>({ host: '192.168.0.10', port: 3671, autoConnect: true });

  useEffect(() => {
    (async () => {
      try {
        const [t, s] = await Promise.all([AsyncStorage.getItem(KEY_TILES), AsyncStorage.getItem(KEY_SETTINGS)]);
        if (t) setTilesState(JSON.parse(t));
        if (s) setSettingsState((prev) => ({ ...prev, ...JSON.parse(s) }));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const store = useMemo<Store>(() => {
    const setTiles = (next: Tile[]) => {
      setTilesState(next);
      AsyncStorage.setItem(KEY_TILES, JSON.stringify(next)).catch(() => {});
    };
    return {
      loaded,
      tiles,
      settings,
      setTiles,
      upsertTile: (tile) => {
        const exists = tiles.some((t) => t.id === tile.id);
        setTiles(exists ? tiles.map((t) => (t.id === tile.id ? tile : t)) : [...tiles, tile]);
      },
      removeTile: (id) => setTiles(tiles.filter((t) => t.id !== id)),
      setSettings: (s) => {
        setSettingsState(s);
        AsyncStorage.setItem(KEY_SETTINGS, JSON.stringify(s)).catch(() => {});
      },
      statusAddresses: () => {
        const set = new Set<number>();
        tiles.forEach((t) => {
          if (t.kind === 'button' || t.kind === 'blind') return;
          const ga = statusGA(t);
          if (ga !== null) set.add(ga);
        });
        return [...set];
      },
    };
  }, [loaded, tiles, settings]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore buiten StoreProvider');
  return s;
}
