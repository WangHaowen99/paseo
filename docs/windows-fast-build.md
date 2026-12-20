# Windows Desktop Fast Build Handoff

This note is for the next local agent that needs to produce Paseo Windows x64 desktop artifacts quickly on this Windows machine.

Use the repo skill `skills\paseo-windows-build\SKILL.md` as the source workflow. This document adds the local cache/prewarm details that avoid repeated slow downloads.

## Known-Good Environment

Run from the repo root:

```powershell
cd E:\code\paseo
node -v
npm -v
```

Last verified:

```text
Node.js: v24.13.0
npm:     11.6.2
```

Last verified Windows x64 output:

```text
E:\code\paseo\packages\desktop\release-windows-x64-current\Paseo-Setup-0.1.87-x64.exe
E:\code\paseo\packages\desktop\release-windows-x64-current\Paseo-Setup-0.1.87-x64.zip
E:\code\paseo\packages\desktop\release-windows-x64-current\Paseo-Setup-0.1.87-x64.exe.blockmap
E:\code\paseo\packages\desktop\release-windows-x64-current\latest.yml
E:\code\paseo\packages\desktop\release-windows-x64-current\win-unpacked
```

## Do Not Redownload These

Electron Builder caches are already populated:

```text
Electron zip cache:
C:\Users\Administrator\AppData\Local\electron\Cache\electron-v41.2.0-win32-x64.zip

Electron Builder cache:
C:\Users\Administrator\AppData\Local\electron-builder\Cache

winCodeSign:
C:\Users\Administrator\AppData\Local\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0

NSIS resources:
C:\Users\Administrator\AppData\Local\electron-builder\Cache\nsis\nsis-resources-3.4.1-nsis-resources-3.4.1

Local NSIS fallback:
E:\code\paseo\.tmp\nsis-3.0.4.1
E:\code\paseo\.tmp\nsis-3.0.4.1.7z
```

Do not delete those directories before a build. The first Windows build was slow mostly because Electron and NSIS tooling had to be downloaded.

## Fast Build Commands

This follows `paseo-windows-build` and produces x64-only artifacts.

```powershell
cd E:\code\paseo
$ErrorActionPreference = 'Stop'

$outputName = 'release-windows-x64-current'
$releaseDir = Join-Path (Get-Location) "packages\desktop\$outputName"

if (Test-Path $releaseDir) {
  $resolved = (Resolve-Path $releaseDir).Path
  $expected = (Join-Path (Get-Location) "packages\desktop\$outputName")
  if ($resolved -ne $expected) { throw "Unexpected release dir: $resolved" }
  Remove-Item -LiteralPath $resolved -Recurse -Force
}

npm run build:terminal-webview --workspace=@getpaseo/app
npm run typecheck --workspace=@getpaseo/app
npm run build:app-deps
npm run build:server-deps
npm run build --workspace=@getpaseo/server

Push-Location packages\app
$env:PASEO_WEB_PLATFORM = 'electron'
npx expo export --platform web
Pop-Location

npm run build:main --workspace=@getpaseo/desktop
```

Create the temporary x64 Electron Builder config. Use a double-quoted here-string so the embedded `${version}` and `${arch}` macros remain literal:

```powershell
$configPath = Join-Path (Get-Location) 'packages\desktop\electron-builder.x64.yml'
$config = @"
npmRebuild: false
appId: sh.paseo.desktop
productName: Paseo
executableName: Paseo
afterPack: ./scripts/after-pack.js
afterSign: ./scripts/after-sign.js
directories:
  output: release-windows-x64-current
files:
  - dist/**/*
  - "!**/*.map"
  - "!node_modules/@getpaseo/*/src/**"
  - "!node_modules/@getpaseo/**/*.test.*"
  - "!node_modules/@getpaseo/**/*.spec.*"
asarUnpack:
  - dist/daemon/node-entrypoint-runner.js
  - node_modules/@getpaseo/server/dist/server/terminal/shell-integration/**/*
extraResources:
  - from: ../app/dist
    to: app-dist
  - from: ../../skills
    to: skills
publish:
  provider: github
  owner: getpaseo
  repo: paseo
win:
  artifactName: "Paseo-Setup-`${version}-`${arch}.`${ext}"
  icon: assets/icon.ico
  extraResources:
    - from: bin/paseo.cmd
      to: bin/paseo.cmd
  target:
    - target: nsis
      arch:
        - x64
    - target: zip
      arch:
        - x64
nsis:
  oneClick: false
  perMachine: false
  allowToChangeInstallationDirectory: true
"@
Set-Content -LiteralPath $configPath -Value $config -Encoding utf8
```

Package with cached tools:

```powershell
Push-Location packages\desktop
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
$env:ELECTRON_BUILDER_NSIS_DIR = (Resolve-Path ..\..\.tmp\nsis-3.0.4.1).Path
npx electron-builder --config electron-builder.x64.yml --win
Pop-Location
```

Verify artifacts:

```powershell
Get-ChildItem "packages\desktop\$outputName" | Select-Object Name,Length,LastWriteTime
Get-Content "packages\desktop\$outputName\latest.yml"
```

Clean only the temporary builder config, not the artifacts:

```powershell
$configPath = Join-Path (Get-Location) 'packages\desktop\electron-builder.x64.yml'
if (Test-Path $configPath) { Remove-Item -LiteralPath $configPath -Force }
```

## If NSIS Is Missing

If `E:\code\paseo\.tmp\nsis-3.0.4.1` is missing, recreate it once:

```powershell
cd E:\code\paseo
$url = 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z'
$archive = '.tmp\nsis-3.0.4.1.7z'
$dest = '.tmp\nsis-3.0.4.1'

New-Item -ItemType Directory -Force -Path .tmp | Out-Null
Invoke-WebRequest -Uri $url -OutFile $archive -TimeoutSec 180

if (Test-Path $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
New-Item -ItemType Directory -Force -Path $dest | Out-Null
& .\node_modules\7zip-bin\win\x64\7za.exe x $archive "-o$dest" -y
```

Then rerun packaging with:

```powershell
$env:ELECTRON_BUILDER_NSIS_DIR = (Resolve-Path .tmp\nsis-3.0.4.1).Path
```

## Expected Warnings

Electron Builder may print npm dependency metadata warnings such as:

```text
ELSPROBLEMS
extraneous: @emnapi/*
invalid: zod
invalid: strip-ansi
duplicate dependency references
```

Treat these as warnings only if the command exits successfully and these files exist:

```text
Paseo-Setup-0.1.87-x64.exe
Paseo-Setup-0.1.87-x64.zip
Paseo-Setup-0.1.87-x64.exe.blockmap
latest.yml
win-unpacked\
```

## Common Time Sinks

- Do not delete `C:\Users\Administrator\AppData\Local\electron\Cache`.
- Do not delete `C:\Users\Administrator\AppData\Local\electron-builder\Cache`.
- Keep `E:\code\paseo\.tmp\nsis-3.0.4.1` and pass `ELECTRON_BUILDER_NSIS_DIR`.
- Do not run `npm install` unless dependencies are actually missing.
- Keep the x64-only temporary config out of source commits unless explicitly requested.
