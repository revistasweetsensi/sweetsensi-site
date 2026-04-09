param(
  [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$SingleFileName = 'sweet-sensi-single-file.html',
  [string]$ZipFileName = 'sweet-sensi-project.zip',
  [string]$PortableZipFileName = 'sweet-sensi-claude-ready.zip'
)

$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$utf8Bom = New-Object System.Text.UTF8Encoding($true)

function Get-DataUri {
  param(
    [Parameter(Mandatory = $true)]
    [string]$FilePath
  )

  $extension = [System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()
  $mimeType = switch ($extension) {
    '.png' { 'image/png' }
    '.jpg' { 'image/jpeg' }
    '.jpeg' { 'image/jpeg' }
    '.svg' { 'image/svg+xml' }
    default { throw "Tipo de arquivo sem suporte para exportacao: $extension" }
  }

  $bytes = [System.IO.File]::ReadAllBytes($FilePath)
  $base64 = [Convert]::ToBase64String($bytes)
  return "data:$mimeType;base64,$base64"
}

$indexPath = Join-Path $ProjectRoot 'index.html'
$assetsPath = Join-Path $ProjectRoot 'assets'
$materiasPath = Join-Path $ProjectRoot 'materias'
$scriptsPath = Join-Path $ProjectRoot 'scripts'
$exportsPath = Join-Path $ProjectRoot 'exports'

if (-not (Test-Path $exportsPath)) {
  New-Item -ItemType Directory -Path $exportsPath | Out-Null
}

$html = [System.IO.File]::ReadAllText($indexPath, $utf8)

Get-ChildItem -Path $assetsPath -File | ForEach-Object {
  $relativeAssetPath = "assets/$($_.Name)"
  $dataUri = Get-DataUri -FilePath $_.FullName
  $html = $html.Replace($relativeAssetPath, $dataUri)
}

$singleFilePath = Join-Path $exportsPath $SingleFileName
[System.IO.File]::WriteAllText($singleFilePath, $html, $utf8Bom)

$zipFilePath = Join-Path $exportsPath $ZipFileName
if (Test-Path $zipFilePath) {
  Remove-Item -LiteralPath $zipFilePath -Force
}

Compress-Archive `
  -Path @($indexPath, $assetsPath, $materiasPath, $scriptsPath) `
  -DestinationPath $zipFilePath `
  -CompressionLevel Optimal

$portableZipFilePath = Join-Path $exportsPath $PortableZipFileName
if (Test-Path $portableZipFilePath) {
  Remove-Item -LiteralPath $portableZipFilePath -Force
}

Compress-Archive `
  -Path @($indexPath, $assetsPath, $materiasPath) `
  -DestinationPath $portableZipFilePath `
  -CompressionLevel Optimal

Write-Output "Single file: $singleFilePath"
Write-Output "Zip: $zipFilePath"
Write-Output "Portable zip: $portableZipFilePath"
