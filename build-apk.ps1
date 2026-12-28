# Besew Android APK Build Script for Windows
# Usage: .\build-apk.ps1 [debug|release] [install]
# Examples:
#   .\build-apk.ps1                    # Build debug APK
#   .\build-apk.ps1 release            # Build release APK
#   .\build-apk.ps1 debug install      # Build and install debug APK

param(
    [ValidateSet("debug", "release")]
    [string]$BuildType = "debug",
    
    [ValidateSet("", "install")]
    [string]$Action = ""
)

# Configuration
$projectRoot = "C:\Besew\Agency\besewagency-main"
$androidDir = Join-Path $projectRoot "android"
$appPackage = "com.besew"

# Color coding
$ColorSuccess = "Green"
$ColorError = "Red"
$ColorInfo = "Cyan"
$ColorWarning = "Yellow"

function Write-Section {
    param([string]$Title)
    Write-Host "`n========================================" -ForegroundColor $ColorInfo
    Write-Host $Title -ForegroundColor $ColorInfo
    Write-Host "========================================" -ForegroundColor $ColorInfo
}

function Write-Status {
    param([string]$Message, [string]$Type = "Info")
    
    $color = switch($Type) {
        "Success" { $ColorSuccess }
        "Error" { $ColorError }
        "Warning" { $ColorWarning }
        default { $ColorInfo }
    }
    
    $symbol = switch($Type) {
        "Success" { "[OK]" }
        "Error" { "[ERROR]" }
        "Warning" { "[WARNING]" }
        default { "[INFO]" }
    }
    
    Write-Host "$symbol $Message" -ForegroundColor $color
}

function Exit-OnError {
    param([string]$Message)
    Write-Status $Message "Error"
    exit 1
}

# Main script
Write-Section "Besew Android APK Build Script"
Write-Host "Build Type: $BuildType" -ForegroundColor $ColorInfo
Write-Host "Build Action: $(if($Action) { $Action } else { 'Build only' })" -ForegroundColor $ColorInfo
Write-Host "Time: $(Get-Date)" -ForegroundColor $ColorInfo

# Step 1: Verify Prerequisites
Write-Section "Verifying Prerequisites"

# Check Java
try {
    $javaVersion = java -version 2>&1
    Write-Status "Java found: $($javaVersion[0])" "Success"
} catch {
    Exit-OnError "Java not found. Please install JDK 11 or higher."
}

# Check Node.js
try {
    $nodeVersion = node -v
    Write-Status "Node.js: $nodeVersion" "Success"
} catch {
    Exit-OnError "Node.js not found. Please install Node.js 18+"
}

# Check npm
try {
    $npmVersion = npm -v
    Write-Status "npm: $npmVersion" "Success"
} catch {
    Exit-OnError "npm not found."
}

# Check JAVA_HOME
if (-not $env:JAVA_HOME) {
    Write-Status "JAVA_HOME not set. Attempting to find..." "Warning"
    $jdkPath = Get-ChildItem "C:\Program Files\Java\" -ErrorAction SilentlyContinue | Where-Object { $_.PSIsContainer } | Select-Object -First 1
    if ($jdkPath) {
        $env:JAVA_HOME = $jdkPath.FullName
        Write-Status "JAVA_HOME set to: $($env:JAVA_HOME)" "Success"
    } else {
        Exit-OnError "JAVA_HOME not set and JDK not found in default location."
    }
}

# Check ANDROID_HOME
if (-not $env:ANDROID_HOME) {
    Write-Status "ANDROID_HOME not set. Attempting to find..." "Warning"
    $androidSdk = "$env:LOCALAPPDATA\Android\Sdk"
    if (Test-Path $androidSdk) {
        $env:ANDROID_HOME = $androidSdk
        Write-Status "ANDROID_HOME set to: $($env:ANDROID_HOME)" "Success"
    } else {
        Exit-OnError "ANDROID_HOME not set and Android SDK not found."
    }
}

# Step 2: Install Dependencies
Write-Section "Installing Dependencies"

if (-not (Test-Path (Join-Path $projectRoot "node_modules"))) {
    Write-Status "Installing npm packages..." "Info"
    Push-Location $projectRoot
    npm install
    if ($LASTEXITCODE -ne 0) {
        Exit-OnError "npm install failed"
    }
    Pop-Location
    Write-Status "npm packages installed" "Success"
} else {
    Write-Status "npm packages already installed" "Info"
}

# Step 3: Clean Build
Write-Section "Cleaning Previous Build"

Push-Location $androidDir

Write-Status "Running: .\gradlew.bat clean" "Info"
.\gradlew.bat clean
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Exit-OnError "Gradle clean failed"
}
Write-Status "Build cleaned" "Success"

# Step 4: Build APK
Write-Section "Building $($BuildType.ToUpper()) APK"

$assembleTask = if ($BuildType -eq "release") { "assembleRelease" } else { "assembleDebug" }
$apkOutputPath = if ($BuildType -eq "release") {
    "app\build\outputs\apk\release\app-release.apk"
} else {
    "app\build\outputs\apk\debug\app-debug.apk"
}

Write-Status "Running: .\gradlew.bat $assembleTask" "Info"
$buildStartTime = Get-Date

.\gradlew.bat $assembleTask
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Exit-OnError "APK build failed. Check logs above for details."
}

$buildEndTime = Get-Date
$buildDuration = ($buildEndTime - $buildStartTime).TotalSeconds

# Verify APK was created
$fullApkPath = Join-Path $androidDir $apkOutputPath
if (Test-Path $fullApkPath) {
    $apkSize = (Get-Item $fullApkPath).Length / 1MB
    Write-Status "APK built successfully in $([Math]::Round($buildDuration, 2))s" "Success"
    Write-Status "APK Size: $([Math]::Round($apkSize, 2)) MB" "Info"
    Write-Status "Location: $fullApkPath" "Info"
} else {
    Exit-OnError "APK file not found at expected location"
}

# Step 5: Install APK (if requested)
if ($Action -eq "install") {
    Write-Section "Installing APK on Device"
    
    # Check if adb is available
    try {
        $adbVersion = adb version 2>&1
        Write-Status "adb found" "Success"
    } catch {
        Write-Status "adb not found. Skipping installation." "Warning"
        Pop-Location
        exit 0
    }
    
    # List connected devices
    Write-Status "Checking for connected devices..." "Info"
    $devices = adb devices | Select-Object -Skip 1 | Where-Object { $_ -match "device$" }
    
    if (-not $devices) {
        Write-Status "No Android devices found. Please connect a device or start an emulator." "Warning"
    } else {
        foreach ($device in $devices) {
            $deviceId = $device.Split()[0]
            Write-Status "Found device: $deviceId" "Info"
            
            Write-Status "Uninstalling previous version..." "Info"
            adb -s $deviceId uninstall $appPackage
            
            Write-Status "Installing APK on $deviceId..." "Info"
            adb -s $deviceId install $fullApkPath
            
            if ($LASTEXITCODE -eq 0) {
                Write-Status "APK installed successfully on $deviceId" "Success"
                Write-Status "Launch the app from your device or run:" "Info"
                Write-Host "  adb -s $deviceId shell am start -n $appPackage/.MainActivity" -ForegroundColor $ColorInfo
            } else {
                Write-Status "Installation failed on $deviceId" "Error"
            }
        }
    }
}

Pop-Location

# Summary
Write-Section "Build Complete"
Write-Status "APK ready at: $fullApkPath" "Success"
Write-Host "`nNext Steps:" -ForegroundColor $ColorInfo
Write-Host "  1. Test the app on your device/emulator" -ForegroundColor $ColorInfo
Write-Host "  2. For production: Use 'release' build type with signing" -ForegroundColor $ColorInfo
Write-Host "  3. To install: .\build-apk.ps1 $BuildType install" -ForegroundColor $ColorInfo
