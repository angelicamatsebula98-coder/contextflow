#requires -Version 5.1
<#
.SYNOPSIS
  Builds a clean submission ZIP for ContextFlow.

.DESCRIPTION
  Stages the project in a temporary directory (excluding node_modules, .git,
  .forge, dist, coverage and local env files), verifies that the Custom UI
  bundle exists, then writes dist/ContextFlow_Codegeist2026.zip.

  Run `npm run build` first (or `npm run verify`).

.PARAMETER OutputPath
  Optional full path for the ZIP. Defaults to dist/ContextFlow_Codegeist2026.zip.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/make-zip.ps1
#>
param(
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$buildIndex = Join-Path $root 'static/contextflow/build/index.html'

if (-not (Test-Path -LiteralPath $buildIndex)) {
  throw "Custom UI build not found at static/contextflow/build/index.html. Run 'npm run build' first."
}

$outDir = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
if (-not $OutputPath) {
  $OutputPath = Join-Path $outDir 'ContextFlow_Codegeist2026.zip'
} elseif (-not [System.IO.Path]::IsPathRooted($OutputPath)) {
  $OutputPath = Join-Path $root $OutputPath
}
$OutputPath = [System.IO.Path]::GetFullPath($OutputPath)
$outParent = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $outParent | Out-Null
if (Test-Path -LiteralPath $OutputPath) {
  Remove-Item -LiteralPath $OutputPath -Force
}

$excludeDirs = @('node_modules', '.git', '.forge', 'dist', 'coverage', '.vscode', '.idea')
$excludeFiles = @('*.log', '.DS_Store', 'Thumbs.db')

$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) ('contextflow-zip-' + [Guid]::NewGuid().ToString('N'))
$stage = Join-Path $stageRoot 'ContextFlow'
New-Item -ItemType Directory -Force -Path $stage | Out-Null

try {
  Write-Host "Staging $root"
  Get-ChildItem -LiteralPath $root -Force | Where-Object { $excludeDirs -notcontains $_.Name } | ForEach-Object {
    if ($_.PSIsContainer) {
      Copy-Item -LiteralPath $_.FullName -Destination $stage -Recurse -Force
    } else {
      Copy-Item -LiteralPath $_.FullName -Destination $stage -Force
    }
  }

  # Remove excluded directories that may exist deeper in the tree.
  Get-ChildItem -LiteralPath $stage -Recurse -Force -Directory |
    Where-Object { $excludeDirs -contains $_.Name } |
    Sort-Object { $_.FullName.Length } -Descending |
    ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force }

  # Remove local env files and OS/log noise. Keep .env.example if it exists.
  Get-ChildItem -LiteralPath $stage -Recurse -Force -File | Where-Object {
    $name = $_.Name
    ($excludeFiles | Where-Object { $name -like $_ }) -or
      $name -eq '.env' -or
      ($name -like '.env.*' -and $name -ne '.env.example')
  } | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force }

  if (-not (Test-Path -LiteralPath (Join-Path $stage 'manifest.yml'))) {
    throw 'Staging failed: manifest.yml is missing.'
  }
  if (-not (Test-Path -LiteralPath (Join-Path $stage 'static/contextflow/build/index.html'))) {
    throw 'Staging failed: built Custom UI is missing.'
  }

  Write-Host "Compressing to $OutputPath"
  Compress-Archive -LiteralPath $stage -DestinationPath $OutputPath -CompressionLevel Optimal -Force
} finally {
  if (Test-Path -LiteralPath $stageRoot) {
    Remove-Item -LiteralPath $stageRoot -Recurse -Force
  }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($OutputPath)
try {
  $entries = @($archive.Entries)
  $names = $entries | ForEach-Object { $_.FullName }
  $forbidden = $names | Where-Object {
    $_ -match '(^|/)(node_modules|\.git|\.forge|dist|coverage)(/|$)' -or
      $_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.env\.example$'
  }
  if ($forbidden) {
    throw "Archive contains excluded paths: $($forbidden -join ', ')"
  }

  $size = [Math]::Round((Get-Item -LiteralPath $OutputPath).Length / 1MB, 2)
  $hash = (Get-FileHash -LiteralPath $OutputPath -Algorithm SHA256).Hash
  Write-Host ''
  Write-Host "Created : $OutputPath"
  Write-Host "Entries : $($entries.Count)"
  Write-Host "Size    : $size MB"
  Write-Host "SHA256  : $hash"
  Write-Host ''
  Write-Host 'Top-level entries:'
  $names | ForEach-Object { ($_ -split '/')[0] } | Sort-Object -Unique | ForEach-Object { Write-Host "  $_" }
} finally {
  $archive.Dispose()
}
