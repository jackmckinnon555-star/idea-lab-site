@echo off
rem Saves an API key for the Idea Lab tools at a hidden prompt. Usage: tools\set-key.cmd youtube
rem Names: youtube, tmdb, twitch-id, twitch-secret. Add -Remove to delete one.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0set-key.ps1" %*
