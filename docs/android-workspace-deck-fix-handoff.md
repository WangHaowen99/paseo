# Android workspace deck fix handoff

This note records the temporary Android-build checkout changes made by Codex on
2026-06-01 so the next agent working in `E:\code\paseo` can distinguish them
from the pre-existing local Android build changes.

## Source

- Source checkout: `G:\code\paseo\paseo`
- Source branch: `fix/workspace-deck-mount-cap`
- Source commit: `77f079d8789a3efd8f4d330847f66fe2627b418d`
- Commit subject: `Limit mounted workspace deck entries`

The commit could not be applied directly with `git apply --3way` because the
target `main` checkout's workspace route file differed from the source commit's
base. The change was manually ported file-by-file.

## Target checkout state

- Target checkout: `E:\code\paseo`
- Target branch at port time: `main`
- Target HEAD at port time:
  `17aa957d3e6bef4fc7d0fb5dcdb63c7b6def5ed7`
- This checkout already had local Android/Metro build changes before the port.
  Those pre-existing changes were left untouched.

## Files changed by this handoff

The ported fix changed or added only these app source/test files:

- `packages/app/src/app/h/[serverId]/workspace/[workspaceId]/index.tsx`
- `packages/app/src/utils/workspace-deck-selections.ts`
- `packages/app/src/utils/workspace-deck-selections.test.ts`

Behavioral change:

- `WorkspaceDeck` no longer appends every visited host/workspace selection
  forever.
- It now keeps the active workspace first and caps mounted workspace screens to
  `WORKSPACE_DECK_MOUNT_CAP = 3`.
- Hidden inactive workspace screens beyond that cap are unmounted, reducing
  render/subscription work when switching hosts or projects.

## Validation already run

From `E:\code\paseo`:

```powershell
npm run test --workspace=@getpaseo/app -- workspace-deck-selections.test.ts
```

Result:

```text
Test Files  1 passed (1)
Tests       4 passed (4)
```

## Android APK status

The local Android build environment is documented in:

- `docs/android-local-build-env.md`

After the port, the release APK at this path had a newer timestamp:

```text
E:\code\paseo\packages\app\android\app\build\outputs\apk\release\app-release.apk
```

Observed metadata:

- Timestamp: `2026-06-01 08:41:33`
- Size: `177176660` bytes
- Application ID: `sh.paseo`
- Variant: `release`
- Version name: `0.1.87`

The build command in `docs/android-local-build-env.md` is the intended fast path
for regenerating the APK from this warmed checkout:

```powershell
$env:JAVA_HOME='C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2'
$env:ANDROID_HOME='E:\code\android-sdk'
$env:ANDROID_SDK_ROOT='E:\code\android-sdk'
$env:Path="E:\code\android-sdk\platform-tools;E:\code\android-sdk\emulator;E:\code\android-sdk\cmdline-tools\latest\bin;$env:JAVA_HOME\bin;$env:Path"
$env:APP_VARIANT='production'
$env:EXPO_USE_METRO_WORKSPACE_ROOT='1'
$env:NODE_ENV='production'

cd E:\code\paseo\packages\app\android
.\gradlew.bat :app:assembleRelease `
  -x lint `
  -x lintVitalAnalyzeRelease `
  -x lintVitalRelease `
  -x generateReleaseLintModel `
  -x generateReleaseLintVitalModel `
  --configure-on-demand `
  --build-cache
```

## Pre-existing local changes not made by this handoff

At the time of this note, `git status --short` also showed these local changes
that were already present before the workspace deck fix was ported:

```text
M  package-lock.json
M  packages/app/app.config.js
M  packages/app/index.ts
M  packages/app/metro.config.cjs
M  packages/cli/bin/paseo
?? docs/android-local-build-env.md
?? metro.config.js
?? packages/app/metro.config.js
```

Do not discard those files just to clean up this handoff; they appear to be part
of the local Android release-build setup that made the warmed APK build work.

