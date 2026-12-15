# Status

App version: see shared/version.js. Last owner hand-check: 2026-12-15 on 0.9.102.

## Verified by owner (manual)
- Import of a 1897-texture pack whose 282 files are BMP bytes named .png: all imported, transparency intact.
- Edit, save, restart. Export, delete, re-import. Backup, change, restore. Two-tab conflict dialog appears and nothing is overwritten.
- Dispenser/dropper direction menu (side, up).

## Not run
- node scripts/validate.mjs and CI: never run by the agent; owner has not reported a result.
- Performance measurements, WebGL and Android checks, Pages SHA: owner accepted as fine without measuring.

## Known limits
- Import reads .png entries only. .tga entries in a pack are ignored.
- Converted non-PNG images pass through a canvas; colour of fully transparent pixels is not preserved.
- One pack import may not exceed the limits in docs/index.md.

## Planned, not started
- All-in-one local tools without paid subscriptions: ZIP to mcpack, Java and Bedrock texture converters.
- TGA import.
