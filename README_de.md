# Enigma Meow

[English](README.md) | [汉语](README_zh.md) | [正體漢語](README_zh-TW.md) | **Deutsch**

Die Enigma für den Browser. Die App bildet den vollständigen Verschlüsselungsmechanismus der Enigma I (M3) und der Kriegsmarine M4 nach, verarbeitet englische und deutsche Nachrichten, bietet sechs Oberflächensprachen sowie helles und dunkles Design und zeigt eine drehbare 3D-Enigma, deren Walzen sich beim Tippen mitdrehen.

Eine reine statische Website: kein Backend, keine Konten, keine Netzwerkanfragen. Dasselbe Build lässt sich auf Vercel, Netlify und GitHub Pages bereitstellen.

- Planung und Entwurfsnotizen: `docs/plan.md` im Wurzelverzeichnis des Arbeitsbereichs (nicht Teil dieses Repositorys)
- Copyright: Tony Chang (<https://github.com/tony-aptx4869>) · MIT

## Funktionen

- **Maschine**: M3 mit drei Walzen (drei beliebige aus I–VIII, UKW-B / UKW-C) und M4 mit vier Walzen (griechische Walze Beta / Gamma, dünne UKW-B / UKW-C)
  - Kerben, Doppelschritt, Ringstellung und Grundstellung folgen den Regeln der Originalmaschine; VI–VIII haben zwei Kerben, Z und M
  - Steckerbrett mit 0 bis 13 Steckern, dem physischen Maximum; jeder Buchstabe nimmt ein Kabel auf; die Eingabe wird sofort geprüft und nennt den kollidierenden Buchstaben
  - Historische Voreinstellungen für das Steckerbrett, `6 Paare · frühe Zeit` und `10 Paare · Standard`, erzeugen mit einem Klick zufällige gültige Paare
- **Nachrichten**: englische und deutsche Aufbereitungsregeln; nur A–Z wird verschlüsselt, Leerzeichen, Ziffern und Satzzeichen werden unverändert durchgereicht und bewegen die Walzen nicht
  - Deutsch folgt der historischen Umschrift: `Ä→AE`, `Ö→OE`, `Ü→UE`, `ß→SS`. Sie ist nicht umkehrbar, und die Oberfläche weist darauf hin
- **Oberflächensprachen**: English, Deutsch, 汉语, 正體漢語, 日本語, 한국어. Beim ersten Besuch wählt die App die Browsersprache, danach bleibt die Auswahl gespeichert
- **Darstellung**: folgt dem Systemdesign in Echtzeit oder fixiert hell beziehungsweise dunkel. Eigene Layouts für Desktop, Tablet und Smartphone
- **3D**: ein vollständig prozedurales Three.js-Modell mit Eichengehäuse, aufgeklapptem Deckel und Messingplakette, QWERTZ-Tastatur mit 26 Tasten und Lampenfeld, Walzenfenstern und Rändelrädern sowie einem Steckerbrett an der Front, dessen Kabel den Paaren folgen
  - Ziehen dreht die Maschine innerhalb fester Winkelgrenzen, Mausrad oder zwei Finger zoomen, ein Klick setzt die Ansicht zurück
  - Gedrückte Tasten sinken ab, die passende Lampe leuchtet; die Walzen drehen sich bei jedem Schritt oder springen direkt bei `prefers-reduced-motion`
  - Ohne WebGL zeigt der Betrachter eine statische Zeichnung; die Verschlüsselung bleibt nutzbar
- **Datenschutz**: Alle Berechnungen laufen im Browser; Nachrichten und Einstellungen bleiben im lokalen `localStorage`

## Schnellstart

Benötigt Node.js 22 oder 20.19+.

```bash
npm install
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm run build      # Typprüfung und Build nach dist/
npm run preview    # Produktions-Build auf http://localhost:4173
```

## Tests

```bash
npm test           # Vitest-Unit-Tests: 127 in einem frischen Klon, 140 mit erzeugten Stressvektoren
npm run test:e2e   # Playwright-End-to-End-Tests: 27 Fälle je Browser
```

- **Unit-Tests** prüfen öffentliche Prüfvektoren (`AAAAA` ergibt `BDZGO`, mit Ringen BBB `EWTYX`), Doppelschritt, Doppelkerben, Ringstellung, die unbewegliche griechische Walze der M4, die Äquivalenz von M4 und M3 (Beta + B-thin entspricht B, Gamma + C-thin entspricht C), Involution und die Regel, dass kein Buchstabe auf sich selbst abgebildet wird, Steckerbrettprüfung und Zufallsvoreinstellungen, die deutsche Umschrift, die Vollständigkeit der sechs Sprachtabellen sowie den Abgleich mit der unabhängigen Referenzimplementierung py-enigma über 81 feste, im Repository enthaltene Vektoren und 1200 zufällige Stressvektoren. Die Stressvektoren erzeugt `tools/oracle/generate_stress.py`; sie sind per git ignoriert, und sobald die Datei vorliegt, laufen 13 weitere Fälle.
- **End-to-End-Tests** prüfen Verschlüsseln und Entschlüsseln in der echten Seite, Entschlüsseln per Tausch, den Wechsel auf M4, Steckerbrettfehler und Voreinstellungen, das Speichern der Einstellungen, alle sechs Oberflächensprachen, das Design in Abhängigkeit vom System, fehlendes waagerechtes Überlaufen in acht Viewports sowie Drehen, Zoomen und Zurücksetzen der 3D-Zeichenfläche mit Pixelvergleich, reduzierte Bewegung und den Rückfall ohne WebGL.

Sind die Playwright-Browser nicht heruntergeladen, lässt sich die Chromium-Suite mit einem installierten Chrome oder Edge starten; für die WebKit-Suite zuerst `npx playwright install webkit` ausführen:

```bash
PW_CHANNEL=chrome  npx playwright test --project=chromium
PW_CHANNEL=msedge npx playwright test --project=chromium
npx playwright test --project=webkit
```

## Bereitstellung

Das Build liegt in `dist/` und nutzt relative Pfade (`base: './'`), daher läuft es sowohl unter einer Domain-Wurzel als auch in einem Unterpfad.

### Vercel

Das Repository enthält `vercel.json` mit dem Framework Vite, `npm run build`, der Ausgabe `dist` und langem Caching für statische Dateien.

1. Importiere das Repository in Vercel und behalte das Standard-Wurzelverzeichnis bei.
2. Als Framework Preset wird Vite erkannt; direkt bereitstellen. Alternativ per CLI: `npx vercel --prod`.

### Netlify

Das Repository enthält `netlify.toml` mit `npm run build`, dem Veröffentlichungsverzeichnis `dist`, Node 22 und langem Caching für statische Dateien.

1. Importiere das Repository in Netlify; die Baueinstellungen kommen aus `netlify.toml`.
2. Direkt bereitstellen. Alternativ per CLI: `npx netlify deploy --prod`.

### GitHub Pages

Das Repository enthält `.github/workflows/deploy-pages.yml`. Ein Push auf `main` oder ein manueller Start installiert die Abhängigkeiten, führt die Unit-Tests aus, baut die Seite und veröffentlicht `dist/` auf Pages.

1. Auf den Branch `main` in GitHub pushen.
2. Im Repository unter **Settings → Pages → Build and deployment → Source** den Punkt **GitHub Actions** wählen.
3. Warten, bis der Workflow „Deploy to GitHub Pages“ durchgelaufen ist. Die Seite läuft unter `https://<Benutzername>.github.io/<Repository>/`.

## Geschichtliche Hinweise

- **Anzahl der Stecker**: Die Maschine hat 26 Buchsen, also höchstens 13 Paare; mitgeliefert wurden 12 Kabel, davon 10 im Einsatz und 2 als Ersatz. Vorschriftsmäßig steckte die Wehrmacht in der ersten Hälfte der 1930er Jahre meist nur **6 Kabel**; ab dem 1. Oktober 1936 (andere Quellen nennen Januar 1939) wurden **10 Kabel** zum Standard. Die App erlaubt daher jede gültige Kombination von 0 bis 13 Paaren und bietet Zufallsvoreinstellungen mit 6 und 10 Paaren. Die Voreinstellungen erzeugen gültige Zufallspaare und bilden keinen echten Tagesschlüssel ab.
- **Deutsch**: Die militärische Enigma hatte nur 26 Buchstaben. Vor dem Senden schrieb der Funker Umlaute und ß nach den damaligen Regeln in `AE`, `OE`, `UE` und `SS` um; der Empfänger erhielt also die umgeschriebene Schreibweise. Die App macht diesen Schritt ausdrücklich zur Aufbereitung bei der Nachrichtensprache Deutsch.
- **Kerben und Ringstellung**: Die Kerben sitzen am Buchstabenring; den Übertrag löst das Buchstabenfenster aus (bei I–V Q, E, V, J, Z; bei VI–VIII Z, M), unabhängig von der Ringstellung. Die Ringstellung verschiebt nur die interne Verdrahtung.

## Projektstruktur

```
src/
  enigma/        reine Engine: Verdrahtungstabellen, Walzenschritt, Steckerbrett, Textaufbereitung, mit Tests und Referenzvektoren
  i18n/          Sprachtabellen für sechs Sprachen, Spracherkennung, Übersetzungsfunktion
  state/         Einstellungsmodell, Lesen und Schreiben von localStorage
  three/         prozedurale 3D-Szene und Texturenerzeugung
  ui/            React-Komponenten: Kopfleiste, 3D-Ansicht, Nachrichtenkonsole, Walzenkasten, Steckerbrett
  styles/        Designvariablen und responsive Stile
e2e/             Playwright-End-to-End-Tests
tools/oracle/    Skripte zur Erzeugung der py-enigma-Vektoren während der Entwicklung; nicht Teil des Builds
public/          statische Dateien (Favicon)
```

## Browserunterstützung

Alle End-to-End-Fälle laufen in Chrome, Microsoft Edge und WebKit, der Engine von Safari. Ohne WebGL erscheint automatisch die statische Ersatzzeichnung. Ziel sind aktuelle Versionen von Safari, Edge und Chrome sowie ihre mobilen Fassungen für iOS und Android.

## Lizenz

[MIT](LICENSE) © 2026 Tony Chang
