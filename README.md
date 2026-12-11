# RawShuffle for Spicetify (Spotify Desktop)

**RawShuffle** brings true, unbiased playlist shuffling to the **Spotify Desktop app** via [Spicetify](https://spicetify.app/)—built for giant playlists (2,000+ songs), Liked Songs, and albums.

> **Using Chrome, Edge, Brave, or Firefox?** Get the browser extension for YouTube & Spotify Web at [ZEKEyo/RawShuffle](https://github.com/ZEKEyo/RawShuffle).

## Features
- **True Unbiased Randomness (CSPRNG):** Picks every other song with an identical mathematical chance (`1 / (N - 1)`) using `crypto.getRandomValues` + rejection sampling, never repeating the same track back-to-back.
- **Full Playlist Indexing:** Reads 100% of any playlist, Liked Songs, or album directly through Spotify's desktop APIs—no API keys or scroll caps.
- **Auto-Disable Shuffle & Smart Shuffle:** Automatically turns off Spotify's built-in Shuffle and Smart Shuffle so they never hijack playback.
- **Media Keys, Miniplayer & Controls:** Hooks Spotify Desktop's native `skipToNext` and `skipToPrevious` actions so keyboard media keys, Windows media controls, Spotify's Miniplayer, and player bar buttons all follow RawShuffle.
- **Manual-Pick History Sync:** Clicking any song manually inserts it into your shuffle history so **Previous** and **Next** step cleanly through both random and manual selections.
- **Instant Playlist Search (`🔍`):** Search every loaded song in memory by title, artist, album, or `#trackNumber` with full keyboard navigation (`↑`/`↓`/`Enter`/`Esc`).
- **Movable & Hideable Floating Bar:** Drag the `⋮⋮` handle anywhere on screen (double-click to reset), or click `—` to hide it and reopen anytime via the bottom-right Playbar icon (right-click) or **Profile Menu → RawShuffle**.
- **Optional Extras:** Toggle **Reduce Session Repeats** or **Cloudflare LavaRand** entropy mixing inside **RawShuffle Settings (`⚙`)**.
- **Right-Click Context Menu:** Right-click any playlist or album and select **Play with RawShuffle**.

## Installation

### Option 1: Spicetify Marketplace (Recommended)
1. Open **Marketplace** in Spotify Desktop.
2. Go to the **Extensions** tab, search for **RawShuffle**, and click **Install**.
3. Reload Spotify when prompted.

### Option 2: Manual Install
1. Download [`rawshuffle.js`](https://raw.githubusercontent.com/ZEKEyo/RawShuffle-Spicetify/main/rawshuffle.js) and place it in your Spicetify Extensions folder:
   - **Windows:** `%APPDATA%\spicetify\Extensions\rawshuffle.js`
   - **macOS / Linux:** `~/.config/spicetify/Extensions/rawshuffle.js`
2. Run:
   ```bash
   spicetify config extensions rawshuffle.js
   spicetify apply
