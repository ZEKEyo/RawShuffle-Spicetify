// NAME: RawShuffle
// AUTHOR: Ezekiel Motz (ZEKEyo)
// DESCRIPTION: True unbiased random playlist shuffle for Spotify Desktop with CSPRNG + optional Cloudflare LavaRand, instant playlist search, movable bar, and full manual-pick history.
// VERSION: 1.2.0

(() => {
  if (window.__rawshuffleSpicetifyReady) return;
  window.__rawshuffleSpicetifyReady = true;

  const VERSION = "1.2.0";
  const STORAGE_KEY = "rawshuffle_spicetify_settings_v1";
  const SESSION_CACHE_PREFIX = "rawshuffle_spicetify_cache_v1_";
  const LAVA_URL_DEFAULT = "https://csprng.xyz/v1/api";
  const MAX_SEARCH_VISIBLE = 80;

  const DEFAULT_SETTINGS = {
    enabled: false,
    autoDisableNativeShuffle: true,
    reduceRepeats: false,
    lavaRandEnabled: false,
    lavaRandUrl: LAVA_URL_DEFAULT,
    barHidden: false,
    barPos: null,
    taskbarCompanionEnabled: true
  };

  // =========================================================================
  // 1. RawShuffle Unbiased RNG Engine (Web Crypto CSPRNG + optional LavaRand)
  // =========================================================================
  const MAX_UINT32 = 0x100000000;

  function nextUint32(lavaPool) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    let val = buf[0];
    if (Array.isArray(lavaPool) && lavaPool.length >= 4) {
      const b0 = lavaPool.shift() & 0xff;
      const b1 = lavaPool.shift() & 0xff;
      const b2 = lavaPool.shift() & 0xff;
      const b3 = lavaPool.shift() & 0xff;
      const lavaUint32 = (((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0);
      val = (val ^ lavaUint32) >>> 0;
    }
    return val;
  }

  function randomInt(maxExclusive, lavaPool) {
    if (maxExclusive <= 1) return 0;
    const limit = Math.floor(MAX_UINT32 / maxExclusive) * maxExclusive;
    let r;
    do {
      r = nextUint32(lavaPool);
    } while (r >= limit);
    return r % maxExclusive;
  }

  function randomFloat(lavaPool) {
    const high = nextUint32(lavaPool) >>> 5;
    const low = nextUint32(lavaPool) >>> 6;
    return (high * 67108864 + low) / 9007199254740992;
  }

  function pickNextIndex({
    totalCount,
    currentIndex = -1,
    reduceRepeats = false,
    playCounts = {},
    tracks = [],
    lavaPool = null
  }) {
    if (totalCount <= 0) return { index: -1, entropySource: "Device Random" };
    if (totalCount === 1) return { index: 0, entropySource: "Single Track" };

    const usedLava = Array.isArray(lavaPool) && lavaPool.length >= 4;
    const entropySource = usedLava ? "Lava Lamp + Device" : "True Random";

    const candidates = [];
    for (let i = 0; i < totalCount; i++) {
      if (i !== currentIndex) candidates.push(i);
    }

    if (!reduceRepeats) {
      const chosenPos = randomInt(candidates.length, lavaPool);
      return { index: candidates[chosenPos], entropySource };
    }

    const DECAY = 0.25;
    let totalWeight = 0;
    const weights = new Float64Array(candidates.length);

    for (let i = 0; i < candidates.length; i++) {
      const idx = candidates[i];
      const tid = tracks[idx]?.trackId || String(idx);
      const plays = playCounts[tid] || 0;
      const w = Math.pow(DECAY, plays);
      weights[i] = w;
      totalWeight += w;
    }

    let threshold = randomFloat(lavaPool) * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      threshold -= weights[i];
      if (threshold <= 0) {
        return { index: candidates[i], entropySource };
      }
    }

    return { index: candidates[candidates.length - 1], entropySource };
  }

  // =========================================================================
  // 2. Styles Injection (Floating Bar, Playlist Search Modal, Settings Modal)
  // =========================================================================
  function injectStyles() {
    if (document.getElementById("rawshuffle-spicetify-styles")) return;
    const style = document.createElement("style");
    style.id = "rawshuffle-spicetify-styles";
    style.textContent = `
      #rawshuffle-bar {
        position: fixed;
        bottom: 102px;
        right: 20px;
        z-index: 99990;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 10px;
        border-radius: 10px;
        font-family: var(--font-family, "Inter", system-ui, -apple-system, sans-serif);
        font-size: 12px;
        font-weight: 600;
        backdrop-filter: blur(10px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        box-sizing: border-box;
        transition: background 0.18s ease, border-color 0.18s ease;
      }
      #rawshuffle-bar.is-active {
        background: rgba(6, 46, 32, 0.94);
        border: 1px solid rgba(16, 185, 129, 0.85);
        color: #a7f3d0;
      }
      #rawshuffle-bar.is-inactive {
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: #e5e7eb;
      }
      #rawshuffle-bar.is-dragging {
        transition: none !important;
        cursor: grabbing;
        user-select: none;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.68);
      }
      #rawshuffle-bar .rs-drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 4px;
        border-radius: 5px;
        color: rgba(226, 232, 240, 0.65);
        cursor: grab;
        user-select: none;
        font-size: 13px;
        letter-spacing: -2px;
        line-height: 1;
        touch-action: none;
      }
      #rawshuffle-bar .rs-drag-handle:hover {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.12);
      }
      #rawshuffle-bar .rs-drag-handle:active {
        cursor: grabbing;
      }
      #rawshuffle-bar .rs-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        background: transparent;
        border: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
        padding: 2px 0;
        text-align: left;
      }
      #rawshuffle-bar .rs-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #10b981;
        color: #052e16;
        font-size: 11px;
        font-weight: 800;
        flex-shrink: 0;
      }
      #rawshuffle-bar .rs-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #6b7280;
        flex-shrink: 0;
      }
      #rawshuffle-bar .rs-controls {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      #rawshuffle-bar .rs-icon-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: #ffffff;
        border-radius: 6px;
        padding: 3px 7px;
        font-size: 12px;
        cursor: pointer;
        transition: background 0.15s ease;
      }
      #rawshuffle-bar .rs-icon-btn:hover {
        background: rgba(16, 185, 129, 0.42);
      }
      #rawshuffle-bar .rs-icon-btn.rs-hide:hover {
        background: rgba(239, 68, 68, 0.45);
      }

      /* Instant Playlist Search Modal */
      #rawshuffle-search-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.72);
        backdrop-filter: blur(4px);
        z-index: 999999;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding-top: min(14vh, 110px);
        font-family: var(--font-family, "Inter", system-ui, -apple-system, sans-serif);
        box-sizing: border-box;
      }
      #rawshuffle-search-modal {
        width: min(560px, calc(100vw - 32px));
        max-height: 72vh;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid rgba(16, 185, 129, 0.65);
        border-radius: 14px;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.75);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-sizing: border-box;
      }
      .rs-search-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 14px;
        border-bottom: 1px solid #1e293b;
        background: #111827;
      }
      .rs-search-icon { font-size: 14px; opacity: 0.85; flex-shrink: 0; }
      .rs-search-input {
        flex: 1;
        min-width: 0;
        background: transparent;
        border: none;
        outline: none;
        color: #f8fafc;
        font-size: 14px;
        font-family: inherit;
      }
      .rs-search-input::placeholder { color: #64748b; }
      .rs-search-count {
        font-size: 11px;
        font-weight: 600;
        color: #94a3b8;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 999px;
        padding: 3px 8px;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .rs-search-close {
        background: transparent;
        border: 1px solid transparent;
        color: #94a3b8;
        border-radius: 6px;
        width: 26px;
        height: 26px;
        font-size: 13px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .rs-search-close:hover { background: #1e293b; color: #f8fafc; }
      .rs-search-results {
        overflow-y: auto;
        flex: 1;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .rs-search-row {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        text-align: left;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 8px;
        padding: 8px 10px;
        color: #e2e8f0;
        font-family: inherit;
        font-size: 13px;
        cursor: pointer;
        box-sizing: border-box;
      }
      .rs-search-row:hover,
      .rs-search-row.is-selected {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.48);
        color: #ffffff;
      }
      .rs-search-row.is-playing .rs-search-num { color: #34d399; }
      .rs-search-num {
        font-family: ui-monospace, monospace;
        font-size: 11.5px;
        color: #64748b;
        min-width: 46px;
        flex-shrink: 0;
      }
      .rs-search-text {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .rs-search-title {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .rs-search-sub {
        font-size: 11.5px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .rs-search-row.is-selected .rs-search-sub,
      .rs-search-row:hover .rs-search-sub { color: #cbd5e1; }
      .rs-search-now {
        font-size: 10.5px;
        font-weight: 700;
        color: #34d399;
        background: rgba(16, 185, 129, 0.18);
        border: 1px solid rgba(16, 185, 129, 0.5);
        border-radius: 999px;
        padding: 2px 7px;
        flex-shrink: 0;
      }
      .rs-search-empty {
        padding: 28px 16px;
        text-align: center;
        color: #94a3b8;
        font-size: 13px;
      }
      .rs-search-footer {
        padding: 8px 14px;
        font-size: 11px;
        color: #64748b;
        border-top: 1px solid #1e293b;
        background: #111827;
      }

      /* Settings Modal Content */
      .rs-settings-wrap {
        display: flex;
        flex-direction: column;
        gap: 12px;
        color: #f8fafc;
        font-size: 13px;
      }
      .rs-settings-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }
      .rs-settings-title { font-weight: 600; color: #f1f5f9; }
      .rs-settings-desc { font-size: 11.5px; color: #94a3b8; margin-top: 2px; line-height: 1.35; }
      .rs-settings-toggle {
        width: 18px;
        height: 18px;
        accent-color: #10b981;
        cursor: pointer;
        flex-shrink: 0;
      }
      .rs-settings-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 4px;
      }
      .rs-settings-btn {
        background: rgba(16, 185, 129, 0.2);
        color: #6ee7b7;
        border: 1px solid rgba(16, 185, 129, 0.6);
        border-radius: 8px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .rs-settings-btn:hover { background: rgba(16, 185, 129, 0.35); }
      .rs-settings-btn.secondary {
        background: rgba(255, 255, 255, 0.08);
        color: #e2e8f0;
        border-color: rgba(255, 255, 255, 0.2);
      }
      .rs-settings-btn.secondary:hover { background: rgba(255, 255, 255, 0.16); }
      .rs-settings-meta {
        font-size: 11.5px;
        color: #94a3b8;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 4px;
      }
      .rs-settings-meta a { color: #38bdf8; text-decoration: none; }
      .rs-settings-meta a:hover { text-decoration: underline; }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. Main Initialization (waits for Spicetify APIs)
  // =========================================================================
  function waitForSpicetify() {
    const ready =
      typeof Spicetify !== "undefined" &&
      Spicetify.Player &&
      Spicetify.Platform &&
      Spicetify.Platform.History &&
      Spicetify.Platform.PlayerAPI &&
      Spicetify.CosmosAsync &&
      Spicetify.LocalStorage;
    if (!ready) {
      setTimeout(waitForSpicetify, 250);
      return;
    }
    initRawShuffle();
  }

  function initRawShuffle() {
    injectStyles();

    // -----------------------------------------------------------------------
    // State & Persistence
    // -----------------------------------------------------------------------
    function loadSettings() {
      try {
        const raw = Spicetify.LocalStorage.get(STORAGE_KEY);
        if (raw) {
          return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        }
      } catch (_) {}
      return { ...DEFAULT_SETTINGS };
    }

    let settings = loadSettings();

    function saveSettings(patch = {}) {
      settings = { ...settings, ...patch };
      try {
        Spicetify.LocalStorage.set(STORAGE_KEY, JSON.stringify(settings));
      } catch (_) {}
      syncControlsVisualState();
      renderUI();
    }

    let currentCollection = null; // { kind: "playlist"|"liked"|"album", id, key, contextUri, label }
    let playlistTracks = [];
    let isIndexing = false;
    let indexingProgress = 0;
    let indexError = "";
    let historyStack = [];
    let historyPointer = -1;
    let playCounts = {};
    let lastEntropySource = "True Random";
    let lavaBytePool = [];
    let lavaFetching = false;

    let isNavigating = false;
    let bypassNativeSkip = false;
    let lastJumpAt = 0;
    let expectedTrackUri = null;
    let pendingExpectedUntil = 0;
    let prevTrackIdxBeforeJump = -1;
    let lastObservedUri = null;
    let lastObservedProgressMs = 0;
    let lastObservedDurationMs = 0;
    let lastShuffleKillAt = 0;
    let isDraggingBar = false;

    let playbarButton = null;
    let menuEnableItem = null;
    let menuBarItem = null;

    function fmt(n) {
      return typeof n === "number" ? n.toLocaleString() : String(n);
    }

    function notify(msg, isError = false) {
      try {
        Spicetify.showNotification(msg, isError, 2600);
      } catch (_) {}
    }

    function getUserCollectionUri() {
      const username = Spicetify.Platform?.Session?.username;
      return username ? `spotify:user:${username}:collection` : "spotify:collection:tracks";
    }

    function parseCollectionFromPath(pathname = Spicetify.Platform.History.location?.pathname || "") {
      const p = String(pathname || "");
      const plMatch = p.match(/^\/playlist\/([a-zA-Z0-9]+)/);
      if (plMatch) {
        const id = plMatch[1];
        return {
          kind: "playlist",
          id,
          key: `playlist:${id}`,
          contextUri: `spotify:playlist:${id}`,
          label: "Spotify Playlist"
        };
      }
      if (/^\/collection\/tracks\/?$/.test(p)) {
        return {
          kind: "liked",
          id: "__liked_songs__",
          key: "liked:__liked_songs__",
          contextUri: getUserCollectionUri(),
          label: "Liked Songs"
        };
      }
      const alMatch = p.match(/^\/album\/([a-zA-Z0-9]+)/);
      if (alMatch) {
        const id = alMatch[1];
        return {
          kind: "album",
          id,
          key: `album:${id}`,
          contextUri: `spotify:album:${id}`,
          label: "Spotify Album"
        };
      }
      return null;
    }

    function parseCollectionFromUri(uriStr = "") {
      const u = String(uriStr || "");
      const plMatch = u.match(/^spotify:playlist:([a-zA-Z0-9]+)/);
      if (plMatch) {
        const id = plMatch[1];
        return {
          kind: "playlist",
          id,
          key: `playlist:${id}`,
          contextUri: `spotify:playlist:${id}`,
          label: "Spotify Playlist"
        };
      }
      if (u === "spotify:collection:tracks" || /^spotify:user:[^:]+:collection$/.test(u)) {
        return {
          kind: "liked",
          id: "__liked_songs__",
          key: "liked:__liked_songs__",
          contextUri: u,
          label: "Liked Songs"
        };
      }
      const alMatch = u.match(/^spotify:album:([a-zA-Z0-9]+)/);
      if (alMatch) {
        const id = alMatch[1];
        return {
          kind: "album",
          id,
          key: `album:${id}`,
          contextUri: `spotify:album:${id}`,
          label: "Spotify Album"
        };
      }
      return null;
    }

    function saveSessionState(key) {
      if (!key || !playlistTracks.length) return;
      try {
        sessionStorage.setItem(
          SESSION_CACHE_PREFIX + key,
          JSON.stringify({
            ts: Date.now(),
            tracks: playlistTracks,
            historyStack: historyStack.slice(-400),
            historyPointer,
            playCounts,
            lastEntropySource
          })
        );
      } catch (_) {}
    }

    function loadSessionState(key) {
      if (!key) return false;
      try {
        const raw = sessionStorage.getItem(SESSION_CACHE_PREFIX + key);
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (Array.isArray(data.tracks) && data.tracks.length > 0 && Date.now() - data.ts < 30 * 60 * 1000) {
          playlistTracks = data.tracks;
          historyStack = Array.isArray(data.historyStack) ? data.historyStack : [];
          historyPointer = typeof data.historyPointer === "number" ? data.historyPointer : historyStack.length - 1;
          playCounts = data.playCounts && typeof data.playCounts === "object" ? data.playCounts : {};
          lastEntropySource = data.lastEntropySource || "True Random";
          return true;
        }
      } catch (_) {}
      return false;
    }

    // -----------------------------------------------------------------------
    // Optional Cloudflare LavaRand Pool (uses window.fetch, never CosmosAsync)
    // -----------------------------------------------------------------------
    async function refillLavaPool(force = false) {
      if (lavaFetching) return;
      if (!settings.lavaRandEnabled && !force) return;
      if (lavaBytePool.length >= 64 && !force) return;

      lavaFetching = true;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(settings.lavaRandUrl || LAVA_URL_DEFAULT, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal
        });
        clearTimeout(timer);
        if (!res.ok) return;
        const data = await res.json();

        let bytes = [];
        if (Array.isArray(data.bytes)) {
          bytes = data.bytes.map((b) => b & 0xff);
        } else if (typeof data.Data === "string") {
          const bin = atob(data.Data);
          for (let i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i));
        } else if (typeof data.hex === "string") {
          for (let i = 0; i < data.hex.length; i += 2) {
            bytes.push(parseInt(data.hex.slice(i, i + 2), 16) & 0xff);
          }
        }
        if (bytes.length > 0) {
          lavaBytePool.push(...bytes);
          if (lavaBytePool.length > 256) lavaBytePool = lavaBytePool.slice(-256);
        }
      } catch (_) {
        // Silent instant fallback to local CSPRNG
      } finally {
        lavaFetching = false;
      }
    }

    // -----------------------------------------------------------------------
    // Track Normalization & Multi-Tier Native Collection Indexer
    // -----------------------------------------------------------------------
    function normalizeTrackItem(raw) {
      const item = raw?.track || raw?.item || raw;
      if (!item || typeof item !== "object") return null;
      if (item.isLocal || item.is_local) return null;
      if (item.isPlayable === false) return null;

      const uri = item.uri || item.link || (item.id ? `spotify:track:${item.id}` : "");
      const m = String(uri).match(/spotify:(?:track|episode):([a-zA-Z0-9]+)/);
      if (!m) return null;

      const trackId = m[1];
      const name = item.name || item.title || "Untitled Track";
      let artist = "";
      if (Array.isArray(item.artists)) {
        artist = item.artists
          .map((a) => a?.name || a?.profile?.name || "")
          .filter(Boolean)
          .join(", ");
      } else if (typeof item.artist === "string") {
        artist = item.artist;
      }
      const album = item.album?.name || item.albumOfTrack?.name || "";
      const uid = raw?.uid || item.uid || null;

      return {
        trackId,
        videoId: trackId,
        uri: `spotify:${uri.includes(":episode:") ? "episode" : "track"}:${trackId}`,
        uid,
        name,
        artist,
        album,
        title: artist ? `${name} — ${artist}` : name
      };
    }

    function dedupeTracks(list) {
      const seen = new Set();
      const out = [];
      for (const raw of list || []) {
        const t = normalizeTrackItem(raw);
        if (!t) continue;
        // Deduplicate by trackId so a song added twice doesn't get double odds
        if (!seen.has(t.trackId)) {
          seen.add(t.trackId);
          out.push(t);
        }
      }
      return out;
    }

    async function fetchPlaylistTracks(col) {
      // Tier 1: Spicetify.Platform.PlaylistAPI.getContents (native paginated)
      try {
        const api = Spicetify.Platform?.PlaylistAPI;
        if (api && typeof api.getContents === "function") {
          const collected = [];
          let offset = 0;
          const limit = 500;
          let total = Infinity;
          for (let page = 0; page < 100 && offset < total; page++) {
            const res = await api.getContents(col.contextUri, { offset, limit });
            const items = Array.isArray(res?.items) ? res.items : [];
            if (typeof res?.totalLength === "number" && res.totalLength > 0) {
              total = res.totalLength;
            }
            if (!items.length) break;
            collected.push(...items);
            indexingProgress = collected.length;
            renderUI();
            offset += items.length;
            if (items.length < limit && !Number.isFinite(total)) break;
          }
          const cleaned = dedupeTracks(collected);
          if (cleaned.length > 0) return cleaned;
        }
      } catch (err) {
        console.debug("[RawShuffle] PlaylistAPI.getContents fallback:", err);
      }

      // Tier 2: Internal sp://core-playlist endpoint (single local RPC call)
      try {
        const res = await Spicetify.CosmosAsync.get(
          `sp://core-playlist/v1/playlist/${col.contextUri}/rows`,
          {
            policy: {
              link: true,
              name: true,
              artists: true,
              album: true,
              playable: true,
              isLocal: true
            }
          }
        );
        const rows = Array.isArray(res?.rows) ? res.rows : [];
        const cleaned = dedupeTracks(rows);
        if (cleaned.length > 0) return cleaned;
      } catch (err) {
        console.debug("[RawShuffle] sp://core-playlist fallback:", err);
      }

      // Tier 3: Web API via CosmosAsync
      return fetchViaCosmosWebApi(
        `https://api.spotify.com/v1/playlists/${encodeURIComponent(col.id)}/tracks?limit=100&offset=0&additional_types=track`
      );
    }

    async function fetchLikedTracks() {
      // Tier 1: Spicetify.Platform.LibraryAPI.getTracks
      try {
        const lib = Spicetify.Platform?.LibraryAPI;
        if (lib && typeof lib.getTracks === "function") {
          const collected = [];
          let offset = 0;
          const limit = 300;
          let total = Infinity;
          for (let page = 0; page < 150 && offset < total; page++) {
            const res = await lib.getTracks({ offset, limit });
            const items = Array.isArray(res?.items) ? res.items : [];
            if (typeof res?.totalLength === "number" && res.totalLength > 0) {
              total = res.totalLength;
            }
            if (!items.length) break;
            collected.push(...items);
            indexingProgress = collected.length;
            renderUI();
            offset += items.length;
            if (items.length < limit && !Number.isFinite(total)) break;
          }
          const cleaned = dedupeTracks(collected);
          if (cleaned.length > 0) return cleaned;
        }
      } catch (err) {
        console.debug("[RawShuffle] LibraryAPI.getTracks fallback:", err);
      }

      // Tier 2: Web API via CosmosAsync
      return fetchViaCosmosWebApi("https://api.spotify.com/v1/me/tracks?limit=50&offset=0");
    }

    async function fetchAlbumTracks(col) {
      return fetchViaCosmosWebApi(
        `https://api.spotify.com/v1/albums/${encodeURIComponent(col.id)}/tracks?limit=50&offset=0`
      );
    }

    async function fetchViaCosmosWebApi(firstUrl) {
      const collected = [];
      let nextUrl = firstUrl;
      for (let page = 0; page < 250 && nextUrl; page++) {
        try {
          const data = await Spicetify.CosmosAsync.get(nextUrl);
          const items = Array.isArray(data?.items) ? data.items : [];
          if (!items.length) break;
          collected.push(...items);
          indexingProgress = collected.length;
          renderUI();
          nextUrl = data?.next || null;
        } catch (err) {
          console.debug("[RawShuffle] CosmosAsync Web API error:", err);
          break;
        }
      }
      return dedupeTracks(collected);
    }

    async function indexFullCollection(col, forceRefresh = false) {
      if (!col || isIndexing) return;
      if (!forceRefresh && currentCollection?.key === col.key && playlistTracks.length > 0) return;

      currentCollection = col;
      if (!forceRefresh && loadSessionState(col.key)) {
        indexError = "";
        syncManualTrackToHistory();
        renderUI();
        return;
      }

      isIndexing = true;
      indexingProgress = 0;
      indexError = "";
      renderUI();

      try {
        let tracks = [];
        if (col.kind === "playlist") {
          tracks = await fetchPlaylistTracks(col);
        } else if (col.kind === "liked") {
          tracks = await fetchLikedTracks();
        } else if (col.kind === "album") {
          tracks = await fetchAlbumTracks(col);
        }

        if (tracks.length > 0) {
          playlistTracks = tracks;
          indexError = "";
          syncManualTrackToHistory();
          saveSessionState(col.key);
        } else {
          indexError = "No playable tracks found";
        }
      } catch (err) {
        indexError = err?.message || "Failed to load playlist";
      } finally {
        isIndexing = false;
        renderUI();
      }
    }

    // -----------------------------------------------------------------------
    // Live Playing Track Detection & Manual-Pick History Sync
    // -----------------------------------------------------------------------
    function getLivePlayingTrackIndex() {
      if (!playlistTracks.length) return -1;
      const uri = Spicetify.Player.data?.item?.uri;
      if (!uri) return -1;
      const m = String(uri).match(/spotify:(?:track|episode):([a-zA-Z0-9]+)/);
      if (m) {
        const byId = playlistTracks.findIndex((t) => t.trackId === m[1]);
        if (byId >= 0) return byId;
      }
      return playlistTracks.findIndex((t) => t.uri === uri);
    }

    function getCurrentTrackIndex() {
      const liveIdx = getLivePlayingTrackIndex();
      if (liveIdx >= 0) return liveIdx;
      if (expectedTrackUri && playlistTracks.length) {
        const byExp = playlistTracks.findIndex((t) => t.uri === expectedTrackUri);
        if (byExp >= 0) return byExp;
      }
      return -1;
    }

    function recordTrackInHistory(trackIdx, incrementPlayCount = true) {
      if (typeof trackIdx !== "number" || trackIdx < 0 || !playlistTracks[trackIdx]) return false;
      if (historyPointer >= 0 && historyStack[historyPointer] === trackIdx) return false;

      if (historyPointer < historyStack.length - 1) {
        historyStack = historyStack.slice(0, historyPointer + 1);
      }
      historyStack.push(trackIdx);
      if (historyStack.length > 400) {
        historyStack = historyStack.slice(-400);
      }
      historyPointer = historyStack.length - 1;

      if (incrementPlayCount) {
        const tid = playlistTracks[trackIdx].trackId;
        playCounts[tid] = (playCounts[tid] || 0) + 1;
      }
      if (currentCollection) saveSessionState(currentCollection.key);
      return true;
    }

    function syncManualTrackToHistory() {
      if (isNavigating || !currentCollection || !playlistTracks.length) return false;
      const liveIdx = getLivePlayingTrackIndex();
      if (liveIdx < 0) return false;

      if (Date.now() < pendingExpectedUntil) {
        if (expectedTrackUri && playlistTracks[liveIdx]?.uri === expectedTrackUri) {
          pendingExpectedUntil = 0;
          prevTrackIdxBeforeJump = -1;
          return false;
        }
        if (liveIdx === prevTrackIdxBeforeJump) {
          return false;
        }
        pendingExpectedUntil = 0;
        expectedTrackUri = null;
        prevTrackIdxBeforeJump = -1;
      }

      if (historyPointer >= 0 && historyStack[historyPointer] === liveIdx) {
        return false;
      }

      return recordTrackInHistory(liveIdx, true);
    }

    // -----------------------------------------------------------------------
    // Native Shuffle / Smart Shuffle Auto-Disabler
    // -----------------------------------------------------------------------
    async function killNativeShuffle() {
      if (!settings.enabled || !settings.autoDisableNativeShuffle) return;
      if (Date.now() - lastShuffleKillAt < 1500) return;

      const isShuffleOn = Boolean(Spicetify.Player.getShuffle());
      const btn = document.querySelector('button[data-testid="control-button-shuffle"]');
      const ariaChecked = (btn?.getAttribute("aria-checked") || "").toLowerCase();
      const smartShuffleOn = ariaChecked === "mixed" || ariaChecked === "true";

      if (!isShuffleOn && !smartShuffleOn) return;
      lastShuffleKillAt = Date.now();

      try {
        await Spicetify.Platform.PlayerAPI.setShuffle(false);
      } catch (_) {
        try {
          Spicetify.Player.setShuffle(false);
        } catch (_) {}
      }

      // Clear Smart Shuffle if the 3-state toggle is still mixed
      setTimeout(() => {
        const curBtn = document.querySelector('button[data-testid="control-button-shuffle"]');
        const state = (curBtn?.getAttribute("aria-checked") || "").toLowerCase();
        if (state === "mixed" || state === "true") {
          curBtn?.click();
        }
      }, 280);
    }

    // -----------------------------------------------------------------------
    // Instant Track Jumping via Spicetify Native PlayerAPI
    // -----------------------------------------------------------------------
    async function jumpToTrack(track) {
      if (!track || !currentCollection) return false;
      const preJumpIdx = getLivePlayingTrackIndex();
      isNavigating = true;
      lastJumpAt = Date.now();

      try {
        let played = false;

        // Tier 1: Play inside playlist/album context (preserves context & artwork cleanly)
        if (currentCollection.contextUri && typeof Spicetify.Platform.PlayerAPI.play === "function") {
          try {
            const skipTo = track.uid ? { uid: track.uid, uri: track.uri } : { uri: track.uri };
            await Spicetify.Platform.PlayerAPI.play(
              { uri: currentCollection.contextUri },
              {},
              {
                skipTo,
                playerOptionsOverride: { shufflingContext: false }
              }
            );
            played = true;
          } catch (err) {
            console.debug("[RawShuffle] Context play fallback:", err);
          }
        }

        // Tier 2: Direct track URI via Spicetify.Player.playUri
        if (!played) {
          try {
            await Spicetify.Player.playUri(track.uri);
            played = true;
          } catch (err) {
            console.debug("[RawShuffle] Direct playUri fallback:", err);
          }
        }

        // Tier 3: PlayerAPI.play single track object
        if (!played && typeof Spicetify.Platform.PlayerAPI.play === "function") {
          await Spicetify.Platform.PlayerAPI.play({ uri: track.uri }, {}, {});
          played = true;
        }

        if (!played) {
          notify("RawShuffle could not start playback for this track.", true);
          return false;
        }

        expectedTrackUri = track.uri;
        prevTrackIdxBeforeJump = preJumpIdx;
        pendingExpectedUntil = Date.now() + 3500;
        playCounts[track.trackId] = (playCounts[track.trackId] || 0) + 1;
        saveSessionState(currentCollection.key);
        renderUI();
        setTimeout(() => {
          killNativeShuffle();
          renderUI();
        }, 600);
        return true;
      } catch (err) {
        notify(`RawShuffle error: ${err?.message || "playback failed"}`, true);
        return false;
      } finally {
        setTimeout(() => {
          isNavigating = false;
        }, 400);
      }
    }

    async function playNextRandomTrack() {
      const col = currentCollection || parseCollectionFromPath() || parseCollectionFromUri(Spicetify.Player.data?.context?.uri);
      if (!col) {
        notify("Open a Spotify playlist, Liked Songs, or album first.");
        return;
      }
      if (isNavigating) return;

      if (!playlistTracks.length || currentCollection?.key !== col.key) {
        await indexFullCollection(col, false);
        if (!playlistTracks.length) return;
      }

      syncManualTrackToHistory();

      // If stepped backward in history, step forward first
      if (historyPointer >= 0 && historyPointer < historyStack.length - 1) {
        const nextPtr = historyPointer + 1;
        const nextIdx = historyStack[nextPtr];
        const track = playlistTracks[nextIdx];
        if (track) {
          const ok = await jumpToTrack(track);
          if (ok) {
            historyPointer = nextPtr;
            saveSessionState(currentCollection.key);
            notify(`⏭ #${fmt(nextIdx + 1)} / ${fmt(playlistTracks.length)} · ${track.title}`);
          }
          return;
        }
      }

      refillLavaPool(false);
      const curIdx = getCurrentTrackIndex();

      if (curIdx >= 0 && historyStack.length === 0) {
        recordTrackInHistory(curIdx, false);
      }

      const pick = pickNextIndex({
        totalCount: playlistTracks.length,
        currentIndex: curIdx,
        reduceRepeats: Boolean(settings.reduceRepeats),
        playCounts,
        tracks: playlistTracks,
        lavaPool: settings.lavaRandEnabled ? lavaBytePool : null
      });

      if (pick.index < 0 || !playlistTracks[pick.index]) return;
      lastEntropySource = pick.entropySource;

      const chosen = playlistTracks[pick.index];
      const ok = await jumpToTrack(chosen);
      if (ok) {
        recordTrackInHistory(pick.index, false);
        notify(`🎲 #${fmt(pick.index + 1)} / ${fmt(playlistTracks.length)} · ${chosen.title}`);
      }
    }

    async function playPrevShuffledTrack() {
      if (!currentCollection || !playlistTracks.length) {
        bypassNativeSkip = true;
        try {
          Spicetify.Player.back();
        } finally {
          setTimeout(() => { bypassNativeSkip = false; }, 100);
        }
        return;
      }
      if (isNavigating) return;

      syncManualTrackToHistory();

      if (historyPointer > 0) {
        const prevPtr = historyPointer - 1;
        const prevIdx = historyStack[prevPtr];
        const track = playlistTracks[prevIdx];
        if (track) {
          const ok = await jumpToTrack(track);
          if (ok) {
            historyPointer = prevPtr;
            saveSessionState(currentCollection.key);
            notify(`⏮ #${fmt(prevIdx + 1)} / ${fmt(playlistTracks.length)} · ${track.title}`);
          }
          return;
        }
      }

      bypassNativeSkip = true;
      try {
        Spicetify.Player.back();
      } finally {
        setTimeout(() => { bypassNativeSkip = false; }, 100);
      }
    }

    async function toggleRawShuffle() {
      const nextEnabled = !settings.enabled;
      saveSettings({ enabled: nextEnabled });
      if (nextEnabled) {
        await killNativeShuffle();
        const col = currentCollection || parseCollectionFromPath() || parseCollectionFromUri(Spicetify.Player.data?.context?.uri);
        if (col && (!playlistTracks.length || currentCollection?.key !== col.key)) {
          await indexFullCollection(col, false);
        }
        if (settings.lavaRandEnabled) refillLavaPool(false);
        notify("✓ RawShuffle enabled");
      } else {
        notify("RawShuffle paused");
      }
    }

    // -----------------------------------------------------------------------
    // Hook Native PlayerAPI.skipToNext & skipToPrevious
    // (Covers media keys, Windows overlay, Miniplayer, Ctrl+Right/Left, and UI buttons!)
    // -----------------------------------------------------------------------
    function hookNativePlayerSkips() {
      const playerApi = Spicetify.Platform?.PlayerAPI;
      if (!playerApi || playerApi.__rawshuffleSkipHooked) return;
      playerApi.__rawshuffleSkipHooked = true;

      if (typeof playerApi.skipToNext === "function") {
        const origNext = playerApi.skipToNext.bind(playerApi);
        playerApi.skipToNext = function rawshuffleSkipNext(...args) {
          if (!bypassNativeSkip && settings.enabled && currentCollection && playlistTracks.length > 0) {
            playNextRandomTrack();
            return Promise.resolve();
          }
          return origNext(...args);
        };
      }

      if (typeof playerApi.skipToPrevious === "function") {
        const origPrev = playerApi.skipToPrevious.bind(playerApi);
        playerApi.skipToPrevious = function rawshuffleSkipPrev(...args) {
          if (!bypassNativeSkip && settings.enabled && currentCollection && playlistTracks.length > 0) {
            syncManualTrackToHistory();
            if (historyPointer > 0) {
              playPrevShuffledTrack();
              return Promise.resolve();
            }
          }
          return origPrev(...args);
        };
      }
    }

    // Also intercept direct skip button clicks as backup
    document.addEventListener(
      "click",
      (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;

        if (!settings.enabled || !currentCollection || !playlistTracks.length) return;

        const skipFwd = target.closest('button[data-testid="control-button-skip-forward"]');
        if (skipFwd) {
          e.preventDefault();
          e.stopImmediatePropagation();
          playNextRandomTrack();
          return;
        }

        const skipBack = target.closest('button[data-testid="control-button-skip-back"]');
        if (skipBack) {
          syncManualTrackToHistory();
          if (historyPointer > 0) {
            e.preventDefault();
            e.stopImmediatePropagation();
            playPrevShuffledTrack();
          }
        }
      },
      true
    );

    // -----------------------------------------------------------------------
    // Instant Playlist Search Overlay (Zero innerHTML)
    // -----------------------------------------------------------------------
    let activeSearchOverlay = null;
    let activeSearchKeyHandler = null;

    function closePlaylistSearch() {
      if (activeSearchKeyHandler) {
        window.removeEventListener("keydown", activeSearchKeyHandler, true);
        activeSearchKeyHandler = null;
      }
      if (activeSearchOverlay) {
        activeSearchOverlay.remove();
        activeSearchOverlay = null;
      }
    }

    function normalizeSearchText(str) {
      return String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    }

    function scoreSearchTrack(entry, queryNorm, terms, numQuery) {
      if (numQuery !== null) {
        const posStr = String(entry.displayIndex);
        if (posStr === numQuery) return 1000;
        if (posStr.startsWith(numQuery)) return 700;
        if (posStr.includes(numQuery)) return 400;
        return -1;
      }
      if (!queryNorm) return 1;
      for (const term of terms) {
        if (!entry.haystack.includes(term)) return -1;
      }
      if (entry.titleNorm === queryNorm || entry.artistNorm === queryNorm) return 1000;
      if (entry.titleNorm.startsWith(queryNorm)) return 900;
      if (entry.artistNorm && entry.artistNorm.startsWith(queryNorm)) return 860;
      if (entry.titleNorm.includes(queryNorm)) return 750;
      if (entry.artistNorm && entry.artistNorm.includes(queryNorm)) return 720;
      if (entry.haystack.includes(queryNorm)) return 550;
      return 350;
    }

    async function openPlaylistSearch() {
      closePlaylistSearch();
      const col = currentCollection || parseCollectionFromPath() || parseCollectionFromUri(Spicetify.Player.data?.context?.uri);
      if (!col) {
        notify("Open a Spotify playlist, Liked Songs, or album to search.");
        return;
      }
      if (!playlistTracks.length || currentCollection?.key !== col.key) {
        await indexFullCollection(col, false);
      }
      if (!playlistTracks.length) {
        notify("Playlist tracks are still loading…");
        return;
      }

      const currentIdx = getCurrentTrackIndex();
      const indexed = playlistTracks.map((t, i) => {
        const displayIndex = i + 1;
        const displayTitle = t.name || t.title || "Untitled Track";
        const subtitle = t.artist || "";
        return {
          idx: i,
          displayIndex,
          displayTitle,
          subtitle,
          titleNorm: normalizeSearchText(displayTitle),
          artistNorm: normalizeSearchText(subtitle),
          haystack: normalizeSearchText(`${displayIndex} #${displayIndex} ${displayTitle} ${subtitle} ${t.album || ""}`)
        };
      });

      const backdrop = document.createElement("div");
      backdrop.id = "rawshuffle-search-backdrop";

      const modal = document.createElement("div");
      modal.id = "rawshuffle-search-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-label", "Search playlist tracks");

      const header = document.createElement("div");
      header.className = "rs-search-header";

      const icon = document.createElement("span");
      icon.className = "rs-search-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "🔍";

      const input = document.createElement("input");
      input.type = "text";
      input.className = "rs-search-input";
      input.placeholder = `Search ${fmt(playlistTracks.length)} songs by title, artist, album, or #number…`;
      input.autocomplete = "off";
      input.spellcheck = false;

      const countBadge = document.createElement("span");
      countBadge.className = "rs-search-count";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "rs-search-close";
      closeBtn.title = "Close search (Esc)";
      closeBtn.textContent = "✕";

      header.appendChild(icon);
      header.appendChild(input);
      header.appendChild(countBadge);
      header.appendChild(closeBtn);

      const listEl = document.createElement("div");
      listEl.className = "rs-search-results";
      listEl.setAttribute("role", "listbox");

      const footerEl = document.createElement("div");
      footerEl.className = "rs-search-footer";

      modal.appendChild(header);
      modal.appendChild(listEl);
      modal.appendChild(footerEl);
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);
      activeSearchOverlay = backdrop;

      let visibleMatches = [];
      let selectedPos = 0;

      async function selectTrack(targetIdx) {
        closePlaylistSearch();
        const chosen = playlistTracks[targetIdx];
        if (!chosen) return;
        syncManualTrackToHistory();
        const curIdx = getCurrentTrackIndex();
        if (curIdx >= 0 && historyStack.length === 0) {
          recordTrackInHistory(curIdx, false);
        }
        const ok = await jumpToTrack(chosen);
        if (ok) {
          recordTrackInHistory(targetIdx, false);
          notify(`🔍 #${fmt(targetIdx + 1)} / ${fmt(playlistTracks.length)} · ${chosen.title}`);
        }
      }

      function updateHighlight() {
        const rows = listEl.querySelectorAll(".rs-search-row");
        rows.forEach((row, i) => {
          const active = i === selectedPos;
          row.classList.toggle("is-selected", active);
          if (active) row.scrollIntoView({ block: "nearest" });
        });
      }

      function renderResults() {
        const trimmed = (input.value || "").trim();
        const numMatch = trimmed.match(/^#(\d+)$/);
        const numQuery = numMatch ? numMatch[1] : null;
        const queryNorm = normalizeSearchText(trimmed);
        const terms = queryNorm ? queryNorm.split(/\s+/).filter(Boolean) : [];

        let matches;
        if (!trimmed) {
          matches = indexed.map((entry) => ({ entry, score: 1 }));
        } else {
          matches = [];
          for (const entry of indexed) {
            const s = scoreSearchTrack(entry, queryNorm, terms, numQuery);
            if (s >= 0) matches.push({ entry, score: s });
          }
          matches.sort((a, b) => b.score - a.score || a.entry.idx - b.entry.idx);
        }

        const totalMatched = matches.length;
        visibleMatches = matches.slice(0, MAX_SEARCH_VISIBLE);
        selectedPos = 0;

        countBadge.textContent = trimmed
          ? `${fmt(totalMatched)} match${totalMatched === 1 ? "" : "es"}`
          : `${fmt(playlistTracks.length)} songs`;

        listEl.textContent = "";

        if (!visibleMatches.length) {
          const empty = document.createElement("div");
          empty.className = "rs-search-empty";
          empty.textContent = `No songs matching "${trimmed}" in this playlist.`;
          listEl.appendChild(empty);
        } else {
          const frag = document.createDocumentFragment();
          visibleMatches.forEach(({ entry }, pos) => {
            const row = document.createElement("button");
            row.type = "button";
            row.className = "rs-search-row";
            if (pos === 0) row.classList.add("is-selected");
            if (entry.idx === currentIdx) row.classList.add("is-playing");
            row.setAttribute("role", "option");

            const numSpan = document.createElement("span");
            numSpan.className = "rs-search-num";
            numSpan.textContent = `#${fmt(entry.displayIndex)}`;

            const textWrap = document.createElement("span");
            textWrap.className = "rs-search-text";

            const titleSpan = document.createElement("span");
            titleSpan.className = "rs-search-title";
            titleSpan.textContent = entry.displayTitle;
            textWrap.appendChild(titleSpan);

            if (entry.subtitle) {
              const subSpan = document.createElement("span");
              subSpan.className = "rs-search-sub";
              subSpan.textContent = entry.subtitle;
              textWrap.appendChild(subSpan);
            }

            row.appendChild(numSpan);
            row.appendChild(textWrap);

            if (entry.idx === currentIdx) {
              const pill = document.createElement("span");
              pill.className = "rs-search-now";
              pill.textContent = "Playing";
              row.appendChild(pill);
            }

            row.addEventListener("mouseenter", () => {
              selectedPos = pos;
              updateHighlight();
            });
            row.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              selectTrack(entry.idx);
            });

            frag.appendChild(row);
          });
          listEl.appendChild(frag);
        }

        footerEl.textContent =
          totalMatched > MAX_SEARCH_VISIBLE
            ? `Showing top ${MAX_SEARCH_VISIBLE} of ${fmt(totalMatched)} matches · ↑↓ to navigate · Enter to play · Esc to close`
            : "↑↓ to navigate · Enter to jump straight to song · Esc to close";
      }

      activeSearchKeyHandler = (e) => {
        if (!activeSearchOverlay) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          closePlaylistSearch();
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (visibleMatches.length > 0) {
            selectedPos = (selectedPos + 1) % visibleMatches.length;
            updateHighlight();
          }
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (visibleMatches.length > 0) {
            selectedPos = (selectedPos - 1 + visibleMatches.length) % visibleMatches.length;
            updateHighlight();
          }
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (visibleMatches[selectedPos]) {
            selectTrack(visibleMatches[selectedPos].entry.idx);
          }
          return;
        }
        e.stopPropagation();
      };

      window.addEventListener("keydown", activeSearchKeyHandler, true);
      input.addEventListener("keyup", (e) => e.stopPropagation());
      input.addEventListener("keypress", (e) => e.stopPropagation());
      input.addEventListener("input", renderResults);
      closeBtn.addEventListener("click", closePlaylistSearch);
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closePlaylistSearch();
      });

      renderResults();
      setTimeout(() => input.focus(), 10);
    }

    // -----------------------------------------------------------------------
    // Settings Modal (Spicetify.PopupModal — zero innerHTML)
    // -----------------------------------------------------------------------
    function openSettingsModal() {
      const wrap = document.createElement("div");
      wrap.className = "rs-settings-wrap";

      function makeToggleRow(title, desc, checked, onChange) {
        const row = document.createElement("label");
        row.className = "rs-settings-row";

        const textDiv = document.createElement("div");
        const titleEl = document.createElement("div");
        titleEl.className = "rs-settings-title";
        titleEl.textContent = title;
        const descEl = document.createElement("div");
        descEl.className = "rs-settings-desc";
        descEl.textContent = desc;
        textDiv.appendChild(titleEl);
        textDiv.appendChild(descEl);

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "rs-settings-toggle";
        cb.checked = Boolean(checked);
        cb.addEventListener("change", () => onChange(cb.checked));

        row.appendChild(textDiv);
        row.appendChild(cb);
        return row;
      }

      wrap.appendChild(
        makeToggleRow(
          "Enable RawShuffle",
          "Replaces Spotify's sequential/biased queue with true unbiased random playback.",
          settings.enabled,
          (val) => {
            saveSettings({ enabled: val });
            if (val) killNativeShuffle();
          }
        )
      );

      wrap.appendChild(
        makeToggleRow(
          "Auto-Disable Spotify Shuffle / Smart Shuffle",
          "Automatically turns off Spotify's built-in Shuffle and Smart Shuffle so it never hijacks playback.",
          settings.autoDisableNativeShuffle,
          (val) => {
            saveSettings({ autoDisableNativeShuffle: val });
            if (val && settings.enabled) killNativeShuffle();
          }
        )
      );

      wrap.appendChild(
        makeToggleRow(
          "Reduce Session Repeats",
          "Makes songs already played this session much less likely to repeat. Leave off for pure uniform randomness.",
          settings.reduceRepeats,
          (val) => saveSettings({ reduceRepeats: val })
        )
      );

      wrap.appendChild(
        makeToggleRow(
          "Lava Lamp Randomness (Cloudflare)",
          `XOR-mixes extra entropy from Cloudflare LavaRand (${lavaBytePool.length} bytes buffered). Instant offline fallback.`,
          settings.lavaRandEnabled,
          async (val) => {
            saveSettings({ lavaRandEnabled: val });
            if (val) {
              await refillLavaPool(true);
              notify(`Lava Lamp randomness active (${lavaBytePool.length} bytes ready)`);
            }
          }
        )
      );

      wrap.appendChild(
        makeToggleRow(
          "Show Floating Bar",
          "Display the movable RawShuffle control bar on Spotify (drag ⋮⋮ to move, — to hide).",
          !settings.barHidden,
          (val) => saveSettings({ barHidden: !val })
        )
      );

      wrap.appendChild(
        makeToggleRow(
          "Windows Taskbar Widget (Companion)",
          "Syncs track info, elapsed time, search & controls to the RawShuffle Windows Taskbar Widget (auto-hides while Spotify is focused).",
          settings.taskbarCompanionEnabled !== false,
          (val) => {
            saveSettings({ taskbarCompanionEnabled: val });
            if (!val) clearSpicetifyTaskbarState();
            else pushSpicetifyTaskbarState(true);
          }
        )
      );

      const actions = document.createElement("div");
      actions.className = "rs-settings-actions";

      const btnSearch = document.createElement("button");
      btnSearch.type = "button";
      btnSearch.className = "rs-settings-btn";
      btnSearch.textContent = playlistTracks.length
        ? `🔍 Search Loaded Playlist (${fmt(playlistTracks.length)})`
        : "🔍 Search Playlist";
      btnSearch.addEventListener("click", () => {
        Spicetify.PopupModal.hide();
        openPlaylistSearch();
      });

      const btnResetPos = document.createElement("button");
      btnResetPos.type = "button";
      btnResetPos.className = "rs-settings-btn secondary";
      btnResetPos.textContent = "Reset Bar Position";
      btnResetPos.addEventListener("click", () => {
        saveSettings({ barHidden: false, barPos: null });
        notify("✓ RawShuffle bar position reset");
      });

      const btnReload = document.createElement("button");
      btnReload.type = "button";
      btnReload.className = "rs-settings-btn secondary";
      btnReload.textContent = "↻ Reload Current Playlist";
      btnReload.addEventListener("click", () => {
        const col = parseCollectionFromPath() || currentCollection;
        if (col) {
          Spicetify.PopupModal.hide();
          indexFullCollection(col, true);
        } else {
          notify("Open a playlist, Liked Songs, or album first.");
        }
      });

      actions.appendChild(btnSearch);
      actions.appendChild(btnResetPos);
      actions.appendChild(btnReload);
      wrap.appendChild(actions);

      const meta = document.createElement("div");
      meta.className = "rs-settings-meta";
      const infoSpan = document.createElement("span");
      infoSpan.textContent = `RawShuffle v${VERSION} · ${lastEntropySource}`;
      const ghLink = document.createElement("a");
      ghLink.href = "https://github.com/ZEKEyo/RawShuffle";
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.textContent = "GitHub (ZEKEyo/RawShuffle)";
      meta.appendChild(infoSpan);
      meta.appendChild(ghLink);
      wrap.appendChild(meta);

      Spicetify.PopupModal.display({
        title: "RawShuffle Settings",
        content: wrap,
        isLarge: false
      });
    }

    // -----------------------------------------------------------------------
    // Movable & Hideable Floating Bar
    // -----------------------------------------------------------------------
    function clampBarPosition(bar, left, top) {
      const pad = 10;
      const w = bar.offsetWidth || 300;
      const h = bar.offsetHeight || 42;
      return {
        left: Math.min(Math.max(pad, left), Math.max(pad, window.innerWidth - w - pad)),
        top: Math.min(Math.max(pad, top), Math.max(pad, window.innerHeight - h - pad))
      };
    }

    function applySavedBarPosition(bar) {
      if (!settings.barPos || typeof settings.barPos.left !== "number" || typeof settings.barPos.top !== "number") {
        bar.style.left = "";
        bar.style.top = "";
        bar.style.right = "";
        bar.style.bottom = "";
        return;
      }
      const clamped = clampBarPosition(bar, settings.barPos.left, settings.barPos.top);
      bar.style.left = `${Math.round(clamped.left)}px`;
      bar.style.top = `${Math.round(clamped.top)}px`;
      bar.style.right = "auto";
      bar.style.bottom = "auto";
    }

    function attachBarDrag(handle, bar) {
      handle.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        const rect = bar.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        isDraggingBar = true;
        bar.classList.add("is-dragging");

        try {
          handle.setPointerCapture?.(e.pointerId);
        } catch (_) {}

        const onMove = (ev) => {
          if (!isDraggingBar) return;
          const clamped = clampBarPosition(bar, ev.clientX - offsetX, ev.clientY - offsetY);
          bar.style.left = `${Math.round(clamped.left)}px`;
          bar.style.top = `${Math.round(clamped.top)}px`;
          bar.style.right = "auto";
          bar.style.bottom = "auto";
        };

        const onUp = () => {
          if (!isDraggingBar) return;
          isDraggingBar = false;
          bar.classList.remove("is-dragging");
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          const finalRect = bar.getBoundingClientRect();
          const clamped = clampBarPosition(bar, finalRect.left, finalRect.top);
          saveSettings({ barPos: { left: Math.round(clamped.left), top: Math.round(clamped.top) } });
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      });

      handle.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveSettings({ barPos: null });
        notify("✓ RawShuffle bar position reset");
      });
    }

    window.addEventListener("resize", () => {
      const bar = document.getElementById("rawshuffle-bar");
      if (bar && settings.barPos) applySavedBarPosition(bar);
    });

    function syncControlsVisualState() {
      if (playbarButton) {
        playbarButton.active = Boolean(settings.enabled);
        playbarButton.label = settings.enabled
          ? `RawShuffle: ON (${playlistTracks.length ? `${fmt(playlistTracks.length)} songs` : "Ready"}) — Right-click for Settings`
          : "RawShuffle: OFF — Click to enable (Right-click for Settings)";
      }
      if (menuEnableItem) {
        try { menuEnableItem.setState(Boolean(settings.enabled)); } catch (_) {}
      }
      if (menuBarItem) {
        try { menuBarItem.setState(!settings.barHidden); } catch (_) {}
      }
    }

    function renderUI() {
      syncControlsVisualState();

      let bar = document.getElementById("rawshuffle-bar");
      const viewedCol = parseCollectionFromPath();
      const shouldShow = Boolean(!settings.barHidden && (viewedCol || (settings.enabled && currentCollection)));

      if (!shouldShow) {
        if (bar) bar.remove();
        return;
      }

      if (isDraggingBar) return;

      if (!bar) {
        bar = document.createElement("div");
        bar.id = "rawshuffle-bar";
        document.body.appendChild(bar);
      }

      const total = playlistTracks.length;
      const curIdx = getCurrentTrackIndex();
      const posText =
        curIdx >= 0 && total > 0
          ? `#${fmt(curIdx + 1)} / ${fmt(total)}`
          : total > 0
          ? `${fmt(total)} songs`
          : "Loading playlist…";

      bar.className = settings.enabled ? "is-active" : "is-inactive";

      let statusLabel = "";
      if (isIndexing) {
        statusLabel = indexingProgress
          ? `Loading playlist (${fmt(indexingProgress)} songs)…`
          : "Loading full playlist…";
      } else if (indexError) {
        statusLabel = `RawShuffle · ${indexError}`;
      } else if (settings.enabled) {
        statusLabel = `RawShuffle Active · ${posText}`;
      } else {
        statusLabel = `RawShuffle Off · ${total > 0 ? `${fmt(total)} songs ready` : "Click to turn on"}`;
      }

      bar.textContent = "";

      const dragHandle = document.createElement("span");
      dragHandle.className = "rs-drag-handle";
      dragHandle.title = "Drag to move bar · Double-click to reset position";
      dragHandle.textContent = "⋮⋮";
      bar.appendChild(dragHandle);
      attachBarDrag(dragHandle, bar);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "rs-btn rs-toggle";
      toggleBtn.title = "Turn RawShuffle On or Off";

      const iconSpan = document.createElement("span");
      iconSpan.setAttribute("aria-hidden", "true");
      if (settings.enabled) {
        iconSpan.className = "rs-check";
        iconSpan.textContent = "✓";
      } else {
        iconSpan.className = "rs-dot";
      }

      const labelSpan = document.createElement("span");
      labelSpan.className = "rs-label";
      labelSpan.textContent = statusLabel;

      toggleBtn.appendChild(iconSpan);
      toggleBtn.appendChild(labelSpan);
      bar.appendChild(toggleBtn);

      const controlsDiv = document.createElement("div");
      controlsDiv.className = "rs-controls";

      if (total > 0) {
        const searchBtn = document.createElement("button");
        searchBtn.type = "button";
        searchBtn.className = "rs-icon-btn rs-search";
        searchBtn.title = "Search Songs in Playlist";
        searchBtn.textContent = "🔍";
        controlsDiv.appendChild(searchBtn);
      }

      if (settings.enabled) {
        const prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "rs-icon-btn rs-prev";
        prevBtn.title = "Previous Shuffled Song";
        prevBtn.textContent = "⏮";

        const isPlayingNow = Boolean(Spicetify.Player?.isPlaying?.());
        const playPauseBtn = document.createElement("button");
        playPauseBtn.type = "button";
        playPauseBtn.className = "rs-icon-btn rs-playpause";
        playPauseBtn.title = isPlayingNow ? "Pause" : "Play";
        playPauseBtn.textContent = isPlayingNow ? "⏸" : "▶";

        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "rs-icon-btn rs-next";
        nextBtn.title = "Next Random Song";
        nextBtn.textContent = "⏭";

        controlsDiv.appendChild(prevBtn);
        controlsDiv.appendChild(playPauseBtn);
        controlsDiv.appendChild(nextBtn);
      }

      const settingsBtn = document.createElement("button");
      settingsBtn.type = "button";
      settingsBtn.className = "rs-icon-btn rs-settings";
      settingsBtn.title = "RawShuffle Settings";
      settingsBtn.textContent = "⚙";
      controlsDiv.appendChild(settingsBtn);

      const refreshBtn = document.createElement("button");
      refreshBtn.type = "button";
      refreshBtn.className = "rs-icon-btn rs-refresh";
      refreshBtn.title = "Reload Full Playlist";
      refreshBtn.textContent = "↻";
      controlsDiv.appendChild(refreshBtn);

      const hideBtn = document.createElement("button");
      hideBtn.type = "button";
      hideBtn.className = "rs-icon-btn rs-hide";
      hideBtn.title = "Hide bar (reopen anytime via Playbar right-click or Profile Menu)";
      hideBtn.textContent = "—";
      controlsDiv.appendChild(hideBtn);

      bar.appendChild(controlsDiv);
      applySavedBarPosition(bar);

      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleRawShuffle();
      });
      bar.querySelector(".rs-search")?.addEventListener("click", (e) => {
        e.stopPropagation();
        openPlaylistSearch();
      });
      bar.querySelector(".rs-prev")?.addEventListener("click", (e) => {
        e.stopPropagation();
        playPrevShuffledTrack();
      });
      bar.querySelector(".rs-playpause")?.addEventListener("click", (e) => {
        e.stopPropagation();
        try {
          Spicetify.Player.togglePlay();
        } catch (_) {}
        setTimeout(syncBarPlayPauseIcon, 100);
      });
      bar.querySelector(".rs-next")?.addEventListener("click", (e) => {
        e.stopPropagation();
        playNextRandomTrack();
      });
      settingsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openSettingsModal();
      });
      refreshBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const col = parseCollectionFromPath() || currentCollection;
        if (col) indexFullCollection(col, true);
      });
      hideBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        saveSettings({ barHidden: true });
        notify("RawShuffle bar hidden — right-click the Playbar icon or use Profile Menu → RawShuffle to reopen");
      });
    }

    // -----------------------------------------------------------------------
    // Native Spotify UI Integrations (Playbar Button, Profile Menu, Context Menu)
    // -----------------------------------------------------------------------
    const SHUFFLE_SVG =
      '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">' +
      '<path d="M13.151.922a.75.75 0 1 0-1.06 1.06L13.109 3H11.16a3.75 3.75 0 0 0-2.873 1.34l-6.173 7.356A2.25 2.25 0 0 1 .39 12.5H0V14h.391a3.75 3.75 0 0 0 2.873-1.34l6.173-7.356a2.25 2.25 0 0 1 1.724-.804h1.947l-1.017 1.018a.75.75 0 0 0 1.06 1.06L15.98 3.75 13.15.922zM.391 3.5H0V2h.391c1.109 0 2.16.49 2.873 1.34L4.89 5.277l-.979 1.167-1.796-2.14A2.25 2.25 0 0 0 .39 3.5z"/>' +
      '<path d="m7.5 10.723.98-1.167.957 1.14a2.25 2.25 0 0 0 1.724.804h1.947l-1.017-1.018a.75.75 0 1 1 1.06-1.06l2.829 2.828-2.829 2.828a.75.75 0 1 1-1.06-1.06L13.109 13H11.16a3.75 3.75 0 0 1-2.873-1.34l-.787-.938z"/>' +
      "</svg>";

    function registerSpicetifyMenus() {
      // 1. Playbar Button (left-click = Toggle ON/OFF, right-click = Settings)
      try {
        if (Spicetify.Playbar?.Button) {
          playbarButton = new Spicetify.Playbar.Button(
            "RawShuffle",
            SHUFFLE_SVG,
            () => toggleRawShuffle(),
            false,
            Boolean(settings.enabled),
            true
          );
          if (playbarButton.element) {
            playbarButton.element.addEventListener("contextmenu", (e) => {
              e.preventDefault();
              openSettingsModal();
            });
          }
        }
      } catch (err) {
        console.debug("[RawShuffle] Playbar button skipped:", err);
      }

      // 2. Profile Menu SubMenu
      try {
        if (Spicetify.Menu?.SubMenu && Spicetify.Menu?.Item) {
          menuEnableItem = new Spicetify.Menu.Item("Enable RawShuffle", Boolean(settings.enabled), () =>
            toggleRawShuffle()
          );
          const menuSearchItem = new Spicetify.Menu.Item("Search Loaded Playlist", false, () =>
            openPlaylistSearch()
          );
          menuBarItem = new Spicetify.Menu.Item("Show Floating Bar", !settings.barHidden, () =>
            saveSettings({ barHidden: !settings.barHidden })
          );
          const menuSettingsItem = new Spicetify.Menu.Item("RawShuffle Settings…", false, () =>
            openSettingsModal()
          );

          const subMenu = new Spicetify.Menu.SubMenu("RawShuffle", [
            menuEnableItem,
            menuSearchItem,
            menuBarItem,
            menuSettingsItem
          ]);
          subMenu.register();
        }
      } catch (err) {
        console.debug("[RawShuffle] Profile menu skipped:", err);
      }

      // 3. Right-click Context Menu on Playlists & Albums
      try {
        if (Spicetify.ContextMenu?.Item) {
          const ctxItem = new Spicetify.ContextMenu.Item(
            "Play with RawShuffle",
            async (uris) => {
              const targetUri = Array.isArray(uris) ? uris[0] : "";
              const col = parseCollectionFromUri(targetUri);
              if (!col) return;
              saveSettings({ enabled: true });
              playlistTracks = [];
              historyStack = [];
              historyPointer = -1;
              playCounts = {};
              await indexFullCollection(col, false);
              await killNativeShuffle();
              await playNextRandomTrack();
            },
            (uris) => {
              if (!Array.isArray(uris) || uris.length !== 1) return false;
              return Boolean(parseCollectionFromUri(uris[0]));
            },
            SHUFFLE_SVG
          );
          ctxItem.register();
        }
      } catch (err) {
        console.debug("[RawShuffle] Context menu skipped:", err);
      }
    }

    // -----------------------------------------------------------------------
    // Navigation & Playback Event Listeners
    // -----------------------------------------------------------------------
    async function handleRouteChange(pathname) {
      const col = parseCollectionFromPath(pathname);
      if (!col) {
        // Keep active shuffled playlist alive if user navigates to Home/Search while RawShuffle is ON
        if (!settings.enabled) {
          currentCollection = null;
          playlistTracks = [];
        }
        renderUI();
        return;
      }

      if (currentCollection?.key !== col.key) {
        playlistTracks = [];
        historyStack = [];
        historyPointer = -1;
        playCounts = {};
        expectedTrackUri = null;
        pendingExpectedUntil = 0;
        prevTrackIdxBeforeJump = -1;
        await indexFullCollection(col, false);
        if (settings.enabled) {
          killNativeShuffle();
        }
      }
      renderUI();
    }

    function handleSongChange() {
      const data = Spicetify.Player.data;
      const newUri = data?.item?.uri || null;
      const contextUri = data?.context?.uri || null;

      // If playing from a supported context and nothing is loaded yet, auto-adopt it
      if (!currentCollection && settings.enabled && contextUri) {
        const ctxCol = parseCollectionFromUri(contextUri);
        if (ctxCol) {
          indexFullCollection(ctxCol, false);
        }
      }

      // Catch natural track end if onprogress was throttled
      if (
        settings.enabled &&
        currentCollection &&
        playlistTracks.length > 1 &&
        newUri &&
        lastObservedUri &&
        newUri !== lastObservedUri &&
        !isNavigating &&
        Date.now() - lastJumpAt > 3000 &&
        Spicetify.Player.getRepeat() !== 2 &&
        lastObservedDurationMs >= 5000 &&
        lastObservedProgressMs >= lastObservedDurationMs - 5000
      ) {
        lastObservedUri = newUri;
        playNextRandomTrack();
        return;
      }

      lastObservedUri = newUri;
      syncManualTrackToHistory();
      if (settings.enabled) killNativeShuffle();
      renderUI();
    }

    function checkTrackEndProgress() {
      const dur = Spicetify.Player.getDuration() || 0;
      const pos = Spicetify.Player.getProgress() || 0;
      lastObservedDurationMs = dur;
      lastObservedProgressMs = pos;

      if (
        !settings.enabled ||
        !currentCollection ||
        playlistTracks.length <= 1 ||
        isNavigating ||
        !Spicetify.Player.isPlaying()
      ) {
        return;
      }

      // Respect Repeat One mode
      if (Spicetify.Player.getRepeat() === 2) return;

      if (dur >= 5000 && pos >= dur - 1400 && Date.now() - lastJumpAt > 3500) {
        playNextRandomTrack();
      }
    }

    // Wire everything up
    hookNativePlayerSkips();
    registerSpicetifyMenus();

    Spicetify.Platform.History.listen((loc) => {
      handleRouteChange(loc?.pathname || Spicetify.Platform.History.location?.pathname || "");
    });

    function syncBarPlayPauseIcon() {
      const btn = document.querySelector("#rawshuffle-bar .rs-playpause");
      if (!btn) return;
      const playing = Boolean(Spicetify.Player?.isPlaying?.());
      const nextSym = playing ? "⏸" : "▶";
      if (btn.textContent !== nextSym) {
        btn.textContent = nextSym;
        btn.title = playing ? "Pause" : "Play";
        btn.setAttribute("aria-label", playing ? "Pause" : "Play");
      }
    }

    // -----------------------------------------------------------------------
    // Windows Companion Taskbar Widget Bridge (127.0.0.1:41937, localhost only)
    // -----------------------------------------------------------------------
    const COMPANION_BRIDGE_BASE = "http://127.0.0.1:41937";
    const COMPANION_SOURCE_ID = "spotify-desktop";
    let companionOnline = false;
    let companionNextRetryAt = 0;
    let companionInFlight = false;
    let companionLastSig = "";
    let companionLastPushAt = 0;

    function formatMsToMmss(ms) {
      const n = Number(ms || 0);
      if (!Number.isFinite(n) || n <= 0) return "";
      const sec = Math.floor(n / 1000);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${String(s).padStart(2, "0")}`;
    }

    async function pushSpicetifyTracksToCompanion() {
      if (!companionOnline) return;
      try {
        const tracks = playlistTracks.map((t, i) => ({
          index: i,
          id: t.uri || t.trackId || "",
          title: t.title || "Untitled",
          artist: t.artist || "",
          duration: t.durationMs ? formatMsToMmss(t.durationMs) : ""
        }));
        await fetch(`${COMPANION_BRIDGE_BASE}/api/tracks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceId: COMPANION_SOURCE_ID, tracks })
        });
      } catch (_) {}
    }

    function clearSpicetifyTaskbarState() {
      companionLastSig = "";
      try {
        fetch(`${COMPANION_BRIDGE_BASE}/api/clear`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceId: COMPANION_SOURCE_ID })
        }).catch(() => {});
      } catch (_) {}
    }

    async function executeSpicetifyCompanionCommand(cmd) {
      if (!cmd || !cmd.command) return;
      switch (cmd.command) {
        case "prev-track":
          playPrevShuffledTrack();
          break;
        case "toggle-pause":
          try { Spicetify.Player.togglePlay(); } catch (_) {}
          setTimeout(() => {
            syncBarPlayPauseIcon();
            pushSpicetifyTaskbarState(true);
          }, 120);
          break;
        case "next-track":
          if (settings.enabled && (currentCollection || parseCollectionFromPath())) {
            playNextRandomTrack();
          } else {
            bypassNativeSkip = true;
            try { Spicetify.Player.next(); } finally {
              setTimeout(() => { bypassNativeSkip = false; }, 120);
            }
          }
          break;
        case "refresh-playlist": {
          const col = parseCollectionFromPath() || currentCollection || parseCollectionFromUri(Spicetify.Player.data?.context?.uri);
          if (col) {
            await indexFullCollection(col, true);
            await pushSpicetifyTracksToCompanion();
          }
          break;
        }
        case "toggle-shuffle":
          saveSettings({ enabled: !settings.enabled });
          if (settings.enabled) killNativeShuffle();
          renderUI();
          pushSpicetifyTaskbarState(true);
          break;
        case "open-settings":
          openSettingsModal();
          break;
        case "disable-taskbar-widget":
          saveSettings({ taskbarCompanionEnabled: false });
          clearSpicetifyTaskbarState();
          break;
        case "request-tracks": {
          if (!playlistTracks.length) {
            const col = parseCollectionFromPath() || currentCollection || parseCollectionFromUri(Spicetify.Player.data?.context?.uri);
            if (col) await indexFullCollection(col, false);
          }
          await pushSpicetifyTracksToCompanion();
          break;
        }
        case "play-track": {
          let targetIdx = typeof cmd.index === "number" ? cmd.index : -1;
          if ((targetIdx < 0 || targetIdx >= playlistTracks.length) && cmd.trackId) {
            targetIdx = playlistTracks.findIndex((t) => t.uri === cmd.trackId || t.trackId === cmd.trackId);
          }
          const chosen = targetIdx >= 0 ? playlistTracks[targetIdx] : null;
          if (chosen) {
            syncManualTrackToHistory();
            const ok = await jumpToTrack(chosen);
            if (ok) recordTrackInHistory(targetIdx, false);
          }
          break;
        }
      }
    }

    async function pushSpicetifyTaskbarState(force = false) {
      if (settings.taskbarCompanionEnabled === false) return;
      if (companionInFlight) return;
      const now = Date.now();
      if (!companionOnline && !force && now < companionNextRetryAt) return;

      const item = Spicetify.Player?.data?.item;
      const meta = item?.metadata || {};
      const title = item?.name || meta.title || "";
      if (!title) return;

      const artist =
        (Array.isArray(item?.artists) && item.artists.map((a) => a.name).filter(Boolean).join(", ")) ||
        meta.artist_name ||
        "";
      const trackId = item?.uri || "";
      const paused = !Spicetify.Player?.isPlaying?.();
      const currentTime = Math.max(0, (Spicetify.Player?.getProgress?.() || 0) / 1000);
      const duration = Math.max(0, (Spicetify.Player?.getDuration?.() || 0) / 1000);

      const sig = `${trackId}|${title}|${artist}|${paused ? 1 : 0}|${settings.enabled ? 1 : 0}|${playlistTracks.length}`;
      // Poll at least every 600ms when companion is online so taskbar buttons respond crisply!
      if (!force && companionOnline && sig === companionLastSig && now - companionLastPushAt < 600) {
        return;
      }

      companionInFlight = true;
      try {
        const res = await fetch(`${COMPANION_BRIDGE_BASE}/api/state`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceId: COMPANION_SOURCE_ID,
            platform: "spotify-desktop",
            title,
            artist,
            trackId,
            currentTime,
            duration,
            paused,
            isLive: false,
            enabled: Boolean(settings.enabled),
            playlistCount: playlistTracks.length
          })
        });
        if (res.ok) {
          companionOnline = true;
          companionLastSig = sig;
          companionLastPushAt = now;
          const data = await res.json().catch(() => null);
          if (Array.isArray(data?.commands) && data.commands.length > 0) {
            for (const c of data.commands) {
              executeSpicetifyCompanionCommand(c);
            }
          }
        } else {
          companionOnline = false;
          companionNextRetryAt = now + 8000;
        }
      } catch (_) {
        companionOnline = false;
        companionNextRetryAt = now + 8000;
      } finally {
        companionInFlight = false;
      }
    }

    window.addEventListener("beforeunload", () => {
      if (companionOnline && navigator.sendBeacon) {
        try {
          navigator.sendBeacon(
            `${COMPANION_BRIDGE_BASE}/api/clear`,
            new Blob([JSON.stringify({ sourceId: COMPANION_SOURCE_ID })], { type: "application/json" })
          );
        } catch (_) {}
      }
    });

    Spicetify.Player.addEventListener("songchange", () => {
      handleSongChange();
      pushSpicetifyTaskbarState(true);
    });
    Spicetify.Player.addEventListener("onprogress", checkTrackEndProgress);
    Spicetify.Player.addEventListener("onplaypause", () => {
      syncBarPlayPauseIcon();
      pushSpicetifyTaskbarState(true);
    });

    // Lightweight 500ms watchdog for track end, shuffle enforcement & play/pause icon sync
    setInterval(() => {
      checkTrackEndProgress();
      syncBarPlayPauseIcon();
      pushSpicetifyTaskbarState(false);
      if (settings.enabled && currentCollection) {
        killNativeShuffle();
      }
    }, 500);

    // Initial load
    if (settings.lavaRandEnabled) refillLavaPool(false);
    handleRouteChange(Spicetify.Platform.History.location?.pathname || "");
    syncControlsVisualState();

    // Expose tiny debug handle
    window.__rawshuffleSpicetifyDebug = () => ({
      version: VERSION,
      settings,
      currentCollection,
      trackCount: playlistTracks.length,
      currentIndex: getCurrentTrackIndex() + 1,
      historyLength: historyStack.length,
      historyPointer,
      lavaPoolBytes: lavaBytePool.length
    });
  }

  waitForSpicetify();
})();
