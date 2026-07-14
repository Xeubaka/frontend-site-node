# Downloads the vendored frontend libraries (MaterializeCSS + jQuery) into
# frontend/assets/vendor. Run once after cloning. Keeps production free of CDNs.
#
#   powershell -ExecutionPolicy Bypass -File frontend/scripts/fetch-vendor.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot   # frontend/
$vendor = Join-Path $root 'assets/vendor'

$files = @(
  @{ Url = 'https://code.jquery.com/jquery-3.7.1.min.js';                                       Path = 'jquery/jquery.min.js' },
  @{ Url = 'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/css/materialize.min.css';  Path = 'materialize/css/materialize.min.css' },
  @{ Url = 'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js';    Path = 'materialize/js/materialize.min.js' }
)

foreach ($f in $files) {
  $dest = Join-Path $vendor $f.Path
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  Write-Host "Downloading $($f.Url)"
  Invoke-WebRequest -Uri $f.Url -OutFile $dest -UseBasicParsing
}
Write-Host "Vendor libraries ready in $vendor"
