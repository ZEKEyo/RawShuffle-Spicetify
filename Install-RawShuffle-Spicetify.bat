@echo off
title Install RawShuffle for Spicetify (Spotify Desktop)
echo ============================================================
echo   RawShuffle for Spicetify — Local Windows Installer
echo ============================================================
echo.

where spicetify >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Spicetify CLI was not found in PATH.
    echo.
    echo Install Spicetify first by opening PowerShell and running:
    echo   iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 ^| iex
    echo.
    echo Note: Make sure you use the standard Spotify installer from spotify.com/download
    echo       ^(not the Microsoft Store version^).
    echo.
    pause
    exit /b 1
)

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
    echo [TIP] If this is your first time running Spicetify, run:
    echo   spicetify backup apply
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
