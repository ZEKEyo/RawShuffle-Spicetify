@echo off
title Uninstall RawShuffle for Spicetify
echo Removing local RawShuffle extension from Spicetify...
echo.

where spicetify >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Spicetify CLI was not found in PATH.
    pause
    exit /b 1
)

taskkill /F /IM Spotify.exe >nul 2>nul

call spicetify config extensions rawshuffle.js-
if exist "%APPDATA%\spicetify\Extensions\rawshuffle.js" del /F /Q "%APPDATA%\spicetify\Extensions\rawshuffle.js"

call spicetify apply
if %errorlevel% neq 0 (
    echo.
    echo [WARN] Local rawshuffle.js was removed, but "spicetify apply" returned an error.
    echo        If you use SpotX + LibreSpot, re-apply inside LibreSpot instead.
    echo.
    pause
    exit /b 1
)

echo.
echo [OK] Local RawShuffle has been uninstalled from Spotify Desktop.
echo [NOTE] If you use SpotX + LibreSpot and Marketplace disappeared,
echo        re-apply your setup inside LibreSpot.
echo.
pause
