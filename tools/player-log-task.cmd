@echo off
rem Daily job (Windows task IdeaLab-PlayerLog): read Roblox's public charts, then log how many people
rem are in each game we follow. Public pages only, no key, a handful of requests.
rem A refusal writes data\players-log\STOP and every later run does nothing until the owner removes it.
cd /d D:\Claude\idea-lab-site
if not exist data\players-log mkdir data\players-log
if exist data\players-log\STOP exit /b 2
echo ---- %DATE% %TIME% >> data\players-log\run.log
node tools\pull-roblox-charts.mjs >> data\players-log\run.log 2>&1
node tools\log-players.mjs >> data\players-log\run.log 2>&1
