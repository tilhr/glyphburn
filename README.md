# Glyphburn

A standalone space typing arcade game. Open dist/index.html or serve dist/ as static content. No external libraries or telemetry.

Type any contact’s word to lock, then finish it. Orange asteroids approach at variable speeds and use short words. Blue raiders weave. Carriers and command ships require multiple words. A breach costs one hull unless the deflector absorbs it. Esc pauses; switching away automatically pauses an active run.

The first six sectors have different encounter mixes; later circuits increase the pressure. After every three waves, the game waits in a dock. Spend earned in-game credits on a hull patch, a one-hit deflector or a stasis field for the next wave. No checkout or real money. Best scores are browser-local and separate by difficulty and build generation.

From the repository root, run all checks with `node --test`.

## World records

[Play Glyphburn](https://tilhr.github.io/glyphburn/) · [Public standings on GitHub](https://github.com/tilhr/glyphburn/blob/records/WORLD_RECORDS.md)

Choose **Start ranked flight** to compete and submit three A–Z initials after a scoring run ends. Initials and results are public; use an arcade alias, not private information. Rankings are separate for Cadet, Arcade, and Ace. The board keeps the top 20 per difficulty. Practice flights and their local bests are not uploaded.

The game reads the live standings. GitHub mirrors the same standings hourly when they change and may lag. Server-side replay verifies the score under the game rules; it doesn't verify who played or whether play was human.

Q fires a burst at up to three contacts; E detonates a pulse near the closest contact. When typing a locked word, Q and E remain letters. Use Alt+Q / Alt+E or the weapon buttons to attack mid-word. Both attacks recharge in active flight and don't affect typing accuracy.

## Flight themes and journey

Cartridge 87, Parallax Bridge, Blackbox Console, and Silent Running can be switched in flight without resetting the run. The choice is saved in this browser. Destinations follow wave progression independently of cockpit livery, with a short crossfade between zones. Radial civilian traffic is cosmetic only: freighters, probes, mining tenders, sails, migrating rays and tugs never acquire a typing label, award points or enter weapon targeting. The decorative renderer uses an independent random stream and honors reduced motion.

## Deep-range flight preview

The first six destinations are retained and 24 originals extend the route. Clear a wave to advance one destination; dock breaks still occur after each third wave. Zone 31 begins the next circuit. The Flight Atlas previews all 30 destinations without changing gameplay, credits, or best scores.

Typing selects and tracks a contact automatically. Left/Right arrows temporarily take the helm without using any letter key; release to hand control back. Reduced-motion settings hold the pilot steady. Steering is visual assistance, not a new targeting requirement: words, attack radii, damage and scoring follow the existing combat rules. Contacts enter near the top of the playable viewport. Skimmers and armored Wardens join the roster beyond the original six zones.

## Compact cockpit and resupply

Type directly in flight. On touch screens, tap **Type** to open the system keyboard. The lock and status readout sits just below the scoreboard. **Space** or the **Gravity Breaker** key clears light contacts, removes one armor layer, and briefly slows survivors. You get three charges per run; using it without a target costs nothing. Keyboard tips live under **Controls**. Docking after wave three (and every third wave after that) secures the shuttle in a theme-specific berth. Hull patch, Deflector, and Stasis field purchases update the run immediately and show distinct service animations; reduced motion skips the animations. Undock waits for any active service, then moves the ship through the gate and starts the next wave. The collapsed Flight Atlas opens without changing the run. Esc or Pause holds the flight clock, canvas, cooldowns, traffic, and incoming contacts until resumed.

## Original soundtrack

Five original stereo cues, from “Gravity Well” to “Light Still Travels,” play from bundled MP3s. Music starts only when the player opts in; turning it off does not change sound effects. Launch, high-pressure waves, docking, and run end choose a cue; the score crossfades between scenes. Pause freezes playback and resumes from the retained position. No remote fonts, audio libraries, samples, tracking, or streaming services are required.

Editable source: `tools/render_score.py` (all cues) and `tools/render_title.py` (Gravity Well alone). It composes and mixes the cue assets deterministically using NumPy/SciPy and encodes them through FFmpeg. The generated MP3s are checked in so a player needs no audio tooling.

## Cartridge 87 design review

This isolated preview adds Cartridge 87, a fourth NES-inspired cockpit. Solar Kite, Glass Needle, Lunar Anvil and Night Manta are larger pixel-art hulls that can be fitted for free in the dock. Cosmetic selection never changes movement, hull points, price, scoring, or abilities. Use **Preview hangar** on the title screen to compare all four without flying three waves. Your selection is stored in this preview browser.

## Startup and briefing

The loading sequence waits for the first cockpit frame and bounds the optional display check. Reduced motion and the Skip animation control bypass the flourish. The translucent command deck sits over the actual flight canvas, with three short briefing pages, difficulty selection, and direct routes to Launch and Preview hangar. Skipping the brief does not start a run, and Music remains opt-in.

## Inspecting flight and touch controls

Open **Incoming contacts** to read the words, lock and armor status without reading the canvas. Opening it or **Flight Atlas** pauses flight. Closing the panel leaves flight paused; choose **Resume flight** to continue. On touch devices, undocking holds the next wave until **Type & resume**, a direct gesture for the software keyboard.
