# ✈️ Wings of Bharat — IAF Aircraft Encyclopedia

> A cinematic 3D encyclopedia of Indian Air Force combat aircraft.  
> Built with vanilla HTML, CSS, JavaScript, and Three.js — **no frameworks, no build tools.**

---

## 📸 Preview

```
Hero Section       →  Rotating 3D Earth globe with orbital rings, radar sweep, and India marker
Aircraft Grid      →  3D perspective-tilt cards with holographic shimmer on hover
Modal Detail View  →  Full-screen aircraft info with specs, description, and gallery
Sound Engine       →  10 synthesized sounds — zero audio files, pure Web Audio API
```

---

## 📁 Project Structure

```
wings-of-bharat/
├── index.html           # Main HTML — structure, header, hero, grids, modal
├── styles.css           # All styles — dark 3D theme, animations, responsive breakpoints
├── script.js            # All logic — Three.js globe, tilt, reveal, modal, sound engine
└── aircraft-data.json   # Data source — all 20 aircraft (specs, descriptions, images)
```





## ✈️ Aircraft Catalogue

The site covers **20 Indian Air Force aircraft** across 3 eras:

### 🟢 Currently In Service (6)
| # | Aircraft | Role |
|---|----------|------|
| 1 | HAL Tejas (LCA Tejas) | Light Combat Aircraft |
| 2 | Sukhoi Su-30MKI | Air Superiority / Multirole |
| 3 | Dassault Rafale | 4.5-Gen Multirole Fighter |
| 4 | MiG-29 (UPG / K / KUB) | Air Superiority + Naval |
| 5 | SEPECAT Jaguar | Deep Strike / Ground Attack |
| 6 | Mirage 2000 (H/TH) | Multirole Delta Fighter |

### ⚪ Retired / Phased Out (10)
| # | Aircraft | Era |
|---|----------|-----|
| 7 | Mikoyan MiG-21 | 1963–2025 |
| 8 | Mikoyan MiG-23 | 1973–2007 |
| 9 | Mikoyan MiG-27 (Bahadur) | 1985–2019 |
| 10 | HAL HF-24 Marut | 1967–1985 |
| 11 | Folland Gnat | 1958–1978 |
| 12 | HAL Ajeet | 1977–1991 |
| 13 | Dassault Ouragan (Toofani) | 1953–1973 |
| 14 | Dassault Mystère IV | 1957–1973 |
| 15 | Hawker Hunter | 1957–1999 |
| 16 | English Electric Canberra | 1957–2007 |

### 🔵 Under Development / Future (4)
| # | Aircraft | Status |
|---|----------|--------|
| 17 | HAL AMCA | Prototype construction underway |
| 18 | Tejas Mk2 (MWF) | First flight expected 2025–26 |
| 19 | Twin Engine Deck Based Fighter (TEDBF) | Design phase |
| 20 | HAL Naval AMCA | Concept phase |

---

## 🖼️ Adding Aircraft Photos


```json
{
  "name": "HAL Tejas (LCA Tejas)",
  "img": "images/tejas.jpg",
  "gallery": [
    "images/tejas-2.jpg",
    "images/tejas-cockpit.jpg"
  ]
}
```


## 🎵 Sound Engine

All 10 sounds are **synthesized in real-time** using the Web Audio API.  
No `.mp3` or `.wav` files are needed.

| Trigger | Sound |
|---------|-------|
| Mouse enters a card | Electronic tick + pitch rise |
| Click card (open modal) | Deep thud + metallic ring |
| Modal opens | Power-up sweep + 3-note chord |
| Modal closes | Descending sweep + soft click |
| Press Escape | Descending dismiss tone |
| Filter button press | Two-step interface beep |
| Card scrolls into view | Soft data-in tick |
| Hero CTA button | Jet rumble + filtered whoosh |
| Nav link click | Sharp short tick |
| Radar (ambient) | Ping + echo every 4.2 seconds |

**Mute button** in the header toggles all sound on/off.

> Sound only starts after the first user interaction — this follows the browser's autoplay policy and cannot be changed.

---

## 🌐 3D Features

### Three.js Globe (`script.js` → `initThree()`)
- Rotating Earth with wireframe lat/lng grid
- Atmosphere glow layers (inner + outer)
- **India marker** at lat 20°N, lng 78°E with pulsing orange glow
- 3 orbital rings (cyan, orange, green) with 5 orbiting aircraft dots + trails
- 3,200 stars in a spherical field
- Mouse parallax — camera drifts with cursor
- Scroll parallax — globe slides as you scroll

### Card 3D Tilt (`initCardTilt()`)
- Mouse-tracking perspective tilt (±9° on X and Y axes)
- Holographic shimmer follows cursor inside the card
- Category-specific glow border on hover (green / gray / cyan)
- Automatically disabled on touch devices

### Scroll Reveal (`initScrollReveal()`)
- Cards animate in from depth (`rotateX` + `translateY`) as they enter viewport
- Intersection Observer — no scroll event listeners
- Staggered delay per card column (0, 80ms, 160ms)

---

## 📱 Mobile Support

| Breakpoint | Behaviour |
|------------|-----------|
| `≤ 1024px` | Tablet — radar shrinks, 2-column grid |
| `≤ 900px` | Small tablet — radar hidden, hero centres |
| `≤ 768px` | Phone — single column, full-screen modal, 2×2 filter grid |
| `≤ 390px` | Small phone — tighter fonts and spacing |
| Landscape | 2-column cards, stats row stays horizontal |

**Touch-specific behaviour:**
- Custom cursor hidden
- 3D card tilt disabled (tap opens modal directly)
- Audio unlocks on first tap
- Modal opens as full-screen bottom sheet

---

## 🔧 Customisation

### Change accent colour
In `styles.css`, update the `:root` variables:
```css
:root {
  --cyan:   #00e5ff;   /* primary accent — headers, borders, cursor */
  --orange: #ff8c00;   /* secondary accent — logo, CTA, India marker */
  --green:  #00ff88;   /* active aircraft status */
}
```

### Add a new aircraft
Open `aircraft-data.json` and add an entry to the correct category (`"active"`, `"retired"`, or `"future"`):

```json
{
  "id": 21,
  "name": "Aircraft Name",
  "role": "Role Description",
  "category": "active",
  "origin": "Country",
  "manufacturer": "Manufacturer Name",
  "img": "images/photo.jpg",
  "description": "Full description paragraph here.",
  "specs": [
    { "key": "Max Speed",   "value": "Mach 2.0" },
    { "key": "In Service",  "value": "2024" },
    { "key": "Engine",      "value": "1× Engine Name" },
    { "key": "Range",       "value": "3,000 km" }
  ],
  "gallery": [
    "images/photo-2.jpg"
  ]
}
```

### Adjust sound volume
In `script.js`, find the `SoundEngine` block and change `masterGain.gain.value`:
```js
masterGain.gain.value = 0.55;  // 0.0 = silent, 1.0 = full volume
```

---

## 🏗️ Tech Stack

| Technology | Usage |
|------------|-------|
| **HTML5** | Semantic structure, modal, canvas |
| **CSS3** | Variables, grid, animations, keyframes, backdrop-filter |
| **Vanilla JS (ES2020)** | All logic, DOM manipulation, async fetch |
| **Three.js r128** | 3D globe, stars, orbital rings — loaded via CDN |
| **Web Audio API** | Synthesized sound effects — no audio files |
| **Intersection Observer API** | Scroll-triggered card reveal |
| **Google Fonts** | Exo 2 + Share Tech Mono |

**No frameworks. No bundler. No dependencies beyond Three.js.**

---

## 🌍 Browser Support

| Browser | Support |
|---------|---------|
| Chrome 90+ | ✅ Full |
| Firefox 88+ | ✅ Full |
| Safari 14+ | ✅ Full |
| Edge 90+ | ✅ Full |
| iOS Safari 14+ | ✅ Full (touch optimised) |
| Chrome Android | ✅ Full (touch optimised) |

---

## 📜 License

This project is for **educational and informational purposes only.**  
Aircraft names, specifications, and designations are the property of their respective manufacturers and governments.  
Three.js is used under the [MIT License](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

---

## 🙏 Acknowledgements

- Aircraft data sourced from open defence publications and Wikipedia
- [Three.js](https://threejs.org) by Mr.doob and contributors
- [Google Fonts](https://fonts.google.com) — Exo 2, Share Tech Mono
- Inspired by the brave pilots and engineers of the **Indian Air Force** 🇮🇳

---

<div align="center">
  <strong>WINGS OF BHARAT</strong><br>
  <sub>Indian Air Force · Combat Aircraft Registry · Educational Encyclopedia</sub>
</div>
