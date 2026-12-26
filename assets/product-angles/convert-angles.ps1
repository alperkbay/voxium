Add-Type -AssemblyName System.Drawing
$encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParameters = New-Object System.Drawing.Imaging.EncoderParameters 1
$encoderParameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]90)
foreach ($file in Get-ChildItem -LiteralPath $PSScriptRoot -File -Filter 'product-*-*.png') {
  $destination = [System.IO.Path]::ChangeExtension($file.FullName, '.jpg')
  if (Test-Path -LiteralPath $destination) { continue }
  $inputImage = [System.Drawing.Image]::FromFile($file.FullName)
  $bitmap = New-Object System.Drawing.Bitmap 1024,1024
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.DrawImage($inputImage, 0, 0, 1024, 1024)
  $bitmap.Save($destination, $encoder, $encoderParameters)
  $graphics.Dispose()
  $bitmap.Dispose()
  $inputImage.Dispose()
}
