# Harmony Pads

An audio-reactive instrument that uses hand tracking (MediaPipe) to control
three harmonic sound pads. Move one hand at a time into an oval on screen —
the closer you get to the center, the louder that pad becomes.

---

## Quick Start (if you received a ready-to-use folder)

If someone shared this folder with you and it already contains a `lib/`
folder and a `mediapipe/` folder full of files, everything is already set
up. You just need a way to run it locally:

1. Install **[VS Code](https://code.visualstudio.com)** (free).
2. In VS Code, install the **Live Server** extension:
   - Click the **Extensions** icon in the left sidebar (looks like small squares).
   - Search for `Live Server`.
   - Click **Install**.
3. In VS Code: **File → Open Folder...** and select this `harmony-pads` folder
   (open the whole folder, not just a single file).
4. In the file list on the left, right-click `index.html` → **"Open with Live Server"**.
5. Your browser opens automatically. Allow camera access when prompted, click
   **START AUDIO**, and move your hands into the ovals.

That's it — no internet connection needed after this point (everything runs
locally).

> If "Open with Live Server" doesn't show up: make sure you opened the
> **folder** (not just the file) in VS Code, and that the Live Server
> extension shows "Uninstall" (not "Install") in the Extensions panel.

---

## Setting Up From Scratch (if `lib/` and `mediapipe/` are missing or empty)

This project needs three things that aren't included in the base code, for
size/licensing reasons:

- **p5.js + p5.sound** (the creative-coding library)
- **MediaPipe Hands** (the hand-tracking model, several files)
- **Your 3 audio files** (not something we can provide for you)

### 1. Install Node.js

Download and install the **LTS** version from [nodejs.org](https://nodejs.org).
Verify it worked by opening a terminal and running:

```
node -v
npm -v
```

Both should print a version number (e.g. `v20.11.0`).

### 2. Run the setup script

This downloads p5.js, p5.sound, and MediaPipe Hands into the right folders.
You only need an internet connection for this one step.

**On macOS / Linux:**
Open a terminal in this folder and run:
```
bash setup-offline.sh
```

**On Windows:**
Open the folder in File Explorer, click the address bar, type `cmd`, press
Enter — this opens a terminal already in the right place. Then run:
```
node setup-offline.js
```
(This also works on macOS/Linux if you prefer not to use `bash`.)

When it finishes, you should have:
```
lib/p5.min.js
lib/p5.sound.min.js
mediapipe/  (several files: hands.js, camera_utils.js, .wasm, .data, .tflite...)
```

### 3. Add your audio files

Place exactly 3 mp3 files inside the `audio/` folder, named:
```
audio/left1.mp3
audio/center1.mp3
audio/right1.mp3
```

### 4. Run it

Follow the **Quick Start** steps above (VS Code + Live Server).

---

## Project Structure

```
harmony-pads/
├── index.html          Entry point, loads p5.js / p5.sound / MediaPipe
├── sketch.js            Main p5.js sketch (hand tracking + audio logic)
├── setup-offline.sh      One-time download script (macOS/Linux)
├── setup-offline.js      One-time download script (cross-platform, Node.js)
├── audio/                Your 3 mp3 files go here
└── lib/, mediapipe/       Created by the setup script — safe to delete and
                           re-run the script if something looks broken
```

## Controls

- **START AUDIO** — must be clicked once to enable sound (browser requirement).
- **HAND DOTS** — toggle the white/gray dots that show detected hand positions.
- **FULLSCREEN** — hides the control panel and goes fullscreen.
- **Oval Width / Height sliders** — resize the three interaction zones.
- **Transpose slider** — shifts the pitch of all pads up/down in semitones.

## Troubleshooting

- **Blank/black screen, no webcam prompt** → make sure you're using Live
  Server (or another local server), not double-clicking `index.html` directly.
  Browsers block camera and file access from `file://` pages.
- **No sound** → click **START AUDIO** first; check that your 3 mp3 files
  are correctly named and placed in `audio/`.
- **`setup-offline.js` fails on the p5.sound copy step** → the script pins
  `p5@1.11.3` on purpose, since newer p5.js versions (2.x) restructured their
  package and no longer ship `p5.sound.min.js` at the same path.
