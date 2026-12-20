# Android Fast Build Handoff

This note is for the next local agent that needs to produce a Paseo Android APK quickly on this Windows machine.

## Known-Good Environment

Run from the repo root:

```powershell
cd E:\code\paseo

$env:JAVA_HOME='C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2'
$env:ANDROID_HOME='E:\code\android-sdk'
$env:ANDROID_SDK_ROOT='E:\code\android-sdk'
$env:Path="E:\code\android-sdk\platform-tools;E:\code\android-sdk\emulator;E:\code\android-sdk\cmdline-tools\latest\bin;$env:JAVA_HOME\bin;$env:Path"
```

Important paths:

```text
JDK:         C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2
Android SDK: E:\code\android-sdk
Gradle:      packages\app\android\gradlew.bat
APK output:  packages\app\android\app\build\outputs\apk\release\app-release.apk
```

`packages\app\android\local.properties` must contain:

```properties
sdk.dir=E\:\\code\\android-sdk
```

## Do Not Redownload These

The machine already has the heavy Android dependencies:

```text
E:\code\android-sdk
C:\Users\Administrator\.gradle\caches
C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2
E:\code\downloads\gradle-8.14.3-bin.zip
```

The Gradle wrapper is configured to use the local Gradle zip. Do not change it back to a network URL unless required.

Check:

```powershell
Get-Content packages\app\android\gradle\wrapper\gradle-wrapper.properties
```

Expected important line:

```properties
distributionUrl=file\:///E\:/code/downloads/gradle-8.14.3-bin.zip
```

## Fast Release APK Build

Use this when you only need the APK and do not need Expo to install/run it:

```powershell
cd E:\code\paseo

$env:JAVA_HOME='C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2'
$env:ANDROID_HOME='E:\code\android-sdk'
$env:ANDROID_SDK_ROOT='E:\code\android-sdk'
$env:Path="E:\code\android-sdk\platform-tools;E:\code\android-sdk\emulator;E:\code\android-sdk\cmdline-tools\latest\bin;$env:JAVA_HOME\bin;$env:Path"
$env:APP_VARIANT='production'
$env:EXPO_USE_METRO_WORKSPACE_ROOT='1'
$env:NODE_ENV='production'

npm run build:terminal-webview --workspace=@getpaseo/app

Push-Location packages\app\android
.\gradlew.bat :app:assembleRelease `
  -x lint `
  -x lintVitalAnalyzeRelease `
  -x lintVitalRelease `
  -x generateReleaseLintModel `
  -x generateReleaseLintVitalModel `
  --configure-on-demand `
  --build-cache
Pop-Location
```

Expected output:

```text
E:\code\paseo\packages\app\android\app\build\outputs\apk\release\app-release.apk
```

Last verified local output:

```text
app-release.apk
size: 177,176,660 bytes
time: 2026-06-01 08:41:33
```

## Official App Flow

The repo-level script is:

```powershell
npm run android:production
```

It expands to client build, Expo prebuild, then `expo run:android --variant=release`. Use it when you specifically need the official install/run path. It is slower than the direct Gradle APK build.

## Install And Smoke Run

```powershell
$adb='E:\code\android-sdk\platform-tools\adb.exe'

& $adb devices
& $adb install -r E:\code\paseo\packages\app\android\app\build\outputs\apk\release\app-release.apk
& $adb shell am start -n sh.paseo/sh.paseo.MainActivity
Start-Sleep -Seconds 5
& $adb shell pidof sh.paseo
& $adb shell dumpsys window | Select-String -Pattern 'mCurrentFocus|mFocusedApp'
```

Useful log check:

```powershell
& $adb logcat -d -t 700 | Select-String -Pattern 'AndroidRuntime|FATAL EXCEPTION|ReactNativeJS|UpdatesErrorRecovery|sh.paseo'
```

## Common Time Sinks

- Do not run `npm install` unless dependencies are actually missing.
- Do not delete `C:\Users\Administrator\.gradle\caches`.
- Do not delete `E:\code\android-sdk`.
- Do not let Gradle redownload the distribution; keep the local `gradle-8.14.3-bin.zip` wrapper setting.
- If the emulator cannot reach Windows `localhost`, remember Android emulator `localhost` is the emulator itself. Use relay pairing or `10.0.2.2` depending on the test.
