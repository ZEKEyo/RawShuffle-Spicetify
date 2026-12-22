# AGENTS.md — RawShuffle-Spicetify

Technical instructions for AI coding agents working on `ZEKEyo/RawShuffle-Spicetify`.

## Project Overview
Spicetify companion extension for the Spotify Desktop App (Windows, macOS, Linux) providing true unbiased CSPRNG playlist shuffling across playlists, Liked Songs, and albums of any size. Companion repo to `ZEKEyo/RawShuffle`.

## Repository Layout
- `rawshuffle.js` — Main Spicetify extension entry point
- `manifest.json` — Spicetify Marketplace extension manifest
- `Install-RawShuffle-Spicetify.bat` / `Uninstall-RawShuffle-Spicetify.bat` — Windows installer/uninstaller scripts
- `preview.png` — Marketplace preview screenshot
- `README.md` — Setup guide (Official Spotify + Spicetify, LibreSpot/SpotX, and manual install)

## Working Rules
- Keep `manifest.json` and `README.md` accurate for Spicetify Marketplace compatibility.
- Keep `.bat` scripts pure ASCII and compatible with standard Windows `cmd.exe` / PowerShell 5.1.
- Privacy guarantee: zero telemetry, zero analytics, zero external tracking.
- Use `[skip ci]` in docs-only commit messages when appropriate.
- **Keep `AGENTS.md` current:** When adding a major new feature, folder, or build/release rule, update `AGENTS.md` in the same commit (skip for small bugfixes or routine version bumps).
