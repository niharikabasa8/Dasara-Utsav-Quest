# Dasara Utsav Quest – The Festival Adventure

![Dasara Utsav Quest Banner](assets/images/banner.svg)

An original, vibrant 2D browser adventure game inspired by **Dasara (Vijayadashami)** — celebrating the triumph of good over evil through exploration, decoration, light puzzles, and a grand animated celebration.

Built with **HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, and procedural Web Audio API**. Zero backend, zero paid APIs, and no external asset dependencies.

---

## 🌟 Project Overview

In **Dasara Utsav Quest – The Festival Adventure**, you play as a cheerful young festival volunteer in the sunlit village of **Suryapur**. Over three handcrafted chapters, you prepare the village streets, decorate the temple mandapa, uncover sacred Vijayadashami artifacts, and unlock a dazzling fireworks celebration beneath a twilight sky.

---

## 🎯 Game Objectives

1. **Prepare the Village (Level 1):** Explore the bustling village lanes, lotus pond bridge, and market square to collect **12 festival essentials** (4 Marigold Flowers, 4 Clay Diyas, and 4 Brass Kalash Decorations). Chain pickups quickly to build combo multipliers!
2. **Decorate the Festival (Level 2):** Transform the temple courtyard by placing matching **Flower Torans**, **Festive Lights**, and **Rangoli & Kalash** across **9 glowing decoration slots**.
3. **Complete the Vijayadashami Quest (Level 3):** Discover **3 hidden sacred artifacts** using proximity shimmer clues and solve **2 shrine puzzles** (the Diya Sequence & Rangoli Color Alignment) to open the golden Victory Altar.
4. **Celebrate!:** Witness the **Grand Vijayadashami Celebration** complete with physics-driven fireworks, rising sky lanterns, raining marigold petals, celebratory music, and your final score & badge summary.

---

## 🪔 Dasara Festival Concept

Dasara (also known as **Vijayadashami**) marks the joyful culmination of Navaratri across India. The game draws visual and cultural inspiration from authentic festive elements:
- **Marigold & Mango-Leaf Torans** strung across doorways and courtyards
- **Clay Diyas** and warm festive lighting symbolizing light over darkness
- **Colorful Rangoli Mandalas** adorning village plazas and temple steps
- **Temple Gopuram Architecture** and brass **Kalash** motifs
- **Shami Leaves, the Golden Bow, and Silver Pooja Bell** representing Vijayadashami traditions

---

## ✨ Game Features

- **Animated Home Screen:** Live twilight village background with glowing temple, swaying torans, rising lanterns, drifting marigold petals, and horizon fireworks.
- **Original Cartoon Character:** Animated stepping walk cycle, blinking eyes, facing direction, waving/cheering pose, and soft proximity lantern halo.
- **3 Distinct Playable Levels:** Exploration & collection, interactive courtyard decorating, and hidden-object + shrine puzzle adventure.
- **Dual Controls:** Walk with keyboard/D-pad and press `Space`/`E`/`ACT`, **or** click/tap directly on glowing decoration slots and puzzle markers.
- **Professional HUD & Persistence:** Score, combo multiplier (`x1`–`x4`), level indicator, progress bar, Pause/Resume, Restart, Sound toggle, and **localStorage** high score & badge persistence.
- **6 Unlockable Achievement Badges:** *Flower Gatherer*, *Combo Spark*, *Festival Organizer*, *Master Decorator*, *Shami Seeker*, and *Utsav Champion*.
- **Original Procedural Audio:** Custom Indian-pentatonic (Bhupali-inspired) background melody, tanpura-like drone, dholak-style pulse, bell tolls, collection chimes, and firework crackles synthesized in real time via Web Audio API.
- **Fully Responsive:** Scales cleanly across desktop, laptop, tablet, and mobile screens with built-in touch D-pad & action button.

---

## 🎮 Gameplay Instructions & Controls

| Action | Desktop Keyboard | Mouse / Pointer | Mobile / Touch |
| --- | --- | --- | --- |
| Move Character | `W` `A` `S` `D` or `↑` `↓` `←` `→` | — | On-screen D-pad |
| Interact / Place / Light | `Space` or `E` | Click glowing marker | Tap **ACT** button or tap marker |
| Select Decor (Level 2) | `1` (Flowers), `2` (Lights), `3` (Rangoli/Kalash) | Click palette bar | Tap palette bar |
| Pause / Resume | `P` or `Esc` | Click ⏸ HUD icon | Tap ⏸ HUD icon |
| Mute / Unmute Audio | — | Click 🔊 button | Tap 🔊 button |

**Tips:**
- In **Level 1**, pick up items quickly to trigger `2x–4x` combo multipliers and watch for the bonus **Golden Laddoo** in the central plaza!
- In **Level 2**, walking up to a slot and pressing `Space`/`E` automatically helps pick the right decoration from your remaining stock, or pick from the palette bar to click slots directly.
- In **Level 3**, hidden objects shine brighter as your character gets closer!

---

## 🛠️ Technology Stack

- **HTML5** (semantic markup & `<canvas>` rendering)
- **CSS3** (responsive layout, flexbox/grid, glassmorphism, animations, custom theme variables)
- **Vanilla JavaScript (ES6+)** (game loop, delta-time physics, collision detection, particles, fireworks, state machine)
- **Web Audio API** (procedural festive music & sound effects)
- **LocalStorage API** (persistent high score, sound preference, unlocked badges)

---

## 📁 Project Structure

```text
Dasara-Utsav-Quest/
├── assets/
│   ├── audio/              # Reserved for optional external audio tracks
│   ├── icons/
│   │   ├── favicon.svg     # Custom glowing diya favicon
│   │   └── logo-emblem.svg # Original sacred bow & diya emblem
│   └── images/
│       └── banner.svg      # Project banner artwork
├── index.html              # Game shell, HUD, modals & canvas stage
├── style.css               # Festive theme, responsive UI & touch controls
├── script.js               # Complete 2D engine, 3 levels & Web Audio synth
├── README.md               # Project documentation
└── LICENSE                 # MIT License
```

---

## 🚀 Installation & How to Run

### Option 1: Open Directly
1. Clone or download this repository:
   ```bash
   git clone https://github.com/your-username/Dasara-Utsav-Quest.git
   ```
2. Open the folder and double-click `index.html` to play in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run with a Local Server (Recommended)
Using **VS Code Live Server**:
1. Open `Dasara-Utsav-Quest/` in VS Code.
2. Right-click `index.html` → **Open with Live Server**.

Or using **Python**:
```bash
cd Dasara-Utsav-Quest
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.

---

## 🌐 Deployment Instructions

### GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Source**, choose `Deploy from a branch`, select `main` and `/ (root)`, and click **Save**.
4. Your live game will be available at `https://your-username.github.io/Dasara-Utsav-Quest/`.

### Netlify / Vercel
- Drag and drop the `Dasara-Utsav-Quest` folder into Netlify Drop, or connect your GitHub repo with no build command and publish directory `.`.

---

## 📸 Screenshots

| Home Screen & Village Theme |
| --- |
| ![Dasara Utsav Quest Preview](assets/images/banner.svg) |

> *Tip: Add live gameplay screenshots (`home.png`, `level1.png`, `level2.png`, `level3.png`, `finale.png`) inside `assets/images/` and link them here after your first playthrough!*

---

## 🙏 Credits & Asset References

- **Game Design, Code, Canvas Artwork & Procedural Audio:** Created from scratch as an original project — zero third-party copyrighted assets or sprites.
- **Typography:** [Google Fonts](https://fonts.google.com/) (`Cinzel Decorative`, `Cinzel`, `Poppins`) with graceful local serif/sans fallbacks for offline play.
- **Icons & Banner:** Custom hand-authored SVGs stored in `assets/icons/` and `assets/images/`.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
