# Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
# Scope Process — the permission dies the moment you close that PowerShell window. Nothing is permanently changed on the machine.
# ExecutionPolicy Bypass — skips the restriction that blocks unsigned .ps1 files from running.
# ==========================================================
# NATIVE WINDOWS IMAGE RESIZER (NO EXTERNAL LIBRARIES)
# ==========================================================
# Generates _thumb versions of images using .NET framework.
# Safe to re-run - skips images that already have a thumb.

$targetPath = "C:\Users\Oz\Desktop\products" # CHANGE THIS to the folder of the products
$maxWidth   = 300
$quality    = 80

Add-Type -AssemblyName System.Drawing

# Pre-build JPEG encoder and quality parameter
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
               Where-Object { $_.MimeType -eq 'image/jpeg' }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality, [long]$quality
)

# Get all images, excluding existing thumbnails AND images that already have a thumb file
$images = Get-ChildItem -Path $targetPath -Recurse -Include *.jpg,*.jpeg,*.png |
          Where-Object { $_.Name -notlike "*_thumb*" } |
          Where-Object {
              $thumbPath = Join-Path $_.DirectoryName ($_.BaseName + "_thumb" + $_.Extension)
              -not (Test-Path $thumbPath)
          }

if ($images.Count -eq 0) {
    Write-Host "Nothing to do - all images already have thumbnails." -ForegroundColor Yellow
    exit
}

foreach ($file in $images) {
    Write-Host "Optimizing: $($file.Name)" -ForegroundColor Cyan
    $img = $null; $bmp = $null; $graph = $null

    try {
        $img = [System.Drawing.Image]::FromFile($file.FullName)

        # Skip upscaling - if already small enough, copy as-is
        if ($img.Width -le $maxWidth) {
            Write-Host "  Skipping resize (already <= $maxWidth px wide), copying instead." -ForegroundColor Yellow
            $thumbPath = Join-Path $file.DirectoryName ($file.BaseName + "_thumb" + $file.Extension)
            Copy-Item -Path $file.FullName -Destination $thumbPath
            continue
        }

        $ratio     = $maxWidth / $img.Width
        $newHeight = [int]($img.Height * $ratio)

        $bmp   = New-Object System.Drawing.Bitmap($maxWidth, $newHeight)
        $graph = [System.Drawing.Graphics]::FromImage($bmp)

        $graph.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graph.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graph.PixelOffsetMode   = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graph.DrawImage($img, 0, 0, $maxWidth, $newHeight)

        $thumbPath = Join-Path $file.DirectoryName ($file.BaseName + "_thumb" + $file.Extension)

        # Apply quality for JPEGs; use raw format for PNG
        if ($file.Extension -match '\.jpe?g') {
            $bmp.Save($thumbPath, $jpegCodec, $encParams)
        } else {
            $bmp.Save($thumbPath, $img.RawFormat)
        }

        Write-Host "  Saved: $([System.IO.Path]::GetFileName($thumbPath))" -ForegroundColor Green

    } catch {
        Write-Host "  ERROR processing $($file.Name): $_" -ForegroundColor Red
    } finally {
        if ($graph) { $graph.Dispose() }
        if ($bmp)   { $bmp.Dispose()   }
        if ($img)   { $img.Dispose()   }
    }
}

Write-Host "Done!" -ForegroundColor Green