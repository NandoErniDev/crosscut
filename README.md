# Crosscut

A single-player voxel arena shooter for Freebuff Sites. Three arenas (Quarry,
Foundry and Ridge), three modes (free-for-all, team deathmatch and one-shot
sniper), five computer opponents, five weapons and bunny hopping. Rounds end on
a kill or team-score limit, or on the clock. Escape pauses the simulation.

## Run

```sh
bun install
bun run dev
```

For the actual Workers runtime:

```sh
bun run build
bun run preview
```

Open http://localhost:8796 in a desktop browser. Use mouse and keyboard. Embedded
browsers that refuse pointer capture offer an in-window mouse fallback; a normal
browser with pointer capture is recommended for unrestricted turning.

## Freebuff Sites

Build and deploy `deploy.json` through Freebuff Sites. Test the preview, then
publish the production environment when ready.
The artifact is a standard ES-module Worker with an `ASSETS` binding and a Vite
client bundle. It requires no Durable Objects, realtime binding, database, auth
registration, credentials, or application secrets. The entire match runs locally
at a fixed 60 Hz, with interpolation for rendering between simulation steps.
All models, effects, audio and fonts are generated locally or bundled.

Stats are saved only in this browser. They are not account stats, are not synced,
and reset if browser storage is cleared. This solo game has no
sign-in. Local scores are editable by the player and are unsuitable for competitive
leaderboards without a separately designed trusted backend.

## Customize

- `src/shared/maps.ts`: all three arena layouts, cover, spawns and palettes.
- `src/shared/modes.ts`: kill limits, clocks, teams and weapon rules.
- `src/shared/physics.ts`: movement, acceleration, air control and weapon spray.
- `src/shared/navigation.ts`: the bots' per-map ground navigation grid.
- `src/shared/game.ts`: combat, teams, AI, rounds and respawns.
- `src/shared/session.ts`: solo session, pause and local records.
- `src/client/scene.ts`: procedural voxel art, weapons, lighting and effects.
- `src/client/style.css`: typography, menu and HUD.

## Verify

```sh
bun run typecheck
bunx bun@1.3.14 test tests
bun run build
```

Tests cover collision, momentum, gun damage, cover, fire rate, spawn protection,
teams, one-shot kills, pausing, persisted round results, navigation between all
spawns on every map, and a full bot round followed by reset. Browser checks cover
map and mode selection, starting, movement, firing, weapon switching, pause/resume,
settings and ending a match.
