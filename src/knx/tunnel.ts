import dgram from 'react-native-udp';
import { Buffer } from 'buffer';
import { useSyncExternalStore } from 'react';
import { encode, DPT, Payload } from './dpt';
import { formatIndividualAddress } from './groupAddress';

export type TunnelStatus = 'disconnected' | 'connecting' | 'connected' | 'failed';

export type Telegram = {
  id: number;
  date: number;
  source: string;
  destination: number;
  kind: 'Read' | 'Response' | 'Write';
  data: number[];
  outgoing: boolean;
};

const HPAI = [0x08, 0x01, 0, 0, 0, 0, 0, 0]; // 0.0.0.0:0 = NAT-modus
const MAX_LOG = 500;

/**
 * KNXnet/IP tunneling-client over UDP (poort 3671).
 * Werkt met elke KNX IP-interface of IP-router met tunneling.
 */
export class KNXTunnel {
  status: TunnelStatus = 'disconnected';
  message = '';
  individualAddress = '–';
  values = new Map<number, number[]>();
  log: Telegram[] = [];
  onConnected?: () => void;

  private version = 0;
  private listeners = new Set<() => void>();
  private socket: any = null;
  private host = '';
  private port = 3671;
  private connected = false;
  private channelId = 0;
  private sendSeq = 0;
  private lastRecvSeq = -1;
  private pending: number[][] = [];
  private awaiting: { seq: number; frame: number[]; tries: number } | null = null;
  private ackTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private missedHeartbeats = 0;
  private telegramId = 0;

  // ---------- React-koppeling ----------

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  getVersion = () => this.version;

  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  get isConnected() {
    return this.status === 'connected';
  }

  // ---------- Publieke API ----------

  connect(host: string, port = 3671) {
    this.disconnect();
    this.host = host.trim();
    this.port = port;
    if (!this.host) {
      this.setStatus('failed', 'Geen IP-adres ingevuld');
      return;
    }
    this.setStatus('connecting');
    try {
      const socket = dgram.createSocket({ type: 'udp4' });
      this.socket = socket;
      socket.on('message', (msg: Buffer) => {
        if (socket === this.socket) this.handle(Array.from(msg));
      });
      socket.on('error', (err: any) => {
        if (socket === this.socket) this.teardown(String(err?.message ?? err));
      });
      socket.once('listening', () => {
        if (socket !== this.socket) return;
        this.sendRaw(this.connectRequest());
        this.connectTimer = setTimeout(() => {
          if (!this.connected && socket === this.socket) this.teardown('Geen antwoord van de KNX IP-interface');
        }, 5000);
      });
      socket.bind(0);
    } catch (e: any) {
      this.teardown(String(e?.message ?? e));
    }
  }

  disconnect() {
    if (!this.socket) return;
    if (this.connected) this.sendRaw(this.disconnectRequest());
    this.teardown(null);
  }

  write(ga: number, dpt: DPT, value: number) {
    const payload = encode(dpt, value);
    const data = 'small' in payload ? [payload.small] : payload.bytes;
    this.record({ destination: ga, kind: 'Write', data, outgoing: true, source: 'app' }, data);
    this.enqueue(this.groupFrame(ga, 0x80, payload));
  }

  read(ga: number) {
    this.record({ destination: ga, kind: 'Read', data: [], outgoing: true, source: 'app' }, null);
    this.enqueue(this.groupFrame(ga, 0x00, { small: 0 }));
  }

  clearLog() {
    this.log = [];
    this.emit();
  }

  // ---------- Intern ----------

  private setStatus(status: TunnelStatus, message = '') {
    this.status = status;
    this.message = message;
    this.emit();
  }

  private teardown(reason: string | null) {
    if (this.heartbeat) clearInterval(this.heartbeat);
    if (this.ackTimer) clearTimeout(this.ackTimer);
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.heartbeat = this.ackTimer = this.connectTimer = null;
    this.awaiting = null;
    this.pending = [];
    this.connected = false;
    this.missedHeartbeats = 0;
    const old = this.socket;
    this.socket = null;
    if (old) setTimeout(() => { try { old.close(); } catch {} }, 300);
    this.setStatus(reason ? 'failed' : 'disconnected', reason ?? '');
  }

  private sendRaw(bytes: number[]) {
    const s = this.socket;
    if (!s) return;
    const buf = Buffer.from(bytes);
    s.send(buf, 0, buf.length, this.port, this.host, (err?: any) => {
      if (err && s === this.socket) this.teardown(String(err?.message ?? err));
    });
  }

  private handle(b: number[]) {
    if (b.length < 6 || b[0] !== 0x06 || b[1] !== 0x10) return;
    const service = (b[2] << 8) | b[3];

    switch (service) {
      case 0x0206: { // CONNECT_RESPONSE
        if (b.length < 8) return;
        if (b[7] !== 0) return this.teardown(connectError(b[7]));
        this.channelId = b[6];
        this.sendSeq = 0;
        this.lastRecvSeq = -1;
        this.connected = true;
        if (this.connectTimer) clearTimeout(this.connectTimer);
        if (b.length >= 20) this.individualAddress = formatIndividualAddress((b[18] << 8) | b[19]);
        this.setStatus('connected');
        this.startHeartbeat();
        this.onConnected?.();
        this.flush();
        return;
      }
      case 0x0208: // CONNECTIONSTATE_RESPONSE
        if (b.length < 8) return;
        if (b[7] === 0) this.missedHeartbeats = 0;
        else this.teardown('Interface meldt verbindingsfout');
        return;
      case 0x0209: // DISCONNECT_REQUEST van de interface
        this.sendRaw([...header(0x020a, 2), b[6] ?? this.channelId, 0x00]);
        this.teardown('Verbinding verbroken door de interface');
        return;
      case 0x0420: { // TUNNELING_REQUEST
        if (b.length < 10) return;
        const seq = b[8];
        this.sendRaw(this.tunnelingAck(seq));
        if (seq === this.lastRecvSeq) return;
        this.lastRecvSeq = seq;
        this.parseCEMI(b.slice(10));
        return;
      }
      case 0x0421: // TUNNELING_ACK
        if (b.length < 10 || !this.awaiting || b[8] !== this.awaiting.seq) return;
        if (this.ackTimer) clearTimeout(this.ackTimer);
        this.awaiting = null;
        this.sendSeq = (this.sendSeq + 1) & 0xff;
        this.flush();
        return;
    }
  }

  private parseCEMI(c: number[]) {
    if (c.length < 2 || c[0] !== 0x29) return; // alleen L_Data.ind
    const o = 2 + c[1];
    if (c.length < o + 9) return;
    if (!(c[o + 1] & 0x80)) return; // alleen groepsadressen
    const src = (c[o + 2] << 8) | c[o + 3];
    const dst = (c[o + 4] << 8) | c[o + 5];
    const len = c[o + 6];
    if (len < 1 || c.length < o + 8 + len) return;
    const apciByte = c[o + 8];
    const apci = (((c[o + 7] & 0x03) << 8) | apciByte) & 0x3c0;
    const kind = apci === 0x000 ? 'Read' : apci === 0x040 ? 'Response' : apci === 0x080 ? 'Write' : null;
    if (!kind) return;
    const data = len === 1 ? [apciByte & 0x3f] : c.slice(o + 9, o + 8 + len);
    this.record(
      { destination: dst, kind, data: kind === 'Read' ? [] : data, outgoing: false, source: formatIndividualAddress(src) },
      kind === 'Read' ? null : data,
    );
  }

  private enqueue(frame: number[]) {
    if (!this.socket) return;
    this.pending.push(frame);
    this.flush();
  }

  private flush() {
    if (!this.connected || this.awaiting || !this.pending.length) return;
    this.transmit(this.pending.shift()!, 1);
  }

  private transmit(frame: number[], tries: number) {
    const seq = this.sendSeq;
    this.awaiting = { seq, frame, tries };
    this.sendRaw(this.tunnelingRequest(seq, frame));
    this.ackTimer = setTimeout(() => {
      const w = this.awaiting;
      if (!w || w.seq !== seq) return;
      if (w.tries < 2) this.transmit(w.frame, w.tries + 1);
      else {
        this.sendRaw(this.disconnectRequest());
        this.teardown('Geen bevestiging (ACK) van de interface');
      }
    }, 1000);
  }

  private startHeartbeat() {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = setInterval(() => {
      this.missedHeartbeats++;
      if (this.missedHeartbeats > 3) return this.teardown('Verbinding verloren (heartbeat)');
      this.sendRaw(this.connectionStateRequest());
    }, 60_000);
  }

  private record(t: Omit<Telegram, 'id' | 'date'>, value: number[] | null) {
    if (value) this.values.set(t.destination, value);
    this.log = [...this.log, { ...t, id: ++this.telegramId, date: Date.now() }].slice(-MAX_LOG);
    this.emit();
  }

  // ---------- Frames ----------

  private connectRequest() {
    const body = [...HPAI, ...HPAI, 0x04, 0x04, 0x02, 0x00]; // tunnel, link layer
    return [...header(0x0205, body.length), ...body];
  }

  private connectionStateRequest() {
    const body = [this.channelId, 0x00, ...HPAI];
    return [...header(0x0207, body.length), ...body];
  }

  private disconnectRequest() {
    const body = [this.channelId, 0x00, ...HPAI];
    return [...header(0x0209, body.length), ...body];
  }

  private tunnelingRequest(seq: number, cemi: number[]) {
    const body = [0x04, this.channelId, seq, 0x00, ...cemi];
    return [...header(0x0420, body.length), ...body];
  }

  private tunnelingAck(seq: number) {
    const body = [0x04, this.channelId, seq, 0x00];
    return [...header(0x0421, body.length), ...body];
  }

  /** cEMI L_Data.req naar een groepsadres. */
  private groupFrame(ga: number, apci: number, payload: Payload) {
    const f = [0x11, 0x00, 0xbc, 0xe0, 0x00, 0x00, ga >> 8, ga & 0xff];
    if ('small' in payload) f.push(0x01, 0x00, apci | (payload.small & 0x3f));
    else f.push(1 + payload.bytes.length, 0x00, apci, ...payload.bytes);
    return f;
  }
}

function header(service: number, bodyLength: number) {
  const total = 6 + bodyLength;
  return [0x06, 0x10, service >> 8, service & 0xff, total >> 8, total & 0xff];
}

function connectError(status: number) {
  switch (status) {
    case 0x22: return 'Verbindingstype niet ondersteund';
    case 0x23: return 'Verbindingsoptie niet ondersteund';
    case 0x24: return 'Geen vrije tunnelverbinding (sluit ETS of andere apps)';
    case 0x29: return 'Tunnelling layer niet ondersteund';
    default: return `Verbinding geweigerd (code 0x${status.toString(16).padStart(2, '0')})`;
  }
}

export const tunnel = new KNXTunnel();

/** Hook: hertekent het component bij elke wijziging in de tunnel. */
export function useTunnel() {
  useSyncExternalStore(tunnel.subscribe, tunnel.getVersion);
  return tunnel;
}
