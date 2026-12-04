# Call Centre Chaos

A small browser co-op game inspired by the silly teamwork and call-centre chaos of co-op job simulators. This version is about helping fictional callers identify suspicious messages and choose safe next steps.

## Play

- Open `index.html` in a modern browser for solo play.
- Click **Create Crew** to open an online room. The game copies an invite link; send it to friends.
- Friends open that link to join the same room. The host starts the shift.
- You can also join by pasting a crew code into the menu.

Online rooms use Trystero/WebRTC through a public signaling network. There is no game server to install or configure. Some school, work, or tightly restricted networks block peer-to-peer connections; try another network if a crew cannot connect. Solo mode does not need the multiplayer library.

## GitHub Pages

1. Create a GitHub repository.
2. Upload **all three files** (`index.html`, `styles.css`, and `game.js`) to the repository's top level. Keep their names unchanged.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Open the Pages link GitHub provides. The entry file must be named `index.html` and must stay in the repository root.

`README.md` is optional for GitHub Pages; it is included here with the setup steps.

## Notes

- Best on a desktop browser, with a responsive layout for smaller screens.
- Online play requires an internet connection and WebRTC support.
- Callers and scenarios are fictional and scripted. The game does not connect to real callers, accounts, or payment systems.
