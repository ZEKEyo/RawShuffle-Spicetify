# RawShuffle for Spotify Desktop (Spicetify)

**RawShuffle** replaces Spotify's repetitive, biased shuffle with a **true, unbiased randomizer** that works across your **entire** playlist—even if it has 2,000+ songs, Liked Songs, or albums.

> **Using Chrome, Edge, Brave, Vivaldi, Opera, or Firefox instead of the Spotify app?** Install the browser extension for YouTube & Spotify Web from the **[Chrome Web Store](https://chromewebstore.google.com/detail/kpgjodgagibnijgjbedbfpnmddijijdh)**, **[Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/rawshuffle-%E2%80%94-true-random-/ifnjccbiadefmpkbdlihamcfdpahbhcm)**, or **[GitHub (ZEKEyo/RawShuffle)](https://github.com/ZEKEyo/RawShuffle)**.
>
> **Windows Taskbar Widget (v1.2.0):** If you have the optional RawShuffle Windows Companion installed from [ZEKEyo/RawShuffle](https://github.com/ZEKEyo/RawShuffle), RawShuffle for Spicetify automatically syncs your currently playing Spotify Desktop song, elapsed time, playlist search, and transport controls to the Windows Taskbar Widget (and auto-hides whenever Spotify is focused). Run `Start-Taskbar-Widget.bat` in `%LOCALAPPDATA%\RawShuffle-Hotkeys` to use it even with no browser open.

---

## Which Setup Should I Pick?

Pick the option that matches what you want:

| What you want | Best option | Platforms |
| :--- | :--- | :--- |
| **Already have Spicetify Marketplace installed** | Jump straight to **[Step 3: Install RawShuffle](#step-3-install-rawshuffle-from-marketplace)** | Windows, macOS, Linux |
| **Official Spotify + RawShuffle (Main / Recommended)** | Follow **[Method 1: Official Spotify + Spicetify](#method-1-official-spotify--spicetify-recommended)** | Windows, macOS, Linux |
| **Ad-Free Spotify ([SpotX](https://github.com/SpotX-Official/SpotX)) + Marketplace + RawShuffle all-in-one (easiest on Windows, no commands)** | Follow **[Method 2: All-in-One Ad-Free Setup with LibreSpot](#method-2-all-in-one-ad-free-setup-with-librespot-windows)** | Windows 10 / 11 |
| **Manual / Offline install (or SpotX without Marketplace)** | Follow **[Method 3: Manual Install](#method-3-manual-install-advanced--no-marketplace)** | Windows, macOS, Linux |

---

## Method 1: Official Spotify + Spicetify (Recommended)

This uses the official Spotify app and [Spicetify](https://spicetify.app/) (the free customization tool that adds Marketplace and extensions like RawShuffle). It takes about **2 minutes**.

### Step 1: Install the Official Spotify App
* **Windows:**
  1. If you installed Spotify from the **Microsoft Store**, uninstall it first (Spicetify cannot modify the Microsoft Store version): click the **Start menu**, search `Spotify`, right-click it, and click **Uninstall**.
  2. Download the standard desktop installer directly from **[spotify.com/download](https://www.spotify.com/download)** and install it.
  3. Open Spotify and **log in for about 60 seconds** (this lets Spotify create the files Spicetify needs).
* **macOS / Linux:**
  1. Install the official desktop app from **[spotify.com/download](https://www.spotify.com/download)** (on Linux, use APT, AUR, or Flatpak—not Snap; see the [Spicetify Linux Guide](https://spicetify.app/docs/getting-started#linux-specific-setup) if you need permissions setup).
  2. Open Spotify and **log in for about 60 seconds**.

### Step 2: Install Spicetify & Marketplace
* **On Windows:**
  1. Press the **Windows key**, type `PowerShell`, and click **Windows PowerShell** *(do **not** choose "Run as administrator")*.
  2. Copy and paste this official command from the [Spicetify Getting Started Guide](https://spicetify.app/docs/getting-started), then press **Enter**:
     ```powershell
     iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
     ```
  3. When it asks if you also want to install **Spicetify Marketplace**, type `y` and press **Enter**.
     *(If it didn't ask, paste this command from the [Spicetify Marketplace Guide](https://spicetify.app/docs/customization/marketplace) and press **Enter**:)*
     ```powershell
     iwr -useb https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.ps1 | iex
     ```
  4. Spotify will restart automatically with a new **shopping cart (Marketplace)** icon in the top bar or left sidebar.

* **On macOS / Linux:**
  1. Open **Terminal** (on Mac, press `Cmd + Space`, type `Terminal`, and press **Enter**).
  2. Paste these two official commands from the [Spicetify Getting Started Guide](https://spicetify.app/docs/getting-started), pressing **Enter** after each:
     ```bash
     curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
     curl -fsSL https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.sh | sh
     ```
  3. Restart Spotify. You should now see the **shopping cart (Marketplace)** icon.

### Step 3: Install RawShuffle from Marketplace
1. Click the **shopping cart (Marketplace)** icon inside Spotify Desktop.
2. Click the **Extensions** tab at the top.
3. Click the **Sort by: Stars** dropdown and change it to **Recently Updated** *(or click **Load more** a few times—Marketplace search only searches items already loaded on screen)*.
4. Type **`RawShuffle`** into the search box, click **Install**, and click **Reload** when prompted.
5. Open any playlist—you'll see the green **RawShuffle Active** bar at the bottom right. You're all set!

> **Optional — Block Ads on Official Spotify:** Inside **Marketplace → Extensions**, you can also search for and install **Adblockify**. To stop Spotify auto-updates from resetting Spicetify, open PowerShell/Terminal and run `spicetify spotify-updates block`.

---

## Method 2: All-in-One Ad-Free Setup with LibreSpot (Windows)

Want **ad-free Spotify ([SpotX](https://github.com/SpotX-Official/SpotX))**, **Spicetify**, and **Spicetify Marketplace** all bundled and working together out of the box with **no command-line steps**? Use **[LibreSpot](https://github.com/SysAdminDoc/LibreSpot)**.

> **Why LibreSpot instead of installing SpotX and Spicetify separately?** On newer Spotify builds (`1.2.64+`), SpotX and Spicetify edit the same internal app bundle, which makes the **Marketplace shopping cart icon disappear** if you install them separately by hand. LibreSpot sets up SpotX + Spicetify + Marketplace together and wires Marketplace cleanly automatically.

### Step-by-Step (Windows 10 / 11)
1. **Close Spotify completely:** Right-click the Spotify icon in your taskbar tray (bottom-right of your screen) and click **Quit**.
2. **Download LibreSpot:** Go to the official **[LibreSpot Latest Release page](https://github.com/SysAdminDoc/LibreSpot/releases/latest)** and download **`LibreSpot-Desktop.exe`**. *(Only download from the official [SysAdminDoc/LibreSpot](https://github.com/SysAdminDoc/LibreSpot) GitHub repository.)*
   <details>
   <summary>Optional: How to verify your download with checksums.txt (recommended by LibreSpot)</summary>

   Download `checksums.txt` from the same [LibreSpot Release page](https://github.com/SysAdminDoc/LibreSpot/releases/latest), open PowerShell in your Downloads folder, and run:
   ```powershell
   (Get-FileHash .\LibreSpot-Desktop.exe -Algorithm SHA256).Hash
   Get-Content .\checksums.txt | Select-String 'LibreSpot-Desktop\.exe$'
   ```
   Confirm the two hashes match identically before running. Full verification details are on the [LibreSpot README](https://github.com/SysAdminDoc/LibreSpot#how-to-verify-a-librespot-download).
   </details>
3. **Run LibreSpot:** Double-click **`LibreSpot-Desktop.exe`** (no install or admin password needed; if Windows SmartScreen pops up because the app is unsigned, click **More info → Run anyway**).
4. **Click Recommended Setup:** On LibreSpot's **Home** screen, click **Recommended Setup** and wait for it to finish. *(If you already had an older broken SpotX/Spicetify install, go to **Maintenance → Full Reset** first, then **Home → Recommended Setup**.)*
5. **Install RawShuffle:** When Spotify opens with the **shopping cart (Marketplace)** icon visible, follow **[Step 3: Install RawShuffle from Marketplace](#step-3-install-rawshuffle-from-marketplace)** above.

> **Important for LibreSpot users:** Whenever Spotify updates or you need to re-apply settings later, open **LibreSpot** instead of running standalone `spicetify apply` in PowerShell—running `spicetify apply` by itself on a SpotX client can hide the Marketplace icon until you re-apply inside LibreSpot.

---

## Method 3: Manual Install (Advanced / No Marketplace)

Use this if you don't want Marketplace, or if you run [SpotX](https://github.com/SpotX-Official/SpotX) without LibreSpot (`rawshuffle.js` still works as a normal extension even without Marketplace).

* **Windows (1-Click Installer):**
  1. Download this repository as a ZIP: **[Download RawShuffle-Spicetify ZIP](https://github.com/ZEKEyo/RawShuffle-Spicetify/archive/refs/heads/main.zip)** and unzip it.
  2. Double-click **`Install-RawShuffle-Spicetify.bat`**. *(To remove later, double-click `Uninstall-RawShuffle-Spicetify.bat`.)*
* **Windows / macOS / Linux (Manual File Copy):**
  1. Right-click and save **[`rawshuffle.js`](https://raw.githubusercontent.com/ZEKEyo/RawShuffle-Spicetify/main/rawshuffle.js)** into your Spicetify Extensions folder:
     - **Windows:** `%APPDATA%\spicetify\Extensions\rawshuffle.js`
     - **macOS / Linux:** `~/.config/spicetify/Extensions/rawshuffle.js`
  2. Open PowerShell / Terminal and run:
     ```bash
     spicetify config extensions rawshuffle.js
     spicetify apply
     ```

---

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

---

## Troubleshooting

* **I can't find RawShuffle in Marketplace search:**
  Marketplace sorts by **Stars** by default and only filters extensions currently loaded on screen. Change **Sort by** to **Recently Updated** (or click **Load more**) before typing `RawShuffle`.
* **Spotify updated and RawShuffle / Marketplace disappeared:**
  * *Official Spotify + Spicetify:* Open PowerShell/Terminal and run `spicetify backup apply` (or `spicetify update` followed by `spicetify restore backup apply`). See [Spicetify's Updating Guide](https://spicetify.app/docs/getting-started#updating).
  * *LibreSpot:* Open **`LibreSpot-Desktop.exe`** and reapply from inside LibreSpot.
* **The Marketplace shopping cart icon is missing on SpotX:**
  SpotX replaces `xpui-snapshot.js` on Spotify `1.2.64+`, which hides Spicetify custom apps if both are installed separately. Switch to **[LibreSpot](https://github.com/SysAdminDoc/LibreSpot)** (Method 2), switch to **Official Spotify + Spicetify + Adblockify** (Method 1), or install `rawshuffle.js` manually (Method 3).
* **Switching from a manual `rawshuffle.js` install to Marketplace:**
  Remove your local copy first so it doesn't block the Marketplace copy from loading:
  ```powershell
  spicetify config extensions rawshuffle.js-
  Remove-Item "$env:APPDATA\spicetify\Extensions\rawshuffle.js" -ErrorAction SilentlyContinue
  ```
  Then reapply (`spicetify apply` on official Spotify, or inside **LibreSpot** on SpotX) and install RawShuffle from Marketplace.
* **`Spotify version and backup version are mismatched`:**
  On official Spotify, reinstall clean Spotify from [spotify.com/download](https://www.spotify.com/download) and run `spicetify backup apply`. On **LibreSpot**, close Spotify and run **Maintenance → Full Reset** followed by **Home → Recommended Setup**.
* **LibreSpot stalls on `Patching Spotify...` or shows `LIBRESPOT_MUTATION_BUSY`:**
  Close LibreSpot and Spotify, restart Windows (or run the PowerShell cleanup below), then reopen LibreSpot and click **Home → Recommended Setup**:
  ```powershell
  Stop-Process -Name "LibreSpot*","Spotify","spicetify" -Force -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'LibreSpot|spotx_run' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  ```
