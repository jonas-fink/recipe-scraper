# BRAND — Redukt

Verbindliche Marken- und Designsystem-Referenz für **Redukt** (Designsprache: *Nachtküche*).
Zielmarkt ist **DACH (Deutsch-first)**; alle UI-Texte, Metadaten und Beispiele folgen diesen Regeln.

---

## 1. Markenkern

- **Name:** **Redukt** — abgeleitet von der kulinarischen *Reduktion* (Einkochen auf die Essenz) und dem strukturellen Reduzieren langer Reels, Videos und Food-Blogs auf das Wesentliche: Zutaten und Schritte.
- **Schreibweise:** Immer **Redukt** (Title Case) in Fließtext, Header-Wordmark, `<title>` und App-Manifest. Großschreibung (`REDUKT`) nur innerhalb von `.label-mono`-Tags. Nie `redukt` oder `Redukt.app` als Produktname.
- **Positionierung:** Kein verspielter Food-Blog, sondern ein ruhiges, präzises Küchenwerkzeug. *Link rein → geprüftes Rezept → Wochenplan → Einkaufsliste → Kochmodus.*
- **Claim / Leitidee:** *„Verwandle jedes Reel in ein Rezept, das du wirklich kochen kannst.“* / *„Schluss mit Screenshots von Rezepten.“*

---

## 2. Logo & Marken-Assets

Das Zeichen ist ein geometrisches **`R`** mit horizontalem **Reduktionsschnitt** (abgesetzter Diagonalstrich, bündig mit dem rechten Bogenrand auf dem 64×64-Raster). Es funktioniert ohne Qualitätsverlust von 16 px (Favicon) bis 512 px (PWA-Icon).

| Asset | Pfad | Verwendung |
| :--- | :--- | :--- |
| Primär-Marke (Lime-Kachel) | `recipe-scraper-client/src/assets/redukt-mark.svg` | Header-Brand, App-Icon |
| Monochrom-Glyphe (`currentColor`) | `recipe-scraper-client/src/assets/redukt-glyph.svg` | Leere Bild-Platzhalter, Wasserzeichen, einfarbige Flächen |
| Horizontal-Lockup | `recipe-scraper-client/src/assets/redukt-lockup.svg` | README, Dokumentation, externe Präsentation |
| Browser-Favicons | `public/favicon.svg`, `public/favicon.ico` | Tab-Icon (16 / 32 / 48 px) |
| PWA & Apple Icons | `public/pwa-{64,192,512}x*.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png` | Home-Screen, Android Share Target, iOS |

### Regeln
- **Schutzraum:** Mindestens `25 %` der Markenhöhe rund um die Kachel (im Header: `gap-2.5` zur Wordmark `Redukt` in `Space Grotesk Bold`, `tracking-tight`).
- **Kein generisches Besteck-Clipart**, keine Farbverläufe, keine Schlagschatten, keine Outlines um das Zeichen.
- **Bild-Platzhalter:** Rezepte ohne eigenes Foto zeigen eine dezente Fläche (`bg-elevated`) mit der monochromen Redukt-Glyphe in geringer Deckkraft — keine Emojis in App-Chrome.

---

## 3. Farbsystem („Nachtküche“)

Dunkle, warm-oliv getönte Arbeitsflächen mit **genau einem Akzent (Lime)**. Keine Gradients, kein Glassmorphism. Quelle der Wahrheit ist `recipe-scraper-client/src/index.css` (`@theme`).

| Rolle | Token | Wert | Einsatz |
| :--- | :--- | :--- | :--- |
| Canvas | `--color-bg` | `#0e0f0c` | Seitenhintergrund, Eingabefelder auf Surface |
| Oberfläche | `--color-surface` | `#181a16` | Karten, Header, Dock, Dialoge |
| Angehoben | `--color-elevated` | `#23251f` | Aktive Tabs, Bild-Platzhalter, Toasts, Hover |
| Rahmen | `--color-border` | `#2a2d27` | Standard-Trennlinien & Kartenränder |
| Rahmen stark | `--color-border-strong` | `#3a3e35` | Inputs, sekundäre Buttons, Dialogränder |
| Text primär | `--color-text` | `#edede6` | Überschriften, Fließtext |
| Text sekundär | `--color-text-muted` | `#9a9c92` | Beschreibungen, `.label-mono`, inaktive Icons |
| Text dezent | `--color-text-subtle` | `#868980` | Placeholder, unmarkierte Favoriten |
| Akzent | `--color-primary` | `#c8f25c` | Primäre CTAs, Mengen, aktive Schritte, Fokus-Ring |
| Akzent Hover | `--color-primary-soft` | `#ddf79a` | Hover-Zustand auf primären Lime-Buttons |
| Erfolg | `--color-success` | `#c8f25c` | Bestätigungen (identisch mit Akzent) |
| Warnung | `--color-warning` | `#e0c35a` | Fehlende KI-Mengenangaben im Entwurf |
| Gefahr | `--color-danger` | `#f0998b` | Fehlermeldungen, Löschen, Logout-Hover |

- **Canvas / WebGL (z. B. `HeroScene.tsx`):** Farben zur Laufzeit aus den CSS-Variablen (`getComputedStyle`) lesen statt Hexwerte separat zu pflegen.

---

## 4. Typografie

- **Display & UI (`--font-sans` / `--font-display`):** `Space Grotesk` (400, 500, 700). Überschriften `font-bold tracking-tight`, Fließtext ruhig und klar.
- **Technisch & Mengen (`--font-mono`):** `JetBrains Mono` (400, 500).
  - `.label-mono` (`11px`, `0.08em` Tracking, Uppercase, `text-text-muted`) für Sektions-Labels (`ZUTATEN`, `SCHRITTE`) und Metazeilen (`ABENDESSEN · 25 MIN · 2 PORT.`).
  - Mengen (`200 g`, `3 EL`), Schrittzähler (`01 / 06`), URLs und Kalenderdaten stehen immer in Mono.

---

## 5. Form, Icons & Bewegung

- **Radien:** Ausschließlich die Tokens aus `@theme` nutzen (`--radius-sm: 8px`, `--radius-md: 10px`, `--radius-lg: 14px`, `--radius-xl: 20px`, `--radius-full: 999px`). Kleine Inline-Chips (z. B. Monatskalender-Einträge, Checkbox-Mockups) nutzen `--radius-xs: 4px`.
- **Icons:** Ausschließlich `lucide-react` mit `strokeWidth={1.5}` für Navigation, Aktionen und Metadaten (Ausnahme: kompakte/fette Icons auf Lime-Buttons). Keine Food-Emojis in der App-UI; Emojis sind nur zulässig, wenn externe Social-Media-Captions zitiert werden.
- **Dialoge:** Einheitlich `backdrop:bg-black/60`, `rounded-xl border-border-strong bg-surface`, mobil als Bottom-Sheet (`data-sheet`).
- **Bewegung:** Kurze, unterbrechbare CSS-Transitions (`--ease-out`, `--ease-drawer`, `--ease-in-out`) statt schwerer JS-Animationen; jede Bewegung respektiert `prefers-reduced-motion: reduce`.

---

## 6. Sprache & Tonalität (DACH)

- **Sprache:** Durchgängig **Deutsch (`lang="de"`)**, lockeres **„du“**, kurze aktive Verben (*Rezept holen*, *Prüfen & speichern*, *Kochmodus starten*).
- **Kein Entwickler-Jargon:** Begriffe wie *parse*, *scrape* oder *snapshot* gehören in Code/Doku, nicht in die UI (z. B. `LINK → REZEPT → KOCHEN` statt `PASTE → PARSE → COOK`).
- **Kategorien:** Intern bleiben die kanonischen API-/DB-Schlüssel (`Breakfast`, `Lunch`, `Dinner`, …) stabil; in der UI werden sie ausschließlich über `categoryLabel()` auf Deutsch angezeigt (*Frühstück*, *Mittag*, *Abendessen*, *Dessert*, *Snack*, *Getränk*, *Vegetarisch*, *Vegan*).
- **Fallback- & Beispieltexte:** Deutsch und realistisch (`Unbekannt` statt `Anonymous`, `name@beispiel.de` statt `you@example.com`, `Alex Beispiel` statt `Jane Doe`).
