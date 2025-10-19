# PowerShell script to download and prepare Metropolis font files

# Create a temporary directory
$tempDir = Join-Path $env:TEMP "metropolis-font-temp"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

# Set the current directory to the script's location
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

Write-Host "Downloading Metropolis font files..."

# Download the repository as a zip file
$repoUrl = "https://github.com/dw5/Metropolis/archive/refs/heads/master.zip"
$zipFile = Join-Path $tempDir "metropolis.zip"
Invoke-WebRequest -Uri $repoUrl -OutFile $zipFile

Write-Host "Extracting font files..."

# Extract the zip file
Expand-Archive -Path $zipFile -DestinationPath $tempDir -Force

# Copy the font files to the current directory
# First, let's find where the font files are located
Write-Host "Searching for font files in the repository..."
$repoDir = Join-Path $tempDir "Metropolis-master"
$fontFiles = Get-ChildItem -Path $repoDir -Recurse -Filter "*.woff*" -ErrorAction SilentlyContinue

if ($fontFiles.Count -eq 0) {
    Write-Host "No .woff or .woff2 files found in the repository. Checking for other font formats..."
    # If no woff files found, look for other font formats like ttf or otf
    $fontFiles = Get-ChildItem -Path $repoDir -Recurse -Filter "*.ttf" -ErrorAction SilentlyContinue

    if ($fontFiles.Count -eq 0) {
        $fontFiles = Get-ChildItem -Path $repoDir -Recurse -Filter "*.otf" -ErrorAction SilentlyContinue
    }

    if ($fontFiles.Count -eq 0) {
        Write-Host "No font files found in the repository. Please download them manually."
        exit 1
    }
}

Write-Host "Found $($fontFiles.Count) font files."

foreach ($file in $fontFiles) {
    Copy-Item -Path $file.FullName -Destination $scriptDir
    Write-Host "Copied: $($file.Name)"
}

# Clean up
Write-Host "Cleaning up temporary files..."
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "Font files have been downloaded and placed in: $scriptDir"
Write-Host "The Metropolis font is now ready to use in your application."
