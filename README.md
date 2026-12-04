# Call Centre Chaos — v0.3.0

A browser co-op office game with an interactive 3D night-shift office and offline adaptive caller characters. The scenarios are fictional and focus on spotting suspicious messages and choosing safe next steps.

## Play

- Open `index.html` in a modern browser for solo play.
- Click **Create Crew** to open an online room. Share the invite link with friends.
- Friends open the invite link or enter the crew code. The host starts the shift.
- Drag the 3D office view to look around; use the mouse wheel or trackpad to zoom.

## 3D office

The live office is rendered with Three.js from a CDN. It includes a low-poly night office, desks, monitors, desk phones, seating, coworkers, window skyline, office lighting and a live-call beacon. It is intentionally kept lightweight and runs as a static GitHub Pages project. The regular game interface remains usable if the 3D library cannot load.

## Adaptive caller AI

Callers use a local conversation simulation rather than a cloud LLM. It includes: intent scoring for natural-language questions, caller personality, trust and stress, memory of recent questions, repeated-question handling, evidence tracking, confidence feedback and responses that change with the conversation. Gathering enough case evidence before choosing an answer can earn a small team cash and XP bonus. No API key, account or extra game server is needed.

The room host processes caller conversations and shares the updated state with the crew.

## GitHub Pages

1. Create a GitHub repository.
2. Upload `index.html`, `styles.css`, `game.js` and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Open the Pages link GitHub provides. Keep `index.html` in the repository root.

`README.md` is optional for GitHub Pages.

## Multiplayer and compatibility

Online rooms use Trystero/WebRTC through a public signalling network; no dedicated game server needs to be installed. Three.js and Trystero are loaded from public CDNs, so the first load needs internet access. Some restricted school or work networks block peer-to-peer connections.

The project is static-host friendly and does not need Node.js, a build step, API key or install.
