Add-Type -AssemblyName System.Drawing
$entries = @(Get-ChildItem -LiteralPath $PSScriptRoot -File -Filter 'product-*-*.json' | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json } | Sort-Object id,view)
if ($entries.Count -eq 0) { exit }
$reviewed = New-Object 'System.Collections.Generic.HashSet[string]'
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'qa-reviewed.json')) {
  $parsed = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'qa-reviewed.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($group in $parsed) { foreach ($key in $group) { [void]$reviewed.Add([string]$key) } }
}
$recent = @($entries | Where-Object { -not $reviewed.Contains($_.id.ToString() + '-' + $_.view) } | Select-Object -First 15)
if ($recent.Count -eq 0) { Write-Output 'No unreviewed images'; exit }
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'review-batch.json'), ($recent | Select-Object id,view | ConvertTo-Json -Depth 3))
$sheet = New-Object System.Drawing.Bitmap 1080,([int][Math]::Ceiling($recent.Count / 3.0)*204)
$graphics = [System.Drawing.Graphics]::FromImage($sheet)
$graphics.Clear([System.Drawing.Color]::FromArgb(23,20,32))
$font = New-Object System.Drawing.Font 'Arial',9
$assetRoot = Split-Path $PSScriptRoot -Parent
for ($i = 0; $i -lt $recent.Count; $i++) {
  $entry = $recent[$i]
  $x = ($i % 3) * 360
  $y = [int][Math]::Floor($i / 3) * 204
  $original = [System.Drawing.Image]::FromFile((Join-Path $assetRoot $entry.originalImage))
  $angle = [System.Drawing.Image]::FromFile((Join-Path $assetRoot $entry.src))
  $graphics.DrawImage($original,$x,$y,180,180)
  $graphics.DrawImage($angle,($x+180),$y,180,180)
  $graphics.DrawString(('#'+$entry.id+' | Original / '+$entry.view),$font,[System.Drawing.Brushes]::White,$x,($y+182))
  $original.Dispose()
  $angle.Dispose()
}
$sheet.Save((Join-Path $PSScriptRoot 'review.jpg'))
$graphics.Dispose()
$sheet.Dispose()
Write-Output ($entries.Count.ToString() + ' ready')
