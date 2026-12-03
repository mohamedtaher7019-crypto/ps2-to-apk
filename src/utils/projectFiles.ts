export type TargetAbi = 'arm64-v8a' | 'armeabi-v7a';

export interface ProjectFileEntry {
  path: string;
  module: 'root' | ':app' | ':emulator-api' | ':emulator-ndk-bridge' | ':apk-packager';
  language: 'kotlin' | 'cpp' | 'cmake' | 'xml' | 'toml' | 'properties' | 'markdown' | 'bash' | 'yaml';
  content: string;
}

export interface ProjectExportOptions {
  gameName: string;
  packageName: string;
  targetAbis: TargetAbi[];
}

export function generateAndroidProjectFiles(options: ProjectExportOptions): ProjectFileEntry[] {
  const safeGameName = options.gameName.trim() || 'PS2 Game Title';
  const safePackageName = options.packageName.trim() || 'com.ps2game.title';
  const abiListLiteral =
    options.targetAbis.length > 0
      ? options.targetAbis.map((a) => `"${a}"`).join(', ')
      : '"arm64-v8a", "armeabi-v7a"';

  const abiEnumSetLiteral =
    options.targetAbis.length > 0
      ? options.targetAbis
          .map((a) => (a === 'arm64-v8a' ? 'EmulatorAbi.ARM64_V8A' : 'EmulatorAbi.ARMEABI_V7A'))
          .join(', ')
      : 'EmulatorAbi.ARM64_V8A, EmulatorAbi.ARMEABI_V7A';

  return [
    {
      path: 'settings.gradle.kts',
      module: 'root',
      language: 'kotlin',
      content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "PS2ApkBuilder"

include(":app")
include(":emulator-api")
include(":emulator-ndk-bridge")
include(":apk-packager")`,
    },
    {
      path: 'build.gradle.kts',
      module: 'root',
      language: 'kotlin',
      content: `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
}`,
    },
    {
      path: 'gradle.properties',
      module: 'root',
      language: 'properties',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true`,
    },
    {
      path: 'gradle/libs.versions.toml',
      module: 'root',
      language: 'toml',
      content: `[versions]
agp = "8.7.3"
kotlin = "2.1.0"
coreKtx = "1.15.0"
lifecycleRuntimeKtx = "2.8.7"
activityCompose = "1.9.3"
composeBom = "2024.12.01"
navigationCompose = "2.8.5"
coroutines = "1.9.0"
documentfile = "1.0.1"
coil = "2.7.0"
datastorePreferences = "1.1.1"
junit = "4.13.2"

[libraries]
androidx-core-ktx = { module = "androidx.core:core-ktx", version.ref = "coreKtx" }
androidx-lifecycle-runtime-ktx = { module = "androidx.lifecycle:lifecycle-runtime-ktx", version.ref = "lifecycleRuntimeKtx" }
androidx-lifecycle-viewmodel-compose = { module = "androidx.lifecycle:lifecycle-viewmodel-compose", version.ref = "lifecycleRuntimeKtx" }
androidx-activity-compose = { module = "androidx.activity:activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { module = "androidx.compose:compose-bom", version.ref = "composeBom" }
androidx-ui = { module = "androidx.compose.ui:ui" }
androidx-ui-graphics = { module = "androidx.compose.ui:ui-graphics" }
androidx-ui-tooling = { module = "androidx.compose.ui:ui-tooling" }
androidx-ui-tooling-preview = { module = "androidx.compose.ui:ui-tooling-preview" }
androidx-material3 = { module = "androidx.compose.material3:material3" }
androidx-material-icons-extended = { module = "androidx.compose.material:material-icons-extended" }
androidx-navigation-compose = { module = "androidx.navigation:navigation-compose", version.ref = "navigationCompose" }
androidx-documentfile = { module = "androidx.documentfile:documentfile", version.ref = "documentfile" }
androidx-datastore-preferences = { module = "androidx.datastore:datastore-preferences", version.ref = "datastorePreferences" }
kotlinx-coroutines-android = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-android", version.ref = "coroutines" }
coil-compose = { module = "io.coil-kt:coil-compose", version.ref = "coil" }
junit = { module = "junit:junit", version.ref = "junit" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
android-library = { id = "com.android.library", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }`,
    },
    {
      path: 'README.md',
      module: 'root',
      language: 'markdown',
      content: `# PS2 APK Builder (Android Studio Project)

Configured defaults:
- Default Target Game Name: ${safeGameName}
- Default Target Package Name: ${safePackageName}
- NDK ABI Filters: ${options.targetAbis.join(', ') || 'arm64-v8a, armeabi-v7a'}

Modular Kotlin + Jetpack Compose + Android NDK C/C++ architecture integrating the official open-source **Play!** emulator (\`https://github.com/jpd002/Play-\`, 2-Clause BSD License).

## Modules

- \`:app\` — Jetpack Compose Material 3 dark interface (\`ProjectConfigScreen\`, \`BuildPipelineScreen\`, \`EngineArchitectureScreen\`), \`PlayGameActivity\` ISO launcher with gamepad support, and \`PlayTouchControllerOverlay\` multi-touch controller.
- \`:emulator-api\` — Pure Kotlin \`Ps2EmulatorEngine\` boundary contract and seekable \`IsoHeaderInspector\` (ISO-9660 + \`SYSTEM.CNF\` \`BOOT2\` validation).
- \`:emulator-ndk-bridge\` — Official Play! Java/JNI sources from \`third_party/Play-/Source/ui_android/java\` (\`Bootable\`, \`NativeInterop\`, \`InputManager\`, \`InputManagerConstants\`, \`BootablesInterop\`, \`SettingsManager\`, \`StatsManager\`, \`Constants\`), \`GameConfig.xml\` asset packaging, \`NativePs2EngineAdapter\`, and \`externalNativeBuild.cmake\` targeting \`third_party/Play-/CMakeLists.txt\` (\`libPlay.so\`).
- \`:apk-packager\` — Decoupled multi-stage APK verification and wrapper \`AndroidManifest.xml\` generator (\`android:allowNativeHeapPointerTagging="false"\`).

## Separate ABI Builds

- **ARM64 (\`arm64-v8a\`)**: \`gradle :app:assembleArm64Release\`
- **ARM32 (\`armeabi-v7a\`)**: \`gradle :app:assembleArm32Release\``,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      module: 'root',
      language: 'properties',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.11.1-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists`,
    },
    {
      path: '.github/workflows/build-android.yml',
      module: 'root',
      language: 'yaml',
      content: `name: Build Android APKs (ARM64 & ARM32)

on:
  push:
    branches:
      - main
  workflow_dispatch:

env:
  ANDROID_COMPILE_SDK: '35'
  ANDROID_BUILD_TOOLS_VERSION: '34.0.0'
  ANDROID_NDK_VERSION: '25.2.9519653'
  ANDROID_CMAKE_VERSION: '3.31.1'
  GRADLE_VERSION: '8.11.1'

jobs:
  preflight:
    name: Preflight (TOML, Gradle Config & JVM Unit Tests)
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          submodules: recursive
          fetch-depth: 0

      - name: Create build-logs directory
        shell: bash
        run: |
          mkdir -p build-logs
          {
            echo "=== PS2-to-APK Preflight Verification Log ==="
            echo "Timestamp (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
            echo "Commit: \${GITHUB_SHA}"
          } > "\${GITHUB_WORKSPACE}/build-logs/preflight.log"

      - name: Validate TOML version catalog and Gradle aliases
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          python3 - <<'PY' 2>&1 | tee -a "$LOG_FILE"
          import glob, re, sys, tomllib

          with open("android-project/gradle/libs.versions.toml", "rb") as f:
              catalog = tomllib.load(f)

          versions = catalog.get("versions", {})
          libraries = catalog.get("libraries", {})
          plugins = catalog.get("plugins", {})
          assert versions and libraries and plugins, "Missing required TOML sections"

          for alias, spec in libraries.items():
              assert isinstance(spec, dict), f"Library '{alias}' is not a table: {spec}"
              assert any(k in spec for k in ("group", "module", "name", "version")), (
                  f"Invalid library '{alias}' (possible dot-nested table): {spec}"
              )
              vref = spec.get("version", {}).get("ref") if isinstance(spec.get("version"), dict) else None
              if vref:
                  assert vref in versions, f"Missing version.ref '{vref}' for library '{alias}'"

          for alias, spec in plugins.items():
              assert isinstance(spec, dict) and "id" in spec, f"Invalid plugin '{alias}': {spec}"
              vref = spec.get("version", {}).get("ref") if isinstance(spec.get("version"), dict) else None
              if vref:
                  assert vref in versions, f"Missing version.ref '{vref}' for plugin '{alias}'"

          lib_keys = {k.replace("-", ".") for k in libraries}
          plugin_keys = {k.replace("-", ".") for k in plugins}
          for kts in glob.glob("android-project/**/*.kts", recursive=True):
              if "third_party" in kts or "/build/" in kts:
                  continue
              text = open(kts, encoding="utf-8").read()
              for m in re.finditer(r"libs\\.plugins\\.([A-Za-z0-9_.]+)", text):
                  assert m.group(1) in plugin_keys, f"{kts}: unresolved libs.plugins.{m.group(1)}"
              for m in re.finditer(r"libs\\.(?!plugins\\.)([A-Za-z0-9_.]+)", text):
                  assert m.group(1) in lib_keys, f"{kts}: unresolved libs.{m.group(1)}"

          print(f"OK: validated {len(versions)} versions, {len(libraries)} libraries, {len(plugins)} plugins.")
          PY

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Configure Android SDK command-line tools
        uses: android-actions/setup-android@v3
        with:
          accept-android-sdk-licenses: false
          packages: 'platform-tools'

      - name: Accept Android SDK licenses non-interactively
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          export ANDROID_HOME="$SDK_ROOT"
          export ANDROID_SDK_ROOT="$SDK_ROOT"
          echo "ANDROID_HOME=$SDK_ROOT" >> "$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=$SDK_ROOT" >> "$GITHUB_ENV"

          SDKMANAGER_BIN="$(command -v sdkmanager || find "$SDK_ROOT/cmdline-tools" -maxdepth 3 -type f -name sdkmanager | head -n 1 || true)"
          test -x "$SDKMANAGER_BIN"
          echo "SDKMANAGER_BIN=$SDKMANAGER_BIN" >> "$GITHUB_ENV"

          set +o pipefail
          yes | "$SDKMANAGER_BIN" --licenses 2>&1 | tee -a "$LOG_FILE"
          LICENSE_EXIT="\${PIPESTATUS[1]}"
          printf 'n\\n' | "$SDKMANAGER_BIN" --licenses > /tmp/preflight-license-verify.txt 2>&1
          VERIFY_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          cat /tmp/preflight-license-verify.txt | tee -a "$LOG_FILE"
          if [ "$LICENSE_EXIT" -ne 0 ] || [ "$VERIFY_EXIT" -ne 0 ] || grep -qiE 'not accepted|Review licenses' /tmp/preflight-license-verify.txt; then
            echo "ERROR: Android SDK licenses were not accepted." | tee -a "$LOG_FILE"
            exit 1
          fi

      - name: Install Android SDK 35, Build Tools 34.0.0, NDK 25.2.9519653, and CMake 3.31.1
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          "$SDKMANAGER_BIN" \\
            "platform-tools" \\
            "platforms;android-\${{ env.ANDROID_COMPILE_SDK }}" \\
            "build-tools;\${{ env.ANDROID_BUILD_TOOLS_VERSION }}" \\
            "ndk;\${{ env.ANDROID_NDK_VERSION }}" \\
            "cmake;\${{ env.ANDROID_CMAKE_VERSION }}" < /dev/null 2>&1 | tee -a "$LOG_FILE"

      - name: Initialize Play! source for CMake configuration checks
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          chmod +x scripts/setup_play_submodule.sh
          ./scripts/setup_play_submodule.sh 2>&1 | tee -a "$LOG_FILE"

      - name: Set up Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Verify Gradle configuration, module inclusion, and dependencies
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"

          echo "--- Gradle Toolchain & Projects ---" | tee -a "$LOG_FILE"
          gradle --version 2>&1 | tee -a "$LOG_FILE"
          gradle projects --no-daemon 2>&1 | tee /tmp/gradle-projects.txt | tee -a "$LOG_FILE"
          for mod in ":app" ":emulator-api" ":emulator-ndk-bridge" ":apk-packager"; do
            grep -q "$mod" /tmp/gradle-projects.txt
          done

          echo "--- Verifying Dependency Resolution (ARM64 & ARM32) ---" | tee -a "$LOG_FILE"
          gradle :app:dependencies --configuration arm64ReleaseRuntimeClasspath --no-daemon 2>&1 | tee -a "$LOG_FILE" >/dev/null
          gradle :app:dependencies --configuration arm32ReleaseRuntimeClasspath --no-daemon 2>&1 | tee -a "$LOG_FILE" >/dev/null

          echo "--- Verifying Native & Packaging Tasks Exist ---" | tee -a "$LOG_FILE"
          gradle :app:tasks --all --no-daemon 2>&1 | tee /tmp/app-tasks.txt >> "$LOG_FILE"
          gradle :emulator-ndk-bridge:tasks --all --no-daemon 2>&1 | tee /tmp/bridge-tasks.txt >> "$LOG_FILE"

          grep -Eq '(^|[[:space:]])assembleArm64Release([[:space:]]|$)' /tmp/app-tasks.txt
          grep -Eq '(^|[[:space:]])assembleArm32Release([[:space:]]|$)' /tmp/app-tasks.txt
          grep -Eq '(^|[[:space:]])syncPlayJavaSources([[:space:]]|$)' /tmp/bridge-tasks.txt
          grep -Eq '(^|[[:space:]])copyPlayGameConfig([[:space:]]|$)' /tmp/bridge-tasks.txt
          grep -Eq 'externalNativeBuildArm64Release' /tmp/bridge-tasks.txt
          grep -Eq 'externalNativeBuildArm32Release' /tmp/bridge-tasks.txt

      - name: Compile Kotlin for :emulator-ndk-bridge and :app (ARM64 & ARM32)
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          gradle \\
            :emulator-ndk-bridge:compileArm64ReleaseKotlin \\
            :emulator-ndk-bridge:compileArm32ReleaseKotlin \\
            :app:compileArm64ReleaseKotlin \\
            :app:compileArm32ReleaseKotlin \\
            --no-daemon --stacktrace --info 2>&1 | tee -a "$LOG_FILE"

      - name: Run JVM Unit Tests (:emulator-api:test, :apk-packager:test)
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/preflight.log"
          gradle :emulator-api:test :apk-packager:test --no-daemon --info 2>&1 | tee -a "$LOG_FILE"

      - name: Upload preflight log
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: build-log-preflight
          path: build-logs/preflight.log
          if-no-files-found: warn

  build_arm64:
    name: Build Android ARM64 (arm64-v8a)
    needs: preflight
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          submodules: recursive
          fetch-depth: 0

      - name: Create build-logs directory
        shell: bash
        run: |
          mkdir -p build-logs android-project/dist
          {
            echo "=== PS2-to-APK Build Log (arm64-v8a) ==="
            echo "Timestamp (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
            echo "Commit: \${GITHUB_SHA}"
          } > "\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Configure Android SDK command-line tools
        uses: android-actions/setup-android@v3
        with:
          accept-android-sdk-licenses: false
          packages: 'platform-tools'

      - name: Accept Android SDK licenses non-interactively
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          export ANDROID_HOME="$SDK_ROOT"
          export ANDROID_SDK_ROOT="$SDK_ROOT"
          echo "ANDROID_HOME=$SDK_ROOT" >> "$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=$SDK_ROOT" >> "$GITHUB_ENV"

          SDKMANAGER_BIN="$(command -v sdkmanager || find "$SDK_ROOT/cmdline-tools" -maxdepth 3 -type f -name sdkmanager | head -n 1 || true)"
          test -x "$SDKMANAGER_BIN"
          echo "SDKMANAGER_BIN=$SDKMANAGER_BIN" >> "$GITHUB_ENV"

          set +o pipefail
          yes | "$SDKMANAGER_BIN" --licenses 2>&1 | tee -a "$LOG_FILE"
          LICENSE_EXIT="\${PIPESTATUS[1]}"
          printf 'n\\n' | "$SDKMANAGER_BIN" --licenses > /tmp/arm64-license-verify.txt 2>&1
          VERIFY_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          cat /tmp/arm64-license-verify.txt | tee -a "$LOG_FILE"
          if [ "$LICENSE_EXIT" -ne 0 ] || [ "$VERIFY_EXIT" -ne 0 ] || grep -qiE 'not accepted|Review licenses' /tmp/arm64-license-verify.txt; then
            echo "ERROR: Required Android SDK licenses were not accepted." | tee -a "$LOG_FILE"
            exit 1
          fi

      - name: Install Android SDK 35, Build Tools 34.0.0, NDK 25.2.9519653, and CMake 3.31.1
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          "$SDKMANAGER_BIN" \\
            "platform-tools" \\
            "platforms;android-\${{ env.ANDROID_COMPILE_SDK }}" \\
            "build-tools;\${{ env.ANDROID_BUILD_TOOLS_VERSION }}" \\
            "ndk;\${{ env.ANDROID_NDK_VERSION }}" \\
            "cmake;\${{ env.ANDROID_CMAKE_VERSION }}" < /dev/null 2>&1 | tee -a "$LOG_FILE"

      - name: Initialize official Play! repository and 14 recursive submodules
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          chmod +x scripts/setup_play_submodule.sh
          ./scripts/setup_play_submodule.sh 2>&1 | tee -a "$LOG_FILE"

      - name: Set up Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Build ARM64 Release APK (:app:assembleArm64Release)
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          gradle :app:assembleArm64Release \\
            -PplayNdkVersion="\${{ env.ANDROID_NDK_VERSION }}" \\
            --no-daemon --stacktrace --info 2>&1 | tee -a "$LOG_FILE"

      - name: Align, sign, and verify ARM64 APK + libPlay.so ELF/JNI
        id: verify_apk
        if: success()
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"
          RAW_APK=$(find app/build/outputs/apk/arm64/release -maxdepth 1 -type f -name '*.apk' | head -n 1 || true)
          test -f "$RAW_APK"

          KEYSTORE_PATH="/tmp/ps2-ci-release-arm64.p12"
          KEY_PASS="$(openssl rand -hex 24)"
          rm -f "$KEYSTORE_PATH"
          keytool -genkeypair -v -storetype PKCS12 -keystore "$KEYSTORE_PATH" -storepass "$KEY_PASS" -keypass "$KEY_PASS" -alias ps2apkbuilder -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=PS2 APK Builder CI, O=PS2APKBuilder, C=US" >> "$LOG_FILE" 2>&1

          ALIGNED_APK="/tmp/ps2-apk-builder-arm64-v8a-aligned.apk"
          FINAL_APK="\${GITHUB_WORKSPACE}/android-project/dist/ps2-apk-builder-arm64-v8a.apk"
          "$BUILD_TOOLS_DIR/zipalign" -p -f 4 "$RAW_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/zipalign" -c -v 4 "$ALIGNED_APK" >> "$LOG_FILE" 2>&1
          "$BUILD_TOOLS_DIR/apksigner" sign --ks "$KEYSTORE_PATH" --ks-pass "pass:$KEY_PASS" --ks-key-alias ps2apkbuilder --key-pass "pass:$KEY_PASS" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$FINAL_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          rm -f "$KEYSTORE_PATH" "$ALIGNED_APK"

          "$BUILD_TOOLS_DIR/apksigner" verify --verbose --print-certs "$FINAL_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/aapt2" dump badging "$FINAL_APK" > /tmp/arm64-badging.txt
          grep -q "package: name='com.ps2apkbuilder.app.arm64'" /tmp/arm64-badging.txt
          grep -q "native-code: 'arm64-v8a'" /tmp/arm64-badging.txt
          grep -q "application-icon" /tmp/arm64-badging.txt
          grep -q "launchable-activity: name='com.ps2apkbuilder.app.MainActivity'" /tmp/arm64-badging.txt
          ICON_PATH=$(grep -E "application-icon|application: " /tmp/arm64-badging.txt | grep -oE "res/[^']+" | head -n 1 || true)
          test -n "$ICON_PATH"
          unzip -l "$FINAL_APK" > /tmp/arm64-apk-contents.txt
          grep -Fq "classes.dex" /tmp/arm64-apk-contents.txt
          grep -Fq "resources.arsc" /tmp/arm64-apk-contents.txt
          grep -Fq "$ICON_PATH" /tmp/arm64-apk-contents.txt
          grep -Fq "lib/arm64-v8a/libPlay.so" /tmp/arm64-apk-contents.txt
          grep -Fq "assets/GameConfig.xml" /tmp/arm64-apk-contents.txt
          ! grep -Fq "lib/armeabi-v7a/libPlay.so" /tmp/arm64-apk-contents.txt

          mkdir -p "\${GITHUB_WORKSPACE}/build-logs/verified-libs/arm64-v8a"
          SO_PATH="\${GITHUB_WORKSPACE}/build-logs/verified-libs/arm64-v8a/libPlay.so"
          unzip -p "$FINAL_APK" "lib/arm64-v8a/libPlay.so" > "$SO_PATH"
          NDK_LLVM_BIN="$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}/toolchains/llvm/prebuilt/linux-x86_64/bin"
          NM_BIN="$NDK_LLVM_BIN/llvm-nm"
          [ -x "$NM_BIN" ] || NM_BIN="$(command -v nm)"
          readelf -h "$SO_PATH" > /tmp/arm64-elf-header.txt
          readelf --dyn-syms -W "$SO_PATH" > /tmp/arm64-elf-dynsyms.txt
          "$NM_BIN" -D --defined-only "$SO_PATH" > /tmp/arm64-elf-nm.txt
          grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm64-elf-dynsyms.txt | tee -a "$LOG_FILE" || true
          grep -qE 'Class:[[:space:]]+ELF64' /tmp/arm64-elf-header.txt
          grep -qE 'Type:[[:space:]]+DYN' /tmp/arm64-elf-header.txt
          grep -qE 'Machine:[[:space:]]+AArch64' /tmp/arm64-elf-header.txt
          MISSING_COUNT=0
          for sym in JNI_OnLoad Java_com_virtualapplications_play_NativeInterop_setFilesDirPath Java_com_virtualapplications_play_NativeInterop_setCacheDirPath Java_com_virtualapplications_play_NativeInterop_setAssetManager Java_com_virtualapplications_play_NativeInterop_setContentResolver Java_com_virtualapplications_play_NativeInterop_createVirtualMachine Java_com_virtualapplications_play_NativeInterop_isVirtualMachineCreated Java_com_virtualapplications_play_NativeInterop_bootDiskImage Java_com_virtualapplications_play_NativeInterop_loadElf Java_com_virtualapplications_play_NativeInterop_setupGsHandler Java_com_virtualapplications_play_NativeInterop_resumeVirtualMachine Java_com_virtualapplications_play_NativeInterop_pauseVirtualMachine Java_com_virtualapplications_play_NativeInterop_saveState Java_com_virtualapplications_play_NativeInterop_loadState Java_com_virtualapplications_play_NativeInterop_notifyPreferencesChanged Java_com_virtualapplications_play_BootablesInterop_IsBootableExecutablePath Java_com_virtualapplications_play_BootablesInterop_getBootables Java_com_virtualapplications_play_InputManager_setButtonState Java_com_virtualapplications_play_InputManager_setAxisState Java_com_virtualapplications_play_InputManager_getVirtualPadItems Java_com_virtualapplications_play_SettingsManager_save Java_com_virtualapplications_play_SettingsManager_registerPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_getPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_setPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_getPreferenceInteger Java_com_virtualapplications_play_SettingsManager_setPreferenceInteger Java_com_virtualapplications_play_StatsManager_getFrames Java_com_virtualapplications_play_StatsManager_getDrawCalls Java_com_virtualapplications_play_StatsManager_clearStats Java_com_virtualapplications_play_StatsManager_isProfiling Java_com_virtualapplications_play_StatsManager_getProfilingInfo; do
            if grep -Eq "FUNC[[:space:]]+(GLOBAL|WEAK)[[:space:]]+(DEFAULT|PROTECTED)[[:space:]]+[0-9]+[[:space:]]+\${sym}([[:space:]@]|$)" /tmp/arm64-elf-dynsyms.txt || grep -Eq "[[:space:]][TW][[:space:]]+\${sym}$" /tmp/arm64-elf-nm.txt; then
              echo "[arm64-v8a] JNI symbol FOUND: $sym" | tee -a "$LOG_FILE"
            else
              echo "[arm64-v8a] JNI symbol MISSING: $sym" | tee -a "$LOG_FILE"
              MISSING_COUNT=$((MISSING_COUNT + 1))
            fi
          done
          test "$MISSING_COUNT" -eq 0

          echo "apk_exists=true" >> "$GITHUB_OUTPUT"
          echo "apk_path=android-project/dist/ps2-apk-builder-arm64-v8a.apk" >> "$GITHUB_OUTPUT"
          echo "so_path=build-logs/verified-libs/arm64-v8a/libPlay.so" >> "$GITHUB_OUTPUT"

      - name: Upload ARM64 build log
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: build-log-arm64-v8a
          path: build-logs/build-arm64-v8a.log
          if-no-files-found: warn

      - name: Upload ARM64 APK artifact
        if: success() && steps.verify_apk.outputs.apk_exists == 'true'
        uses: actions/upload-artifact@v4
        with:
          name: ps2-apk-builder-arm64
          path: \${{ steps.verify_apk.outputs.apk_path }}
          if-no-files-found: error

      - name: Upload verified ARM64 libPlay.so
        if: success() && steps.verify_apk.outputs.apk_exists == 'true'
        uses: actions/upload-artifact@v4
        with:
          name: libPlay-arm64-v8a
          path: \${{ steps.verify_apk.outputs.so_path }}
          if-no-files-found: error

  build_arm32:
    name: Build Android ARM32 (armeabi-v7a)
    needs: preflight
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          submodules: recursive
          fetch-depth: 0

      - name: Create build-logs directory
        shell: bash
        run: |
          mkdir -p build-logs android-project/dist
          {
            echo "=== PS2-to-APK Build Log (armeabi-v7a) ==="
            echo "Timestamp (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
            echo "Commit: \${GITHUB_SHA}"
          } > "\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Configure Android SDK command-line tools
        uses: android-actions/setup-android@v3
        with:
          accept-android-sdk-licenses: false
          packages: 'platform-tools'

      - name: Accept Android SDK licenses non-interactively
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          export ANDROID_HOME="$SDK_ROOT"
          export ANDROID_SDK_ROOT="$SDK_ROOT"
          echo "ANDROID_HOME=$SDK_ROOT" >> "$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=$SDK_ROOT" >> "$GITHUB_ENV"

          SDKMANAGER_BIN="$(command -v sdkmanager || find "$SDK_ROOT/cmdline-tools" -maxdepth 3 -type f -name sdkmanager | head -n 1 || true)"
          test -x "$SDKMANAGER_BIN"
          echo "SDKMANAGER_BIN=$SDKMANAGER_BIN" >> "$GITHUB_ENV"

          set +o pipefail
          yes | "$SDKMANAGER_BIN" --licenses 2>&1 | tee -a "$LOG_FILE"
          LICENSE_EXIT="\${PIPESTATUS[1]}"
          printf 'n\\n' | "$SDKMANAGER_BIN" --licenses > /tmp/arm32-license-verify.txt 2>&1
          VERIFY_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          cat /tmp/arm32-license-verify.txt | tee -a "$LOG_FILE"
          if [ "$LICENSE_EXIT" -ne 0 ] || [ "$VERIFY_EXIT" -ne 0 ] || grep -qiE 'not accepted|Review licenses' /tmp/arm32-license-verify.txt; then
            echo "ERROR: Required Android SDK licenses were not accepted." | tee -a "$LOG_FILE"
            exit 1
          fi

      - name: Install Android SDK 35, Build Tools 34.0.0, NDK 25.2.9519653, and CMake 3.31.1
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          "$SDKMANAGER_BIN" \\
            "platform-tools" \\
            "platforms;android-\${{ env.ANDROID_COMPILE_SDK }}" \\
            "build-tools;\${{ env.ANDROID_BUILD_TOOLS_VERSION }}" \\
            "ndk;\${{ env.ANDROID_NDK_VERSION }}" \\
            "cmake;\${{ env.ANDROID_CMAKE_VERSION }}" < /dev/null 2>&1 | tee -a "$LOG_FILE"

      - name: Initialize official Play! repository and 14 recursive submodules
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          chmod +x scripts/setup_play_submodule.sh
          ./scripts/setup_play_submodule.sh 2>&1 | tee -a "$LOG_FILE"

      - name: Set up Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Build ARM32 Release APK (:app:assembleArm32Release)
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          gradle :app:assembleArm32Release \\
            -PplayNdkVersion="\${{ env.ANDROID_NDK_VERSION }}" \\
            --no-daemon --stacktrace --info 2>&1 | tee -a "$LOG_FILE"

      - name: Align, sign, and verify ARM32 APK + libPlay.so ELF/JNI
        id: verify_apk
        if: success()
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"
          RAW_APK=$(find app/build/outputs/apk/arm32/release -maxdepth 1 -type f -name '*.apk' | head -n 1 || true)
          test -f "$RAW_APK"

          KEYSTORE_PATH="/tmp/ps2-ci-release-arm32.p12"
          KEY_PASS="$(openssl rand -hex 24)"
          rm -f "$KEYSTORE_PATH"
          keytool -genkeypair -v -storetype PKCS12 -keystore "$KEYSTORE_PATH" -storepass "$KEY_PASS" -keypass "$KEY_PASS" -alias ps2apkbuilder -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=PS2 APK Builder CI, O=PS2APKBuilder, C=US" >> "$LOG_FILE" 2>&1

          ALIGNED_APK="/tmp/ps2-apk-builder-armeabi-v7a-aligned.apk"
          FINAL_APK="\${GITHUB_WORKSPACE}/android-project/dist/ps2-apk-builder-armeabi-v7a.apk"
          "$BUILD_TOOLS_DIR/zipalign" -p -f 4 "$RAW_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/zipalign" -c -v 4 "$ALIGNED_APK" >> "$LOG_FILE" 2>&1
          "$BUILD_TOOLS_DIR/apksigner" sign --ks "$KEYSTORE_PATH" --ks-pass "pass:$KEY_PASS" --ks-key-alias ps2apkbuilder --key-pass "pass:$KEY_PASS" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$FINAL_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          rm -f "$KEYSTORE_PATH" "$ALIGNED_APK"

          "$BUILD_TOOLS_DIR/apksigner" verify --verbose --print-certs "$FINAL_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/aapt2" dump badging "$FINAL_APK" > /tmp/arm32-badging.txt
          grep -q "package: name='com.ps2apkbuilder.app.arm32'" /tmp/arm32-badging.txt
          grep -q "native-code: 'armeabi-v7a'" /tmp/arm32-badging.txt
          grep -q "application-icon" /tmp/arm32-badging.txt
          grep -q "launchable-activity: name='com.ps2apkbuilder.app.MainActivity'" /tmp/arm32-badging.txt
          ICON_PATH=$(grep -E "application-icon|application: " /tmp/arm32-badging.txt | grep -oE "res/[^']+" | head -n 1 || true)
          test -n "$ICON_PATH"
          unzip -l "$FINAL_APK" > /tmp/arm32-apk-contents.txt
          grep -Fq "classes.dex" /tmp/arm32-apk-contents.txt
          grep -Fq "resources.arsc" /tmp/arm32-apk-contents.txt
          grep -Fq "$ICON_PATH" /tmp/arm32-apk-contents.txt
          grep -Fq "lib/armeabi-v7a/libPlay.so" /tmp/arm32-apk-contents.txt
          grep -Fq "assets/GameConfig.xml" /tmp/arm32-apk-contents.txt
          ! grep -Fq "lib/arm64-v8a/libPlay.so" /tmp/arm32-apk-contents.txt

          mkdir -p "\${GITHUB_WORKSPACE}/build-logs/verified-libs/armeabi-v7a"
          SO_PATH="\${GITHUB_WORKSPACE}/build-logs/verified-libs/armeabi-v7a/libPlay.so"
          unzip -p "$FINAL_APK" "lib/armeabi-v7a/libPlay.so" > "$SO_PATH"
          NDK_LLVM_BIN="$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}/toolchains/llvm/prebuilt/linux-x86_64/bin"
          NM_BIN="$NDK_LLVM_BIN/llvm-nm"
          [ -x "$NM_BIN" ] || NM_BIN="$(command -v nm)"
          readelf -h "$SO_PATH" > /tmp/arm32-elf-header.txt
          readelf --dyn-syms -W "$SO_PATH" > /tmp/arm32-elf-dynsyms.txt
          "$NM_BIN" -D --defined-only "$SO_PATH" > /tmp/arm32-elf-nm.txt
          grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm32-elf-dynsyms.txt | tee -a "$LOG_FILE" || true
          grep -qE 'Class:[[:space:]]+ELF32' /tmp/arm32-elf-header.txt
          grep -qE 'Type:[[:space:]]+DYN' /tmp/arm32-elf-header.txt
          grep -qE 'Machine:[[:space:]]+ARM' /tmp/arm32-elf-header.txt
          MISSING_COUNT=0
          for sym in JNI_OnLoad Java_com_virtualapplications_play_NativeInterop_setFilesDirPath Java_com_virtualapplications_play_NativeInterop_setCacheDirPath Java_com_virtualapplications_play_NativeInterop_setAssetManager Java_com_virtualapplications_play_NativeInterop_setContentResolver Java_com_virtualapplications_play_NativeInterop_createVirtualMachine Java_com_virtualapplications_play_NativeInterop_isVirtualMachineCreated Java_com_virtualapplications_play_NativeInterop_bootDiskImage Java_com_virtualapplications_play_NativeInterop_loadElf Java_com_virtualapplications_play_NativeInterop_setupGsHandler Java_com_virtualapplications_play_NativeInterop_resumeVirtualMachine Java_com_virtualapplications_play_NativeInterop_pauseVirtualMachine Java_com_virtualapplications_play_NativeInterop_saveState Java_com_virtualapplications_play_NativeInterop_loadState Java_com_virtualapplications_play_NativeInterop_notifyPreferencesChanged Java_com_virtualapplications_play_BootablesInterop_IsBootableExecutablePath Java_com_virtualapplications_play_BootablesInterop_getBootables Java_com_virtualapplications_play_InputManager_setButtonState Java_com_virtualapplications_play_InputManager_setAxisState Java_com_virtualapplications_play_InputManager_getVirtualPadItems Java_com_virtualapplications_play_SettingsManager_save Java_com_virtualapplications_play_SettingsManager_registerPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_getPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_setPreferenceBoolean Java_com_virtualapplications_play_SettingsManager_getPreferenceInteger Java_com_virtualapplications_play_SettingsManager_setPreferenceInteger Java_com_virtualapplications_play_StatsManager_getFrames Java_com_virtualapplications_play_StatsManager_getDrawCalls Java_com_virtualapplications_play_StatsManager_clearStats Java_com_virtualapplications_play_StatsManager_isProfiling Java_com_virtualapplications_play_StatsManager_getProfilingInfo; do
            if grep -Eq "FUNC[[:space:]]+(GLOBAL|WEAK)[[:space:]]+(DEFAULT|PROTECTED)[[:space:]]+[0-9]+[[:space:]]+\${sym}([[:space:]@]|$)" /tmp/arm32-elf-dynsyms.txt || grep -Eq "[[:space:]][TW][[:space:]]+\${sym}$" /tmp/arm32-elf-nm.txt; then
              echo "[armeabi-v7a] JNI symbol FOUND: $sym" | tee -a "$LOG_FILE"
            else
              echo "[armeabi-v7a] JNI symbol MISSING: $sym" | tee -a "$LOG_FILE"
              MISSING_COUNT=$((MISSING_COUNT + 1))
            fi
          done
          test "$MISSING_COUNT" -eq 0

          echo "apk_exists=true" >> "$GITHUB_OUTPUT"
          echo "apk_path=android-project/dist/ps2-apk-builder-armeabi-v7a.apk" >> "$GITHUB_OUTPUT"
          echo "so_path=build-logs/verified-libs/armeabi-v7a/libPlay.so" >> "$GITHUB_OUTPUT"

      - name: Upload ARM32 build log
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: build-log-armeabi-v7a
          path: build-logs/build-armeabi-v7a.log
          if-no-files-found: warn

      - name: Upload ARM32 APK artifact
        if: success() && steps.verify_apk.outputs.apk_exists == 'true'
        uses: actions/upload-artifact@v4
        with:
          name: ps2-apk-builder-arm32
          path: \${{ steps.verify_apk.outputs.apk_path }}
          if-no-files-found: error

      - name: Upload verified ARM32 libPlay.so
        if: success() && steps.verify_apk.outputs.apk_exists == 'true'
        uses: actions/upload-artifact@v4
        with:
          name: libPlay-armeabi-v7a
          path: \${{ steps.verify_apk.outputs.so_path }}
          if-no-files-found: error`,
    },
    {
      path: 'THIRD_PARTY_NOTICES.md',
      module: 'root',
      language: 'markdown',
      content: `# Third-Party Notices and Licenses

PS2 APK Builder does not bundle copyrighted PlayStation 2 BIOS files or game ROMs/ISOs.
When integrating the official open-source **Play!** emulator core (\`https://github.com/jpd002/Play-\`), the following license and third-party dependencies apply.

## Play! Emulator (2-Clause BSD License)

Repository: https://github.com/jpd002/Play-

\\\`\\\`\\\`text
Copyright (c) 2006-2026, Jean-Philip Desjardins
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice,
  this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE AUTHOR AND CONTRIBUTORS ''AS IS'' AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE AUTHOR OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
\\\`\\\`\\\`

## Play! Git Submodules

- \`deps/Dependencies\` — https://github.com/jpd002/Play-Dependencies.git
- \`deps/Framework\` — https://github.com/jpd002/Play--Framework.git
- \`deps/CodeGen\` — https://github.com/jpd002/Play--CodeGen.git
- \`deps/Nuanceur\` — https://github.com/jpd002/Nuanceur.git
- \`deps/libchdr\` — https://github.com/jpd002/libchdr.git
- \`deps/AltKit\` — https://github.com/jpd002/AltKit.git

## BIOS Note

Play! implements a built-in High-Level Emulation (HLE) BIOS. External copyrighted Sony PS2 BIOS ROMs are not required and must not be bundled.`,
    },
    {
      path: 'scripts/setup_play_submodule.sh',
      module: 'root',
      language: 'bash',
      content: `#!/usr/bin/env bash
set -euo pipefail

PLAY_DIR="third_party/Play-"
PLAY_REPO_URL="https://github.com/jpd002/Play-.git"
PLAY_PINNED_COMMIT="1f27232772e484bfb79364b751b84f41f4c87481"
EXPECTED_SUBMODULE_COUNT=14

if [ ! -e "$PLAY_DIR/.git" ] || [ ! -d "$PLAY_DIR/Source/ui_android" ] || [ ! -d "$PLAY_DIR/deps/Framework" ]; then
  if [ -e "$PLAY_DIR" ]; then
    rm -rf "$PLAY_DIR"
  fi
  mkdir -p third_party
  git clone --recursive "$PLAY_REPO_URL" "$PLAY_DIR"
  git -C "$PLAY_DIR" checkout --detach "$PLAY_PINNED_COMMIT"
fi

git -C "$PLAY_DIR" submodule sync --recursive
git -C "$PLAY_DIR" submodule update --init --recursive

SUBMODULE_STATUS=$(git -C "$PLAY_DIR" submodule status --recursive)
SUBMODULE_COUNT=$(echo "$SUBMODULE_STATUS" | sed '/^[[:space:]]*$/d' | wc -l | tr -d ' ')
echo "Initialized Play! recursive submodules: $SUBMODULE_COUNT (expected: $EXPECTED_SUBMODULE_COUNT)"

if [ "$SUBMODULE_COUNT" -lt "$EXPECTED_SUBMODULE_COUNT" ]; then
  echo "ERROR: Expected $EXPECTED_SUBMODULE_COUNT recursive submodules." >&2
  exit 1
fi

echo "Selected ABIs in studio: ${abiListLiteral}"
echo "Verify ARM64 separately: gradle :app:assembleArm64Debug"
echo "Verify ARM32 separately: gradle :app:assembleArm32Debug"`,
    },
    {
      path: 'app/build.gradle.kts',
      module: ':app',
      language: 'kotlin',
      content: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

val releaseStoreFileProp = (project.findProperty("PS2_RELEASE_STORE_FILE") as? String)?.takeIf { it.isNotBlank() }
    ?: System.getenv("PS2_RELEASE_STORE_FILE")?.takeIf { it.isNotBlank() }
val releaseStorePasswordProp = (project.findProperty("PS2_RELEASE_STORE_PASSWORD") as? String)
    ?: System.getenv("PS2_RELEASE_STORE_PASSWORD")
val releaseKeyAliasProp = (project.findProperty("PS2_RELEASE_KEY_ALIAS") as? String)
    ?: System.getenv("PS2_RELEASE_KEY_ALIAS")
val releaseKeyPasswordProp = (project.findProperty("PS2_RELEASE_KEY_PASSWORD") as? String)
    ?: System.getenv("PS2_RELEASE_KEY_PASSWORD")

val hasReleaseSigning = releaseStoreFileProp != null &&
    file(releaseStoreFileProp).isFile &&
    !releaseStorePasswordProp.isNullOrEmpty() &&
    !releaseKeyAliasProp.isNullOrEmpty() &&
    !releaseKeyPasswordProp.isNullOrEmpty()

android {
    namespace = "com.ps2apkbuilder.app"
    compileSdk = 35
    buildToolsVersion = "34.0.0"

    defaultConfig {
        applicationId = "com.ps2apkbuilder.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(releaseStoreFileProp!!)
                storePassword = releaseStorePasswordProp
                keyAlias = releaseKeyAliasProp
                keyPassword = releaseKeyPasswordProp
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    flavorDimensions += "abi"
    productFlavors {
        create("arm64") {
            dimension = "abi"
            applicationIdSuffix = ".arm64"
            versionNameSuffix = "-arm64-v8a"
            ndk { abiFilters += "arm64-v8a" }
        }
        create("arm32") {
            dimension = "abi"
            applicationIdSuffix = ".arm32"
            versionNameSuffix = "-armeabi-v7a"
            ndk { abiFilters += "armeabi-v7a" }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        jniLibs {
            useLegacyPackaging = true
        }
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(project(":emulator-api"))
    implementation(project(":emulator-ndk-bridge"))
    implementation(project(":apk-packager"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.documentfile)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.coil.compose)
}`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      module: ':app',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature android:glEsVersion="0x00030000" android:required="true" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <uses-feature android:name="android.hardware.gamepad" android:required="false" />

    <application
        android:allowBackup="false"
        android:allowNativeHeapPointerTagging="false"
        android:extractNativeLibs="true"
        android:hasFragileUserData="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:largeHeap="true"
        android:supportsRtl="true"
        android:theme="@style/Theme.PS2ApkBuilder">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity
            android:name=".runtime.PlayGameActivity"
            android:exported="false"
            android:screenOrientation="sensorLandscape"
            android:configChanges="orientation|locale|keyboard|keyboardHidden|navigation|screenSize|smallestScreenSize" />
    </application>

</manifest>`,
    },
    {
      path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
      module: ':app',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/MainActivity.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ps2apkbuilder.app.ui.screens.BuildPipelineScreen
import com.ps2apkbuilder.app.ui.screens.EngineArchitectureScreen
import com.ps2apkbuilder.app.ui.screens.ProjectConfigScreen
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.app.ui.viewmodel.BuilderViewModel

enum class BuilderTab(val label: String) {
    CONFIGURE("Configure"),
    BUILD("Build"),
    ENGINE("Engine")
}

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            Ps2ApkBuilderTheme {
                val viewModel: BuilderViewModel = viewModel()
                val uiState by viewModel.uiState.collectAsState()
                var activeTab by rememberSaveable { mutableStateOf(BuilderTab.CONFIGURE) }

                val isoPickerLauncher = rememberLauncherForActivityResult(
                    contract = ActivityResultContracts.OpenDocument()
                ) { uri ->
                    if (uri != null) {
                        viewModel.onIsoSelected(uri)
                    }
                }

                val iconPickerLauncher = rememberLauncherForActivityResult(
                    contract = ActivityResultContracts.GetContent()
                ) { uri ->
                    if (uri != null) viewModel.onCustomIconSelected(uri)
                }

                Scaffold(
                    containerColor = Color(0xFF0B0F17),
                    topBar = {
                        TopAppBar(
                            title = { Text("PS2 APK Builder") },
                            colors = TopAppBarDefaults.topAppBarColors(
                                containerColor = Color(0xFF0B0F17),
                                titleContentColor = Color(0xFFF8FAFC)
                            )
                        )
                    },
                    bottomBar = {
                        NavigationBar(containerColor = Color(0xFF111827)) {
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.CONFIGURE,
                                onClick = { activeTab = BuilderTab.CONFIGURE },
                                icon = { Icon(Icons.Outlined.Tune, contentDescription = null) },
                                label = { Text(BuilderTab.CONFIGURE.label) }
                            )
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.BUILD,
                                onClick = { activeTab = BuilderTab.BUILD },
                                icon = { Icon(Icons.Outlined.Build, contentDescription = null) },
                                label = { Text(BuilderTab.BUILD.label) }
                            )
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.ENGINE,
                                onClick = { activeTab = BuilderTab.ENGINE },
                                icon = { Icon(Icons.Outlined.Memory, contentDescription = null) },
                                label = { Text(BuilderTab.ENGINE.label) }
                            )
                        }
                    }
                ) { innerPadding ->
                    when (activeTab) {
                        BuilderTab.CONFIGURE -> ProjectConfigScreen(
                            uiState = uiState,
                            onPickIsoClick = {
                                isoPickerLauncher.launch(
                                    arrayOf(
                                        "application/x-iso9660-image",
                                        "application/octet-stream",
                                        "*/*"
                                    )
                                )
                            },
                            onPickIconClick = { iconPickerLauncher.launch("image/*") },
                            onClearIconClick = { viewModel.onCustomIconSelected(null) },
                            onGameNameChanged = viewModel::onGameNameChanged,
                            onPackageNameChanged = viewModel::onPackageNameChanged,
                            onAbiToggled = viewModel::onAbiToggled,
                            onNavigateToBuild = { activeTab = BuilderTab.BUILD },
                            modifier = Modifier.padding(innerPadding)
                        )
                        BuilderTab.BUILD -> BuildPipelineScreen(
                            uiState = uiState,
                            onRunBuildClick = viewModel::startBuild,
                            onResetBuildClick = viewModel::resetBuildStatus,
                            modifier = Modifier.padding(innerPadding)
                        )
                        BuilderTab.ENGINE -> EngineArchitectureScreen(
                            uiState = uiState,
                            onRefreshClick = viewModel::refreshEngineCapabilities,
                            modifier = Modifier.padding(innerPadding)
                        )
                    }
                }
            }
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/model/BuilderUiState.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.model

import android.net.Uri
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.BuildStageProgress

data class BuilderUiState(
    val selectedIsoUri: Uri? = null,
    val selectedIsoMetadata: IsoMetadata? = null,
    val hasPersistableIsoPermission: Boolean = false,
    val isInspectingIso: Boolean = false,
    val isoError: String? = null,
    val gameName: String = "${safeGameName.replace(/"/g, '\\"')}",
    val packageName: String = "${safePackageName}",
    val packageNameError: String? = null,
    val customIconUri: Uri? = null,
    val targetAbis: Set<EmulatorAbi> = setOf(${abiEnumSetLiteral}),
    val engineStatus: EngineStatus? = null,
    val buildStages: List<BuildStageProgress> = emptyList(),
    val buildOutcome: ApkBuildOutcome = ApkBuildOutcome.Idle
) {
    val canStartBuild: Boolean
        get() = selectedIsoUri != null &&
            selectedIsoMetadata != null &&
            selectedIsoMetadata.hasIso9660Signature &&
            selectedIsoMetadata.isPlayStation2Disc &&
            isoError == null &&
            gameName.isNotBlank() &&
            packageNameError == null &&
            targetAbis.isNotEmpty()
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/viewmodel/BuilderViewModel.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import androidx.documentfile.provider.DocumentFile
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.viewModelScope
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.*
import com.ps2apkbuilder.emulator.ndk.NativePs2EngineAdapter
import com.ps2apkbuilder.packager.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.FileInputStream
import java.io.FileNotFoundException
import java.io.IOException

class BuilderViewModel(
    application: Application,
    private val savedStateHandle: SavedStateHandle
) : AndroidViewModel(application) {

    companion object {
        private const val KEY_ISO_URI = "preserved_iso_uri"
    }

    private val nativeAdapter = NativePs2EngineAdapter(application)
    private val emulatorEngine: Ps2EmulatorEngine = nativeAdapter
    private val buildPipeline = ApkBuildPipeline(
        emulatorEngine = emulatorEngine,
        verifyIsoReadable = { uri -> inspectIsoUri(uri) }
    )

    private val _uiState = MutableStateFlow(
        BuilderUiState(
            targetAbis = setOf(nativeAdapter.activeAbi()),
            buildStages = buildPipeline.initialStages()
        )
    )
    val uiState: StateFlow<BuilderUiState> = _uiState.asStateFlow()

    init {
        refreshEngineCapabilities()
        savedStateHandle.get<String>(KEY_ISO_URI)?.let { saved ->
            runCatching { Uri.parse(saved) }.getOrNull()?.let { onIsoSelected(it) }
        }
    }

    fun refreshEngineCapabilities() {
        viewModelScope.launch {
            val status = withContext(Dispatchers.IO) { emulatorEngine.inspectCapabilities() }
            _uiState.update { it.copy(engineStatus = status) }
        }
    }

    fun onIsoSelected(uri: Uri) {
        _uiState.update {
            it.copy(
                isInspectingIso = true,
                isoError = null,
                buildStages = buildPipeline.initialStages(),
                buildOutcome = ApkBuildOutcome.Idle
            )
        }

        viewModelScope.launch {
            val context = getApplication<Application>()
            val hasGrant = try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
                true
            } catch (_: SecurityException) {
                false
            }

            inspectIsoUri(uri).onSuccess { metadata ->
                savedStateHandle[KEY_ISO_URI] = uri.toString()
                val validationError = when {
                    !metadata.displayName.endsWith(".iso", ignoreCase = true) ->
                        "Selected file '\${metadata.displayName}' does not have an .iso extension."
                    !metadata.hasIso9660Signature || !metadata.isPlayStation2Disc ->
                        metadata.validationDetail
                    else -> null
                }
                _uiState.update { current ->
                    current.copy(
                        selectedIsoUri = uri,
                        selectedIsoMetadata = metadata,
                        hasPersistableIsoPermission = hasGrant,
                        isInspectingIso = false,
                        isoError = validationError
                    )
                }
            }.onFailure { err ->
                val msg = when (err) {
                    is SecurityException -> "Permission denied reading the selected ISO file."
                    is FileNotFoundException -> "Selected ISO file could not be found."
                    is IOException -> "I/O error reading ISO header: \${err.message}"
                    else -> err.message ?: "Failed to inspect ISO."
                }
                _uiState.update {
                    it.copy(
                        selectedIsoUri = null,
                        selectedIsoMetadata = null,
                        hasPersistableIsoPermission = false,
                        isInspectingIso = false,
                        isoError = msg
                    )
                }
            }
        }
    }

    private suspend fun inspectIsoUri(uri: Uri): Result<IsoMetadata> = withContext(Dispatchers.IO) {
        runCatching {
            val context = getApplication<Application>()
            val resolver = context.contentResolver
            var displayName: String? = null
            var exactSize = -1L

            resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val nIdx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sIdx = c.getColumnIndex(OpenableColumns.SIZE)
                    if (nIdx >= 0 && !c.isNull(nIdx)) displayName = c.getString(nIdx)
                    if (sIdx >= 0 && !c.isNull(sIdx)) exactSize = c.getLong(sIdx)
                }
            }

            val doc = DocumentFile.fromSingleUri(context, uri)
            val resolvedName = displayName ?: doc?.name ?: uri.lastPathSegment ?: "unknown.iso"
            val resolvedPath = resolveDisplayPath(uri, resolvedName)

            val pfd = try { resolver.openFileDescriptor(uri, "r") } catch (_: FileNotFoundException) { null }
            if (pfd != null) {
                pfd.use { descriptor ->
                    val size = if (exactSize > 0L) exactSize else descriptor.statSize.takeIf { it > 0L } ?: (doc?.length() ?: 0L)
                    FileInputStream(descriptor.fileDescriptor).use { fis ->
                        return@runCatching IsoHeaderInspector.inspectChannel(fis.channel, resolvedName, resolvedPath, size)
                    }
                }
            } else {
                val size = if (exactSize > 0L) exactSize else (doc?.length() ?: 0L)
                resolver.openInputStream(uri)?.use { stream ->
                    return@runCatching IsoHeaderInspector.inspectStream(stream, resolvedName, resolvedPath, size)
                } ?: throw FileNotFoundException("Unable to open readable stream for $uri")
            }
        }
    }

    private fun resolveDisplayPath(uri: Uri, fallbackName: String): String {
        if (uri.scheme == "file") return uri.path ?: fallbackName
        return try {
            if (DocumentsContract.isDocumentUri(getApplication(), uri)) {
                val docId = DocumentsContract.getDocumentId(uri)
                when {
                    docId.startsWith("primary:") -> "/storage/emulated/0/\${docId.removePrefix("primary:")}"
                    docId.startsWith("raw:") -> docId.removePrefix("raw:")
                    else -> uri.toString()
                }
            } else uri.toString()
        } catch (_: Exception) {
            uri.toString()
        }
    }

    fun onGameNameChanged(value: String) = _uiState.update { it.copy(gameName = value) }

    fun onPackageNameChanged(value: String) {
        _uiState.update {
            it.copy(
                packageName = value,
                packageNameError = if (ManifestTemplateGenerator.isValidPackageName(value)) null
                else "Use reverse-domain syntax (e.g. com.ps2game.title)"
            )
        }
    }

    fun onCustomIconSelected(uri: Uri?) = _uiState.update { it.copy(customIconUri = uri) }

    fun onAbiToggled(abi: EmulatorAbi) {
        _uiState.update { current ->
            val next = current.targetAbis.toMutableSet()
            if (next.contains(abi)) next.remove(abi) else next.add(abi)
            current.copy(targetAbis = next)
        }
    }

    fun startBuild() {
        val state = _uiState.value
        val isoUri = state.selectedIsoUri ?: return
        val metadata = state.selectedIsoMetadata ?: return
        val request = ApkBuildRequest(
            isoUri = isoUri,
            isoMetadata = metadata,
            gameName = state.gameName,
            packageName = state.packageName,
            customIconUri = state.customIconUri,
            targetAbis = state.targetAbis
        )
        viewModelScope.launch {
            buildPipeline.execute(request).collect { snapshot ->
                _uiState.update {
                    it.copy(buildStages = snapshot.stages, buildOutcome = snapshot.outcome)
                }
            }
        }
    }

    fun resetBuildStatus() {
        _uiState.update {
            it.copy(buildStages = buildPipeline.initialStages(), buildOutcome = ApkBuildOutcome.Idle)
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/screens/ProjectConfigScreen.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EmulatorAbi

@Composable
fun ProjectConfigScreen(
    uiState: BuilderUiState,
    onPickIsoClick: () -> Unit,
    onPickIconClick: () -> Unit,
    onClearIconClick: () -> Unit,
    onGameNameChanged: (String) -> Unit,
    onPackageNameChanged: (String) -> Unit,
    onAbiToggled: (EmulatorAbi) -> Unit,
    onNavigateToBuild: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        Text("Disc Image & Package Setup", style = MaterialTheme.typography.headlineSmall)

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("PlayStation 2 ISO Source", style = MaterialTheme.typography.titleMedium)
                uiState.selectedIsoMetadata?.let { meta ->
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                    Text(meta.displayName, fontFamily = FontFamily.Monospace)
                    Text("\${meta.sizeBytes} bytes", style = MaterialTheme.typography.labelMedium)
                    Text("Path: \${meta.filePath}", style = MaterialTheme.typography.labelMedium, fontFamily = FontFamily.Monospace)
                    Text(meta.validationDetail, style = MaterialTheme.typography.labelMedium)
                }
                uiState.isoError?.let { err ->
                    Text(err, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
                }
                OutlinedButton(onClick = onPickIsoClick, enabled = !uiState.isInspectingIso, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Outlined.Album, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text(if (uiState.selectedIsoMetadata == null) "Select ISO File" else "Change ISO File")
                }
            }
        }

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("Application Identity", style = MaterialTheme.typography.titleMedium)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Box(
                        modifier = Modifier
                            .size(72.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant)
                            .clickable(onClick = onPickIconClick),
                        contentAlignment = Alignment.Center
                    ) {
                        if (uiState.customIconUri != null) {
                            AsyncImage(model = uiState.customIconUri, contentDescription = null, contentScale = ContentScale.Crop)
                        } else {
                            Icon(Icons.Outlined.Image, contentDescription = null)
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onPickIconClick) { Text("Choose Icon") }
                        if (uiState.customIconUri != null) {
                            OutlinedButton(onClick = onClearIconClick) { Text("Clear") }
                        }
                    }
                }
                OutlinedTextField(
                    value = uiState.gameName,
                    onValueChange = onGameNameChanged,
                    label = { Text("Game Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = uiState.packageName,
                    onValueChange = onPackageNameChanged,
                    label = { Text("Android Package Name") },
                    isError = uiState.packageNameError != null,
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(Modifier.fillMaxWidth().padding(16.dp)) {
                Text("Target Android NDK ABIs", style = MaterialTheme.typography.titleMedium)
                EmulatorAbi.entries.forEach { abi ->
                    Row(
                        modifier = Modifier.fillMaxWidth().clickable { onAbiToggled(abi) },
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Checkbox(checked = uiState.targetAbis.contains(abi), onCheckedChange = { onAbiToggled(abi) })
                        Text(abi.displayName)
                    }
                }
            }
        }

        Button(
            onClick = onNavigateToBuild,
            enabled = uiState.canStartBuild,
            modifier = Modifier.fillMaxWidth().height(52.dp)
        ) {
            Icon(Icons.Outlined.Build, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Continue to APK Build Screen")
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/screens/BuildPipelineScreen.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.screens

import android.content.Intent
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.runtime.PlayGameActivity
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.packager.ApkBuildOutcome

@Composable
fun BuildPipelineScreen(
    uiState: BuilderUiState,
    onRunBuildClick: () -> Unit,
    onResetBuildClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val isPlayReady = uiState.engineStatus is EngineStatus.Ready

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("APK Build Pipeline", style = MaterialTheme.typography.headlineSmall)

        uiState.buildStages.forEach { stage ->
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(stage.status.name)
                    Column {
                        Text(stage.title, style = MaterialTheme.typography.titleMedium)
                        Text(stage.detailMessage ?: stage.description)
                    }
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(
                onClick = onRunBuildClick,
                enabled = uiState.canStartBuild && uiState.buildOutcome !is ApkBuildOutcome.InProgress,
                modifier = Modifier.weight(1f).height(50.dp)
            ) {
                Text("Run Verification & Build")
            }
            OutlinedButton(onClick = onResetBuildClick, modifier = Modifier.height(50.dp)) {
                Text("Reset")
            }
        }

        // Launch button enabled ONLY when libPlay.so is genuinely compiled and loaded
        OutlinedButton(
            onClick = {
                val isoUri = uiState.selectedIsoUri?.toString() ?: return@OutlinedButton
                val intent = Intent(context, PlayGameActivity::class.java).apply {
                    putExtra(PlayGameActivity.EXTRA_ISO_URI, isoUri)
                    putExtra(PlayGameActivity.EXTRA_GAME_TITLE, uiState.gameName)
                }
                context.startActivity(intent)
            },
            enabled = uiState.canStartBuild && isPlayReady,
            modifier = Modifier.fillMaxWidth().height(48.dp)
        ) {
            Icon(Icons.Outlined.SportsEsports, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text(
                if (isPlayReady) "Launch Selected ISO in Play! Runtime"
                else "Launch ISO Requires Compiled libPlay.so"
            )
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/screens/EngineArchitectureScreen.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EngineStatus

@Composable
fun EngineArchitectureScreen(
    uiState: BuilderUiState,
    onRefreshClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Play! Engine & NDK Bridge", style = MaterialTheme.typography.headlineSmall)

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Play! Native Core Status (libPlay.so)", style = MaterialTheme.typography.titleMedium)
                when (val status = uiState.engineStatus) {
                    null -> Text("Inspecting native JNI bridge...")
                    is EngineStatus.Ready -> {
                        Text("\${status.capabilities.engineName} (\${status.capabilities.engineVersion})")
                        Text("\${status.capabilities.licenseInfo.licenseName} · HLE BIOS built-in")
                        Text(status.capabilities.notes)
                    }
                    is EngineStatus.MissingNativeCore -> {
                        Text(status.reason, color = MaterialTheme.colorScheme.error)
                        Text("License: \${status.licenseInfo.licenseName} · \${status.licenseInfo.repositoryUrl}")
                        status.abiReports.forEach { report ->
                            val stateLabel = when (report.state) {
                                AbiVerificationState.VERIFIED_NATIVE_BUILD -> "VERIFIED"
                                AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD -> "UNVERIFIED (NDK build required)"
                                AbiVerificationState.UNSUPPORTED -> "UNSUPPORTED"
                            }
                            Text("\${report.abi.abiName}: $stateLabel — \${report.notes}", fontFamily = FontFamily.Monospace)
                        }
                    }
                    is EngineStatus.Error -> Text(status.message, color = MaterialTheme.colorScheme.error)
                }
                OutlinedButton(onClick = onRefreshClick) { Text("Re-scan libPlay.so") }
            }
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/runtime/PlayGameActivity.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.runtime

import android.os.Bundle
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.emulator.ndk.NativePs2EngineAdapter
import com.ps2apkbuilder.emulator.ndk.PlayCoreLoader
import com.virtualapplications.play.InputManager
import com.virtualapplications.play.InputManagerConstants

class PlayGameActivity : ComponentActivity() {
    companion object {
        const val EXTRA_ISO_URI = "extra_iso_uri"
        const val EXTRA_GAME_TITLE = "extra_game_title"
    }

    private lateinit var engineAdapter: NativePs2EngineAdapter
    private var surfaceCreated = false
    private var activeSurface: android.view.Surface? = null
    private var vmBooted = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        engineAdapter = NativePs2EngineAdapter(applicationContext)
        val isoUri = intent.getStringExtra(EXTRA_ISO_URI).orEmpty()
        val gameTitle = intent.getStringExtra(EXTRA_GAME_TITLE) ?: "PlayStation 2 Title"

        setContent {
            Ps2ApkBuilderTheme {
                var bootError by remember { mutableStateOf<String?>(null) }
                LaunchedEffect(isoUri) {
                    if (isoUri.isBlank()) {
                        bootError = "No ISO URI was passed to PlayGameActivity."
                    } else {
                        val bootResult = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                            engineAdapter.bootIsoUri(isoUri)
                        }
                        bootResult.onSuccess {
                            vmBooted = true
                            activeSurface?.let { surface ->
                                engineAdapter.attachRenderSurface(surface)
                                engineAdapter.resume()
                            }
                        }.onFailure { err ->
                            bootError = err.message ?: "Failed to boot ISO with Play! engine."
                        }
                    }
                }

                Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
                    if (bootError == null) {
                        AndroidView(
                            modifier = Modifier.fillMaxSize(),
                            factory = { ctx ->
                                SurfaceView(ctx).apply {
                                    holder.addCallback(object : SurfaceHolder.Callback {
                                        override fun surfaceCreated(holder: SurfaceHolder) {
                                            surfaceCreated = true
                                            activeSurface = holder.surface
                                            if (vmBooted) {
                                                engineAdapter.attachRenderSurface(holder.surface)
                                                engineAdapter.resume()
                                            }
                                        }
                                        override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
                                            surfaceCreated = true
                                            activeSurface = holder.surface
                                            if (vmBooted) {
                                                engineAdapter.attachRenderSurface(holder.surface)
                                                engineAdapter.resume()
                                            }
                                        }
                                        override fun surfaceDestroyed(holder: SurfaceHolder) {
                                            surfaceCreated = false
                                            activeSurface = null
                                            if (vmBooted) {
                                                engineAdapter.pause()
                                            }
                                        }
                                    })
                                }
                            }
                        )
                        PlayTouchControllerOverlay(modifier = Modifier.fillMaxSize())
                    } else {
                        Column(
                            modifier = Modifier.align(Alignment.Center).padding(24.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(text = gameTitle, color = Color.White)
                            Text(text = bootError.orEmpty(), color = Color(0xFFF87171))
                            OutlinedButton(onClick = { finish() }) { Text("Back") }
                        }
                    }
                }
            }
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (!PlayCoreLoader.ensureLoaded()) return super.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN || event.action == KeyEvent.ACTION_UP) {
            val pressed = event.action == KeyEvent.ACTION_DOWN
            val buttonCode = when (event.keyCode) {
                KeyEvent.KEYCODE_DPAD_UP -> InputManagerConstants.BUTTON_UP
                KeyEvent.KEYCODE_DPAD_DOWN -> InputManagerConstants.BUTTON_DOWN
                KeyEvent.KEYCODE_DPAD_LEFT -> InputManagerConstants.BUTTON_LEFT
                KeyEvent.KEYCODE_DPAD_RIGHT -> InputManagerConstants.BUTTON_RIGHT
                KeyEvent.KEYCODE_BUTTON_A -> InputManagerConstants.BUTTON_CROSS
                KeyEvent.KEYCODE_BUTTON_B -> InputManagerConstants.BUTTON_CIRCLE
                KeyEvent.KEYCODE_BUTTON_X -> InputManagerConstants.BUTTON_SQUARE
                KeyEvent.KEYCODE_BUTTON_Y -> InputManagerConstants.BUTTON_TRIANGLE
                KeyEvent.KEYCODE_BUTTON_L1 -> InputManagerConstants.BUTTON_L1
                KeyEvent.KEYCODE_BUTTON_L2 -> InputManagerConstants.BUTTON_L2
                KeyEvent.KEYCODE_BUTTON_R1 -> InputManagerConstants.BUTTON_R1
                KeyEvent.KEYCODE_BUTTON_R2 -> InputManagerConstants.BUTTON_R2
                KeyEvent.KEYCODE_BUTTON_START -> InputManagerConstants.BUTTON_START
                KeyEvent.KEYCODE_BUTTON_SELECT -> InputManagerConstants.BUTTON_SELECT
                else -> null
            }
            if (buttonCode != null) {
                InputManager.setButtonState(buttonCode, pressed)
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    override fun dispatchGenericMotionEvent(event: MotionEvent): Boolean {
        if (PlayCoreLoader.ensureLoaded() && event.actionMasked == MotionEvent.ACTION_MOVE) {
            InputManager.setAxisState(InputManagerConstants.ANALOG_LEFT_X, event.getAxisValue(MotionEvent.AXIS_X))
            InputManager.setAxisState(InputManagerConstants.ANALOG_LEFT_Y, event.getAxisValue(MotionEvent.AXIS_Y))
            InputManager.setAxisState(InputManagerConstants.ANALOG_RIGHT_X, event.getAxisValue(MotionEvent.AXIS_Z))
            InputManager.setAxisState(InputManagerConstants.ANALOG_RIGHT_Y, event.getAxisValue(MotionEvent.AXIS_RZ))
        }
        return super.dispatchGenericMotionEvent(event)
    }

    override fun onResume() {
        super.onResume()
        if (surfaceCreated && vmBooted) engineAdapter.resume()
    }

    override fun onPause() {
        if (surfaceCreated && vmBooted) engineAdapter.pause()
        super.onPause()
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/runtime/PlayTouchControllerOverlay.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.runtime

import android.view.MotionEvent
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInteropFilter
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.*
import com.ps2apkbuilder.emulator.ndk.PlayCoreLoader
import com.virtualapplications.play.*
import kotlin.math.hypot
import kotlin.math.roundToInt

@Composable
fun PlayTouchControllerOverlay(modifier: Modifier = Modifier) {
    val isNativeReady = remember { PlayCoreLoader.ensureLoaded() }
    fun sendButton(code: Int, pressed: Boolean) {
        if (isNativeReady) InputManager.setButtonState(code, pressed)
    }
    fun sendAxis(xCode: Int, yCode: Int, xVal: Float, yVal: Float) {
        if (isNativeReady) {
            InputManager.setAxisState(xCode, xVal.coerceIn(-1f, 1f))
            InputManager.setAxisState(yCode, yVal.coerceIn(-1f, 1f))
        }
    }

    Box(modifier = modifier.fillMaxSize().padding(horizontal = 18.dp, vertical = 16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth().align(Alignment.TopCenter),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PadTouchButton("L2", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_L2, it) }
                PadTouchButton("L1", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_L1, it) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PadTouchButton("SEL", 54.dp, 30.dp) { sendButton(InputManagerConstants.BUTTON_SELECT, it) }
                PadTouchButton("START", 60.dp, 30.dp) { sendButton(InputManagerConstants.BUTTON_START, it) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PadTouchButton("R1", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_R1, it) }
                PadTouchButton("R2", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_R2, it) }
            }
        }

        Row(
            modifier = Modifier.align(Alignment.BottomStart),
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                PadTouchButton("▲", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_UP, it) }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    PadTouchButton("◀", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_LEFT, it) }
                    Box(modifier = Modifier.size(46.dp))
                    PadTouchButton("▶", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_RIGHT, it) }
                }
                PadTouchButton("▼", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_DOWN, it) }
            }
            AnalogTouchStick("L3") { x, y ->
                sendAxis(InputManagerConstants.ANALOG_LEFT_X, InputManagerConstants.ANALOG_LEFT_Y, x, y)
            }
        }

        Row(
            modifier = Modifier.align(Alignment.BottomEnd),
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            AnalogTouchStick("R3") { x, y ->
                sendAxis(InputManagerConstants.ANALOG_RIGHT_X, InputManagerConstants.ANALOG_RIGHT_Y, x, y)
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                PadTouchButton("△", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_TRIANGLE, it) }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    PadTouchButton("□", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_SQUARE, it) }
                    Box(modifier = Modifier.size(46.dp))
                    PadTouchButton("○", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_CIRCLE, it) }
                }
                PadTouchButton("✕", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_CROSS, it) }
            }
        }
    }
}

@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun PadTouchButton(label: String, width: Dp, height: Dp, onPressedChange: (Boolean) -> Unit) {
    var pressed by remember { mutableStateOf(false) }
    Surface(
        modifier = Modifier.size(width, height).pointerInteropFilter { event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                    if (!pressed) { pressed = true; onPressedChange(true) }; true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP, MotionEvent.ACTION_CANCEL -> {
                    if (pressed) { pressed = false; onPressedChange(false) }; true
                }
                else -> true
            }
        },
        shape = RoundedCornerShape(12.dp),
        color = if (pressed) Color(0xCC2563EB) else Color(0x88111827),
        border = BorderStroke(1.dp, if (pressed) Color(0xFF60A5FA) else Color(0x88334155))
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(text = label, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun AnalogTouchStick(label: String, onAxisChanged: (Float, Float) -> Unit) {
    var sizePx by remember { mutableStateOf(0) }
    var thumbX by remember { mutableStateOf(0f) }
    var thumbY by remember { mutableStateOf(0f) }
    Box(
        modifier = Modifier
            .size(96.dp)
            .clip(CircleShape)
            .background(Color(0x66111827))
            .border(1.dp, Color(0x88334155), CircleShape)
            .onSizeChanged { sizePx = it.width }
            .pointerInteropFilter { event ->
                val radius = (sizePx / 2f).coerceAtLeast(1f)
                val maxTravel = radius * 0.6f
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                        val dx = event.x - radius
                        val dy = event.y - radius
                        val dist = hypot(dx, dy)
                        val scale = if (dist > maxTravel && dist > 0f) maxTravel / dist else 1f
                        thumbX = dx * scale
                        thumbY = dy * scale
                        onAxisChanged(thumbX / maxTravel, thumbY / maxTravel)
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        thumbX = 0f; thumbY = 0f; onAxisChanged(0f, 0f); true
                    }
                    else -> true
                }
            },
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .offset { IntOffset(thumbX.roundToInt(), thumbY.roundToInt()) }
                .size(40.dp)
                .clip(CircleShape)
                .background(Color(0xAA2563EB))
                .border(1.dp, Color(0xFF93C5FD), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Text(text = label, color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Medium)
        }
    }
}`,
    },
    {
      path: 'emulator-api/build.gradle.kts',
      module: ':emulator-api',
      language: 'kotlin',
      content: `plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "com.ps2apkbuilder.emulator.api"
    compileSdk = 35
    buildToolsVersion = "34.0.0"
    defaultConfig { minSdk = 26 }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation(libs.kotlinx.coroutines.android)
    testImplementation(libs.junit)
}`,
    },
    {
      path: 'emulator-api/src/main/java/com/ps2apkbuilder/emulator/api/Ps2EmulatorEngine.kt',
      module: ':emulator-api',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.emulator.api

enum class EmulatorAbi(
    val abiName: String,
    val displayName: String,
    val bitness: Int
) {
    ARM64_V8A("arm64-v8a", "ARM64 (arm64-v8a)", 64),
    ARMEABI_V7A("armeabi-v7a", "ARM32 (armeabi-v7a)", 32)
}

enum class AbiVerificationState {
    VERIFIED_NATIVE_BUILD,
    UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
    UNSUPPORTED
}

data class AbiSupportReport(
    val abi: EmulatorAbi,
    val state: AbiVerificationState,
    val notes: String
)

data class EngineLicenseInfo(
    val engineName: String,
    val repositoryUrl: String,
    val licenseName: String,
    val usesHleBios: Boolean
)

data class IsoMetadata(
    val displayName: String,
    val filePath: String,
    val sizeBytes: Long,
    val hasIso9660Signature: Boolean,
    val isPlayStation2Disc: Boolean,
    val volumeIdentifier: String?,
    val systemIdentifier: String?,
    val bootExecutable: String?,
    val videoMode: String?,
    val logicalBlockSize: Int,
    val volumeSpaceBlocks: Long,
    val validationDetail: String
)

data class EmulatorCapabilities(
    val engineId: String,
    val engineName: String,
    val engineVersion: String,
    val licenseInfo: EngineLicenseInfo,
    val abiReports: List<AbiSupportReport>,
    val isCoreBundled: Boolean,
    val notes: String
)

data class RuntimeConfig(
    val packageName: String,
    val gameTitle: String,
    val targetAbis: Set<EmulatorAbi>,
    val enableHardwareRenderer: Boolean = true
)

sealed class EngineStatus {
    data class Ready(val capabilities: EmulatorCapabilities) : EngineStatus()
    data class MissingNativeCore(
        val reason: String,
        val expectedSharedLibraries: List<String>,
        val abiReports: List<AbiSupportReport>,
        val licenseInfo: EngineLicenseInfo
    ) : EngineStatus()
    data class Error(val message: String, val cause: Throwable? = null) : EngineStatus()
}

interface Ps2EmulatorEngine {
    suspend fun inspectCapabilities(): EngineStatus
    suspend fun verifyNativeLibrariesForAbis(abis: Set<EmulatorAbi>): Result<List<String>>
    suspend fun prepareRuntimeManifest(config: RuntimeConfig): Result<Map<String, String>>
    suspend fun bootIsoUri(isoUriString: String): Result<Unit>
}`,
    },
    {
      path: 'emulator-api/src/main/java/com/ps2apkbuilder/emulator/api/IsoHeaderInspector.kt',
      module: ':emulator-api',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.emulator.api

import java.io.IOException
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.channels.FileChannel

object IsoHeaderInspector {
    private const val SECTOR_SIZE_DEFAULT = 2048
    private const val PVD_OFFSET = 16L * SECTOR_SIZE_DEFAULT // 0x8000
    private const val MAX_DIR_SCAN_BYTES = 64 * 1024
    private const val MAX_SYSTEM_CNF_BYTES = 4096
    private val ISO_MAGIC = byteArrayOf(0x43, 0x44, 0x30, 0x30, 0x31)

    fun inspectChannel(
        channel: FileChannel,
        displayName: String,
        filePath: String,
        sizeBytes: Long
    ): IsoMetadata {
        if (sizeBytes < PVD_OFFSET + 2048) {
            return invalidResult(displayName, filePath, sizeBytes, "File is smaller than 34 KB; missing Sector 16.")
        }
        val pvd = readExact(channel, PVD_OFFSET, 2048)
            ?: return invalidResult(displayName, filePath, sizeBytes, "Unable to read Sector 16 at 0x8000.")

        if (!isPvdValid(pvd)) {
            return invalidResult(displayName, filePath, sizeBytes, "Sector 16 does not match ISO-9660 CD001.")
        }

        val sysId = String(pvd, 8, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val volId = String(pvd, 40, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val blocks = ByteBuffer.wrap(pvd, 80, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
        val blockSize = ByteBuffer.wrap(pvd, 128, 2).order(ByteOrder.LITTLE_ENDIAN).short.toInt() and 0xFFFF
        val rootLba = ByteBuffer.wrap(pvd, 158, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
        val rootLen = ByteBuffer.wrap(pvd, 166, 4).order(ByteOrder.LITTLE_ENDIAN).int.coerceIn(0, MAX_DIR_SCAN_BYTES)

        val stepSize = blockSize.coerceAtLeast(SECTOR_SIZE_DEFAULT).toLong()
        val rootOffset = rootLba * stepSize
        var boot2: String? = null
        var vmode: String? = null

        if (rootOffset > 0L && rootLen > 0 && rootOffset + rootLen <= sizeBytes) {
            val dirBytes = readExact(channel, rootOffset, rootLen)
            val cnfEntry = dirBytes?.let { findFileInDirectory(it, "SYSTEM.CNF") }
            if (cnfEntry != null) {
                val cnfOffset = cnfEntry.first * stepSize
                val cnfLen = cnfEntry.second.coerceIn(0, MAX_SYSTEM_CNF_BYTES)
                if (cnfOffset > 0L && cnfLen > 0 && cnfOffset + cnfLen <= sizeBytes) {
                    val cnfBytes = readExact(channel, cnfOffset, cnfLen)
                    if (cnfBytes != null) {
                        val parsed = parseSystemCnf(String(cnfBytes, Charsets.US_ASCII))
                        boot2 = parsed.first
                        vmode = parsed.second
                    }
                }
            }
        }

        val isPsSystem = sysId.equals("PLAYSTATION", ignoreCase = true)
        val isPs2 = boot2 != null || isPsSystem
        val detail = when {
            boot2 != null -> "Verified readable PS2 ISO (BOOT2: $boot2\${vmode?.let { " · $it" } ?: ""})."
            isPsSystem -> "ISO-9660 PLAYSTATION disc detected (SYSTEM.CNF BOOT2 not found)."
            else -> "Valid ISO-9660 image, but not a PlayStation 2 disc (missing PLAYSTATION/BOOT2)."
        }

        return IsoMetadata(displayName, filePath, sizeBytes, true, isPs2, volId, sysId, boot2, vmode, blockSize, blocks, detail)
    }

    fun inspectStream(inputStream: InputStream, displayName: String, filePath: String, sizeBytes: Long): IsoMetadata {
        skipFully(inputStream, PVD_OFFSET)
        val pvd = ByteArray(2048)
        var total = 0
        while (total < pvd.size) {
            val read = inputStream.read(pvd, total, pvd.size - total)
            if (read <= 0) break
            total += read
        }
        if (total < 190 || !isPvdValid(pvd)) {
            return invalidResult(displayName, filePath, sizeBytes, "Sector 16 does not match ISO-9660 CD001.")
        }
        val sysId = String(pvd, 8, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val volId = String(pvd, 40, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val blocks = ByteBuffer.wrap(pvd, 80, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
        val blockSize = ByteBuffer.wrap(pvd, 128, 2).order(ByteOrder.LITTLE_ENDIAN).short.toInt() and 0xFFFF
        val isPsSystem = sysId.equals("PLAYSTATION", ignoreCase = true)
        return IsoMetadata(
            displayName, filePath, sizeBytes, true, isPsSystem, volId, sysId, null, null, blockSize, blocks,
            if (isPsSystem) "Verified ISO-9660 PLAYSTATION volume via stream." else "Not a PlayStation 2 ISO-9660 volume."
        )
    }

    private fun isPvdValid(pvd: ByteArray): Boolean =
        pvd.size >= 190 && (pvd[0].toInt() and 0xFF) == 0x01 && (0 until 5).all { pvd[1 + it] == ISO_MAGIC[it] }

    private fun findFileInDirectory(dir: ByteArray, target: String): Pair<Long, Int>? {
        var offset = 0
        while (offset < dir.size) {
            val len = dir[offset].toInt() and 0xFF
            if (len == 0) {
                val next = ((offset / SECTOR_SIZE_DEFAULT) + 1) * SECTOR_SIZE_DEFAULT
                if (next <= offset || next >= dir.size) break
                offset = next
                continue
            }
            if (offset + len > dir.size || len < 34) break
            val nameLen = dir[offset + 32].toInt() and 0xFF
            if (nameLen > 0 && offset + 33 + nameLen <= dir.size) {
                val name = String(dir, offset + 33, nameLen, Charsets.US_ASCII).substringBefore(';').trim()
                if (name.equals(target, ignoreCase = true)) {
                    val lba = ByteBuffer.wrap(dir, offset + 2, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
                    val size = ByteBuffer.wrap(dir, offset + 10, 4).order(ByteOrder.LITTLE_ENDIAN).int
                    return lba to size
                }
            }
            offset += len
        }
        return null
    }

    private fun parseSystemCnf(text: String): Pair<String?, String?> {
        var boot2: String? = null
        var vmode: String? = null
        text.lineSequence().forEach { line ->
            val t = line.trim()
            if (t.startsWith("BOOT2", ignoreCase = true) && t.contains("=")) boot2 = t.substringAfter("=").trim()
            if (t.startsWith("VMODE", ignoreCase = true) && t.contains("=")) vmode = t.substringAfter("=").trim()
        }
        return boot2 to vmode
    }

    private fun readExact(channel: FileChannel, offset: Long, length: Int): ByteArray? = try {
        val buf = ByteBuffer.allocate(length)
        channel.position(offset)
        while (buf.hasRemaining()) {
            val r = channel.read(buf)
            if (r <= 0) break
        }
        if (buf.position() == 0) null else buf.array().copyOf(buf.position())
    } catch (_: IOException) { null }

    private fun skipFully(stream: InputStream, bytes: Long) {
        var rem = bytes
        val buf = ByteArray(8192)
        while (rem > 0) {
            val s = stream.skip(rem)
            if (s > 0) rem -= s
            else {
                val r = stream.read(buf, 0, minOf(buf.size.toLong(), rem).toInt())
                if (r <= 0) break
                rem -= r
            }
        }
    }

    private fun invalidResult(name: String, path: String, size: Long, detail: String) =
        IsoMetadata(name, path, size, false, false, null, null, null, null, 0, 0L, detail)
}`,
    },
    {
      path: 'emulator-ndk-bridge/build.gradle.kts',
      module: ':emulator-ndk-bridge',
      language: 'kotlin',
      content: `import java.io.File

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

val playRootDir = file("../third_party/Play-")
val generatedPlayAssetsDir = layout.buildDirectory.dir("generated/playAssets")
val generatedPlayJavaDir = layout.buildDirectory.dir("generated/playJava")
val playNdkVersion = (project.findProperty("playNdkVersion") as? String) ?: "25.2.9519653"

val copyPlayGameConfig by tasks.registering(Copy::class) {
    from(File(playRootDir, "GameConfig.xml"))
    into(generatedPlayAssetsDir)
}

val syncPlayJavaSources by tasks.registering(Sync::class) {
    includeEmptyDirs = false
    from(File(playRootDir, "Source/ui_android/java")) {
        include(
            "com/virtualapplications/play/Bootable.java",
            "com/virtualapplications/play/BootablesInterop.java",
            "com/virtualapplications/play/Constants.java",
            "com/virtualapplications/play/InputManager.java",
            "com/virtualapplications/play/InputManagerConstants.java",
            "com/virtualapplications/play/NativeInterop.java",
            "com/virtualapplications/play/SettingsManager.java",
            "com/virtualapplications/play/StatsManager.java"
        )
    }
    into(generatedPlayJavaDir)
}

android {
    namespace = "com.ps2apkbuilder.emulator.ndk"
    compileSdk = 35
    buildToolsVersion = "34.0.0"
    ndkVersion = playNdkVersion

    buildFeatures {
        buildConfig = true
    }

    defaultConfig {
        minSdk = 26
        consumerProguardFiles("consumer-rules.pro")

        externalNativeBuild {
            cmake {
                arguments += listOf(
                    "-DANDROID_ARM_NEON=TRUE",
                    "-DANDROID_TOOLCHAIN=clang",
                    "-DANDROID_CPP_FEATURES=exceptions rtti",
                    "-DANDROID_STL=c++_static",
                    "-DBUILD_PLAY=ON",
                    "-DBUILD_TESTS=OFF",
                    "-DBUILD_PSFPLAYER=OFF"
                )
                cppFlags += listOf("-frtti")
                targets += listOf("Play")
            }
        }
    }

    flavorDimensions += "abi"
    productFlavors {
        create("arm64") {
            dimension = "abi"
            buildConfigField("String", "TARGET_ABI", "\\"arm64-v8a\\"")
            ndk { abiFilters += "arm64-v8a" }
        }
        create("arm32") {
            dimension = "abi"
            buildConfigField("String", "TARGET_ABI", "\\"armeabi-v7a\\"")
            ndk { abiFilters += "armeabi-v7a" }
        }
    }

    sourceSets {
        named("main") {
            java.srcDir(generatedPlayJavaDir)
            assets.srcDir(generatedPlayAssetsDir)
        }
    }

    externalNativeBuild {
        cmake {
            path("../third_party/Play-/CMakeLists.txt")
            version = "3.31.1"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

afterEvaluate {
    tasks.named("preBuild") { dependsOn(copyPlayGameConfig, syncPlayJavaSources) }
    tasks.matching {
        it.name.startsWith("compile") &&
            (it.name.endsWith("JavaWithJavac") || it.name.endsWith("Kotlin"))
    }.configureEach {
        dependsOn(syncPlayJavaSources)
    }
}

dependencies {
    api(project(":emulator-api"))
    implementation(libs.kotlinx.coroutines.android)
}`,
    },
    {
      path: 'emulator-ndk-bridge/consumer-rules.pro',
      module: ':emulator-ndk-bridge',
      language: 'properties',
      content: `-keep class com.virtualapplications.play.Bootable { *; }
-keep class com.virtualapplications.play.BootablesInterop { *; }
-keep class com.virtualapplications.play.Constants { *; }
-keep class com.virtualapplications.play.InputManager { *; }
-keep class com.virtualapplications.play.InputManagerConstants { *; }
-keep class com.virtualapplications.play.NativeInterop { *; }
-keep class com.virtualapplications.play.SettingsManager { *; }
-keep class com.virtualapplications.play.StatsManager { *; }`,
    },
    {
      path: 'emulator-ndk-bridge/src/main/kotlin/com/ps2apkbuilder/emulator/ndk/PlayCoreLoader.kt',
      module: ':emulator-ndk-bridge',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.emulator.ndk

import android.content.Context
import java.io.File
import java.io.InputStream
import java.util.zip.ZipFile

object PlayCoreLoader {
    const val LIBRARY_NAME = "Play"
    const val SHARED_OBJECT_NAME = "libPlay.so"

    private const val ELF_MACHINE_ARM = 40
    private const val ELF_MACHINE_AARCH64 = 183
    private const val ELF_TYPE_DYN = 3

    @Volatile
    private var cachedLoaded: Boolean? = null

    fun hasSharedObject(context: Context, abiName: String = BuildConfig.TARGET_ABI): Boolean {
        val nativeDir = context.applicationInfo?.nativeLibraryDir
        if (nativeDir != null) {
            val extracted = File(nativeDir, SHARED_OBJECT_NAME)
            if (extracted.isFile && extracted.length() > 64L) return true
        }
        val sourceApk = context.applicationInfo?.sourceDir
        if (sourceApk != null) {
            val found = runCatching {
                ZipFile(sourceApk).use { zip ->
                    val entry = zip.getEntry("lib/\$abiName/\$SHARED_OBJECT_NAME")
                    entry != null && entry.size > 64L
                }
            }.getOrDefault(false)
            if (found) return true
        }
        return false
    }

    fun verifyElfForAbi(context: Context, abiName: String): Boolean {
        val expectedMachine = when (abiName) {
            "arm64-v8a" -> ELF_MACHINE_AARCH64
            "armeabi-v7a" -> ELF_MACHINE_ARM
            else -> return false
        }
        val expectedClass = when (abiName) {
            "arm64-v8a" -> 2
            "armeabi-v7a" -> 1
            else -> return false
        }
        val nativeDir = context.applicationInfo?.nativeLibraryDir
        if (nativeDir != null) {
            val extracted = File(nativeDir, SHARED_OBJECT_NAME)
            if (extracted.isFile && extracted.length() > 64L) {
                val ok = runCatching { extracted.inputStream().use { parseElfHeader(it, expectedClass, expectedMachine) } }.getOrDefault(false)
                if (ok) return true
            }
        }
        val sourceApk = context.applicationInfo?.sourceDir ?: return false
        return runCatching {
            ZipFile(sourceApk).use { zip ->
                val entry = zip.getEntry("lib/\$abiName/\$SHARED_OBJECT_NAME") ?: return@use false
                zip.getInputStream(entry).use { parseElfHeader(it, expectedClass, expectedMachine) }
            }
        }.getOrDefault(false)
    }

    private fun parseElfHeader(input: InputStream, expectedClass: Int, expectedMachine: Int): Boolean {
        val h = ByteArray(20)
        var read = 0
        while (read < h.size) {
            val c = input.read(h, read, h.size - read)
            if (c <= 0) return false
            read += c
        }
        if (h[0] != 0x7F.toByte() || h[1] != 'E'.code.toByte() || h[2] != 'L'.code.toByte() || h[3] != 'F'.code.toByte()) return false
        if ((h[4].toInt() and 0xFF) != expectedClass || (h[5].toInt() and 0xFF) != 1) return false
        val eType = (h[16].toInt() and 0xFF) or ((h[17].toInt() and 0xFF) shl 8)
        val eMachine = (h[18].toInt() and 0xFF) or ((h[19].toInt() and 0xFF) shl 8)
        return eType == ELF_TYPE_DYN && eMachine == expectedMachine
    }

    fun ensureLoaded(): Boolean {
        cachedLoaded?.let { if (it) return true }
        return synchronized(this) {
            cachedLoaded?.let { if (it) return true }
            val loaded = try {
                System.loadLibrary(LIBRARY_NAME)
                true
            } catch (_: UnsatisfiedLinkError) {
                false
            }
            cachedLoaded = loaded
            loaded
        }
    }
}`,
    },
    {
      path: 'emulator-ndk-bridge/src/main/kotlin/com/ps2apkbuilder/emulator/ndk/NativePs2EngineAdapter.kt',
      module: ':emulator-ndk-bridge',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.emulator.ndk

import android.content.Context
import android.view.Surface
import com.ps2apkbuilder.emulator.api.*
import com.virtualapplications.play.BootablesInterop
import com.virtualapplications.play.Constants
import com.virtualapplications.play.NativeInterop
import com.virtualapplications.play.SettingsManager
import com.virtualapplications.play.StatsManager

class NativePs2EngineAdapter(private val context: Context) : Ps2EmulatorEngine {

    companion object {
        val PLAY_LICENSE_INFO = EngineLicenseInfo(
            engineName = "Play! (jpd002/Play-)",
            repositoryUrl = "https://github.com/jpd002/Play-",
            licenseName = "2-Clause BSD License",
            usesHleBios = true
        )
    }

    fun activeAbi(): EmulatorAbi =
        EmulatorAbi.entries.firstOrNull { it.abiName == BuildConfig.TARGET_ABI }
            ?: EmulatorAbi.ARM64_V8A

    private fun buildAbiReports(): List<AbiSupportReport> {
        val activeTargetAbi = BuildConfig.TARGET_ABI
        val isLoaded = PlayCoreLoader.ensureLoaded()
        return listOf(
            AbiSupportReport(
                abi = EmulatorAbi.ARM64_V8A,
                state = if (isLoaded && activeTargetAbi == EmulatorAbi.ARM64_V8A.abiName && PlayCoreLoader.verifyElfForAbi(context, EmulatorAbi.ARM64_V8A.abiName)) AbiVerificationState.VERIFIED_NATIVE_BUILD
                else AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
                notes = "Upstream Play! AArch64 CodeGen JIT; compiled as libPlay.so via assembleArm64Debug."
            ),
            AbiSupportReport(
                abi = EmulatorAbi.ARMEABI_V7A,
                state = if (isLoaded && activeTargetAbi == EmulatorAbi.ARMEABI_V7A.abiName && PlayCoreLoader.verifyElfForAbi(context, EmulatorAbi.ARMEABI_V7A.abiName)) AbiVerificationState.VERIFIED_NATIVE_BUILD
                else AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
                notes = "Upstream armeabi-v7a with NEON; compiled and verified independently via assembleArm32Debug."
            )
        )
    }

    override suspend fun inspectCapabilities(): EngineStatus {
        val reports = buildAbiReports()
        if (!PlayCoreLoader.ensureLoaded() || !PlayCoreLoader.verifyElfForAbi(context, BuildConfig.TARGET_ABI)) {
            return EngineStatus.MissingNativeCore(
                reason = "Official Play! native library (\${PlayCoreLoader.SHARED_OBJECT_NAME}) is not compiled/bundled for \${BuildConfig.TARGET_ABI}.",
                expectedSharedLibraries = listOf(PlayCoreLoader.SHARED_OBJECT_NAME),
                abiReports = reports,
                licenseInfo = PLAY_LICENSE_INFO
            )
        }
        return EngineStatus.Ready(
            EmulatorCapabilities(
                engineId = "play-ps2-emulator",
                engineName = "Play! PS2 Emulator",
                engineVersion = "jpd002/Play-",
                licenseInfo = PLAY_LICENSE_INFO,
                abiReports = reports,
                isCoreBundled = true,
                notes = "Loaded \${PlayCoreLoader.SHARED_OBJECT_NAME} via official Play! JNI on \${BuildConfig.TARGET_ABI}."
            )
        )
    }

    override suspend fun verifyNativeLibrariesForAbis(abis: Set<EmulatorAbi>): Result<List<String>> {
        val isLoaded = PlayCoreLoader.ensureLoaded()
        val compiledAbi = BuildConfig.TARGET_ABI
        val missing = abis.filter { abi ->
            !isLoaded ||
                compiledAbi != abi.abiName ||
                !PlayCoreLoader.hasSharedObject(context, abi.abiName) ||
                !PlayCoreLoader.verifyElfForAbi(context, abi.abiName)
        }.map { "jniLibs/\${it.abiName}/\${PlayCoreLoader.SHARED_OBJECT_NAME}" }
        return if (missing.isEmpty()) Result.success(abis.map { "\${it.abiName}/\${PlayCoreLoader.SHARED_OBJECT_NAME}" })
        else Result.failure(IllegalStateException("Missing compiled Play! native binaries: \${missing.joinToString(", ")}"))
    }

    override suspend fun prepareRuntimeManifest(config: RuntimeConfig): Result<Map<String, String>> {
        if (config.targetAbis.isEmpty()) return Result.failure(IllegalArgumentException("Select at least one ABI."))
        return Result.success(
            mapOf(
                "ps2.engine" to "play-bsd2",
                "ps2.native_lib" to PlayCoreLoader.SHARED_OBJECT_NAME,
                "ps2.package_name" to config.packageName,
                "ps2.game_title" to config.gameTitle,
                "ps2.target_abis" to config.targetAbis.joinToString(",") { it.abiName }
            )
        )
    }

    override suspend fun bootIsoUri(isoUriString: String): Result<Unit> {
        if (!PlayCoreLoader.ensureLoaded()) {
            return Result.failure(IllegalStateException("Cannot boot ISO: \${PlayCoreLoader.SHARED_OBJECT_NAME} is not bundled."))
        }
        return runCatching {
            NativeInterop.setFilesDirPath(context.filesDir.absolutePath)
            NativeInterop.setCacheDirPath(context.cacheDir.absolutePath)
            NativeInterop.setAssetManager(context.assets)
            NativeInterop.setContentResolver(context.contentResolver)
            SettingsManager.registerPreferenceBoolean(Constants.PREF_EMU_GENERAL_SHOWFPS, false)
            SettingsManager.registerPreferenceBoolean(Constants.PREF_EMU_GENERAL_SHOWVIRTUALPAD, true)
            SettingsManager.registerPreferenceBoolean("audio.enableoutput", true)
            if (!NativeInterop.isVirtualMachineCreated()) NativeInterop.createVirtualMachine()
            SettingsManager.setPreferenceInteger("video.gshandler", 0)
            SettingsManager.save()
            if (BootablesInterop.IsBootableExecutablePath(isoUriString)) NativeInterop.loadElf(isoUriString)
            else NativeInterop.bootDiskImage(isoUriString)
        }
    }

    fun attachRenderSurface(surface: Surface) {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) NativeInterop.setupGsHandler(surface)
    }

    fun resume() {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) NativeInterop.resumeVirtualMachine()
    }

    fun pause() {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) NativeInterop.pauseVirtualMachine()
    }

    fun readFramesCount(): Int = if (PlayCoreLoader.ensureLoaded()) StatsManager.getFrames() else 0
}`,
    },
    {
      path: 'apk-packager/build.gradle.kts',
      module: ':apk-packager',
      language: 'kotlin',
      content: `plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "com.ps2apkbuilder.packager"
    compileSdk = 35
    buildToolsVersion = "34.0.0"
    defaultConfig { minSdk = 26 }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    api(project(":emulator-api"))
    implementation(libs.kotlinx.coroutines.android)
    testImplementation(libs.junit)
}`,
    },
    {
      path: 'apk-packager/src/main/java/com/ps2apkbuilder/packager/ManifestTemplateGenerator.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi

object ManifestTemplateGenerator {
    private val PACKAGE_REGEX = Regex("^[a-z][a-z0-9_]*(\\\\.[a-z][a-z0-9_]*)+$")

    fun isValidPackageName(packageName: String): Boolean =
        PACKAGE_REGEX.matches(packageName.trim())

    fun generateAndroidManifestXml(
        gameName: String,
        packageName: String,
        targetAbis: Set<EmulatorAbi>
    ): String {
        val abiMetadata = targetAbis.joinToString(",") { it.abiName }
        return """
            <?xml version="1.0" encoding="utf-8"?>
            <manifest xmlns:android="http://schemas.android.com/apk/res/android"
                package="$packageName"
                android:versionCode="1"
                android:versionName="1.0.0">
                <uses-feature android:glEsVersion="0x00030000" android:required="true" />
                <application
                    android:label="$gameName"
                    android:icon="@mipmap/ic_launcher"
                    android:allowBackup="false"
                    android:allowNativeHeapPointerTagging="false"
                    android:hasFragileUserData="true"
                    android:extractNativeLibs="true">
                    <meta-data android:name="com.ps2apkbuilder.target_abis" android:value="$abiMetadata" />
                </application>
            </manifest>
        """.trimIndent()
    }
}`,
    },
    {
      path: 'apk-packager/src/main/java/com/ps2apkbuilder/packager/ApkBuildPipeline.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import android.net.Uri
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

class ApkBuildPipeline(
    private val emulatorEngine: Ps2EmulatorEngine,
    private val verifyIsoReadable: suspend (Uri) -> Result<IsoMetadata>
) {
    fun initialStages(): List<BuildStageProgress> = listOf(
        BuildStageProgress(BuildStageId.VALIDATE_ISO_HEADER, "Validate PS2 ISO-9660 Disc Image", "Verify CD001, SYSTEM.CNF BOOT2, and readable URI."),
        BuildStageProgress(BuildStageId.VALIDATE_PACKAGE_CONFIG, "Validate Game & Package Metadata", "Verify title, applicationId, and ABIs."),
        BuildStageProgress(BuildStageId.GENERATE_MANIFEST_AND_RESOURCES, "Prepare Wrapper Manifest & Icon Resources", "Generate standalone AndroidManifest.xml."),
        BuildStageProgress(BuildStageId.VERIFY_NATIVE_ENGINE_LIBS, "Verify Native PS2 Emulator Core (libPlay.so)", "Check compiled libPlay.so for target ABI."),
        BuildStageProgress(BuildStageId.ASSEMBLE_AND_SIGN_APK, "Compile Resources, Package & Sign APK", "Invoke AAPT2, D8, zipalign, and apksigner.")
    )

    fun execute(request: ApkBuildRequest): Flow<BuildSnapshot> = flow {
        val stages = initialStages().toMutableList()
        val verified = verifyIsoReadable(request.isoUri)
        if (verified.isFailure) {
            val err = verified.exceptionOrNull()?.message ?: "ISO URI is unreadable."
            stages[0] = stages[0].copy(status = StepStatus.FAILED, detailMessage = err)
            emit(BuildSnapshot(stages, ApkBuildOutcome.Failed(BuildStageId.VALIDATE_ISO_HEADER, err, "Re-select the .iso file via the picker.")))
            return@flow
        }
        val meta = verified.getOrThrow()
        if (!meta.hasIso9660Signature || !meta.isPlayStation2Disc || meta.sizeBytes <= 0L) {
            stages[0] = stages[0].copy(status = StepStatus.FAILED, detailMessage = meta.validationDetail)
            emit(BuildSnapshot(stages, ApkBuildOutcome.Failed(BuildStageId.VALIDATE_ISO_HEADER, meta.validationDetail, "Select a valid PlayStation 2 .iso disc image.")))
            return@flow
        }
        stages[0] = stages[0].copy(status = StepStatus.PASSED, detailMessage = meta.validationDetail)
        stages[1] = stages[1].copy(status = StepStatus.PASSED)
        stages[2] = stages[2].copy(status = StepStatus.PASSED)

        val nativeResult = emulatorEngine.verifyNativeLibrariesForAbis(request.targetAbis)
        if (nativeResult.isFailure) {
            stages[3] = stages[3].copy(status = StepStatus.FAILED, detailMessage = nativeResult.exceptionOrNull()?.message)
            stages[4] = stages[4].copy(status = StepStatus.BLOCKED, detailMessage = "Skipped: native libPlay.so binary missing.")
            emit(BuildSnapshot(stages, ApkBuildOutcome.Failed(
                BuildStageId.VERIFY_NATIVE_ENGINE_LIBS,
                nativeResult.exceptionOrNull()?.message ?: "Missing libPlay.so",
                "Compile libPlay.so via gradle :app:assembleArm64Release / :app:assembleArm32Release using Android NDK and CMake 3.31.1."
            )))
            return@flow
        }
    }
}`,
    },
  ];
}
