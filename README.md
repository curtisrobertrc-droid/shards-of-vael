# Shards of Vael: Vault Runners

A squad dungeon run set in Greenhollow Vale. Original world. Free in the browser.

The Lantern moon is broken. Under the old mill, a vault rearranges itself at every London dawn. You lead up to four guardians. The others follow and fight. Shards are the loot and the coin.

**Play from this folder:** `python3 -m http.server` and open the printed address. See [BUILD.md](BUILD.md) for the GitHub Pages, itch.io, and Y8 packages.

## A run

- **Beacon yard.** Edda sets the squad. Pip spends shards. The notice board is the shared ledger. The mill door starts the day.
- **Daily vault.** Eight chambers and a keeper. The layout is seeded from the London date, so everyone has the same vault until dawn.
- **Endless descent.** The same doors, and they do not stop. It gets harder. The endless score stays on this device. Only the daily vault is sent to the ledger.
- **Between runs.** Raise a guardian, recruit Sir Caldus, Marla Reed, or Ness Bramble, and buy weapons, wards, and trinkets. Three rarities: Ash, Bright, Lantern.
- **Style shop and season.** Gleams are a second purse, earned from vault clears, star ratings, the daily vault, score marks, and streaks. They buy visual cloth only: armour tints, weapon trails, crests, and portrait frames. Four featured pieces change at London dawn, and legendaries are sold only in that row. The season pass is free: 24 tiers each London month. Gleams are not the shards Pip spends, and they are not for sale. Saves sit beside the vault save as `vael.gleams.v1`, `vael.shop.v1`, and `vael.season.v1`.
- **Fourfold Vigil.** A crest stays locked until `vael.fourfold.v1` is `1`. A parent frame can send `{ type: 'arcade-fourfold', value: true }` and the crest lights. The game does not send anything back.

Progress is saved in this browser (`localStorage`). There is no account and no chat.

## Controls

WASD or arrows move. Click a foe to mark them. Click the ground to walk there. `1` and `2` are the leader’s skills. `Q` is a draught. `F` marks the nearest foe. `E` talks in the village. `Esc` pauses. `M` mutes. The wheel zooms.

On a phone, the stick is on the left and the buttons are on the right.

## Ledger

Daily scores go to the Deadspan Arcade at `https://deadspan-arcade.curtis-robert-rc.workers.dev`, game id `vael`, in the same shape as Deadspan: Outpost. Nicknames are two words from the arcade’s list.

The server allow-list currently accepts `deadspan` and `outpost` only. Until `vael` is added, the game saves the score on this device and says the ledger refused it.

## Credits

Original world by Rob, his son, and the people of Greenhollow. 3D models and sound effects by **Kenney** (kenney.nl), CC0. Full list in [CREDITS.md](CREDITS.md).
