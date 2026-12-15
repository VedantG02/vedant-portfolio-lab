# Vedant Portfolio — 3D Engineering Metaverse (`Vedant-Portfolio-Lab`)

A full-viewport **Three.js 3D Interactive Metaverse** portfolio built with **React 18 + TypeScript + Vite + Tailwind CSS + GSAP**, inspired by Bruno Simon's physical world exploration and tailored to Vedant Gavhane's Software R&D, Electronics, and Robotics identity.

## Interactive 3D World Features

- **High-DPI Post-Processing & Shaders**: `EffectComposer` + `UnrealBloomPass` + `ACESFilmicToneMapping`, `2048×2048` soft shadows, `1024×1024` anisotropic textures, procedural atmospheric SkyDome, and 3D exhaust/drift particle sparks.
- **Upgraded Drift & Chain-Reaction Physics** (`src/world/physics.ts`): Forward/lateral traction drift, spring-damper suspension on landing, crate-to-crate collisions, and 10 collectible floating Energy Cores.
- **Dual-Mode NCS Background Music** (`src/world/music.ts`, `public/audio/README.md`): Built-in 128 BPM electronic synth sequencer with volume slider + automatic playback of any official `public/audio/ncs-track.mp3` you drop in.
- **5 Interactive Engineering Districts + Spawn Plaza**:
  - `00 // VEDANT CORE`: Welcome arch + knockable 3D physics crates
  - `01 // SAGITEC TOWER`: Floating wireframe data cubes (`DocEditor`, `OpenXML`, `Reporting & Logging`)
  - `02 // POWER PULSE CORE`: Rotating energy reactor launching the live **Power Pulse Oscilloscope Simulator** & `VG // SHELL`
  - `03 // ROBOCON FOUNDRY`: Robotics gantry + 3D jump ramps for airborne launches
  - `04 // SPRINGER ANPR GATE`: Animated parking barrier arm that physically scans and lifts when the rover approaches
  - `05 // CREDENTIALS MONOLITH`: Access Resumes, Learning Lab, and Classic Editorial Ledger
- **Live Minimap Radar, Chase/Aerial Camera (`C`), Procedural WebAudio SFX, Day/Night World Switch, and Grounded Chat + Voice Assistant**.

## Local Commands

```powershell
npm.cmd install
npm.cmd run dev      # Launch interactive 3D metaverse locally
npm.cmd run build    # Type-check + production bundle into dist/
```
