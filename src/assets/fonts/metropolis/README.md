# Metropolis Font Integration

This directory contains the CSS declarations for the Metropolis font, which is used as the primary font in this application.

## Font Files

The font files need to be downloaded from the [Metropolis GitHub repository](https://github.com/dw5/Metropolis) and placed in this directory.

### Steps to Download and Add Font Files:

#### Option 1: Using the PowerShell Script (Recommended)

Run the included PowerShell script to automatically download and set up the font files:

```powershell
.\download-fonts.ps1
```

This script will:
1. Download the Metropolis font repository
2. Extract the necessary font files
3. Place them in the correct directory
4. Clean up temporary files

#### Option 2: Manual Download

1. Visit the [Metropolis GitHub repository](https://github.com/dw5/Metropolis)
2. Clone or download the repository
3. Navigate to the `releases` directory in the downloaded repository
4. Copy all the `.woff` and `.woff2` files to this directory (src/assets/fonts/metropolis)

#### Option 3: Download from Releases

1. Go to the [Releases page](https://github.com/dw5/Metropolis/releases)
2. Download the latest release
3. Extract the archive and locate the font files
4. Copy all the `.woff` and `.woff2` files to this directory

## Font Weights

The Metropolis font is available in the following weights:

- Thin (100)
- Extra Light (200)
- Light (300)
- Regular (400)
- Medium (500)
- Semi Bold (600)
- Bold (700)
- Extra Bold (800)
- Black (900)

Each weight is available in both normal and italic styles.

## Usage

The font is already configured in the application's styles.css file and will be used as the primary font throughout the application once the font files are added to this directory.
