# Glyphburn

**A cockpit typing arcade.** Type incoming words to lock contacts and clear a path through 30 destinations. Keep your hull intact, fly three waves at a time, and refit between runs through deep space.

[**Play in your browser**](https://tilhr.github.io/glyphburn/) · [**World records**](https://github.com/tilhr/glyphburn/blob/records/WORLD_RECORDS.md) · [**Download the public prerelease**](https://github.com/tilhr/glyphburn/releases)

![Glyphburn’s Cartridge 87 launch deck, with the pixel-skull ranked key and a terminal-style flight brief](docs/media/launch-deck.webp)

New ranked runs publish replay-derived typing accuracy, interceptions, and best streak. A dash means the field was not recorded on an older score. The game does not publish individual keystrokes.

Discord Activity: [Terms of Service](TERMS.md) · [Privacy Policy](PRIVACY.md)

## Take your first flight

1. Pick **Cadet**, **Arcade**, or **Ace**. Use **Practice flight** to learn the cockpit without posting a score.
2. Type the first letter of an incoming word to lock onto it. Finish the word before the contact crosses the canopy. Fast asteroids use short words, raiders weave, and armored contacts can take more than one word.
3. Dock after every third wave. Spend earned credits on a hull patch, a deflector, or a stasis field. Ship refits are cosmetic and free. No real money is involved.

| Control | What it does |
| --- | --- |
| **A–Z** | Lock and complete words |
| **← / →** | Temporarily steer; release to return to tracking assist |
| **Q / E** | Burst Fire / Pulse Grenade. When typing a locked word, use **Alt+Q / Alt+E** or tap the HUD controls. |
| **Space** | Gravity Breaker. Three charges per run. |
| **Esc** | Pause or resume flight |

<details>
<summary>Watch a short flight clip (animated GIF)</summary>

![Practice run showing contacts approaching, a typed intercept, and the Gravity Breaker effect in the cockpit](docs/media/practice-flight.gif)

</details>

## Explore the cockpit

- **Four themes:** Cartridge 87, Parallax Bridge, Blackbox Console, and Silent Running. Change themes without restarting the run.
- **Refit hangar:** Try four hulls and change projectile looks, colors, and trails. Sound previews and cosmetics do not change damage or scoring. Open **Preview hangar** from the start screen to browse without playing through three waves.
- **Flight Atlas and Incoming contacts:** Inspect the route or view contact words and armor as a list. Both pause active flight; resume explicitly.
- **Sound and motion:** Sound effects and the five-track original soundtrack have separate opt-in toggles. Reduced motion is respected. A physical keyboard on a desktop browser is recommended; mobile users can continue and tap **Type** for the software keyboard.

![Refit hangar with a ship on the runway and selectable hulls and service upgrades](docs/media/refit-hangar.webp)

<details>
<summary>Watch four hulls in the refit bay (animated GIF)</summary>

![Four cosmetic hulls selected in the playable hangar preview](docs/media/hull-refit.gif)

</details>

## World records

Choose **Start ranked flight** to compete. After a scoring run ends, enter three A–Z initials and submit explicitly. Initials and scores are public, including in the [GitHub mirror](https://github.com/tilhr/glyphburn/blob/records/WORLD_RECORDS.md); an arcade alias is fine. Each difficulty has its own top 20. Practice scores stay in your browser. If a ranked flight is interrupted by a long browser stall, it can finish as a local-only result.

The game reads live standings. GitHub mirrors them hourly when results change and may lag. The server replays recorded game inputs to verify a submitted result against the rules. It does **not** certify who played or whether a human entered the inputs.

## Run the source locally

The game uses HTML, CSS, JavaScript, and Canvas. Font and audio assets are bundled; there is no package install for the game or its core tests. From the repository root, serve the game:

    python3 -m http.server --bind 127.0.0.1 8000 --directory dist

Open **http://127.0.0.1:8000/** and choose Practice. In a Git checkout, run the included checks with current Node.js:

    node --test

| In the repo | What it contains |
| --- | --- |
| [dist/](dist/) | Playable game, cockpit themes, engine, and bundled assets |
| [leaderboard/](https://github.com/tilhr/glyphburn/tree/main/leaderboard) | Ranked replay verification, score service, and tests |
| [tools/](tools/) | Reproducible release packager and soundtrack source |
| [Security policy](SECURITY.md) | Private reporting instructions and supported builds |

The live game tracks the deployed build. Each downloadable prerelease is a fixed snapshot; see the [release notes](https://github.com/tilhr/glyphburn/releases) for the changes and scope.

Created by [tilhr](https://github.com/tilhr). The bundled Raleway font is distributed under its [SIL Open Font License](dist/font/OFL.txt).
