# KNX Dashboard (Expo / React Native)

App die via **KNXnet/IP tunneling** met een KNX IP-interface praat.

- Groepsadressen **schrijven** en **lezen** (GroupValueWrite / Read / Response)
- **Dashboard** met tegels: schakelaar, dimmer, sensor, knop/scène, rolluik
- **Busmonitor** met filter en pauze
- DPT 1.001, 5.001, 5.010, 7.001, 9.xxx, 14.xxx
- Dashboard exporteren/importeren als JSON
- Werkt op iOS en Android

## Belangrijk: geen Expo Go

KNX gebruikt UDP (`react-native-udp`). Dat zit **niet** in Expo Go, dus je
gebruikt een eigen **development build** (expo-dev-client). Daarna werk je wel
gewoon met `npx expo start` en live herladen, ook vanaf Windows.

## Starten

```bash
npm install
npx expo install --fix      # zet versies gelijk met jouw Expo SDK
```

### Optie A: EAS Build (Expo-cloud, geen Mac nodig)
Vereist een betaald Apple Developer-account (99 $/jaar) voor iOS.

```bash
npm install -g eas-cli
eas login
eas build:configure
eas device:create              # registreer je iPhone
eas build -p ios --profile development
```
Installeer de build via de link/QR-code, start dan `npx expo start` en open de app.
Voor een losse app zonder dev-server: `eas build -p ios --profile preview`.

Android kan gratis: `eas build -p android --profile preview` geeft een APK.

### Optie B: GitHub Actions + Sideloadly (gratis Apple ID)
1. Zet deze map in een GitHub-repository.
2. **Actions → Build IPA → Run workflow**.
3. Download `KNXDashboard-unsigned.ipa` bij **Artifacts**.
4. Installeer met **Sideloadly** of **AltStore** (elke 7 dagen opnieuw signen met gratis Apple ID).

## Gebruik

1. **Instellingen**: IP-adres van de KNX IP-interface (poort 3671).
2. iOS vraagt toestemming voor **Lokaal netwerk**: kies *Sta toe*.
3. **Dashboard → + Tegel**: type, commando-/status-adres uit ETS en DPT.
4. Lang drukken op een tegel = bewerken/verwijderen. Omlaag trekken = alles lezen.
5. **Verzenden**: losse waarde naar elk groepsadres. **Monitor**: alle telegrammen live.

## Structuur

```
App.tsx                      tabbladen, auto-verbinden
src/knx/tunnel.ts            KNXnet/IP tunneling (connect, heartbeat, ACK, cEMI)
src/knx/dpt.ts               datapunttypes
src/knx/groupAddress.ts      1/2/3-adressen
src/store.tsx                tegels + instellingen (AsyncStorage)
src/components/, src/screens/ UI
```

## Tips
- "Geen vrije tunnelverbinding" = sluit ETS of een andere app.
- Status-adressen hebben in ETS de *Lees*-vlag nodig.
- Alleen in hetzelfde netwerk als de interface (of via VPN zoals Tailscale).
