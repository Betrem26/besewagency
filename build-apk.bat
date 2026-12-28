@echo off
REM Besew Android APK Build Script for Windows (CMD/Batch)
REM Usage: build-apk.bat [debug|release] [install]
REM Examples:
REM   build-apk.bat                    # Build debug APK
REM   build-apk.bat release            # Build release APK
REM   build-apk.bat debug install      # Build and install debug APK

setlocal enabledelayedexpansion

REM Configuration
set PROJECT_ROOT=C:\Besew\Agency\besewagency-main
set ANDROID_DIR=%PROJECT_ROOT%\android
set APP_PACKAGE=com.besew

REM Parse arguments
set BUILD_TYPE=debug
set ACTION=

if not "%~1"=="" set BUILD_TYPE=%~1
if not "%~2"=="" set ACTION=%~2

REM Set APK path based on build type
if "%BUILD_TYPE%"=="release" (
    set APK_OUTPUT_PATH=%ANDROID_DIR%\app\build\outputs\apk\release\app-release.apk
    set GRADLE_TASK=assembleRelease
) else (
    set APK_OUTPUT_PATH=%ANDROID_DIR%\app\build\outputs\apk\debug\app-debug.apk
    set GRADLE_TASK=assembleDebug
)

echo.
echo ========================================
echo Besew Android APK Build Script
echo ========================================
echo Build Type: %BUILD_TYPE%
echo Build Action: %ACTION%
echo Time: %date% %time%
echo.

REM Step 1: Verify Prerequisites
echo ========================================
echo Verifying Prerequisites
echo ========================================

java -version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Java not found. Please install JDK 11 or higher.
    exit /b 1
)
for /f "tokens=*" %%i in ('java -version 2^>^&1 ^| findstr /R "java version"') do set JAVA_VERSION=%%i
echo [OK] Java found: %JAVA_VERSION%

node -v >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js not found. Please install Node.js 18+
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js: %NODE_VERSION%

npm -v >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm not found.
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [OK] npm: %NPM_VERSION%

REM Check JAVA_HOME
if not defined JAVA_HOME (
    echo [WARNING] JAVA_HOME not set. Attempting to find...
    for /d %%i in ("C:\Program Files\Java\jdk*") do (
        set JAVA_HOME=%%i
        goto java_found
    )
    echo ERROR: JAVA_HOME not set and JDK not found.
    exit /b 1
    :java_found
    echo [OK] JAVA_HOME set to: %JAVA_HOME%
)

REM Check ANDROID_HOME
if not defined ANDROID_HOME (
    echo [WARNING] ANDROID_HOME not set. Attempting to find...
    if exist "%LOCALAPPDATA%\Android\Sdk" (
        set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
        echo [OK] ANDROID_HOME set to: %ANDROID_HOME%
    ) else (
        echo ERROR: ANDROID_HOME not set and Android SDK not found.
        exit /b 1
    )
)

REM Step 2: Install Dependencies
echo.
echo ========================================
echo Installing Dependencies
echo ========================================

if not exist "%PROJECT_ROOT%\node_modules" (
    echo Installing npm packages...
    cd /d %PROJECT_ROOT%
    call npm install
    if errorlevel 1 (
        echo ERROR: npm install failed
        exit /b 1
    )
    echo [OK] npm packages installed
) else (
    echo [INFO] npm packages already installed
)

REM Step 3: Clean Build
echo.
echo ========================================
echo Cleaning Previous Build
echo ========================================

cd /d %ANDROID_DIR%
echo Running: gradlew.bat clean
call .\gradlew.bat clean
if errorlevel 1 (
    echo ERROR: Gradle clean failed
    exit /b 1
)
echo [OK] Build cleaned

REM Step 4: Build APK
echo.
echo ========================================
echo Building %BUILD_TYPE% APK
echo ========================================

echo Running: gradlew.bat %GRADLE_TASK%

for /f "tokens=1-4 delims=/ " %%a in ('date /t') do (set BUILD_START=%%c%%a%%b %%a:%%b)
for /f "tokens=1-2 delims=/:" %%a in ('time /t') do (set BUILD_START_TIME=%%a%%b)

call .\gradlew.bat %GRADLE_TASK%
if errorlevel 1 (
    echo ERROR: APK build failed. Check logs above for details.
    exit /b 1
)

REM Verify APK was created
if not exist "%APK_OUTPUT_PATH%" (
    echo ERROR: APK file not found at: %APK_OUTPUT_PATH%
    exit /b 1
)

for %%A in ("%APK_OUTPUT_PATH%") do (
    set APK_SIZE=%%~zA
)
set /A APK_SIZE_MB=%APK_SIZE% / 1048576

echo [OK] APK built successfully
echo [INFO] APK Size: %APK_SIZE_MB% MB
echo [INFO] Location: %APK_OUTPUT_PATH%

REM Step 5: Install APK (if requested)
if "%ACTION%"=="install" (
    echo.
    echo ========================================
    echo Installing APK on Device
    echo ========================================
    
    adb devices >nul 2>&1
    if errorlevel 1 (
        echo [WARNING] adb not found. Skipping installation.
        goto end
    )
    
    echo Checking for connected devices...
    for /f "skip=1" %%i in ('adb devices') do (
        set DEVICE_LINE=%%i
        if not "!DEVICE_LINE!"=="" (
            for /f "tokens=1" %%j in ('echo !DEVICE_LINE!') do (
                set DEVICE_ID=%%j
                if not "!DEVICE_ID!"=="" (
                    echo [INFO] Found device: !DEVICE_ID!
                    echo Uninstalling previous version...
                    call adb -s !DEVICE_ID! uninstall %APP_PACKAGE%
                    echo Installing APK on !DEVICE_ID!...
                    call adb -s !DEVICE_ID! install "%APK_OUTPUT_PATH%"
                    if errorlevel 1 (
                        echo [ERROR] Installation failed on !DEVICE_ID!
                    ) else (
                        echo [OK] APK installed successfully on !DEVICE_ID!
                    )
                )
            )
        )
    )
)

:end
echo.
echo ========================================
echo Build Complete
echo ========================================
echo [OK] APK ready at: %APK_OUTPUT_PATH%
echo.
echo Next Steps:
echo   1. Test the app on your device/emulator
echo   2. For production: Use 'release' build type with signing
echo   3. To install: build-apk.bat %BUILD_TYPE% install
echo.
echo For more details, see BUILD_APK_WINDOWS.md
echo.

endlocal
