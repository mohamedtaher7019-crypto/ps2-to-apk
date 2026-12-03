# PS2 APK Builder (Android Studio Project)

Modular Kotlin + Jetpack Compose + Android NDK C/C++ architecture integrating the official open-source **Play!** emulator (`https://github.com/jpd002/Play-`, 2-Clause BSD License).

## Modules

- `:app` — Jetpack Compose Material 3 dark interface (`ProjectConfigScreen`, `BuildPipelineScreen`, `EngineArchitectureScreen`), `PlayGameActivity` ISO launcher with hardware gamepad support, and `PlayTouchControllerOverlay` multi-touch controller.
- `:emulator-api` — Pure Kotlin `Ps2EmulatorEngine` boundary contract and seekable `IsoHeaderInspector` (ISO-9660 + `SYSTEM.CNF` `BOOT2` validation).
- `:emulator-ndk-bridge` — Official Play! Java/JNI sources from `third_party/Play-/Source/ui_android/java` (`Bootable`, `NativeInterop`, `InputManager`, `InputManagerConstants`, `BootablesInterop`, `SettingsManager`, `StatsManager`, `Constants`), `GameConfig.xml` asset packaging, `NativePs2EngineAdapter`, and `externalNativeBuild.cmake` pointing directly to `third_party/Play-/CMakeLists.txt` (`libPlay.so`).
- `:apk-packager` — Decoupled multi-stage APK verification and wrapper `AndroidManifest.xml` generator (`android:allowNativeHeapPointerTagging="false"`).

## Required External Dependencies Before Native Build

1. **Play! Source & Git Submodules**:
   `third_party/Play-` and its 14 recursive submodules (`deps/AltKit`, `deps/CodeGen`, `deps/Dependencies` + nested deps, `deps/Framework`, `deps/Nuanceur` + `vkrunner`, `deps/libchdr`). If absent, run `./scripts/setup_play_submodule.sh`.
2. **Android SDK & NDK Toolchain**:
   - JDK `17`
   - Gradle `8.11.1`
   - Android SDK `compileSdk 35`, `build-tools 34.0.0`
   - Android NDK `25.2.9519653` (overrideable via `-PplayNdkVersion=29.0.14206865`)
   - CMake `3.31.1`
3. **Separate ABI Builds**:
   - **ARM64 (`arm64-v8a`)**: `gradle :app:assembleArm64Release` (APK: `app/build/outputs/apk/arm64/release/`)
   - **ARM32 (`armeabi-v7a`)**: `gradle :app:assembleArm32Release` (APK: `app/build/outputs/apk/arm32/release/`)

## License & Copyright Compliance

- Play! uses a built-in High-Level Emulation (HLE) BIOS — do **not** include copyrighted Sony PS2 BIOS files or commercial game ISOs.
- See `THIRD_PARTY_NOTICES.md` for Play!'s 2-Clause BSD License and submodule credits.
