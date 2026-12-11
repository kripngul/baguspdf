Add-Type -AssemblyName System.Drawing
$b = New-Object Drawing.Bitmap 1200, 630
$g = [Drawing.Graphics]::FromImage($b)
$g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
$g.Clear([Drawing.Color]::FromArgb(247, 244, 239))
$red = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(200, 40, 42))
$ink = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(22, 24, 29))
$mute = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(90, 96, 108))
$g.FillRectangle($red, 0, 0, 1200, 18)
$g.DrawString('BagusPDF', ([Drawing.Font]::new("Segoe UI", [single]84, [Drawing.FontStyle]::Bold)), $red, 70, 130)
$g.DrawString('Alat PDF online gratis', ([Drawing.Font]::new("Segoe UI", [single]46, [Drawing.FontStyle]::Bold)), $ink, 80, 310)
$g.DrawString('PDF ke Word, gabung, kompres, tanda tangan, OCR', (New-Object Drawing.Font 'Segoe UI', 27), $mute, 84, 415)
$b.Save((Join-Path $PSScriptRoot 'og.png'), [Drawing.Imaging.ImageFormat]::Png)
