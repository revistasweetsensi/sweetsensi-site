param(
  [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$OutputName = 'sweet-sensi-mobile-safe.html'
)

$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$utf8Bom = New-Object System.Text.UTF8Encoding($true)

Add-Type -AssemblyName System.Drawing

function Get-ImageCodec {
  param(
    [Parameter(Mandatory = $true)]
    [string]$MimeType
  )

  return [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq $MimeType } |
    Select-Object -First 1
}

function New-ResizedImageBytes {
  param(
    [Parameter(Mandatory = $true)]
    [string]$FilePath,
    [Parameter(Mandatory = $true)]
    [int]$MaxWidth,
    [Parameter(Mandatory = $true)]
    [long]$Quality
  )

  $source = [System.Drawing.Image]::FromFile($FilePath)
  try {
    if ($source.Width -le $MaxWidth) {
      $targetWidth = $source.Width
      $targetHeight = $source.Height
    } else {
      $ratio = $MaxWidth / $source.Width
      $targetWidth = $MaxWidth
      $targetHeight = [int][Math]::Round($source.Height * $ratio)
    }

    $bitmap = New-Object System.Drawing.Bitmap($targetWidth, $targetHeight)
    try {
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      try {
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.Clear([System.Drawing.Color]::Black)
        $graphics.DrawImage($source, 0, 0, $targetWidth, $targetHeight)
      } finally {
        $graphics.Dispose()
      }

      $stream = New-Object System.IO.MemoryStream
      try {
        $encoder = Get-ImageCodec -MimeType 'image/jpeg'
        $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $Quality)
        $bitmap.Save($stream, $encoder, $encoderParams)
        return $stream.ToArray()
      } finally {
        $stream.Dispose()
      }
    } finally {
      $bitmap.Dispose()
    }
  } finally {
    $source.Dispose()
  }
}

function Get-Base64DataUri {
  param(
    [Parameter(Mandatory = $true)]
    [byte[]]$Bytes,
    [Parameter(Mandatory = $true)]
    [string]$MimeType
  )

  return "data:$MimeType;base64,$([Convert]::ToBase64String($Bytes))"
}

$indexPath = Join-Path $ProjectRoot 'index.html'
$assetsPath = Join-Path $ProjectRoot 'assets'
$exportsPath = Join-Path $ProjectRoot 'exports'

if (-not (Test-Path $exportsPath)) {
  New-Item -ItemType Directory -Path $exportsPath | Out-Null
}

$html = [System.IO.File]::ReadAllText($indexPath, $utf8)

$directAssets = @(
  'logo-sweet-white.png',
  'logo-sweet.png',
  'logo-baile.png'
)

foreach ($asset in $directAssets) {
  $fullPath = Join-Path $assetsPath $asset
  $bytes = [System.IO.File]::ReadAllBytes($fullPath)
  $dataUri = Get-Base64DataUri -Bytes $bytes -MimeType 'image/png'
  $html = $html.Replace("assets/$asset", $dataUri)
}

$optimizedHeroBytes = New-ResizedImageBytes -FilePath (Join-Path $assetsPath 'hero-capa.png') -MaxWidth 1400 -Quality 78
$optimizedVideos1Bytes = New-ResizedImageBytes -FilePath (Join-Path $assetsPath 'videos1.png') -MaxWidth 1200 -Quality 76
$optimizedVideos2Bytes = New-ResizedImageBytes -FilePath (Join-Path $assetsPath 'videos2.png') -MaxWidth 1200 -Quality 76

$html = $html.Replace('assets/hero-capa.png', (Get-Base64DataUri -Bytes $optimizedHeroBytes -MimeType 'image/jpeg'))
$html = $html.Replace('assets/videos1.png', (Get-Base64DataUri -Bytes $optimizedVideos1Bytes -MimeType 'image/jpeg'))
$html = $html.Replace('assets/videos2.png', (Get-Base64DataUri -Bytes $optimizedVideos2Bytes -MimeType 'image/jpeg'))

$outputPath = Join-Path $exportsPath $OutputName
[System.IO.File]::WriteAllText($outputPath, $html, $utf8Bom)

Write-Output "Mobile-safe file: $outputPath"
