param([int]$Stage,[string]$Frames,[int]$Audit=22)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$d=Get-Content "assets/candidates/rom-foreground/stage-$Stage/world-delivery-audit$Audit.json" -Raw|ConvertFrom-Json
if($d.source -match 'raw'){throw 'Refuse raw assembly'}
$im=[System.Drawing.Image]::FromFile((Join-Path (Get-Location) $d.source))
$out="assets/candidates/actors-b/world$Audit-offline-stage$Stage"
New-Item -ItemType Directory -Force $out|Out-Null
$refs=$d.offlineViews
$marked=[System.Drawing.Bitmap]::new(1600,[int][Math]::Ceiling($d.worldRect.h*1600.0/$d.worldRect.w))
$mg=[System.Drawing.Graphics]::FromImage($marked)
$mg.DrawImage($im,0,0,$marked.Width,$marked.Height)
$pen=[System.Drawing.Pen]::new([System.Drawing.Color]::Cyan,1)
$font=[System.Drawing.Font]::new('Arial',9)
foreach($frame in ($Frames.Split(',')|ForEach-Object{[int]$_})){
 $ref=$refs|Where-Object{$_.frame-eq$frame}|Select-Object -First 1
 if(-not $ref){throw "Missing verified world camera at $frame"}
 $left=$ref.camera.x+128-224*16/9/2
 $top=$ref.camera.y+8
 $src=[System.Drawing.RectangleF]::new([single](($left-$d.worldRect.x)*$d.density),[single](($top-$d.worldRect.y)*$d.density),[single](224*16/9*$d.density),[single](224*$d.density))
 $shot=[System.Drawing.Bitmap]::new(1920,1080)
 $sg=[System.Drawing.Graphics]::FromImage($shot)
 $sg.DrawImage($im,[System.Drawing.RectangleF]::new(0,0,1920,1080),$src,[System.Drawing.GraphicsUnit]::Pixel)
 $shot.Save((Join-Path (Get-Location) "$out/frame-$frame.png"))
 $sg.Dispose();$shot.Dispose()
 $ratio=1600.0/$d.worldRect.w
 $mg.DrawRectangle($pen,[single](($left-$d.worldRect.x)*$ratio),[single](($top-$d.worldRect.y)*$ratio),[single](224*16/9*$ratio),[single](224*$ratio))
 $mg.DrawString("$frame",$font,[System.Drawing.Brushes]::Cyan,[single](($left-$d.worldRect.x)*$ratio),[single](($top-$d.worldRect.y)*$ratio))
}
$marked.Save((Join-Path (Get-Location) "$out/world-16x9-frames.png"))
$mg.Dispose();$marked.Dispose();$im.Dispose()
"Offline world review exported stage $Stage; no emulator replay"
