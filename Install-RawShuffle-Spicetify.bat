@echo off
title Install RawShuffle for Spicetify (Spotify Desktop)
echo ============================================================
echo   RawShuffle for Spicetify - Local Windows Installer
echo ============================================================
echo.
echo [NOTE] Using SpotX + LibreSpot + Spicetify Marketplace?
echo        Install RawShuffle directly from Marketplace instead,
echo        because running standalone "spicetify apply" on SpotX
echo        can hide the Marketplace icon until re-applied in LibreSpot.
echo.

where spicetify >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Spicetify CLI was not found in PATH.
    echo.
    echo Install Spicetify first by opening PowerShell and running:
    echo   iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 ^| iex
    echo.
    echo Note: Use the standard Spotify installer from spotify.com/download
    echo       ^(not the Microsoft Store version^).
    echo.
    pause
    exit /b 1
)

taskkill /F /IM Spotify.exe >nul 2>nul

set "EXT_DIR=%APPDATA%\spicetify\Extensions"
if not exist "%EXT_DIR%" mkdir "%EXT_DIR%"

copy /Y "%~dp0rawshuffle.js" "%EXT_DIR%\rawshuffle.js" >nul
if %errorlevel% neq 0 (
    echo [ERROR] Could not copy rawshuffle.js to "%EXT_DIR%".
    pause
    exit /b 1
)
echo [OK] Copied rawshuffle.js to %EXT_DIR%

call spicetify config extensions rawshuffle.js
if %errorlevel% neq 0 (
    echo [ERROR] Failed to register extension in Spicetify config.
    pause
    exit /b 1
)

echo.
echo Applying Spicetify (Spotify Desktop will restart automatically)...
call spicetify apply
if %errorlevel% neq 0 (
    echo.
    echo [TIP] Common fixes if "spicetify apply" failed:
    echo   - First-time Spicetify setup: run "spicetify backup apply"
    echo   - "Spotify version and backup version are mismatched":
    echo     reinstall stock Spotify (or run LibreSpot Full Reset + Recommended Setup).
    echo.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   [OK] RawShuffle is installed in Spotify Desktop!
echo   Look for the Shuffle icon in the bottom-right Playbar,
echo   Profile Menu -^> RawShuffle, or open any playlist.
echo ============================================================
echo.
pause
