@echo off
title Uninstall RawShuffle for Spicetify
echo Removing RawShuffle from Spicetify...
call spicetify config extensions rawshuffle.js-
if exist "%APPDATA%\spicetify\Extensions\rawshuffle.js" del /F /Q "%APPDATA%\spicetify\Extensions\rawshuffle.js"
call spicetify apply
echo.
echo [OK] RawShuffle has been uninstalled from Spotify Desktop.
echo.
pause
