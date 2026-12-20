# Android 本地 APK 构建环境与步骤

本文记录当前这台 Windows 机器上已经验证可用的 Paseo Android APK 构建环境、关键路径和完整构建步骤。

## 机器环境

- 工作目录：`E:\code\paseo`
- Shell：PowerShell
- Node.js：`v24.13.0`
- npm：`11.6.2`
- Java/JDK：Temurin OpenJDK 17
- Gradle Wrapper：`8.14.3`
- Android SDK：`E:\code\android-sdk`
- Android API：`android-36`
- Android NDK：`27.1.12297006`
- Hermes：已启用
- React Native New Architecture：已启用

## 关键工具路径

### JDK

```powershell
C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2
```

验证结果：

```text
openjdk version "17.0.19" 2026-04-21
OpenJDK Runtime Environment Temurin-17.0.19+10
OpenJDK 64-Bit Server VM Temurin-17.0.19+10
```

### Android SDK

```powershell
E:\code\android-sdk
```

主要子目录：

```text
E:\code\android-sdk\platform-tools
E:\code\android-sdk\emulator
E:\code\android-sdk\cmdline-tools\latest\bin
E:\code\android-sdk\build-tools\36.0.0
E:\code\android-sdk\platforms\android-36
E:\code\android-sdk\ndk\27.1.12297006
```

`adb` 版本：

```text
Android Debug Bridge version 1.0.41
Version 37.0.0-14910828
Installed as E:\code\android-sdk\platform-tools\adb.exe
```

### Gradle

Gradle wrapper 文件：

```text
packages\app\android\gradlew.bat
```

当前 wrapper 配置：

```properties
distributionUrl=file\:///E\:/code/downloads/gradle-8.14.3-bin.zip
```

Gradle 版本：

```text
Gradle 8.14.3
Launcher JVM: 17.0.19
Daemon JVM: C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2
OS: Windows 11 10.0 amd64
```

### Android local.properties

文件：

```text
packages\app\android\local.properties
```

内容：

```properties
sdk.dir=E\:\\code\\android-sdk
```

## 每次构建前设置环境变量

在 PowerShell 里执行：

```powershell
$env:JAVA_HOME='C:\Users\Administrator\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2'
$env:ANDROID_HOME='E:\code\android-sdk'
$env:ANDROID_SDK_ROOT='E:\code\android-sdk'
$env:Path="E:\code\android-sdk\platform-tools;E:\code\android-sdk\emulator;E:\code\android-sdk\cmdline-tools\latest\bin;$env:JAVA_HOME\bin;$env:Path"
```

构建 production APK 时再设置：

```powershell
$env:APP_VARIANT='production'
$env:EXPO_USE_METRO_WORKSPACE_ROOT='1'
$env:NODE_ENV='production'
```

## 官方推荐的本地 Android 流程

文档入口：

```text
docs\android.md
```

从仓库根目录运行：

```powershell
npm run android:production
```

它实际展开为：

```powershell
npm --prefix ../.. run build:client
cross-env APP_VARIANT=production expo prebuild --platform android --non-interactive
cross-env APP_VARIANT=production expo run:android --variant=release
```

含义：

1. 先构建共享 client 依赖。
2. 用 Expo prebuild 生成或更新 Android 原生工程。
3. 用 Expo/Gradle 构建 release 并安装运行。

## 本机已验证的 APK 构建命令

如果目标是直接生成 APK，使用 `packages/app/eas.json` 里 `production-apk` 对应的 Gradle 命令：

```powershell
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

成功后 APK 位置：

```text
E:\code\paseo\packages\app\android\app\build\outputs\apk\release\app-release.apk
```

最近一次成功产物：

```text
app-release.apk
大小：177176660 bytes
生成时间：2026-06-01 08:41:33
```

## 安装和启动 APK

确认模拟器或真机：

```powershell
adb devices
```

安装 APK：

```powershell
adb install -r E:\code\paseo\packages\app\android\app\build\outputs\apk\release\app-release.apk
```

启动 App：

```powershell
adb shell am start -n sh.paseo/sh.paseo.MainActivity
```

查看进程：

```powershell
adb shell pidof sh.paseo
```

查看当前 Activity：

```powershell
adb shell dumpsys activity activities | Select-String -Pattern 'mResumedActivity|topResumedActivity|sh.paseo'
```

查看关键日志：

```powershell
adb logcat -d -t 700 | Select-String -Pattern 'AndroidRuntime|FATAL EXCEPTION|No routes found|ReactNativeJS|UpdatesErrorRecovery|sh.paseo'
```

清空日志后重新启动：

```powershell
adb logcat -c
adb shell am force-stop sh.paseo
adb shell am start -n sh.paseo/sh.paseo.MainActivity
```

## 参与构建的关键项目文件

### Expo 配置

```text
packages\app\app.config.js
```

决定：

- production 包名：`sh.paseo`
- development 包名：`sh.paseo.debug`
- App 名称
- 权限
- Expo 插件
- updates 配置

### npm scripts

```text
package.json
packages\app\package.json
```

关键脚本：

```text
npm run android:production
npm run android:development
npm run build:client
```

### EAS APK profile

```text
packages\app\eas.json
```

`production-apk` 使用：

```text
:app:assembleRelease -x lint -x lintVitalAnalyzeRelease -x lintVitalRelease -x generateReleaseLintModel -x generateReleaseLintVitalModel
```

### Android Gradle 工程

```text
packages\app\android
packages\app\android\settings.gradle
packages\app\android\app\build.gradle
packages\app\android\gradle.properties
```

当前重要 Gradle 设置：

```properties
newArchEnabled=true
hermesEnabled=true
reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
android.minSdkVersion=29
android.kotlinVersion=2.1.20
```

### JS bundle 入口

```text
packages\app\index.ts
```

Release 构建时，Gradle/Expo CLI 从这个入口开始，让 Metro 打出 Android JS bundle。

### Metro 配置

```text
metro.config.js
packages\app\metro.config.js
packages\app\metro.config.cjs
```

本机构建中需要根目录 `metro.config.js` 转发到 app 的 Metro 配置，保证 monorepo root 构建时能解析 `@/` alias 和 app 路由。

## 构建过程简述

1. 设置 JDK 和 Android SDK 环境变量。
2. 设置 `APP_VARIANT=production`。
3. Gradle 读取 `packages/app/android` 工程。
4. React Native Gradle Plugin 调用 Expo CLI。
5. Expo CLI 调用 Metro。
6. Metro 从 `packages/app/index.ts` 开始，把 JS/TS/TSX 打成 `index.android.bundle`。
7. Gradle 编译 Android Java/Kotlin/C++ native modules。
8. Gradle 合并 Android 资源、Manifest、assets、JS bundle。
9. Gradle 产出 release APK。
10. 用 `adb install` 安装 APK。
11. 用 `adb shell am start` 启动 App。

## 常见问题

### release 启动时报 No routes found

说明 Expo Router 路由没有正确进入 release JS bundle。需要确认：

```text
packages\app\index.ts
packages\app\src\app
metro.config.js
packages\app\metro.config.cjs
```

### @/xxx alias 解析失败

说明 Metro 没吃到 app 的 Metro 配置，或者 alias resolver 没处理目录入口。当前配置已处理：

```text
@/foo -> packages/app/src/foo
@/foo -> packages/app/src/foo.ts
@/foo -> packages/app/src/foo/index.ts
```

### Android 模拟器连不上本机 daemon

模拟器里的 `localhost` 是模拟器自己，不是 Windows 主机。

常见选择：

```text
10.0.2.2:6767
adb reverse tcp:6767 tcp:6767
Paseo relay/pairing
```

但当前本机 daemon 监听的是：

```text
127.0.0.1:6767
```

如果要让模拟器通过 `10.0.2.2` 访问，需要 daemon 监听 `0.0.0.0:6767` 或做端口转发。

### Expo Updates 报 Failed to download remote update

这不一定是启动崩溃。只要日志里仍有：

```text
ReactNativeJS: Running "main"
Displayed sh.paseo/.MainActivity
```

并且没有 `FATAL EXCEPTION`，说明 embedded bundle 仍然可以运行。

