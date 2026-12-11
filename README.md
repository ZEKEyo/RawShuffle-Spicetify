# RawShuffle for Spicetify (Spotify Desktop App)

**RawShuffle** brings true, unbiased playlist shuffling to the **Spotify Desktop app** via [Spicetify](https://spicetify.app/)—with full support for giant playlists (2,000+ songs), Liked Songs, and albums.

## Features
- **True Unbiased Randomness (CSPRNG):** Picks every other song with an identical mathematical chance (`1 / (N - 1)`) using `crypto.getRandomValues` + rejection sampling, never repeating the same track back-to-back.
- **Full Playlist Indexing:** Reads 100% of any playlist, Liked Songs, or album directly through Spotify's desktop APIs—no API keys or scroll caps.
- **Auto-Disable Spotify Shuffle & Smart Shuffle:** Automatically turns off Spotify's built-in Shuffle and Smart Shuffle so they never hijack playback.
- **Works with Media Keys, Miniplayer & Controls:** Hooks Spotify Desktop's native `skipToNext` and `skipToPrevious` actions so keyboard media keys, Windows media overlay, Spotify Miniplayer, and player bar buttons all follow RawShuffle.
- **Manual-Pick History Sync:** Clicking any song manually inserts it into your shuffle history so **Previous** and **Next** step cleanly through both random and manual selections.
- **Instant Playlist Search (`🔍`):** Search every loaded song in memory by title, artist, album, or `#trackNumber` with full keyboard navigation (`↑`/`↓`/`Enter`/`Esc`).
- **Movable & Hideable Floating Bar:** Drag the `⋮⋮` handle anywhere on screen (double-click to reset), or click `—` to hide it and reopen anytime from the bottom-right Playbar icon (right-click) or **Profile Menu → RawShuffle**.
- **Optional Extras:** Toggle **Reduce Session Repeats** or **Cloudflare LavaRand** entropy mixing inside **RawShuffle Settings (`⚙`)**.
- **Right-Click Context Menu:** Right-click any playlist or album and select **Play with RawShuffle**.

## Local Install on Windows
1. Make sure you are running the **standard Spotify Desktop installer** from `spotify.com/download` (Spicetify does not support the Microsoft Store version).
2. If you haven't installed Spicetify yet, open **PowerShell** and run:
   ```powershell
   iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
   ```
3. Unzip `RawShuffle-Spicetify-v1.1.0.zip` and double-click **`Install-RawShuffle-Spicetify.bat`**.

### Manual Install (Windows / macOS / Linux)
1. Copy `rawshuffle.js` into your Spicetify Extensions folder:
   - **Windows:** `%APPDATA%\spicetify\Extensions\rawshuffle.js`
   - **macOS / Linux:** `~/.config/spicetify/Extensions/rawshuffle.js`
2. Run:
   ```bash
   spicetify config extensions rawshuffle.js
   spicetify apply
   ```

## Publishing to Spicetify Marketplace (Optional Later)
1. Create a public GitHub repo (e.g., `ZEKEyo/RawShuffle-Spicetify`) with the files in this folder plus a `preview.png` screenshot.
2. Add the GitHub repository topic **`spicetify-extensions`**.
3. Spicetify Marketplace automatically discovers and lists the extension from `manifest.json`.
