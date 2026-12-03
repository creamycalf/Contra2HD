$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Push-Location (Join-Path $PSScriptRoot '..')
try {
  $jobs = (node --input-type=module -e "import {ASSET_JOBS} from './scripts/gen-all-assets.mjs'; console.log(JSON.stringify(ASSET_JOBS))") | ConvertFrom-Json
  $out = Join-Path (Get-Location) 'output/asset-review'
  New-Item -ItemType Directory -Force -Path $out | Out-Null
  $index = 0
  foreach ($job in $jobs) {
    $path = Join-Path (Get-Location) ('public/assets/' + $job.file)
    $im = [System.Drawing.Image]::FromFile($path)
    $size = $job.size.Split('x')
    $w = [int]$size[0]; $h = [int]$size[1]
    if ($im.Width -ne $w -or $im.Height -ne $h) {
      $scaled = New-Object System.Drawing.Bitmap($w, $h)
      $g = [System.Drawing.Graphics]::FromImage($scaled)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($im, 0, 0, $w, $h)
      $g.Dispose(); $im.Dispose()
      $format = if ($job.output_format -eq 'jpeg') { [System.Drawing.Imaging.ImageFormat]::Jpeg } else { [System.Drawing.Imaging.ImageFormat]::Png }
      $scaled.Save($path, $format); $scaled.Dispose()
      $im = [System.Drawing.Image]::FromFile($path)
    }
    if ($job.background -eq 'transparent') {
      $bitmap = [System.Drawing.Bitmap]$im
      if ($bitmap.GetPixel(0, 0).A -gt 10) { throw "Non-transparent corner: $($job.file)" }
    }
    if ((Get-Item $path).Length -lt 20000) { throw "Undersized file: $($job.file)" }
    if ($index % 8 -eq 0) {
      $sheet = New-Object System.Drawing.Bitmap(1200, 640)
      $sg = [System.Drawing.Graphics]::FromImage($sheet)
      $sg.Clear([System.Drawing.Color]::FromArgb(36, 42, 50))
      $font = New-Object System.Drawing.Font('Arial', 12)
    }
    $x = ($index % 4) * 300; $y = [int][Math]::Floor(($index % 8) / 4) * 320
    $sg.DrawImage($im, $x, $y, 300, 290)
    $sg.DrawString($job.file, $font, [System.Drawing.Brushes]::White, $x + 6, $y + 295)
    $im.Dispose()
    $index++
    if ($index % 8 -eq 0 -or $index -eq $jobs.Count) {
      $sheet.Save((Join-Path $out ('sheet-' + [Math]::Ceiling($index / 8) + '.png')), [System.Drawing.Imaging.ImageFormat]::Png)
      $font.Dispose(); $sg.Dispose(); $sheet.Dispose()
    }
    Write-Output "OK $($job.file) ${w}x${h}"
  }
} finally { Pop-Location }
