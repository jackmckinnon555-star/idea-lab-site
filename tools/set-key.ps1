# Saves one API key for the Idea Lab tools. Run it through set-key.cmd.
#
# The key is typed at a hidden prompt (nothing shows as you type or paste), encrypted by Windows for
# this Windows user only (DPAPI) and written to secrets\<name>.dpapi. It is never printed, never put
# in an environment variable, and never passed on a command line. Only this Windows user, on this PC,
# can read the file back.
param([Parameter(Position = 0)][string]$Name)

$names = @('youtube', 'tmdb', 'twitch-id', 'twitch-secret')
if (-not $Name -or ($names -notcontains $Name)) {
  Write-Host "Usage: tools\set-key.cmd <name>     where <name> is one of: $($names -join ', ')"
  Write-Host "       tools\set-key.cmd <name> -Remove     deletes the saved key"
  exit 1
}
$dir = Join-Path (Split-Path $PSScriptRoot -Parent) 'secrets'
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
$file = Join-Path $dir "$Name.dpapi"

if ($args -contains '-Remove') {
  if (Test-Path $file) { Remove-Item $file -Confirm:$false; Write-Host "Removed the saved $Name key." } else { Write-Host "No $Name key was saved." }
  exit 0
}

$secure = Read-Host -AsSecureString "Paste the $Name key and press Enter (it will not show)"
if ($secure.Length -lt 8) { Write-Host 'That looks too short to be a key. Nothing was saved.'; exit 1 }
$secure | ConvertFrom-SecureString | Set-Content -Path $file -Encoding ascii
Write-Host "Saved. The $Name key is $($secure.Length) characters long and is stored encrypted in secrets\$Name.dpapi."
