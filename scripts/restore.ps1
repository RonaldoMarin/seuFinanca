# Restaura um backup para o DATABASE_URL configurado. Pare o app antes.
param([Parameter(Mandatory = $true)][string]$BackupFile)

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

if (-not (Test-Path $BackupFile)) { throw "Backup não encontrado: $BackupFile" }

$parent = Split-Path -Parent $db
if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
if (Test-Path $db) {
  $safety = "$db.before-restore-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
  Copy-Item -Path $db -Destination $safety
  Write-Host "Cópia de segurança do atual: $safety"
}
Copy-Item -Path $BackupFile -Destination $db -Force
Write-Host "Banco restaurado: $db"
