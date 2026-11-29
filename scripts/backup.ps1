# Backup completo do SQLite. Pare o app antes de executar.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$raw = $env:DATABASE_URL
if (-not $raw) { $raw = "file:./dev.db" }

if ($raw.StartsWith("file:/")) {
  $db = $raw.Substring(5)
} elseif ($raw.StartsWith("file:")) {
  $db = Join-Path $root $raw.Substring(5)
} else {
  throw "DATABASE_URL precisa ser SQLite (file:...)."
}

if (-not (Test-Path $db)) { throw "Banco não encontrado: $db" }

$destDir = Join-Path $root "backups"
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
$dest = Join-Path $destDir ("{0}.db" -f (Get-Date -Format "yyyy-MM-dd-HHmmss"))
Copy-Item -Path $db -Destination $dest
Write-Host "Backup criado: $dest"
