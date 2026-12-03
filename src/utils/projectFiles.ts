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
    inputs:
      game_name:
        description: 'Android application display label'
        required: false
        default: 'PS2 APK Builder'
        type: string
      application_id:
        description: 'Android applicationId (reverse-domain)'
        required: false
        default: 'com.ps2apkbuilder.app'
        type: string
      target_abi:
        description: 'Target ABI (both, arm64-v8a, or armeabi-v7a)'
        required: false
        default: 'both'
        type: choice
        options:
          - both
          - arm64-v8a
          - armeabi-v7a
      iso_boot_target:
        description: 'Validated PS2 disc serial / BOOT2 identifier'
        required: false
        default: ''
        type: string
      signing_mode:
        description: 'APK signing mode (ephemeral-release or debug)'
        required: false
        default: 'ephemeral-release'
        type: choice
        options:
          - ephemeral-release
          - debug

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
    if: \${{ github.event_name != 'workflow_dispatch' || inputs.target_abi == 'both' || inputs.target_abi == 'arm64-v8a' }}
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

          SDKMANAGER_BIN="$(command -v sdkmanager || true)"
          if [ -z "$SDKMANAGER_BIN" ]; then
            SDKMANAGER_BIN="$(find "$SDK_ROOT/cmdline-tools" -maxdepth 3 -type f -name sdkmanager | head -n 1 || true)"
          fi
          if [ -z "$SDKMANAGER_BIN" ] || [ ! -x "$SDKMANAGER_BIN" ]; then
            echo "ERROR: sdkmanager executable not found under $SDK_ROOT" | tee -a "$LOG_FILE"
            exit 1
          fi
          echo "SDKMANAGER_BIN=$SDKMANAGER_BIN" >> "$GITHUB_ENV"

          {
            echo "--- Java Version ---"
            java -version 2>&1
            javac -version 2>&1
            echo "--- Accepting Android SDK Licenses (non-interactive) ---"
            echo "Using sdkmanager: $SDKMANAGER_BIN"
          } | tee -a "$LOG_FILE"

          set +o pipefail
          yes | "$SDKMANAGER_BIN" --licenses 2>&1 | tee -a "$LOG_FILE"
          LICENSE_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          if [ "$LICENSE_EXIT" -ne 0 ]; then
            echo "ERROR: sdkmanager --licenses failed with exit code $LICENSE_EXIT" | tee -a "$LOG_FILE"
            exit "$LICENSE_EXIT"
          fi

          echo "--- Verifying All Required Android SDK Licenses Are Accepted ---" | tee -a "$LOG_FILE"
          set +o pipefail
          printf 'n\\n' | "$SDKMANAGER_BIN" --licenses > /tmp/arm64-license-verify.txt 2>&1
          VERIFY_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          cat /tmp/arm64-license-verify.txt | tee -a "$LOG_FILE"
          ls -la "$SDK_ROOT/licenses" 2>&1 | tee -a "$LOG_FILE" || true

          if [ "$VERIFY_EXIT" -ne 0 ] || grep -qiE 'not accepted|Review licenses' /tmp/arm64-license-verify.txt; then
            echo "ERROR: Required Android SDK licenses were not accepted." | tee -a "$LOG_FILE"
            exit 1
          fi

      - name: Install and verify Android SDK 35, Build Tools 34.0.0, NDK 25.2.9519653, and CMake 3.31.1
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"

          echo "--- Installing Android SDK / NDK / CMake packages ---" | tee -a "$LOG_FILE"
          "$SDKMANAGER_BIN" \\
            "platform-tools" \\
            "platforms;android-\${{ env.ANDROID_COMPILE_SDK }}" \\
            "build-tools;\${{ env.ANDROID_BUILD_TOOLS_VERSION }}" \\
            "ndk;\${{ env.ANDROID_NDK_VERSION }}" \\
            "cmake;\${{ env.ANDROID_CMAKE_VERSION }}" < /dev/null 2>&1 | tee -a "$LOG_FILE"

          test -d "$SDK_ROOT/platform-tools"
          test -d "$SDK_ROOT/platforms/android-\${{ env.ANDROID_COMPILE_SDK }}"
          test -d "$BUILD_TOOLS_DIR"
          test -x "$BUILD_TOOLS_DIR/aapt2"
          test -x "$BUILD_TOOLS_DIR/d8"
          test -x "$BUILD_TOOLS_DIR/zipalign"
          test -x "$BUILD_TOOLS_DIR/apksigner"
          test -d "$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}"
          test -d "$SDK_ROOT/cmake/\${{ env.ANDROID_CMAKE_VERSION }}"

          {
            echo "--- Verified Android Toolchain ---"
            "$BUILD_TOOLS_DIR/aapt2" version
            "$BUILD_TOOLS_DIR/apksigner" version
            "$SDK_ROOT/cmake/\${{ env.ANDROID_CMAKE_VERSION }}/bin/cmake" --version
          } 2>&1 | tee -a "$LOG_FILE"

      - name: Initialize official Play! repository and 14 recursive submodules
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          chmod +x scripts/setup_play_submodule.sh
          ./scripts/setup_play_submodule.sh 2>&1 | tee -a "$LOG_FILE"
          test -f third_party/Play-/CMakeLists.txt
          test -f third_party/Play-/GameConfig.xml

      - name: Set up Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Build ARM64 Release APK (:app:assembleArm64Release)
        shell: bash
        working-directory: android-project
        env:
          INPUT_GAME_NAME: \${{ inputs.game_name }}
          INPUT_APP_ID: \${{ inputs.application_id }}
          INPUT_TARGET_ABI: \${{ inputs.target_abi }}
          INPUT_ISO_BOOT_TARGET: \${{ inputs.iso_boot_target }}
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          GRADLE_ARGS=("-PplayNdkVersion=\${{ env.ANDROID_NDK_VERSION }}")

          if [ "\${{ github.event_name }}" = "workflow_dispatch" ]; then
            SAFE_APP_ID="\${INPUT_APP_ID:-com.ps2apkbuilder.app}"
            if ! [[ "$SAFE_APP_ID" =~ ^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$ ]]; then
              echo "ERROR: Invalid application_id input '$SAFE_APP_ID'" | tee -a "$LOG_FILE"
              exit 1
            fi
            EXACT_ID="false"
            if [ "\${INPUT_TARGET_ABI:-both}" = "arm64-v8a" ]; then
              EXACT_ID="true"
            fi
            GRADLE_ARGS+=("-Pps2AppId=$SAFE_APP_ID" "-Pps2ExactAppId=$EXACT_ID")
            if [ -n "\${INPUT_GAME_NAME:-}" ]; then
              GRADLE_ARGS+=("-Pps2GameName=$INPUT_GAME_NAME")
            fi
            if [ -n "\${INPUT_ISO_BOOT_TARGET:-}" ]; then
              GRADLE_ARGS+=("-Pps2IsoBootTarget=$INPUT_ISO_BOOT_TARGET")
            fi
          fi

          echo "--- Running :app:assembleArm64Release ---" | tee -a "$LOG_FILE"
          gradle :app:assembleArm64Release \\
            "\${GRADLE_ARGS[@]}" \\
            --no-daemon \\
            --stacktrace \\
            --info 2>&1 | tee -a "$LOG_FILE"

      - name: Align, sign, and verify ARM64 APK + libPlay.so ELF/JNI
        id: verify_apk
        if: success()
        shell: bash
        working-directory: android-project
        env:
          INPUT_APP_ID: \${{ inputs.application_id }}
          INPUT_TARGET_ABI: \${{ inputs.target_abi }}
          INPUT_SIGNING_MODE: \${{ inputs.signing_mode }}
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-arm64-v8a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"

          RAW_APK=$(find app/build/outputs/apk/arm64/release -maxdepth 1 -type f -name '*.apk' | head -n 1 || true)
          if [ -z "$RAW_APK" ] || [ ! -f "$RAW_APK" ]; then
            echo "ERROR: No ARM64 release APK generated under android-project/app/build/outputs/apk/arm64/release/" | tee -a "$LOG_FILE"
            exit 1
          fi

          KEYSTORE_PATH="/tmp/ps2-ci-release-arm64.p12"
          KEY_PASS="$(openssl rand -hex 24)"
          SIGN_ALIAS="ps2apkbuilder"
          SIGN_DNAME="CN=PS2 APK Builder CI, O=PS2APKBuilder, C=US"
          if [ "\${INPUT_SIGNING_MODE:-ephemeral-release}" = "debug" ]; then
            SIGN_ALIAS="androiddebugkey"
            SIGN_DNAME="CN=Android Debug, O=Android, C=US"
          fi
          rm -f "$KEYSTORE_PATH"
          keytool -genkeypair -v \\
            -storetype PKCS12 \\
            -keystore "$KEYSTORE_PATH" \\
            -storepass "$KEY_PASS" \\
            -keypass "$KEY_PASS" \\
            -alias "$SIGN_ALIAS" \\
            -keyalg RSA \\
            -keysize 2048 \\
            -validity 3650 \\
            -dname "$SIGN_DNAME" >> "$LOG_FILE" 2>&1

          ALIGNED_APK="/tmp/ps2-apk-builder-arm64-v8a-aligned.apk"
          FINAL_APK="\${GITHUB_WORKSPACE}/android-project/dist/ps2-apk-builder-arm64-v8a.apk"
          rm -f "$ALIGNED_APK" "$FINAL_APK"

          "$BUILD_TOOLS_DIR/zipalign" -p -f 4 "$RAW_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          if ! "$BUILD_TOOLS_DIR/zipalign" -c -v 4 "$ALIGNED_APK" >> "$LOG_FILE" 2>&1; then
            echo "ERROR: Pre-sign zipalign verification failed for $ALIGNED_APK" | tee -a "$LOG_FILE"
            tail -n 30 "$LOG_FILE"
            exit 1
          fi

          "$BUILD_TOOLS_DIR/apksigner" sign \\
            --ks "$KEYSTORE_PATH" \\
            --ks-pass "pass:$KEY_PASS" \\
            --ks-key-alias "$SIGN_ALIAS" \\
            --key-pass "pass:$KEY_PASS" \\
            --v1-signing-enabled true \\
            --v2-signing-enabled true \\
            --v3-signing-enabled true \\
            --out "$FINAL_APK" \\
            "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"

          rm -f "$KEYSTORE_PATH" "$ALIGNED_APK"

          echo "--- Verifying Signed APK Signature and AAPT2 Badging ---" | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/apksigner" verify --verbose --print-certs "$FINAL_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/aapt2" dump badging "$FINAL_APK" > /tmp/arm64-badging.txt
          cat /tmp/arm64-badging.txt | tee -a "$LOG_FILE"

          EXPECTED_PKG="com.ps2apkbuilder.app.arm64"
          if [ "\${{ github.event_name }}" = "workflow_dispatch" ] && [ -n "\${INPUT_APP_ID:-}" ]; then
            if [ "\${INPUT_TARGET_ABI:-both}" = "arm64-v8a" ]; then
              EXPECTED_PKG="$INPUT_APP_ID"
            else
              EXPECTED_PKG="\${INPUT_APP_ID}.arm64"
            fi
          fi

          if ! grep -q "package: name='\${EXPECTED_PKG}'" /tmp/arm64-badging.txt; then
            echo "ERROR: Missing expected package name '\${EXPECTED_PKG}' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "native-code: 'arm64-v8a'" /tmp/arm64-badging.txt; then
            echo "ERROR: Missing expected native-code 'arm64-v8a' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "application-icon" /tmp/arm64-badging.txt; then
            echo "ERROR: Missing application-icon in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "launchable-activity: name='com.ps2apkbuilder.app.MainActivity'" /tmp/arm64-badging.txt; then
            echo "ERROR: Missing launchable-activity 'com.ps2apkbuilder.app.MainActivity' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi

          ICON_PATH=$(grep -E "application-icon|application: " /tmp/arm64-badging.txt | grep -oE "res/[^']+" | head -n 1 || true)
          if [ -z "$ICON_PATH" ]; then
            echo "ERROR: Could not extract compiled res/ icon path from aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi

          unzip -l "$FINAL_APK" > /tmp/arm64-apk-contents.txt
          {
            echo "--- Generated Signed ARM64 APK: $FINAL_APK ---"
            ls -lh "$FINAL_APK"
            cat /tmp/arm64-apk-contents.txt
          } 2>&1 | tee -a "$LOG_FILE"

          for required_entry in "classes.dex" "resources.arsc" "$ICON_PATH" "lib/arm64-v8a/libPlay.so" "assets/GameConfig.xml"; do
            if ! grep -Fq "$required_entry" /tmp/arm64-apk-contents.txt; then
              echo "ERROR: Required APK entry missing from $FINAL_APK: $required_entry" | tee -a "$LOG_FILE"
              exit 1
            fi
          done
          if grep -q "lib/armeabi-v7a/libPlay.so" /tmp/arm64-apk-contents.txt; then
            echo "ERROR: Unexpected armeabi-v7a libPlay.so bundled in ARM64 APK" | tee -a "$LOG_FILE"
            exit 1
          fi

          mkdir -p "\${GITHUB_WORKSPACE}/build-logs/verified-libs/arm64-v8a"
          SO_PATH="\${GITHUB_WORKSPACE}/build-logs/verified-libs/arm64-v8a/libPlay.so"
          unzip -p "$FINAL_APK" "lib/arm64-v8a/libPlay.so" > "$SO_PATH"
          if [ ! -s "$SO_PATH" ]; then
            echo "ERROR: Extracted lib/arm64-v8a/libPlay.so is empty" | tee -a "$LOG_FILE"
            exit 1
          fi

          NDK_LLVM_BIN="$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}/toolchains/llvm/prebuilt/linux-x86_64/bin"
          NM_BIN="$NDK_LLVM_BIN/llvm-nm"
          if [ ! -x "$NM_BIN" ]; then
            NM_BIN="$(command -v nm)"
          fi

          readelf -h "$SO_PATH" > /tmp/arm64-elf-header.txt
          readelf --dyn-syms -W "$SO_PATH" > /tmp/arm64-elf-dynsyms.txt
          "$NM_BIN" -D --defined-only "$SO_PATH" > /tmp/arm64-elf-nm.txt

          {
            echo "--- [arm64-v8a] Verifying lib/arm64-v8a/libPlay.so ELF Header & JNI Exports ---"
            ls -lh "$SO_PATH"
            file "$SO_PATH"
            cat /tmp/arm64-elf-header.txt
            echo "--- [arm64-v8a] Exported Play! JNI Symbols (readelf --dyn-syms) ---"
            grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm64-elf-dynsyms.txt || true
            echo "--- [arm64-v8a] Exported Play! JNI Symbols (nm -D --defined-only) ---"
            grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm64-elf-nm.txt || true
          } 2>&1 | tee -a "$LOG_FILE"

          if ! grep -qE 'Class:[[:space:]]+ELF64' /tmp/arm64-elf-header.txt || \\
             ! grep -qE 'Type:[[:space:]]+DYN' /tmp/arm64-elf-header.txt || \\
             ! grep -qE 'Machine:[[:space:]]+AArch64' /tmp/arm64-elf-header.txt; then
            echo "ERROR [arm64-v8a]: libPlay.so failed ELF64 / DYN / AArch64 header verification" | tee -a "$LOG_FILE"
            exit 1
          fi

          echo "--- [arm64-v8a] Checking Required Play! JNI Entry Points ---" | tee -a "$LOG_FILE"
          MISSING_SYMS=""
          MISSING_COUNT=0
          for sym in \\
            JNI_OnLoad \\
            Java_com_virtualapplications_play_NativeInterop_setFilesDirPath \\
            Java_com_virtualapplications_play_NativeInterop_setCacheDirPath \\
            Java_com_virtualapplications_play_NativeInterop_setAssetManager \\
            Java_com_virtualapplications_play_NativeInterop_setContentResolver \\
            Java_com_virtualapplications_play_NativeInterop_createVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_isVirtualMachineCreated \\
            Java_com_virtualapplications_play_NativeInterop_bootDiskImage \\
            Java_com_virtualapplications_play_NativeInterop_loadElf \\
            Java_com_virtualapplications_play_NativeInterop_setupGsHandler \\
            Java_com_virtualapplications_play_NativeInterop_resumeVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_pauseVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_saveState \\
            Java_com_virtualapplications_play_NativeInterop_loadState \\
            Java_com_virtualapplications_play_NativeInterop_notifyPreferencesChanged \\
            Java_com_virtualapplications_play_BootablesInterop_IsBootableExecutablePath \\
            Java_com_virtualapplications_play_BootablesInterop_getBootables \\
            Java_com_virtualapplications_play_InputManager_setButtonState \\
            Java_com_virtualapplications_play_InputManager_setAxisState \\
            Java_com_virtualapplications_play_InputManager_getVirtualPadItems \\
            Java_com_virtualapplications_play_SettingsManager_save \\
            Java_com_virtualapplications_play_SettingsManager_registerPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_getPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_setPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_getPreferenceInteger \\
            Java_com_virtualapplications_play_SettingsManager_setPreferenceInteger \\
            Java_com_virtualapplications_play_StatsManager_getFrames \\
            Java_com_virtualapplications_play_StatsManager_getDrawCalls \\
            Java_com_virtualapplications_play_StatsManager_clearStats \\
            Java_com_virtualapplications_play_StatsManager_isProfiling \\
            Java_com_virtualapplications_play_StatsManager_getProfilingInfo; do
            if grep -Eq "FUNC[[:space:]]+(GLOBAL|WEAK)[[:space:]]+(DEFAULT|PROTECTED)[[:space:]]+[0-9]+[[:space:]]+\${sym}([[:space:]@]|$)" /tmp/arm64-elf-dynsyms.txt || \\
               grep -Eq "[[:space:]][TW][[:space:]]+\${sym}$" /tmp/arm64-elf-nm.txt; then
              echo "[arm64-v8a] JNI symbol FOUND: $sym" | tee -a "$LOG_FILE"
            else
              echo "[arm64-v8a] JNI symbol MISSING: $sym" | tee -a "$LOG_FILE"
              MISSING_SYMS="$MISSING_SYMS $sym"
              MISSING_COUNT=$((MISSING_COUNT + 1))
            fi
          done

          if [ "$MISSING_COUNT" -gt 0 ]; then
            echo "ERROR [arm64-v8a]: JNI symbol verification failed ($MISSING_COUNT missing):$MISSING_SYMS" | tee -a "$LOG_FILE"
            exit 1
          fi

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
    if: \${{ github.event_name != 'workflow_dispatch' || inputs.target_abi == 'both' || inputs.target_abi == 'armeabi-v7a' }}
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

          SDKMANAGER_BIN="$(command -v sdkmanager || true)"
          if [ -z "$SDKMANAGER_BIN" ]; then
            SDKMANAGER_BIN="$(find "$SDK_ROOT/cmdline-tools" -maxdepth 3 -type f -name sdkmanager | head -n 1 || true)"
          fi
          if [ -z "$SDKMANAGER_BIN" ] || [ ! -x "$SDKMANAGER_BIN" ]; then
            echo "ERROR: sdkmanager executable not found under $SDK_ROOT" | tee -a "$LOG_FILE"
            exit 1
          fi
          echo "SDKMANAGER_BIN=$SDKMANAGER_BIN" >> "$GITHUB_ENV"

          {
            echo "--- Java Version ---"
            java -version 2>&1
            javac -version 2>&1
            echo "--- Accepting Android SDK Licenses (non-interactive) ---"
            echo "Using sdkmanager: $SDKMANAGER_BIN"
          } | tee -a "$LOG_FILE"

          set +o pipefail
          yes | "$SDKMANAGER_BIN" --licenses 2>&1 | tee -a "$LOG_FILE"
          LICENSE_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          if [ "$LICENSE_EXIT" -ne 0 ]; then
            echo "ERROR: sdkmanager --licenses failed with exit code $LICENSE_EXIT" | tee -a "$LOG_FILE"
            exit "$LICENSE_EXIT"
          fi

          echo "--- Verifying All Required Android SDK Licenses Are Accepted ---" | tee -a "$LOG_FILE"
          set +o pipefail
          printf 'n\\n' | "$SDKMANAGER_BIN" --licenses > /tmp/arm32-license-verify.txt 2>&1
          VERIFY_EXIT="\${PIPESTATUS[1]}"
          set -o pipefail

          cat /tmp/arm32-license-verify.txt | tee -a "$LOG_FILE"
          ls -la "$SDK_ROOT/licenses" 2>&1 | tee -a "$LOG_FILE" || true

          if [ "$VERIFY_EXIT" -ne 0 ] || grep -qiE 'not accepted|Review licenses' /tmp/arm32-license-verify.txt; then
            echo "ERROR: Required Android SDK licenses were not accepted." | tee -a "$LOG_FILE"
            exit 1
          fi

      - name: Install and verify Android SDK 35, Build Tools 34.0.0, NDK 25.2.9519653, and CMake 3.31.1
        shell: bash
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"

          echo "--- Installing Android SDK / NDK / CMake packages ---" | tee -a "$LOG_FILE"
          "$SDKMANAGER_BIN" \\
            "platform-tools" \\
            "platforms;android-\${{ env.ANDROID_COMPILE_SDK }}" \\
            "build-tools;\${{ env.ANDROID_BUILD_TOOLS_VERSION }}" \\
            "ndk;\${{ env.ANDROID_NDK_VERSION }}" \\
            "cmake;\${{ env.ANDROID_CMAKE_VERSION }}" < /dev/null 2>&1 | tee -a "$LOG_FILE"

          test -d "$SDK_ROOT/platform-tools"
          test -d "$SDK_ROOT/platforms/android-\${{ env.ANDROID_COMPILE_SDK }}"
          test -d "$BUILD_TOOLS_DIR"
          test -x "$BUILD_TOOLS_DIR/aapt2"
          test -x "$BUILD_TOOLS_DIR/d8"
          test -x "$BUILD_TOOLS_DIR/zipalign"
          test -x "$BUILD_TOOLS_DIR/apksigner"
          test -d "$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}"
          test -d "$SDK_ROOT/cmake/\${{ env.ANDROID_CMAKE_VERSION }}"

          {
            echo "--- Verified Android Toolchain ---"
            "$BUILD_TOOLS_DIR/aapt2" version
            "$BUILD_TOOLS_DIR/apksigner" version
            "$SDK_ROOT/cmake/\${{ env.ANDROID_CMAKE_VERSION }}/bin/cmake" --version
          } 2>&1 | tee -a "$LOG_FILE"

      - name: Initialize official Play! repository and 14 recursive submodules
        shell: bash
        working-directory: android-project
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          chmod +x scripts/setup_play_submodule.sh
          ./scripts/setup_play_submodule.sh 2>&1 | tee -a "$LOG_FILE"
          test -f third_party/Play-/CMakeLists.txt
          test -f third_party/Play-/GameConfig.xml

      - name: Set up Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Build ARM32 Release APK (:app:assembleArm32Release)
        shell: bash
        working-directory: android-project
        env:
          INPUT_GAME_NAME: \${{ inputs.game_name }}
          INPUT_APP_ID: \${{ inputs.application_id }}
          INPUT_TARGET_ABI: \${{ inputs.target_abi }}
          INPUT_ISO_BOOT_TARGET: \${{ inputs.iso_boot_target }}
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          GRADLE_ARGS=("-PplayNdkVersion=\${{ env.ANDROID_NDK_VERSION }}")

          if [ "\${{ github.event_name }}" = "workflow_dispatch" ]; then
            SAFE_APP_ID="\${INPUT_APP_ID:-com.ps2apkbuilder.app}"
            if ! [[ "$SAFE_APP_ID" =~ ^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$ ]]; then
              echo "ERROR: Invalid application_id input '$SAFE_APP_ID'" | tee -a "$LOG_FILE"
              exit 1
            fi
            EXACT_ID="false"
            if [ "\${INPUT_TARGET_ABI:-both}" = "armeabi-v7a" ]; then
              EXACT_ID="true"
            fi
            GRADLE_ARGS+=("-Pps2AppId=$SAFE_APP_ID" "-Pps2ExactAppId=$EXACT_ID")
            if [ -n "\${INPUT_GAME_NAME:-}" ]; then
              GRADLE_ARGS+=("-Pps2GameName=$INPUT_GAME_NAME")
            fi
            if [ -n "\${INPUT_ISO_BOOT_TARGET:-}" ]; then
              GRADLE_ARGS+=("-Pps2IsoBootTarget=$INPUT_ISO_BOOT_TARGET")
            fi
          fi

          echo "--- Running :app:assembleArm32Release ---" | tee -a "$LOG_FILE"
          gradle :app:assembleArm32Release \\
            "\${GRADLE_ARGS[@]}" \\
            --no-daemon \\
            --stacktrace \\
            --info 2>&1 | tee -a "$LOG_FILE"

      - name: Align, sign, and verify ARM32 APK + libPlay.so ELF/JNI
        id: verify_apk
        if: success()
        shell: bash
        working-directory: android-project
        env:
          INPUT_APP_ID: \${{ inputs.application_id }}
          INPUT_TARGET_ABI: \${{ inputs.target_abi }}
          INPUT_SIGNING_MODE: \${{ inputs.signing_mode }}
        run: |
          set -euo pipefail
          LOG_FILE="\${GITHUB_WORKSPACE}/build-logs/build-armeabi-v7a.log"
          SDK_ROOT="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          BUILD_TOOLS_DIR="$SDK_ROOT/build-tools/\${{ env.ANDROID_BUILD_TOOLS_VERSION }}"

          RAW_APK=$(find app/build/outputs/apk/arm32/release -maxdepth 1 -type f -name '*.apk' | head -n 1 || true)
          if [ -z "$RAW_APK" ] || [ ! -f "$RAW_APK" ]; then
            echo "ERROR: No ARM32 release APK generated under android-project/app/build/outputs/apk/arm32/release/" | tee -a "$LOG_FILE"
            exit 1
          fi

          KEYSTORE_PATH="/tmp/ps2-ci-release-arm32.p12"
          KEY_PASS="$(openssl rand -hex 24)"
          SIGN_ALIAS="ps2apkbuilder"
          SIGN_DNAME="CN=PS2 APK Builder CI, O=PS2APKBuilder, C=US"
          if [ "\${INPUT_SIGNING_MODE:-ephemeral-release}" = "debug" ]; then
            SIGN_ALIAS="androiddebugkey"
            SIGN_DNAME="CN=Android Debug, O=Android, C=US"
          fi
          rm -f "$KEYSTORE_PATH"
          keytool -genkeypair -v \\
            -storetype PKCS12 \\
            -keystore "$KEYSTORE_PATH" \\
            -storepass "$KEY_PASS" \\
            -keypass "$KEY_PASS" \\
            -alias "$SIGN_ALIAS" \\
            -keyalg RSA \\
            -keysize 2048 \\
            -validity 3650 \\
            -dname "$SIGN_DNAME" >> "$LOG_FILE" 2>&1

          ALIGNED_APK="/tmp/ps2-apk-builder-armeabi-v7a-aligned.apk"
          FINAL_APK="\${GITHUB_WORKSPACE}/android-project/dist/ps2-apk-builder-armeabi-v7a.apk"
          rm -f "$ALIGNED_APK" "$FINAL_APK"

          "$BUILD_TOOLS_DIR/zipalign" -p -f 4 "$RAW_APK" "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"
          if ! "$BUILD_TOOLS_DIR/zipalign" -c -v 4 "$ALIGNED_APK" >> "$LOG_FILE" 2>&1; then
            echo "ERROR: Pre-sign zipalign verification failed for $ALIGNED_APK" | tee -a "$LOG_FILE"
            tail -n 30 "$LOG_FILE"
            exit 1
          fi

          "$BUILD_TOOLS_DIR/apksigner" sign \\
            --ks "$KEYSTORE_PATH" \\
            --ks-pass "pass:$KEY_PASS" \\
            --ks-key-alias "$SIGN_ALIAS" \\
            --key-pass "pass:$KEY_PASS" \\
            --v1-signing-enabled true \\
            --v2-signing-enabled true \\
            --v3-signing-enabled true \\
            --out "$FINAL_APK" \\
            "$ALIGNED_APK" 2>&1 | tee -a "$LOG_FILE"

          rm -f "$KEYSTORE_PATH" "$ALIGNED_APK"

          echo "--- Verifying Signed APK Signature and AAPT2 Badging ---" | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/apksigner" verify --verbose --print-certs "$FINAL_APK" 2>&1 | tee -a "$LOG_FILE"
          "$BUILD_TOOLS_DIR/aapt2" dump badging "$FINAL_APK" > /tmp/arm32-badging.txt
          cat /tmp/arm32-badging.txt | tee -a "$LOG_FILE"

          EXPECTED_PKG="com.ps2apkbuilder.app.arm32"
          if [ "\${{ github.event_name }}" = "workflow_dispatch" ] && [ -n "\${INPUT_APP_ID:-}" ]; then
            if [ "\${INPUT_TARGET_ABI:-both}" = "armeabi-v7a" ]; then
              EXPECTED_PKG="$INPUT_APP_ID"
            else
              EXPECTED_PKG="\${INPUT_APP_ID}.arm32"
            fi
          fi

          if ! grep -q "package: name='\${EXPECTED_PKG}'" /tmp/arm32-badging.txt; then
            echo "ERROR: Missing expected package name '\${EXPECTED_PKG}' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "native-code: 'armeabi-v7a'" /tmp/arm32-badging.txt; then
            echo "ERROR: Missing expected native-code 'armeabi-v7a' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "application-icon" /tmp/arm32-badging.txt; then
            echo "ERROR: Missing application-icon in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi
          if ! grep -q "launchable-activity: name='com.ps2apkbuilder.app.MainActivity'" /tmp/arm32-badging.txt; then
            echo "ERROR: Missing launchable-activity 'com.ps2apkbuilder.app.MainActivity' in aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi

          ICON_PATH=$(grep -E "application-icon|application: " /tmp/arm32-badging.txt | grep -oE "res/[^']+" | head -n 1 || true)
          if [ -z "$ICON_PATH" ]; then
            echo "ERROR: Could not extract compiled res/ icon path from aapt2 badging output" | tee -a "$LOG_FILE"
            exit 1
          fi

          unzip -l "$FINAL_APK" > /tmp/arm32-apk-contents.txt
          {
            echo "--- Generated Signed ARM32 APK: $FINAL_APK ---"
            ls -lh "$FINAL_APK"
            cat /tmp/arm32-apk-contents.txt
          } 2>&1 | tee -a "$LOG_FILE"

          for required_entry in "classes.dex" "resources.arsc" "$ICON_PATH" "lib/armeabi-v7a/libPlay.so" "assets/GameConfig.xml"; do
            if ! grep -Fq "$required_entry" /tmp/arm32-apk-contents.txt; then
              echo "ERROR: Required APK entry missing from $FINAL_APK: $required_entry" | tee -a "$LOG_FILE"
              exit 1
            fi
          done
          if grep -q "lib/arm64-v8a/libPlay.so" /tmp/arm32-apk-contents.txt; then
            echo "ERROR: Unexpected arm64-v8a libPlay.so bundled in ARM32 APK" | tee -a "$LOG_FILE"
            exit 1
          fi

          mkdir -p "\${GITHUB_WORKSPACE}/build-logs/verified-libs/armeabi-v7a"
          SO_PATH="\${GITHUB_WORKSPACE}/build-logs/verified-libs/armeabi-v7a/libPlay.so"
          unzip -p "$FINAL_APK" "lib/armeabi-v7a/libPlay.so" > "$SO_PATH"
          if [ ! -s "$SO_PATH" ]; then
            echo "ERROR: Extracted lib/armeabi-v7a/libPlay.so is empty" | tee -a "$LOG_FILE"
            exit 1
          fi

          NDK_LLVM_BIN="$SDK_ROOT/ndk/\${{ env.ANDROID_NDK_VERSION }}/toolchains/llvm/prebuilt/linux-x86_64/bin"
          NM_BIN="$NDK_LLVM_BIN/llvm-nm"
          if [ ! -x "$NM_BIN" ]; then
            NM_BIN="$(command -v nm)"
          fi

          readelf -h "$SO_PATH" > /tmp/arm32-elf-header.txt
          readelf --dyn-syms -W "$SO_PATH" > /tmp/arm32-elf-dynsyms.txt
          "$NM_BIN" -D --defined-only "$SO_PATH" > /tmp/arm32-elf-nm.txt

          {
            echo "--- [armeabi-v7a] Verifying lib/armeabi-v7a/libPlay.so ELF Header & JNI Exports ---"
            ls -lh "$SO_PATH"
            file "$SO_PATH"
            cat /tmp/arm32-elf-header.txt
            echo "--- [armeabi-v7a] Exported Play! JNI Symbols (readelf --dyn-syms) ---"
            grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm32-elf-dynsyms.txt || true
            echo "--- [armeabi-v7a] Exported Play! JNI Symbols (nm -D --defined-only) ---"
            grep -E '(JNI_OnLoad|Java_com_virtualapplications_play_)' /tmp/arm32-elf-nm.txt || true
          } 2>&1 | tee -a "$LOG_FILE"

          if ! grep -qE 'Class:[[:space:]]+ELF32' /tmp/arm32-elf-header.txt || \\
             ! grep -qE 'Type:[[:space:]]+DYN' /tmp/arm32-elf-header.txt || \\
             ! grep -qE 'Machine:[[:space:]]+ARM' /tmp/arm32-elf-header.txt; then
            echo "ERROR [armeabi-v7a]: libPlay.so failed ELF32 / DYN / ARM header verification" | tee -a "$LOG_FILE"
            exit 1
          fi

          echo "--- [armeabi-v7a] Checking Required Play! JNI Entry Points ---" | tee -a "$LOG_FILE"
          MISSING_SYMS=""
          MISSING_COUNT=0
          for sym in \\
            JNI_OnLoad \\
            Java_com_virtualapplications_play_NativeInterop_setFilesDirPath \\
            Java_com_virtualapplications_play_NativeInterop_setCacheDirPath \\
            Java_com_virtualapplications_play_NativeInterop_setAssetManager \\
            Java_com_virtualapplications_play_NativeInterop_setContentResolver \\
            Java_com_virtualapplications_play_NativeInterop_createVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_isVirtualMachineCreated \\
            Java_com_virtualapplications_play_NativeInterop_bootDiskImage \\
            Java_com_virtualapplications_play_NativeInterop_loadElf \\
            Java_com_virtualapplications_play_NativeInterop_setupGsHandler \\
            Java_com_virtualapplications_play_NativeInterop_resumeVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_pauseVirtualMachine \\
            Java_com_virtualapplications_play_NativeInterop_saveState \\
            Java_com_virtualapplications_play_NativeInterop_loadState \\
            Java_com_virtualapplications_play_NativeInterop_notifyPreferencesChanged \\
            Java_com_virtualapplications_play_BootablesInterop_IsBootableExecutablePath \\
            Java_com_virtualapplications_play_BootablesInterop_getBootables \\
            Java_com_virtualapplications_play_InputManager_setButtonState \\
            Java_com_virtualapplications_play_InputManager_setAxisState \\
            Java_com_virtualapplications_play_InputManager_getVirtualPadItems \\
            Java_com_virtualapplications_play_SettingsManager_save \\
            Java_com_virtualapplications_play_SettingsManager_registerPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_getPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_setPreferenceBoolean \\
            Java_com_virtualapplications_play_SettingsManager_getPreferenceInteger \\
            Java_com_virtualapplications_play_SettingsManager_setPreferenceInteger \\
            Java_com_virtualapplications_play_StatsManager_getFrames \\
            Java_com_virtualapplications_play_StatsManager_getDrawCalls \\
            Java_com_virtualapplications_play_StatsManager_clearStats \\
            Java_com_virtualapplications_play_StatsManager_isProfiling \\
            Java_com_virtualapplications_play_StatsManager_getProfilingInfo; do
            if grep -Eq "FUNC[[:space:]]+(GLOBAL|WEAK)[[:space:]]+(DEFAULT|PROTECTED)[[:space:]]+[0-9]+[[:space:]]+\${sym}([[:space:]@]|$)" /tmp/arm32-elf-dynsyms.txt || \\
               grep -Eq "[[:space:]][TW][[:space:]]+\${sym}$" /tmp/arm32-elf-nm.txt; then
              echo "[armeabi-v7a] JNI symbol FOUND: $sym" | tee -a "$LOG_FILE"
            else
              echo "[armeabi-v7a] JNI symbol MISSING: $sym" | tee -a "$LOG_FILE"
              MISSING_SYMS="$MISSING_SYMS $sym"
              MISSING_COUNT=$((MISSING_COUNT + 1))
            fi
          done

          if [ "$MISSING_COUNT" -gt 0 ]; then
            echo "ERROR [armeabi-v7a]: JNI symbol verification failed ($MISSING_COUNT missing):$MISSING_SYMS" | tee -a "$LOG_FILE"
            exit 1
          fi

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

val ps2PackageRegex = Regex("^[a-z][a-z0-9_]*(\\\\.[a-z][a-z0-9_]*)+$")
val ps2AppIdProp = (project.findProperty("ps2AppId") as? String)
    ?.trim()
    ?.takeIf { ps2PackageRegex.matches(it) }
    ?: "com.ps2apkbuilder.app"
val ps2ExactAppId = ((project.findProperty("ps2ExactAppId") as? String)?.trim()?.equals("true", ignoreCase = true)) == true
val ps2GameNameProp = (project.findProperty("ps2GameName") as? String)
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
val ps2IsoBootTargetProp = (project.findProperty("ps2IsoBootTarget") as? String)
    ?.trim()
    .orEmpty()

android {
    namespace = "com.ps2apkbuilder.app"
    compileSdk = 35
    buildToolsVersion = "34.0.0"

    defaultConfig {
        applicationId = ps2AppIdProp
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        manifestPlaceholders["appLabel"] = ps2GameNameProp ?: "@string/app_name"
        manifestPlaceholders["isoBootTarget"] = ps2IsoBootTargetProp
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
            if (!ps2ExactAppId) {
                applicationIdSuffix = ".arm64"
            }
            versionNameSuffix = "-arm64-v8a"
            ndk {
                abiFilters += "arm64-v8a"
            }
        }
        create("arm32") {
            dimension = "abi"
            if (!ps2ExactAppId) {
                applicationIdSuffix = ".arm32"
            }
            versionNameSuffix = "-armeabi-v7a"
            ndk {
                abiFilters += "armeabi-v7a"
            }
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

    debugImplementation(libs.androidx.ui.tooling)
}`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      module: ':app',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />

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
        android:label="\${appLabel}"
        android:largeHeap="true"
        android:supportsRtl="true"
        android:theme="@style/Theme.PS2ApkBuilder">
        <meta-data
            android:name="com.ps2apkbuilder.iso_boot_target"
            android:value="\${isoBootTarget}" />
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

import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.i18n.appStringsFor
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.ui.screens.BuildPipelineScreen
import com.ps2apkbuilder.app.ui.screens.EngineArchitectureScreen
import com.ps2apkbuilder.app.ui.screens.ProjectConfigScreen
import com.ps2apkbuilder.app.ui.screens.SettingsScreen
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.app.ui.theme.resolveDarkTheme
import com.ps2apkbuilder.app.ui.viewmodel.BuilderViewModel

enum class BuilderTab {
    CONFIGURE,
    BUILD,
    ENGINE,
    SETTINGS
}

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val viewModel: BuilderViewModel = viewModel()
            val uiState by viewModel.uiState.collectAsState()
            val userSettings by viewModel.userSettings.collectAsState()

            val isDarkTheme = resolveDarkTheme(userSettings.themeMode)
            val strings = appStringsFor(userSettings.language)
            val layoutDirection = if (userSettings.language == AppLanguage.ARABIC) {
                LayoutDirection.Rtl
            } else {
                LayoutDirection.Ltr
            }

            DisposableEffect(isDarkTheme) {
                val barStyle = if (isDarkTheme) {
                    SystemBarStyle.dark(AndroidColor.TRANSPARENT)
                } else {
                    SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
                }
                enableEdgeToEdge(
                    statusBarStyle = barStyle,
                    navigationBarStyle = barStyle
                )
                onDispose {}
            }

            Ps2ApkBuilderTheme(themeMode = userSettings.themeMode) {
                CompositionLocalProvider(
                    LocalAppStrings provides strings,
                    LocalLayoutDirection provides layoutDirection
                ) {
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
                        if (uri != null) {
                            viewModel.onCustomIconSelected(uri)
                        }
                    }

                    Scaffold(
                        containerColor = MaterialTheme.colorScheme.background,
                        topBar = {
                            TopAppBar(
                                title = {
                                    Text(
                                        text = strings.appTitle,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                actions = {
                                    IconButton(onClick = { activeTab = BuilderTab.SETTINGS }) {
                                        Icon(
                                            imageVector = Icons.Outlined.Settings,
                                            contentDescription = strings.openSettingsDesc,
                                            tint = if (activeTab == BuilderTab.SETTINGS) {
                                                MaterialTheme.colorScheme.primary
                                            } else {
                                                MaterialTheme.colorScheme.onSurfaceVariant
                                            }
                                        )
                                    }
                                },
                                colors = TopAppBarDefaults.topAppBarColors(
                                    containerColor = MaterialTheme.colorScheme.background,
                                    titleContentColor = MaterialTheme.colorScheme.onBackground
                                )
                            )
                        },
                        bottomBar = {
                            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.CONFIGURE,
                                    onClick = { activeTab = BuilderTab.CONFIGURE },
                                    icon = { Icon(Icons.Outlined.Tune, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabConfigure,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.BUILD,
                                    onClick = { activeTab = BuilderTab.BUILD },
                                    icon = { Icon(Icons.Outlined.Build, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabBuild,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.ENGINE,
                                    onClick = { activeTab = BuilderTab.ENGINE },
                                    icon = { Icon(Icons.Outlined.Memory, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabEngine,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.SETTINGS,
                                    onClick = { activeTab = BuilderTab.SETTINGS },
                                    icon = { Icon(Icons.Outlined.Settings, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabSettings,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                            }
                        }
                    ) { innerPadding ->
                        when (activeTab) {
                            BuilderTab.CONFIGURE -> ProjectConfigScreen(
                                uiState = uiState,
                                onPickIsoClick = {
                                    // Android SAF MIME types for .iso files across OEM file managers
                                    isoPickerLauncher.launch(
                                        arrayOf(
                                            "application/x-iso9660-image",
                                            "application/octet-stream",
                                            "*/*"
                                        )
                                    )
                                },
                                onPickIconClick = {
                                    iconPickerLauncher.launch("image/*")
                                },
                                onClearIconClick = { viewModel.onCustomIconSelected(null) },
                                onGameNameChanged = viewModel::onGameNameChanged,
                                onPackageNameChanged = viewModel::onPackageNameChanged,
                                onAbiToggled = viewModel::onAbiToggled,
                                onNavigateToBuild = { activeTab = BuilderTab.BUILD },
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.BUILD -> BuildPipelineScreen(
                                uiState = uiState,
                                hasRemoteToken = userSettings.githubToken.isNotBlank(),
                                signingMode = userSettings.signingMode,
                                onRunBuildClick = viewModel::startBuild,
                                onResetBuildClick = viewModel::resetBuildStatus,
                                onOpenBackendSettings = { activeTab = BuilderTab.SETTINGS },
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.ENGINE -> EngineArchitectureScreen(
                                uiState = uiState,
                                onRefreshClick = viewModel::refreshEngineCapabilities,
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.SETTINGS -> SettingsScreen(
                                userSettings = userSettings,
                                uiState = uiState,
                                engineStatus = uiState.engineStatus,
                                compiledTargetAbi = viewModel.compiledTargetAbi,
                                onLanguageSelected = viewModel::setLanguage,
                                onThemeModeSelected = viewModel::setThemeMode,
                                onSaveRemoteBackend = viewModel::saveRemoteBackendSettings,
                                onClearGithubToken = viewModel::clearGithubToken,
                                onSigningModeSelected = viewModel::setSigningMode,
                                onTestConnection = viewModel::testRemoteBackendConnection,
                                modifier = Modifier.padding(innerPadding)
                            )
                        }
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
    val gameName: String = "",
    val packageName: String = "com.ps2game.",
    val packageNameError: String? = null,
    val customIconUri: Uri? = null,
    val targetAbis: Set<EmulatorAbi> = setOf(EmulatorAbi.ARM64_V8A, EmulatorAbi.ARMEABI_V7A),
    val engineStatus: EngineStatus? = null,
    val buildStages: List<BuildStageProgress> = emptyList(),
    val buildOutcome: ApkBuildOutcome = ApkBuildOutcome.Idle,
    val isTestingBackend: Boolean = false,
    val backendConnectionMessage: String? = null,
    val backendConnectionIsError: Boolean = false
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
import com.ps2apkbuilder.app.i18n.appStringsFor
import com.ps2apkbuilder.app.packager.RemoteGitHubActionsBackend
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.settings.AppThemeMode
import com.ps2apkbuilder.app.settings.SettingsRepository
import com.ps2apkbuilder.app.settings.UserSettings
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.IsoHeaderInspector
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.ndk.NativePs2EngineAdapter
import com.ps2apkbuilder.packager.ApkBuildBackend
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.ApkBuildPipeline
import com.ps2apkbuilder.packager.ApkBuildRequest
import com.ps2apkbuilder.packager.ApkSigningMode
import com.ps2apkbuilder.packager.BackendEvent
import com.ps2apkbuilder.packager.ManifestTemplateGenerator
import com.ps2apkbuilder.packager.RemoteBuildConfig
import com.ps2apkbuilder.packager.UnconfiguredBuildBackend
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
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

    private val settingsRepository = SettingsRepository(application)
    val userSettings: StateFlow<UserSettings> = settingsRepository.settingsFlow
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.Eagerly,
            initialValue = UserSettings()
        )

    private val nativeAdapter = NativePs2EngineAdapter(application)
    private val emulatorEngine: Ps2EmulatorEngine = nativeAdapter
    val compiledTargetAbi: String = nativeAdapter.compiledAbiName()

    private val remoteBackend = RemoteGitHubActionsBackend(application)
    private val unconfiguredBackend = UnconfiguredBuildBackend()

    private val routingBackend = object : ApkBuildBackend {
        override val isRemoteBackend: Boolean = true
        override val backendDisplayName: String = remoteBackend.backendDisplayName

        override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> =
            if (request.remoteConfig.hasToken()) {
                remoteBackend.buildAndVerifyApk(request)
            } else {
                unconfiguredBackend.buildAndVerifyApk(request)
            }
    }

    private val buildPipeline = ApkBuildPipeline(
        emulatorEngine = emulatorEngine,
        verifyIsoReadable = { uriStr -> inspectIsoUri(Uri.parse(uriStr)) },
        buildBackend = routingBackend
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
        restorePreservedIsoReference()
    }

    fun setLanguage(language: AppLanguage) {
        viewModelScope.launch {
            settingsRepository.setLanguage(language)
            _uiState.update { current ->
                current.copy(
                    packageNameError = if (current.packageNameError != null || current.packageName != "com.ps2game.") {
                        validatePackage(current.packageName, language)
                    } else {
                        null
                    }
                )
            }
        }
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch {
            settingsRepository.setThemeMode(mode)
        }
    }

    fun saveRemoteBackendSettings(owner: String, repo: String, branch: String, token: String?) {
        viewModelScope.launch {
            settingsRepository.setRemoteRepository(owner, repo, branch)
            if (token != null) {
                settingsRepository.setGithubToken(token)
            }
            _uiState.update {
                it.copy(
                    backendConnectionMessage = "Saved remote backend settings.",
                    backendConnectionIsError = false
                )
            }
        }
    }

    fun clearGithubToken() {
        viewModelScope.launch {
            settingsRepository.setGithubToken("")
            _uiState.update {
                it.copy(
                    backendConnectionMessage = "Cleared GitHub token from device storage.",
                    backendConnectionIsError = false
                )
            }
        }
    }

    fun setSigningMode(mode: ApkSigningMode) {
        viewModelScope.launch {
            settingsRepository.setSigningMode(mode)
        }
    }

    fun testRemoteBackendConnection(owner: String, repo: String, branch: String, token: String) {
        val config = RemoteBuildConfig(
            owner = owner.trim(),
            repo = repo.trim(),
            branch = branch.trim(),
            githubToken = token.trim()
        )
        _uiState.update {
            it.copy(
                isTestingBackend = true,
                backendConnectionMessage = null,
                backendConnectionIsError = false
            )
        }
        viewModelScope.launch {
            val result = remoteBackend.testConnection(config)
            result.onSuccess { summary ->
                _uiState.update {
                    it.copy(
                        isTestingBackend = false,
                        backendConnectionMessage = summary,
                        backendConnectionIsError = false
                    )
                }
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isTestingBackend = false,
                        backendConnectionMessage = err.message ?: "Connection failed.",
                        backendConnectionIsError = true
                    )
                }
            }
        }
    }

    private fun restorePreservedIsoReference() {
        val savedUriString = savedStateHandle.get<String>(KEY_ISO_URI) ?: return
        val restoredUri = runCatching { Uri.parse(savedUriString) }.getOrNull() ?: return
        onIsoSelected(restoredUri)
    }

    fun refreshEngineCapabilities() {
        viewModelScope.launch {
            val status = withContext(Dispatchers.IO) {
                emulatorEngine.inspectCapabilities()
            }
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
            val strings = appStringsFor(userSettings.value.language)
            val hasPersistableGrant = try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
                true
            } catch (_: SecurityException) {
                context.contentResolver.persistedUriPermissions.any {
                    it.uri == uri && it.isReadPermission
                }
            }

            val inspectionResult = inspectIsoUri(uri)
            inspectionResult.onSuccess { metadata ->
                savedStateHandle[KEY_ISO_URI] = uri.toString()

                val suggestedTitle = (metadata.volumeIdentifier
                    ?: metadata.displayName.substringBeforeLast("."))
                    .replace('_', ' ')
                    .trim()
                val slug = suggestedTitle
                    .lowercase()
                    .replace(Regex("[^a-z0-9]+"), "")
                    .ifEmpty { "ps2title" }

                val validationError = when {
                    !metadata.displayName.endsWith(".iso", ignoreCase = true) ->
                        String.format(strings.invalidExtensionError, metadata.displayName)
                    !metadata.hasIso9660Signature -> metadata.validationDetail
                    !metadata.isPlayStation2Disc -> metadata.validationDetail
                    else -> null
                }

                _uiState.update { current ->
                    val nextGameName = current.gameName.ifBlank { suggestedTitle }
                    val nextPackage = if (current.packageName == "com.ps2game.") {
                        "com.ps2game.$slug"
                    } else {
                        current.packageName
                    }
                    current.copy(
                        selectedIsoUri = uri,
                        selectedIsoMetadata = metadata,
                        hasPersistableIsoPermission = hasPersistableGrant,
                        isInspectingIso = false,
                        isoError = validationError,
                        gameName = nextGameName,
                        packageName = nextPackage,
                        packageNameError = validatePackage(nextPackage, userSettings.value.language)
                    )
                }
            }.onFailure { throwable ->
                val errorMessage = when (throwable) {
                    is SecurityException -> strings.isoPermissionDeniedError
                    is FileNotFoundException -> strings.isoNotFoundError
                    is IOException ->
                        "\${strings.isoIoErrorPrefix}: \${throwable.message ?: "unreadable stream"}."
                    else ->
                        throwable.message ?: strings.isoInspectFailedError
                }
                _uiState.update {
                    it.copy(
                        selectedIsoUri = null,
                        selectedIsoMetadata = null,
                        hasPersistableIsoPermission = false,
                        isInspectingIso = false,
                        isoError = errorMessage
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

            resolver.query(
                uri,
                arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
                null,
                null,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (nameIdx >= 0 && !cursor.isNull(nameIdx)) {
                        displayName = cursor.getString(nameIdx)
                    }
                    if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                        exactSize = cursor.getLong(sizeIdx)
                    }
                }
            }

            val doc = DocumentFile.fromSingleUri(context, uri)
            val resolvedName = displayName ?: doc?.name ?: uri.lastPathSegment ?: "unknown.iso"
            val resolvedPath = resolveDisplayPath(uri, resolvedName)

            val pfd = try {
                resolver.openFileDescriptor(uri, "r")
            } catch (_: FileNotFoundException) {
                null
            }

            if (pfd != null) {
                pfd.use { descriptor ->
                    val statSize = descriptor.statSize
                    val finalSize = when {
                        exactSize > 0L -> exactSize
                        statSize > 0L -> statSize
                        else -> doc?.length() ?: 0L
                    }
                    FileInputStream(descriptor.fileDescriptor).use { fis ->
                        return@runCatching IsoHeaderInspector.inspectChannel(
                            channel = fis.channel,
                            displayName = resolvedName,
                            filePath = resolvedPath,
                            sizeBytes = finalSize
                        )
                    }
                }
            } else {
                val finalSize = if (exactSize > 0L) exactSize else (doc?.length() ?: 0L)
                resolver.openInputStream(uri)?.use { stream ->
                    return@runCatching IsoHeaderInspector.inspectStream(
                        inputStream = stream,
                        displayName = resolvedName,
                        filePath = resolvedPath,
                        sizeBytes = finalSize
                    )
                } ?: throw FileNotFoundException("Unable to open readable stream for $uri")
            }
        }
    }

    private fun resolveDisplayPath(uri: Uri, fallbackName: String): String {
        if (uri.scheme == "file") {
            return uri.path ?: fallbackName
        }
        return try {
            if (DocumentsContract.isDocumentUri(getApplication(), uri)) {
                val docId = DocumentsContract.getDocumentId(uri)
                when {
                    docId.startsWith("primary:") ->
                        "/storage/emulated/0/\${docId.removePrefix("primary:")}"
                    docId.startsWith("raw:") ->
                        docId.removePrefix("raw:")
                    else -> uri.toString()
                }
            } else {
                uri.toString()
            }
        } catch (_: Exception) {
            uri.toString()
        }
    }

    fun onGameNameChanged(value: String) {
        _uiState.update { it.copy(gameName = value) }
    }

    fun onPackageNameChanged(value: String) {
        _uiState.update {
            it.copy(
                packageName = value,
                packageNameError = validatePackage(value, userSettings.value.language)
            )
        }
    }

    fun onCustomIconSelected(uri: Uri?) {
        _uiState.update { it.copy(customIconUri = uri) }
    }

    fun onAbiToggled(abi: EmulatorAbi) {
        _uiState.update { current ->
            val updated = current.targetAbis.toMutableSet()
            if (updated.contains(abi)) {
                updated.remove(abi)
            } else {
                updated.add(abi)
            }
            current.copy(targetAbis = updated)
        }
    }

    fun startBuild() {
        val state = _uiState.value
        val isoUri = state.selectedIsoUri ?: return
        val metadata = state.selectedIsoMetadata ?: return
        val currentSettings = userSettings.value

        val request = ApkBuildRequest(
            isoUri = isoUri.toString(),
            isoMetadata = metadata,
            gameName = state.gameName,
            packageName = state.packageName,
            customIconUri = state.customIconUri?.toString(),
            targetAbis = state.targetAbis,
            signingMode = currentSettings.signingMode,
            remoteConfig = currentSettings.toRemoteBuildConfig()
        )

        viewModelScope.launch {
            buildPipeline.execute(request).collect { snapshot ->
                _uiState.update {
                    it.copy(
                        buildStages = snapshot.stages,
                        buildOutcome = snapshot.outcome
                    )
                }
            }
        }
    }

    fun resetBuildStatus() {
        _uiState.update {
            it.copy(
                buildStages = buildPipeline.initialStages(),
                buildOutcome = ApkBuildOutcome.Idle
            )
        }
    }

    private fun validatePackage(pkg: String, language: AppLanguage): String? {
        val strings = appStringsFor(language)
        if (pkg.isBlank()) return strings.packageRequiredError
        return if (ManifestTemplateGenerator.isValidPackageName(pkg)) {
            null
        } else {
            strings.packageSyntaxError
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
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudDone
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.HourglassEmpty
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.runtime.PlayGameActivity
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.ApkSigningMode
import com.ps2apkbuilder.packager.StepStatus

@Composable
fun BuildPipelineScreen(
    uiState: BuilderUiState,
    hasRemoteToken: Boolean,
    signingMode: ApkSigningMode,
    onRunBuildClick: () -> Unit,
    onResetBuildClick: () -> Unit,
    onOpenBackendSettings: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val strings = LocalAppStrings.current
    val isPlayReady = uiState.engineStatus is EngineStatus.Ready
    val progressValue = when (val outcome = uiState.buildOutcome) {
        is ApkBuildOutcome.Idle -> 0f
        is ApkBuildOutcome.InProgress -> outcome.overallProgress
        is ApkBuildOutcome.Succeeded -> 1f
        is ApkBuildOutcome.Failed -> {
            val passedCount = uiState.buildStages.count { it.status == StepStatus.PASSED }
            passedCount.toFloat() / uiState.buildStages.size.coerceAtLeast(1)
        }
    }
    val progressPercent = (progressValue * 100f).toInt().coerceIn(0, 100)

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = strings.buildHeadline,
            style = MaterialTheme.typography.headlineSmall
        )

        // Remote Gradle Backend Status Banner
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(
                1.dp,
                if (hasRemoteToken) Color(0xFF1D4ED8) else MaterialTheme.colorScheme.outline
            )
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = if (hasRemoteToken) Icons.Outlined.CloudDone else Icons.Outlined.CloudQueue,
                    contentDescription = null,
                    tint = if (hasRemoteToken) Color(0xFF3B82F6) else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (hasRemoteToken) strings.backendConnectedBadge else strings.backendMissingTokenBadge,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                if (!hasRemoteToken) {
                    OutlinedButton(onClick = onOpenBackendSettings) {
                        Text(strings.openBackendSettingsBtn)
                    }
                }
            }
        }

        // Target Summary Card
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = uiState.gameName.ifBlank { strings.noGameTitle },
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.weight(1f)
                    )
                    Text(
                        text = "$progressPercent%",
                        style = MaterialTheme.typography.labelLarge,
                        fontFamily = FontFamily.Monospace,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    Text(
                        text = uiState.packageName,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        text = "\${strings.abisPrefix}: \${uiState.targetAbis.joinToString(", ") { it.abiName }} · \${strings.signingModePrefix}: \${signingMode.workflowValue}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                val activeNote = (uiState.buildOutcome as? ApkBuildOutcome.InProgress)?.statusNote
                if (!activeNote.isNullOrBlank()) {
                    Text(
                        text = activeNote,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                Spacer(modifier = Modifier.height(4.dp))
                LinearProgressIndicator(
                    progress = { progressValue },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                )
            }
        }

        uiState.buildStages.forEach { stage ->
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    when (stage.status) {
                        StepStatus.PENDING, StepStatus.BLOCKED -> Icon(
                            imageVector = Icons.Outlined.HourglassEmpty,
                            contentDescription = stage.status.name,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(20.dp)
                        )
                        StepStatus.RUNNING -> CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp
                        )
                        StepStatus.PASSED -> Icon(
                            imageVector = Icons.Outlined.CheckCircle,
                            contentDescription = strings.stagePassed,
                            tint = Color(0xFF22C55E),
                            modifier = Modifier.size(20.dp)
                        )
                        StepStatus.FAILED -> Icon(
                            imageVector = Icons.Outlined.ErrorOutline,
                            contentDescription = strings.stageFailed,
                            tint = MaterialTheme.colorScheme.error,
                            modifier = Modifier.size(20.dp)
                        )
                    }

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = strings.stageTitle(stage.id, stage.title),
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = stage.detailMessage ?: strings.stageDescription(stage.id, stage.description),
                            style = MaterialTheme.typography.bodyMedium,
                            color = if (stage.status == StepStatus.FAILED) {
                                MaterialTheme.colorScheme.error
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                }
            }
        }

        if (uiState.buildOutcome is ApkBuildOutcome.Failed) {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.errorContainer,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.error)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "\${strings.buildHaltedPrefix} \${uiState.buildOutcome.failedStage.name}",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = "\${strings.errorCodePrefix}: \${uiState.buildOutcome.errorCode.name}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = MaterialTheme.colorScheme.error
                        )
                    }
                    Text(
                        text = uiState.buildOutcome.reason,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onErrorContainer
                    )
                    Text(
                        text = "\${strings.nextStepPrefix}: \${uiState.buildOutcome.remediation}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        if (uiState.buildOutcome is ApkBuildOutcome.Succeeded) {
            val report = uiState.buildOutcome.report
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color(0xFF0F2419),
                border = BorderStroke(1.dp, Color(0xFF22C55E))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.VerifiedUser,
                            contentDescription = null,
                            tint = Color(0xFF22C55E),
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = strings.apkVerifiedTitle,
                            style = MaterialTheme.typography.titleMedium,
                            color = Color(0xFF4ADE80)
                        )
                    }

                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = "\${strings.outputApkPathLabel}: \${report.outputApkPath}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFE2E8F0)
                        )
                        if (report.additionalApkPaths.isNotEmpty()) {
                            report.additionalApkPaths.forEach { extra ->
                                Text(
                                    text = "+ $extra",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontFamily = FontFamily.Monospace,
                                    color = Color(0xFFCBD5E1)
                                )
                            }
                        }
                        Text(
                            text = "\${strings.apkSizeLabel}: \${report.apkSizeBytes} \${strings.bytesUnit} (\${String.format("%.2f MB", report.apkSizeBytes / (1024.0 * 1024.0))})",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFCBD5E1)
                        )
                        Text(
                            text = "\${strings.verifiedAbisLabel}: \${report.verifiedAbis.joinToString { it.abiName }}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFCBD5E1)
                        )
                        if (!report.certificateSha256.isNullOrBlank()) {
                            Text(
                                text = "\${strings.certSha256Label}: \${report.certificateSha256}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = Color(0xFF94A3B8)
                            )
                        }
                        if (!report.remoteRunUrl.isNullOrBlank()) {
                            Text(
                                text = "\${strings.remoteRunUrlLabel}: \${report.remoteRunUrl}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = Color(0xFF60A5FA)
                            )
                        }
                    }

                    Text(
                        text = "\${strings.standaloneLimitationTitle}: \${report.standaloneIsoLimitation}",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFFFDE68A)
                    )
                }
            }
        }

        val isBuilding = uiState.buildOutcome is ApkBuildOutcome.InProgress
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Button(
                onClick = onRunBuildClick,
                enabled = uiState.canStartBuild && !isBuilding,
                modifier = Modifier
                    .weight(1f)
                    .height(50.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Outlined.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.width(6.dp))
                Text(if (isBuilding) strings.buildingBtn else strings.runBuildBtn)
            }

            OutlinedButton(
                onClick = onResetBuildClick,
                enabled = !isBuilding,
                modifier = Modifier.height(50.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(strings.resetBtn)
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
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Outlined.SportsEsports, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                if (isPlayReady) strings.launchIsoReadyBtn
                else strings.launchIsoMissingLibBtn
            )
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/packager/RemoteGitHubActionsBackend.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.packager

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Environment
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.packager.ApkArchiveVerifier
import com.ps2apkbuilder.packager.ApkBuildBackend
import com.ps2apkbuilder.packager.ApkBuildRequest
import com.ps2apkbuilder.packager.BackendEvent
import com.ps2apkbuilder.packager.BuildErrorCode
import com.ps2apkbuilder.packager.BuildStageId
import com.ps2apkbuilder.packager.RemoteBuildConfig
import com.ps2apkbuilder.packager.StepStatus
import com.ps2apkbuilder.packager.VerifiedApkReport
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.time.Instant
import java.util.zip.ZipInputStream

/**
 * Real remote Gradle + Android SDK/NDK APK build backend powered by GitHub Actions
 * (\`workflow_dispatch\` on \`.github/workflows/build-android.yml\`).
 *
 * Security & verification guarantees:
 * - Validates repository identifiers before constructing API URLs.
 * - Drops \`Authorization\` headers whenever redirected off \`api.github.com\` (e.g. Azure Blob artifact URLs).
 * - Confines extracted ZIP entries with Zip-Slip canonical path checking.
 * - Verifies every downloaded APK via [ApkArchiveVerifier] and Android [PackageManager] certificates.
 */
class RemoteGitHubActionsBackend(
    private val context: Context
) : ApkBuildBackend {

    override val isRemoteBackend: Boolean = true
    override val backendDisplayName: String = "Remote Gradle Runner · GitHub Actions"

    companion object {
        private const val API_BASE = "https://api.github.com"
        private const val CONNECT_TIMEOUT_MS = 20_000
        private const val READ_TIMEOUT_MS = 30_000
        private const val DOWNLOAD_TIMEOUT_MS = 180_000
        private const val POLL_INTERVAL_MS = 4_000L
        private const val MAX_RUN_DISCOVERY_ATTEMPTS = 12
        private const val MAX_POLL_ITERATIONS = 675 // ~45 minutes
    }

    suspend fun testConnection(config: RemoteBuildConfig): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            if (!config.isRepositoryValid()) {
                throw IllegalArgumentException("Repository owner, name, branch, or workflow filename contains invalid characters.")
            }
            if (!config.hasToken()) {
                throw IllegalStateException("GitHub Personal Access Token is required to dispatch workflows and download artifacts.")
            }
            val owner = config.owner.trim()
            val repo = config.repo.trim()
            val workflow = config.workflowFile.trim()
            val url = "$API_BASE/repos/$owner/$repo/actions/workflows/$workflow"
            val resp = httpGetJson(url, config.githubToken.trim())
            if (resp.statusCode == 401 || resp.statusCode == 403) {
                throw SecurityException("GitHub rejected token (HTTP \${resp.statusCode}). Ensure workflow / Actions read-write permissions are granted.")
            }
            if (resp.statusCode !in 200..299) {
                throw IllegalStateException("Workflow lookup failed (HTTP \${resp.statusCode}): $owner/$repo/$workflow.")
            }
            val json = JSONObject(resp.body)
            val name = json.optString("name", workflow)
            val state = json.optString("state", "active")
            "Connected to $owner/$repo ($name · $state)"
        }
    }

    override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
        val config = request.remoteConfig
        if (!config.isRepositoryValid()) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "Invalid remote repository settings (\${config.owner}/\${config.repo}).",
                    remediation = "Open Settings -> Remote Gradle Build Backend and enter valid GitHub owner, repository, and branch identifiers."
                )
            )
            return@flow
        }

        if (!config.hasToken()) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.MISSING_ANDROID_SDK,
                    reason = "No local Android SDK/AAPT2/D8 toolchain exists on-device and no GitHub Actions token is configured.",
                    remediation = "Open Settings -> Remote Gradle Build Backend and add a GitHub token with Actions/Workflow access."
                )
            )
            return@flow
        }

        val owner = config.owner.trim()
        val repo = config.repo.trim()
        val branch = config.branch.trim()
        val workflowFile = config.workflowFile.trim()
        val token = config.githubToken.trim()

        val targetAbiInput = when {
            request.targetAbis.contains(EmulatorAbi.ARM64_V8A) &&
                request.targetAbis.contains(EmulatorAbi.ARMEABI_V7A) -> "both"
            request.targetAbis.contains(EmulatorAbi.ARM64_V8A) -> "arm64-v8a"
            else -> "armeabi-v7a"
        }

        val sanitizedGameName = sanitizeInput(request.gameName, 80).ifEmpty { "PS2 Game" }
        val sanitizedIsoTarget = sanitizeInput(
            request.isoMetadata.bootExecutable ?: request.isoMetadata.volumeIdentifier ?: "",
            80
        )

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.COMPILING_RESOURCES,
                status = StepStatus.RUNNING,
                detail = "Dispatching $workflowFile on $owner/$repo ($branch) for $targetAbiInput...",
                overallProgress = 0.22f,
                statusNote = "Dispatching GitHub Actions workflow..."
            )
        )

        val dispatchEpochMs = System.currentTimeMillis()
        val dispatchPayload = JSONObject().apply {
            put("ref", branch)
            put(
                "inputs",
                JSONObject().apply {
                    put("game_name", sanitizedGameName)
                    put("application_id", request.packageName.trim())
                    put("target_abi", targetAbiInput)
                    put("iso_boot_target", sanitizedIsoTarget)
                    put("signing_mode", request.signingMode.workflowValue)
                }
            )
        }

        val dispatchUrl = "$API_BASE/repos/$owner/$repo/actions/workflows/$workflowFile/dispatches"
        val dispatchResponse = try {
            httpPostJson(dispatchUrl, token, dispatchPayload.toString())
        } catch (err: Exception) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Network error dispatching remote Gradle build: \${err.message}",
                    remediation = "Check internet connectivity and retry."
                )
            )
            return@flow
        }

        if (dispatchResponse.statusCode == 401 || dispatchResponse.statusCode == 403) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "GitHub Actions authorization failed (HTTP \${dispatchResponse.statusCode}).",
                    remediation = "Update your GitHub token in Settings with Actions (read & write) and workflow dispatch scope."
                )
            )
            return@flow
        }

        if (dispatchResponse.statusCode !in listOf(200, 201, 204)) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "GitHub Actions refused workflow_dispatch (HTTP \${dispatchResponse.statusCode}).",
                    remediation = "Verify branch '$branch' has '.github/workflows/$workflowFile' with workflow_dispatch enabled."
                )
            )
            return@flow
        }

        // Discover the created workflow run
        var runId: Long? = null
        var runUrl: String? = null
        for (attempt in 0 until MAX_RUN_DISCOVERY_ATTEMPTS) {
            delay(2_500L)
            val runsUrl = "$API_BASE/repos/$owner/$repo/actions/runs?event=workflow_dispatch&branch=$branch&per_page=10"
            val runsResp = runCatching { httpGetJson(runsUrl, token) }.getOrNull()
            if (runsResp != null && runsResp.statusCode in 200..299) {
                val runs = JSONObject(runsResp.body).optJSONArray("workflow_runs")
                if (runs != null) {
                    for (i in 0 until runs.length()) {
                        val r = runs.getJSONObject(i)
                        val createdStr = r.optString("created_at", "")
                        val createdMs = runCatching { Instant.parse(createdStr).toEpochMilli() }.getOrDefault(0L)
                        if (createdMs >= dispatchEpochMs - 20_000L) {
                            runId = r.getLong("id")
                            runUrl = r.optString("html_url", "").ifBlank { null }
                            break
                        }
                    }
                }
            }
            if (runId != null) break
        }

        if (runId == null) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Workflow dispatch succeeded, but the GitHub Actions run ID could not be located within timeout.",
                    remediation = "Inspect https://github.com/$owner/$repo/actions and check whether Actions are enabled."
                )
            )
            return@flow
        }

        var highestStage = BuildStageId.COMPILING_RESOURCES
        val emittedPassed = mutableSetOf<BuildStageId>()
        var runConclusion: String? = null

        suspend fun markStagesBeforeAsPassed(upToInclusive: BuildStageId) {
            val order = listOf(
                BuildStageId.COMPILING_RESOURCES,
                BuildStageId.COMPILING_DEX,
                BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
                BuildStageId.ASSEMBLING_APK,
                BuildStageId.ALIGNING_APK,
                BuildStageId.SIGNING_APK
            )
            val targetIdx = order.indexOf(upToInclusive)
            if (targetIdx < 0) return
            for (idx in 0 until targetIdx) {
                val st = order[idx]
                if (emittedPassed.add(st)) {
                    emit(
                        BackendEvent.StageUpdate(
                            stage = st,
                            status = StepStatus.PASSED,
                            detail = "Completed on remote GitHub Actions runner (Run #$runId).",
                            overallProgress = progressForStage(st),
                            statusNote = "Run #$runId · \${st.name}"
                        )
                    )
                }
            }
        }

        // Poll jobs and steps until completion
        for (iteration in 0 until MAX_POLL_ITERATIONS) {
            val runResp = runCatching {
                httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId", token)
            }.getOrNull()

            if (runResp != null && runResp.statusCode in 200..299) {
                val runJson = JSONObject(runResp.body)
                val status = runJson.optString("status", "queued")
                val conclusion = runJson.optString("conclusion", "")
                if (runUrl.isNullOrBlank()) {
                    runUrl = runJson.optString("html_url", "").ifBlank { null }
                }

                val jobsResp = runCatching {
                    httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId/jobs?per_page=20", token)
                }.getOrNull()

                var activeStage = highestStage
                var activeDetail = "Remote Gradle runner status: $status"
                var failedStepName: String? = null
                var failedJobName: String? = null

                if (jobsResp != null && jobsResp.statusCode in 200..299) {
                    val jobs = JSONObject(jobsResp.body).optJSONArray("jobs") ?: JSONArray()
                    for (j in 0 until jobs.length()) {
                        val job = jobs.getJSONObject(j)
                        val jobName = job.optString("name", "")
                        val jobConclusion = job.optString("conclusion", "")
                        val steps = job.optJSONArray("steps") ?: JSONArray()
                        for (s in 0 until steps.length()) {
                            val step = steps.getJSONObject(s)
                            val stepName = step.optString("name", "")
                            val stepStatus = step.optString("status", "")
                            val stepConclusion = step.optString("conclusion", "")
                            val mapped = mapStepToStage(stepName)

                            if (stepStatus == "in_progress" || stepConclusion == "success") {
                                if (mapped.ordinal >= activeStage.ordinal && mapped.ordinal <= BuildStageId.SIGNING_APK.ordinal) {
                                    activeStage = mapped
                                    activeDetail = "$jobName · $stepName ($stepStatus)"
                                }
                            }
                            if (stepConclusion == "failure") {
                                failedStepName = stepName
                                failedJobName = jobName
                                activeStage = mapped
                                break
                            }
                        }
                        if (failedStepName == null && jobConclusion == "failure") {
                            failedJobName = jobName
                        }
                    }
                }

                if (activeStage.ordinal > highestStage.ordinal) {
                    highestStage = activeStage
                }
                markStagesBeforeAsPassed(highestStage)

                emit(
                    BackendEvent.StageUpdate(
                        stage = highestStage,
                        status = StepStatus.RUNNING,
                        detail = activeDetail,
                        overallProgress = progressForStage(highestStage),
                        statusNote = "GitHub Run #$runId · $activeDetail"
                    )
                )

                if (status == "completed") {
                    runConclusion = conclusion
                    if (conclusion != "success") {
                        val (errStage, errCode, remediation) = mapFailure(
                            failedJobName,
                            failedStepName,
                            highestStage,
                            runUrl
                        )
                        emit(
                            BackendEvent.Failed(
                                failedStage = errStage,
                                errorCode = errCode,
                                reason = "Remote build failed (\${conclusion.ifBlank { "error" }})\${
                                    if (!failedStepName.isNullOrBlank()) " at step '$failedStepName'" else ""
                                }.",
                                remediation = remediation
                            )
                        )
                        return@flow
                    }
                    break
                }
            }
            delay(POLL_INTERVAL_MS)
        }

        if (runConclusion != "success") {
            emit(
                BackendEvent.Failed(
                    failedStage = highestStage,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Remote Gradle workflow did not finish successfully within the polling window.",
                    remediation = "Open \${runUrl ?: "https://github.com/$owner/$repo/actions"} to check run status."
                )
            )
            return@flow
        }

        // All remote compile/assemble/align/sign stages succeeded
        markStagesBeforeAsPassed(BuildStageId.DOWNLOADING_APK)
        if (emittedPassed.add(BuildStageId.SIGNING_APK)) {
            emit(
                BackendEvent.StageUpdate(
                    stage = BuildStageId.SIGNING_APK,
                    status = StepStatus.PASSED,
                    detail = "Remote apksigner (v1/v2/v3) & badging checks passed.",
                    overallProgress = 0.85f,
                    statusNote = "Fetching signed APK artifact..."
                )
            )
        }

        // Stage 9: Downloading APK artifact(s)
        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.DOWNLOADING_APK,
                status = StepStatus.RUNNING,
                detail = "Querying GitHub Actions artifacts for Run #$runId...",
                overallProgress = 0.88f,
                statusNote = "Downloading APK artifact ZIP..."
            )
        )

        val artifactsResp = runCatching {
            httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId/artifacts", token)
        }.getOrNull()

        if (artifactsResp == null || artifactsResp.statusCode !in 200..299) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.DOWNLOADING_APK,
                    errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                    reason = "Failed to list workflow artifacts for Run #$runId (HTTP \${artifactsResp?.statusCode ?: 0}).",
                    remediation = "Inspect $runUrl and confirm APK upload steps completed."
                )
            )
            return@flow
        }

        val artifactsJson = JSONObject(artifactsResp.body).optJSONArray("artifacts") ?: JSONArray()
        val expectedArtifacts = mutableListOf<Pair<EmulatorAbi, String>>()
        if (request.targetAbis.contains(EmulatorAbi.ARM64_V8A)) {
            expectedArtifacts += EmulatorAbi.ARM64_V8A to "ps2-apk-builder-arm64"
        }
        if (request.targetAbis.contains(EmulatorAbi.ARMEABI_V7A)) {
            expectedArtifacts += EmulatorAbi.ARMEABI_V7A to "ps2-apk-builder-arm32"
        }

        val outputRoot = File(
            context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: context.filesDir,
            "ps2-apk-builder/\${request.packageName.trim()}"
        ).apply { mkdirs() }

        val downloadedApks = mutableListOf<Pair<EmulatorAbi, File>>()

        for ((abi, artifactName) in expectedArtifacts) {
            var archiveUrl: String? = null
            for (i in 0 until artifactsJson.length()) {
                val art = artifactsJson.getJSONObject(i)
                if (art.optString("name") == artifactName && !art.optBoolean("expired", false)) {
                    archiveUrl = art.optString("archive_download_url", "")
                    break
                }
            }
            if (archiveUrl.isNullOrBlank()) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Artifact '$artifactName' was not found on Run #$runId.",
                        remediation = "Check workflow artifact logs at \${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            val destZip = File(outputRoot, "$artifactName.zip")
            val dlResult = runCatching {
                downloadArtifactZipSecure(archiveUrl, token, destZip)
            }
            if (dlResult.isFailure || !destZip.isFile || destZip.length() <= 0L) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Failed downloading '$artifactName': \${dlResult.exceptionOrNull()?.message ?: "empty response"}",
                        remediation = "Check network stability and token permissions (Actions read) then retry."
                    )
                )
                return@flow
            }

            val extractedApk = runCatching {
                extractFirstApkSafely(destZip, outputRoot, "ps2-\${abi.abiName}.apk")
            }.getOrNull()
            destZip.delete()

            if (extractedApk == null || !extractedApk.isFile || extractedApk.length() <= 0L) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Downloaded artifact '$artifactName' did not contain a valid non-empty .apk file.",
                        remediation = "Verify workflow dist/ output in \${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            downloadedApks += abi to extractedApk
        }

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.DOWNLOADING_APK,
                status = StepStatus.PASSED,
                detail = "Downloaded \${downloadedApks.size} signed APK file(s) to \${outputRoot.absolutePath}.",
                overallProgress = 0.93f,
                statusNote = "Verifying APK integrity and certificates..."
            )
        )

        // Stage 10: Local binary + PackageManager APK verification
        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.VERIFYING_APK,
                status = StepStatus.RUNNING,
                detail = "Inspecting ZIP entries, classes.dex, resources.arsc, libPlay.so ELF headers, alignment & signatures...",
                overallProgress = 0.96f,
                statusNote = "Verifying downloaded APK binary..."
            )
        )

        val verifiedAbis = mutableListOf<EmulatorAbi>()
        var totalSize = 0L
        var certFingerprintSha256: String? = null
        var allAligned = true

        for ((abi, apkFile) in downloadedApks) {
            val inspection = ApkArchiveVerifier.verify(apkFile, setOf(abi))
            if (!inspection.isValidSignedApk) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = inspection.failureReason ?: "Binary APK verification failed for \${apkFile.name}.",
                        remediation = "Inspect the downloaded artifact or re-run the workflow at \${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            val pmSha256 = verifyWithAndroidPackageManager(apkFile)
            if (pmSha256 == null) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = "Android PackageManager could not parse or extract signing certificate from \${apkFile.name}.",
                        remediation = "Verify apksigner v1/v2/v3 output in workflow run \${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }
            if (certFingerprintSha256 == null) {
                certFingerprintSha256 = pmSha256
            }
            allAligned = allAligned && inspection.isZipAligned4Bytes
            totalSize += inspection.fileSizeBytes
            verifiedAbis += inspection.verifiedAbis
        }

        val primaryApk = downloadedApks.first().second
        val extraApks = downloadedApks.drop(1).map { it.second.absolutePath }

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.VERIFYING_APK,
                status = StepStatus.PASSED,
                detail = "Verified \${downloadedApks.size} APK(s), \${verifiedAbis.joinToString { it.abiName }}, SHA-256 \${certFingerprintSha256.orEmpty().take(16)}...",
                overallProgress = 0.99f
            )
        )

        emit(
            BackendEvent.Completed(
                VerifiedApkReport(
                    outputApkPath = primaryApk.absolutePath,
                    additionalApkPaths = extraApks,
                    apkSizeBytes = if (downloadedApks.size == 1) primaryApk.length() else totalSize,
                    verifiedAbis = verifiedAbis,
                    packageName = request.packageName.trim(),
                    isRemoteBuild = true,
                    remoteRunUrl = runUrl,
                    signatureVerified = true,
                    alignmentVerified = allAligned,
                    signingMode = request.signingMode,
                    certificateSha256 = certFingerprintSha256,
                    engineIntegrationSummary = "Compiled genuine Play! engine (libPlay.so) + Kotlin/Compose runtime via GitHub Actions Gradle/NDK runner.",
                    standaloneIsoLimitation = "The generated APK embeds the compiled Play! engine and game metadata; the full multi-GB PS2 ISO remains on device storage and is opened via SAF on launch rather than bundled inside the APK."
                )
            )
        )
    }.flowOn(Dispatchers.IO)

    private fun progressForStage(stage: BuildStageId): Float = when (stage) {
        BuildStageId.PREPARING_ISO -> 0.10f
        BuildStageId.PREPARING_BUILD_INPUTS -> 0.18f
        BuildStageId.COMPILING_RESOURCES -> 0.30f
        BuildStageId.COMPILING_DEX -> 0.44f
        BuildStageId.INTEGRATING_NATIVE_LIBRARIES -> 0.58f
        BuildStageId.ASSEMBLING_APK -> 0.70f
        BuildStageId.ALIGNING_APK -> 0.78f
        BuildStageId.SIGNING_APK -> 0.84f
        BuildStageId.DOWNLOADING_APK -> 0.91f
        BuildStageId.VERIFYING_APK -> 0.97f
    }

    private fun mapStepToStage(stepName: String): BuildStageId {
        val lower = stepName.lowercase()
        return when {
            "sign" in lower || "badging" in lower || "elf/jni" in lower -> BuildStageId.SIGNING_APK
            "align" in lower -> BuildStageId.ALIGNING_APK
            "assemble" in lower || "release apk" in lower -> BuildStageId.ASSEMBLING_APK
            "submodule" in lower || "play!" in lower || "ndk" in lower -> BuildStageId.INTEGRATING_NATIVE_LIBRARIES
            "kotlin" in lower || "unit test" in lower || "gradle" in lower -> BuildStageId.COMPILING_DEX
            else -> BuildStageId.COMPILING_RESOURCES
        }
    }

    private fun mapFailure(
        jobName: String?,
        stepName: String?,
        fallbackStage: BuildStageId,
        runUrl: String?
    ): Triple<BuildStageId, BuildErrorCode, String> {
        val step = (stepName ?: "").lowercase()
        val job = (jobName ?: "").lowercase()
        val urlHint = runUrl ?: "GitHub Actions logs"

        return when {
            "license" in step || "sdk" in step -> Triple(
                BuildStageId.COMPILING_RESOURCES,
                BuildErrorCode.MISSING_ANDROID_SDK,
                "Android SDK installation or license step failed in '$job'. Check $urlHint."
            )
            "aapt2" in step -> Triple(
                BuildStageId.COMPILING_RESOURCES,
                BuildErrorCode.MISSING_AAPT2,
                "AAPT2 resource compilation check failed. Check $urlHint."
            )
            "d8" in step || "kotlin" in step || "unit test" in step -> Triple(
                BuildStageId.COMPILING_DEX,
                BuildErrorCode.MISSING_D8,
                "Kotlin/DEX compilation or unit test step failed at '$stepName'. Check $urlHint."
            )
            "submodule" in step || "play!" in step || "elf" in step || "jni" in step -> Triple(
                BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
                BuildErrorCode.MISSING_NATIVE_LIBRARIES,
                "Play! native C++/JNI build or ELF verification failed at '$stepName'. Check $urlHint."
            )
            "zipalign" in step -> Triple(
                BuildStageId.ALIGNING_APK,
                BuildErrorCode.MISSING_ZIPALIGN,
                "APK zipalign failed. Check $urlHint."
            )
            "sign" in step || "apksigner" in step -> Triple(
                BuildStageId.SIGNING_APK,
                BuildErrorCode.SIGNING_FAILURE,
                "apksigner or keystore step failed. Check $urlHint."
            )
            else -> Triple(
                fallbackStage,
                BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                "Gradle execution failed during '$job' (\${stepName ?: "build step"}). Inspect full logs at $urlHint."
            )
        }
    }

    @Suppress("DEPRECATION")
    private fun verifyWithAndroidPackageManager(apkFile: File): String? {
        return try {
            val pm = context.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                PackageManager.GET_SIGNATURES
            }
            val pkgInfo = pm.getPackageArchiveInfo(apkFile.absolutePath, flags) ?: return null
            val sigBytes: ByteArray? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val signingInfo = pkgInfo.signingInfo
                val signers = if (signingInfo?.hasMultipleSigners() == true) {
                    signingInfo.apkContentsSigners
                } else {
                    signingInfo?.signingCertificateHistory
                }
                signers?.firstOrNull()?.toByteArray()
            } else {
                pkgInfo.signatures?.firstOrNull()?.toByteArray()
            }
            if (sigBytes == null || sigBytes.isEmpty()) return null
            val digest = MessageDigest.getInstance("SHA-256").digest(sigBytes)
            digest.joinToString(":") { "%02X".format(it) }
        } catch (_: Exception) {
            null
        }
    }

    private data class HttpResponse(val statusCode: Int, val body: String)

    private fun httpGetJson(urlString: String, token: String): HttpResponse {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
        }
        return try {
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            HttpResponse(code, body)
        } finally {
            conn.disconnect()
        }
    }

    private fun httpPostJson(urlString: String, token: String, payload: String): HttpResponse {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
        }
        return try {
            conn.outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            HttpResponse(code, body)
        } finally {
            conn.disconnect()
        }
    }

    /**
     * GitHub's artifact download endpoint responds with a 302 redirect to a presigned storage URL.
     * Strip \`Authorization\` on cross-origin redirects so cloud storage rejects aren't triggered and credentials don't leak.
     */
    private fun downloadArtifactZipSecure(initialUrl: String, token: String, destFile: File) {
        var currentUrl = URL(initialUrl)
        var hops = 0
        while (hops < 5) {
            val isGitHubApi = currentUrl.host.equals("api.github.com", ignoreCase = true)
            val conn = (currentUrl.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                instanceFollowRedirects = false
                connectTimeout = CONNECT_TIMEOUT_MS
                readTimeout = DOWNLOAD_TIMEOUT_MS
                if (isGitHubApi) {
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
                }
                setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
            }
            try {
                val code = conn.responseCode
                if (code in listOf(301, 302, 303, 307, 308)) {
                    val location = conn.getHeaderField("Location")
                        ?: throw IllegalStateException("Redirect missing Location header.")
                    currentUrl = URL(currentUrl, location)
                    hops++
                    continue
                }
                if (code !in 200..299) {
                    throw IllegalStateException("HTTP $code downloading artifact ZIP.")
                }
                BufferedInputStream(conn.inputStream).use { input ->
                    FileOutputStream(destFile).use { output ->
                        input.copyTo(output, bufferSize = 32 * 1024)
                    }
                }
                return
            } finally {
                conn.disconnect()
            }
        }
        throw IllegalStateException("Too many HTTP redirects downloading artifact ZIP.")
    }

    /**
     * Extracts the first \`.apk\` entry from a downloaded artifact archive while enforcing
     * canonical Zip-Slip path containment.
     */
    private fun extractFirstApkSafely(zipFile: File, destDir: File, targetFileName: String): File? {
        val canonicalDir = destDir.canonicalFile
        val canonicalDirPrefix = canonicalDir.path + File.separator
        val outFile = File(canonicalDir, targetFileName).canonicalFile
        if (!outFile.path.startsWith(canonicalDirPrefix)) {
            throw SecurityException("Invalid target path for APK extraction.")
        }

        ZipInputStream(zipFile.inputStream().buffered()).use { zis ->
            while (true) {
                val entry = zis.nextEntry ?: break
                if (!entry.isDirectory && entry.name.endsWith(".apk", ignoreCase = true)) {
                    // Validate entry name wouldn't escape destDir if unpacked directly
                    val entryDest = File(canonicalDir, entry.name).canonicalFile
                    if (!entryDest.path.startsWith(canonicalDirPrefix)) {
                        throw SecurityException("Blocked Zip-Slip entry: \${entry.name}")
                    }
                    FileOutputStream(outFile).use { fos ->
                        zis.copyTo(fos, bufferSize = 32 * 1024)
                    }
                    zis.closeEntry()
                    return outFile
                }
                zis.closeEntry()
            }
        }
        return null
    }

    private fun sanitizeInput(raw: String, maxLen: Int): String =
        raw.replace(Regex("[\\\\r\\\\n\\\\u0000-\\\\u001F]"), " ").trim().take(maxLen)
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/ui/screens/SettingsScreen.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.ui.screens

import android.os.Build
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BrightnessAuto
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.BuildConfig
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.settings.AppThemeMode
import com.ps2apkbuilder.app.settings.UserSettings
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.packager.ApkSigningMode

@Composable
fun SettingsScreen(
    userSettings: UserSettings,
    uiState: BuilderUiState,
    engineStatus: EngineStatus?,
    compiledTargetAbi: String,
    onLanguageSelected: (AppLanguage) -> Unit,
    onThemeModeSelected: (AppThemeMode) -> Unit,
    onSaveRemoteBackend: (owner: String, repo: String, branch: String, token: String?) -> Unit,
    onClearGithubToken: () -> Unit,
    onSigningModeSelected: (ApkSigningMode) -> Unit,
    onTestConnection: (owner: String, repo: String, branch: String, token: String) -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current

    var ownerInput by remember(userSettings.remoteOwner) { mutableStateOf(userSettings.remoteOwner) }
    var repoInput by remember(userSettings.remoteRepo) { mutableStateOf(userSettings.remoteRepo) }
    var branchInput by remember(userSettings.remoteBranch) { mutableStateOf(userSettings.remoteBranch) }
    var tokenInput by remember(userSettings.githubToken) { mutableStateOf(userSettings.githubToken) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = strings.settingsHeadline,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = strings.settingsSubtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // 1. Remote Gradle Build Backend (GitHub Actions)
        SettingsSectionCard(
            icon = Icons.Outlined.Build,
            title = strings.backendSectionTitle,
            subtitle = strings.backendSectionDesc
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    OutlinedTextField(
                        value = ownerInput,
                        onValueChange = { ownerInput = it },
                        label = { Text(strings.remoteOwnerLabel) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = repoInput,
                        onValueChange = { repoInput = it },
                        label = { Text(strings.remoteRepoLabel) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = branchInput,
                        onValueChange = { branchInput = it },
                        label = { Text(strings.remoteBranchLabel) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = tokenInput,
                        onValueChange = { tokenInput = it },
                        label = { Text(strings.githubTokenLabel) },
                        placeholder = { Text(strings.githubTokenPlaceholder) },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Text(
                    text = strings.signingModeLabel,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )

                SettingsOptionRow(
                    title = strings.signingModeReleaseTitle,
                    subtitle = strings.signingModeReleaseDesc,
                    selected = userSettings.signingMode == ApkSigningMode.EPHEMERAL_RELEASE,
                    onClick = { onSigningModeSelected(ApkSigningMode.EPHEMERAL_RELEASE) }
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                SettingsOptionRow(
                    title = strings.signingModeDebugTitle,
                    subtitle = strings.signingModeDebugDesc,
                    selected = userSettings.signingMode == ApkSigningMode.DEBUG,
                    onClick = { onSigningModeSelected(ApkSigningMode.DEBUG) }
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = {
                            onSaveRemoteBackend(ownerInput, repoInput, branchInput, tokenInput)
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(strings.saveBackendBtn)
                    }
                    OutlinedButton(
                        onClick = {
                            onTestConnection(ownerInput, repoInput, branchInput, tokenInput)
                        },
                        enabled = !uiState.isTestingBackend && tokenInput.isNotBlank()
                    ) {
                        Text(
                            if (uiState.isTestingBackend) strings.testingConnectionBtn
                            else strings.testConnectionBtn
                        )
                    }
                }

                if (userSettings.githubToken.isNotBlank()) {
                    OutlinedButton(
                        onClick = {
                            tokenInput = ""
                            onClearGithubToken()
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(strings.clearTokenBtn)
                    }
                }

                if (!uiState.backendConnectionMessage.isNullOrBlank()) {
                    Text(
                        text = uiState.backendConnectionMessage,
                        style = MaterialTheme.typography.bodySmall,
                        color = if (uiState.backendConnectionIsError) {
                            MaterialTheme.colorScheme.error
                        } else {
                            Color(0xFF22C55E)
                        }
                    )
                }
            }
        }

        // 2. Language Selection
        SettingsSectionCard(
            icon = Icons.Outlined.Language,
            title = strings.languageSectionTitle,
            subtitle = strings.languageSectionDesc
        ) {
            SettingsOptionRow(
                title = strings.languageEnglish,
                subtitle = strings.languageEnglishDesc,
                selected = userSettings.language == AppLanguage.ENGLISH,
                onClick = { onLanguageSelected(AppLanguage.ENGLISH) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                title = strings.languageArabic,
                subtitle = strings.languageArabicDesc,
                selected = userSettings.language == AppLanguage.ARABIC,
                onClick = { onLanguageSelected(AppLanguage.ARABIC) }
            )
        }

        // 3. Appearance Selection
        SettingsSectionCard(
            icon = Icons.Outlined.Palette,
            title = strings.appearanceSectionTitle,
            subtitle = strings.appearanceSectionDesc
        ) {
            SettingsOptionRow(
                icon = Icons.Outlined.DarkMode,
                title = strings.themeDarkTitle,
                subtitle = strings.themeDarkDesc,
                selected = userSettings.themeMode == AppThemeMode.DARK,
                onClick = { onThemeModeSelected(AppThemeMode.DARK) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                icon = Icons.Outlined.LightMode,
                title = strings.themeLightTitle,
                subtitle = strings.themeLightDesc,
                selected = userSettings.themeMode == AppThemeMode.LIGHT,
                onClick = { onThemeModeSelected(AppThemeMode.LIGHT) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                icon = Icons.Outlined.BrightnessAuto,
                title = strings.themeSystemTitle,
                subtitle = strings.themeSystemDesc,
                selected = userSettings.themeMode == AppThemeMode.SYSTEM,
                onClick = { onThemeModeSelected(AppThemeMode.SYSTEM) }
            )
        }

        // 4. About
        SettingsSectionCard(
            icon = Icons.Outlined.Info,
            title = strings.aboutSectionTitle,
            subtitle = strings.aboutAppSummary
        ) {
            SettingsInfoRow(
                label = strings.versionLabel,
                value = "\${BuildConfig.VERSION_NAME} (\${BuildConfig.VERSION_CODE})",
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.appIdLabel,
                value = BuildConfig.APPLICATION_ID,
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.engineCoreLabel,
                value = strings.engineCoreValue,
                monospace = false
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.licenseLabel,
                value = strings.licenseValue,
                monospace = false
            )
        }

        // 5. System Information
        SettingsSectionCard(
            icon = Icons.Outlined.Memory,
            title = strings.systemInfoSectionTitle,
            subtitle = null
        ) {
            SettingsInfoRow(
                label = strings.androidVersionLabel,
                value = "Android \${Build.VERSION.RELEASE} (API \${Build.VERSION.SDK_INT})",
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.deviceModelLabel,
                value = "\${Build.MANUFACTURER} \${Build.MODEL}",
                monospace = false
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.deviceAbisLabel,
                value = Build.SUPPORTED_ABIS.joinToString(", "),
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.buildAbiLabel,
                value = compiledTargetAbi,
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            val libStateText = when (engineStatus) {
                is EngineStatus.Ready -> strings.nativeLibReadyValue
                is EngineStatus.MissingNativeCore -> strings.nativeLibMissingValue
                is EngineStatus.Error -> engineStatus.message
                null -> strings.nativeLibCheckingValue
            }
            val libStateColor = when (engineStatus) {
                is EngineStatus.Ready -> Color(0xFF22C55E)
                is EngineStatus.MissingNativeCore, is EngineStatus.Error -> MaterialTheme.colorScheme.error
                null -> MaterialTheme.colorScheme.onSurfaceVariant
            }
            SettingsInfoRow(
                label = strings.nativeLibStateLabel,
                value = libStateText,
                valueColor = libStateColor,
                monospace = false
            )
        }
    }
}

@Composable
private fun SettingsSectionCard(
    icon: ImageVector,
    title: String,
    subtitle: String?,
    content: @Composable () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp)
                )
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    if (!subtitle.isNullOrBlank()) {
                        Text(
                            text = subtitle,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                content()
            }
        }
    }
}

@Composable
private fun SettingsOptionRow(
    title: String,
    subtitle: String,
    selected: Boolean,
    onClick: () -> Unit,
    icon: ImageVector? = null
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.width(12.dp))
        }
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (selected) {
            Icon(
                imageVector = Icons.Outlined.CheckCircle,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(20.dp)
            )
        } else {
            RadioButton(
                selected = false,
                onClick = onClick
            )
        }
    }
}

@Composable
private fun SettingsInfoRow(
    label: String,
    value: String,
    monospace: Boolean,
    valueColor: Color = MaterialTheme.colorScheme.onSurface
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        if (monospace) {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                Text(
                    text = value,
                    style = MaterialTheme.typography.bodyMedium,
                    fontFamily = FontFamily.Monospace,
                    color = valueColor
                )
            }
        } else {
            Text(
                text = value,
                style = MaterialTheme.typography.bodyMedium,
                color = valueColor
            )
        }
    }
}`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/i18n/AppStrings.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.i18n

import androidx.compose.runtime.staticCompositionLocalOf
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.packager.BuildStageId

data class AppStrings(
    val appTitle: String,
    val tabConfigure: String,
    val tabBuild: String,
    val tabEngine: String,
    val tabSettings: String,
    val openSettingsDesc: String,
    // Config Screen
    val configHeadline: String,
    val isoSourceTitle: String,
    val isoSourceSubtitle: String,
    val pathPrefix: String,
    val bytesUnit: String,
    val inspectingIsoBtn: String,
    val selectIsoBtn: String,
    val changeIsoBtn: String,
    val appIdentityTitle: String,
    val customIconDesc: String,
    val launcherIconTitle: String,
    val chooseIconBtn: String,
    val replaceIconBtn: String,
    val clearBtn: String,
    val gameNameLabel: String,
    val gameNamePlaceholder: String,
    val packageNameLabel: String,
    val packageNamePlaceholder: String,
    val packageRequiredError: String,
    val packageSyntaxError: String,
    val targetAbisTitle: String,
    val abiBitnessTemplate: String, // e.g. "%d-bit native C/C++ target"
    val continueToBuildBtn: String,
    val invalidExtensionError: String,
    val isoPermissionDeniedError: String,
    val isoNotFoundError: String,
    val isoIoErrorPrefix: String,
    val isoInspectFailedError: String,
    // Build Screen
    val buildHeadline: String,
    val backendConnectedBadge: String,
    val backendMissingTokenBadge: String,
    val noGameTitle: String,
    val abisPrefix: String,
    val signingModePrefix: String,
    val stagePassed: String,
    val stageFailed: String,
    val stageTitle: (BuildStageId, String) -> String,
    val stageDescription: (BuildStageId, String) -> String,
    val buildHaltedPrefix: String,
    val errorCodePrefix: String,
    val nextStepPrefix: String,
    val apkVerifiedTitle: String,
    val outputApkPathLabel: String,
    val apkSizeLabel: String,
    val verifiedAbisLabel: String,
    val certSha256Label: String,
    val remoteRunUrlLabel: String,
    val standaloneLimitationTitle: String,
    val runBuildBtn: String,
    val buildingBtn: String,
    val resetBtn: String,
    val openBackendSettingsBtn: String,
    val launchIsoReadyBtn: String,
    val launchIsoMissingLibBtn: String,
    // Engine Screen
    val engineHeadline: String,
    val nativeCoreStatusTitle: String,
    val inspectingBridgeText: String,
    val licenseHleTemplate: String, // "%s · HLE BIOS built-in"
    val licenseRepoPrefix: String,
    val abiVerifiedLabel: String,
    val abiUnverifiedLabel: String,
    val abiUnsupportedLabel: String,
    val rescanLibBtn: String,
    val moduleDescriptions: Map<String, String>,
    // Runtime Activity
    val defaultGameTitle: String,
    val missingIsoUriError: String,
    val bootIsoFailedError: String,
    val backBtn: String,
    // Settings Screen
    val settingsHeadline: String,
    val settingsSubtitle: String,
    val backendSectionTitle: String,
    val backendSectionDesc: String,
    val remoteOwnerLabel: String,
    val remoteRepoLabel: String,
    val remoteBranchLabel: String,
    val signingModeLabel: String,
    val signingModeReleaseTitle: String,
    val signingModeReleaseDesc: String,
    val signingModeDebugTitle: String,
    val signingModeDebugDesc: String,
    val githubTokenLabel: String,
    val githubTokenPlaceholder: String,
    val saveBackendBtn: String,
    val clearTokenBtn: String,
    val testConnectionBtn: String,
    val testingConnectionBtn: String,
    val languageSectionTitle: String,
    val languageSectionDesc: String,
    val languageEnglish: String,
    val languageEnglishDesc: String,
    val languageArabic: String,
    val languageArabicDesc: String,
    val appearanceSectionTitle: String,
    val appearanceSectionDesc: String,
    val themeDarkTitle: String,
    val themeDarkDesc: String,
    val themeLightTitle: String,
    val themeLightDesc: String,
    val themeSystemTitle: String,
    val themeSystemDesc: String,
    val aboutSectionTitle: String,
    val aboutAppSummary: String,
    val versionLabel: String,
    val appIdLabel: String,
    val engineCoreLabel: String,
    val engineCoreValue: String,
    val licenseLabel: String,
    val licenseValue: String,
    val systemInfoSectionTitle: String,
    val androidVersionLabel: String,
    val deviceModelLabel: String,
    val deviceAbisLabel: String,
    val buildAbiLabel: String,
    val nativeLibStateLabel: String,
    val nativeLibReadyValue: String,
    val nativeLibMissingValue: String,
    val nativeLibCheckingValue: String
)

private val EnglishStrings = AppStrings(
    appTitle = "PS2 APK Builder",
    tabConfigure = "Configure",
    tabBuild = "Build",
    tabEngine = "Engine",
    tabSettings = "Settings",
    openSettingsDesc = "Open Settings",
    configHeadline = "Disc Image & Package Setup",
    isoSourceTitle = "PlayStation 2 ISO Source",
    isoSourceSubtitle = "Select a legally owned PlayStation 2 disc image (.iso) from device storage.",
    pathPrefix = "Path",
    bytesUnit = "bytes",
    inspectingIsoBtn = "Inspecting ISO Header...",
    selectIsoBtn = "Select ISO File",
    changeIsoBtn = "Change ISO File",
    appIdentityTitle = "Application Identity",
    customIconDesc = "Custom app icon",
    launcherIconTitle = "Launcher App Icon",
    chooseIconBtn = "Choose Icon",
    replaceIconBtn = "Replace",
    clearBtn = "Clear",
    gameNameLabel = "Game Name",
    gameNamePlaceholder = "Shadow of the Colossus",
    packageNameLabel = "Android Package Name (applicationId)",
    packageNamePlaceholder = "com.ps2game.shadowcolossus",
    packageRequiredError = "Package name is required",
    packageSyntaxError = "Use reverse-domain syntax (e.g. com.ps2game.title)",
    targetAbisTitle = "Target Android NDK ABIs",
    abiBitnessTemplate = "%d-bit native C/C++ target",
    continueToBuildBtn = "Continue to APK Build Screen",
    invalidExtensionError = "Selected file '%s' does not have an .iso extension.",
    isoPermissionDeniedError = "Permission denied reading the selected ISO file. Please re-select the file via the system picker.",
    isoNotFoundError = "The selected ISO file could not be found or was moved.",
    isoIoErrorPrefix = "I/O error reading ISO header",
    isoInspectFailedError = "Failed to inspect selected ISO file.",
    buildHeadline = "APK Build Pipeline",
    backendConnectedBadge = "Remote Gradle Backend · GitHub Actions",
    backendMissingTokenBadge = "Backend Token Needed · Configure in Settings",
    noGameTitle = "No Game Title Configured",
    abisPrefix = "ABIs",
    signingModePrefix = "Signing",
    stagePassed = "Passed",
    stageFailed = "Failed",
    stageTitle = { id, fallback ->
        when (id) {
            BuildStageId.PREPARING_ISO -> "01. Preparing ISO"
            BuildStageId.PREPARING_BUILD_INPUTS -> "02. Preparing build inputs"
            BuildStageId.COMPILING_RESOURCES -> "03. Compiling resources"
            BuildStageId.COMPILING_DEX -> "04. Compiling DEX"
            BuildStageId.INTEGRATING_NATIVE_LIBRARIES -> "05. Integrating native libraries"
            BuildStageId.ASSEMBLING_APK -> "06. Assembling APK"
            BuildStageId.ALIGNING_APK -> "07. Aligning APK"
            BuildStageId.SIGNING_APK -> "08. Signing APK"
            BuildStageId.DOWNLOADING_APK -> "09. Downloading APK"
            BuildStageId.VERIFYING_APK -> "10. Verifying APK"
        }.ifEmpty { fallback }
    },
    stageDescription = { _, fallback -> fallback },
    buildHaltedPrefix = "Build Halted at",
    errorCodePrefix = "Error Code",
    nextStepPrefix = "Next step",
    apkVerifiedTitle = "Verified Signed APK Ready",
    outputApkPathLabel = "APK File Path",
    apkSizeLabel = "Verified Size",
    verifiedAbisLabel = "Verified ELF ABIs",
    certSha256Label = "Certificate SHA-256",
    remoteRunUrlLabel = "GitHub Actions Run",
    standaloneLimitationTitle = "Storage Scope Note",
    runBuildBtn = "Build & Sign APK",
    buildingBtn = "Building APK...",
    resetBtn = "Reset",
    openBackendSettingsBtn = "Configure Remote Backend",
    launchIsoReadyBtn = "Launch Selected ISO in Play! Runtime",
    launchIsoMissingLibBtn = "Launch ISO Requires Compiled libPlay.so",
    engineHeadline = "Play! Engine & NDK Bridge",
    nativeCoreStatusTitle = "Play! Native Core Status (libPlay.so)",
    inspectingBridgeText = "Inspecting native JNI bridge...",
    licenseHleTemplate = "%s · HLE BIOS built-in",
    licenseRepoPrefix = "License",
    abiVerifiedLabel = "VERIFIED",
    abiUnverifiedLabel = "UNVERIFIED (NDK build required)",
    abiUnsupportedLabel = "UNSUPPORTED",
    rescanLibBtn = "Re-scan libPlay.so",
    moduleDescriptions = mapOf(
        ":app" to "Jetpack Compose UI, SAF ISO/Icon pickers, RemoteGitHubActionsBackend, Settings/DataStore, PlayGameActivity, and PlayTouchControllerOverlay.",
        ":emulator-api" to "Pure Kotlin Ps2EmulatorEngine contract, ABI verification reports, and ISO-9660/SYSTEM.CNF inspector.",
        ":emulator-ndk-bridge" to "Official Play! JNI classes, GameConfig.xml asset, and official root CMakeLists.txt building libPlay.so.",
        ":apk-packager" to "10-stage APK build coordinator, ApkArchiveVerifier (ZIP/DEX/ARSC/ELF/signature/zipalign), and manifest validator."
    ),
    defaultGameTitle = "PlayStation 2 Title",
    missingIsoUriError = "No ISO URI was passed to PlayGameActivity.",
    bootIsoFailedError = "Failed to boot ISO with Play! engine.",
    backBtn = "Back",
    settingsHeadline = "Settings",
    settingsSubtitle = "Configure remote Gradle APK build backend, language, appearance, and Play! environment diagnostics.",
    backendSectionTitle = "Remote Gradle Build Backend (GitHub Actions)",
    backendSectionDesc = "Dispatches the real Gradle + Android SDK 35 + NDK 25.2 + AAPT2/D8/zipalign/apksigner pipeline and downloads the verified APK.",
    remoteOwnerLabel = "Repository Owner",
    remoteRepoLabel = "Repository Name",
    remoteBranchLabel = "Git Branch",
    signingModeLabel = "APK Signing Profile",
    signingModeReleaseTitle = "Release Ephemeral Key (v1/v2/v3)",
    signingModeReleaseDesc = "Generates a temporary per-run PKCS#12 RSA-2048 signing key and removes it immediately after apksigner.",
    signingModeDebugTitle = "CI Debug Key",
    signingModeDebugDesc = "Signs with CI androiddebugkey alias for rapid sideload testing.",
    githubTokenLabel = "GitHub Token (Actions Read/Write)",
    githubTokenPlaceholder = "github_pat_... or ghp_...",
    saveBackendBtn = "Save Backend Settings",
    clearTokenBtn = "Clear Token",
    testConnectionBtn = "Test Connection",
    testingConnectionBtn = "Testing...",
    languageSectionTitle = "Language & Layout Direction",
    languageSectionDesc = "Saved automatically across restarts. Arabic enables full right-to-left (RTL) layout.",
    languageEnglish = "English",
    languageEnglishDesc = "Left-to-right (LTR) interface",
    languageArabic = "العربية (Arabic)",
    languageArabicDesc = "Right-to-left (RTL) interface",
    appearanceSectionTitle = "Appearance",
    appearanceSectionDesc = "Dark Mode is enabled by default and can be switched anytime.",
    themeDarkTitle = "Dark Mode",
    themeDarkDesc = "High-contrast obsidian workspace (#0B0F17)",
    themeLightTitle = "Light Mode",
    themeLightDesc = "Clean daylight surface palette (#F8FAFC)",
    themeSystemTitle = "System Default",
    themeSystemDesc = "Follow Android system dark/light theme setting",
    aboutSectionTitle = "About PS2 APK Builder",
    aboutAppSummary = "Builds & verifies Android PS2 APKs around the official open-source Play! emulator engine with built-in HLE BIOS.",
    versionLabel = "App Version",
    appIdLabel = "Application ID",
    engineCoreLabel = "Emulator Core",
    engineCoreValue = "Play! (jpd002/Play-) · Built-in HLE BIOS",
    licenseLabel = "License",
    licenseValue = "2-Clause BSD License",
    systemInfoSectionTitle = "System Information",
    androidVersionLabel = "Android OS",
    deviceModelLabel = "Device Model",
    deviceAbisLabel = "Device Supported ABIs",
    buildAbiLabel = "APK Target ABI",
    nativeLibStateLabel = "Play! Core (libPlay.so)",
    nativeLibReadyValue = "Loaded & ELF-verified",
    nativeLibMissingValue = "Not compiled / missing for active ABI",
    nativeLibCheckingValue = "Checking..."
)

private val ArabicStrings = AppStrings(
    appTitle = "PS2 APK Builder",
    tabConfigure = "الإعداد",
    tabBuild = "البناء",
    tabEngine = "المحرك",
    tabSettings = "الإعدادات",
    openSettingsDesc = "فتح الإعدادات",
    configHeadline = "إعداد ملف ISO والحزمة",
    isoSourceTitle = "مصدر ملف PlayStation 2 ISO",
    isoSourceSubtitle = "اختر ملف قرص PlayStation 2 (.iso) قانوني من مساحة تخزين الجهاز.",
    pathPrefix = "المسار",
    bytesUnit = "بايت",
    inspectingIsoBtn = "جارٍ فحص ترويسة ISO...",
    selectIsoBtn = "اختيار ملف ISO",
    changeIsoBtn = "تغيير ملف ISO",
    appIdentityTitle = "هوية التطبيق",
    customIconDesc = "أيقونة التطبيق المخصصة",
    launcherIconTitle = "أيقونة مشغّل التطبيق",
    chooseIconBtn = "اختيار أيقونة",
    replaceIconBtn = "تغيير",
    clearBtn = "مسح",
    gameNameLabel = "اسم اللعبة",
    gameNamePlaceholder = "Shadow of the Colossus",
    packageNameLabel = "اسم حزمة أندرويد (applicationId)",
    packageNamePlaceholder = "com.ps2game.shadowcolossus",
    packageRequiredError = "اسم الحزمة مطلوب",
    packageSyntaxError = "استخدم صيغة النطاق العكسي (مثال: com.ps2game.title)",
    targetAbisTitle = "معماريات Android NDK المستهدفة",
    abiBitnessTemplate = "هدف أصلي %d-bit بلغة C/C++",
    continueToBuildBtn = "المتابعة إلى شاشة بناء APK",
    invalidExtensionError = "الملف المختار '%s' لا ينتهي بالامتداد .iso.",
    isoPermissionDeniedError = "تم رفض إذن قراءة ملف ISO المحدد. يرجى إعادة اختياره عبر منتقي النظام.",
    isoNotFoundError = "تعذّر العثور على ملف ISO المحدد أو تم نقله.",
    isoIoErrorPrefix = "خطأ إدخال/إخراج أثناء قراءة ترويسة ISO",
    isoInspectFailedError = "فشل فحص ملف ISO المحدد.",
    buildHeadline = "مسار بناء APK",
    backendConnectedBadge = "خادم بناء Gradle البعيد · GitHub Actions",
    backendMissingTokenBadge = "يتطلب رمز GitHub من الإعدادات",
    noGameTitle = "لم يتم تحديد اسم لعبة",
    abisPrefix = "المعماريات",
    signingModePrefix = "التوقيع",
    stagePassed = "نجحت",
    stageFailed = "فشلت",
    stageTitle = { id, fallback ->
        when (id) {
            BuildStageId.PREPARING_ISO -> "01. تجهيز وفحص ملف ISO"
            BuildStageId.PREPARING_BUILD_INPUTS -> "02. تجهيز مدخلات البناء"
            BuildStageId.COMPILING_RESOURCES -> "03. ترجمة الموارد (AAPT2)"
            BuildStageId.COMPILING_DEX -> "04. ترجمة شيفرة DEX / Kotlin"
            BuildStageId.INTEGRATING_NATIVE_LIBRARIES -> "05. دمج مكتبات Play! الأصلية (.so)"
            BuildStageId.ASSEMBLING_APK -> "06. تجميع حزمة APK عبر Gradle"
            BuildStageId.ALIGNING_APK -> "07. محاذاة APK (zipalign)"
            BuildStageId.SIGNING_APK -> "08. توقيع APK (apksigner)"
            BuildStageId.DOWNLOADING_APK -> "09. تنزيل APK الموقّع"
            BuildStageId.VERIFYING_APK -> "10. التحقق النهائي من APK"
        }.ifEmpty { fallback }
    },
    stageDescription = { id, fallback ->
        when (id) {
            BuildStageId.PREPARING_ISO -> "التحقق من القطاع 16 (CD001) ومدخل BOOT2 في SYSTEM.CNF وصلاحية القراءة."
            BuildStageId.PREPARING_BUILD_INPUTS -> "فحص اسم اللعبة ومعرّف الحزمة applicationId والمعماريات وخيارات التوقيع."
            BuildStageId.COMPILING_RESOURCES -> "فحص أدوات Android SDK / AAPT2 وترجمة ملفات XML والموارد."
            BuildStageId.COMPILING_DEX -> "ترجمة Kotlin/Java وجسر Play! JNI إلى شيفرة DEX عبر D8."
            BuildStageId.INTEGRATING_NATIVE_LIBRARIES -> "بناء ودمج مكتبة libPlay.so للمعماريات المحددة ARM64/ARM32."
            BuildStageId.ASSEMBLING_APK -> "تنفيذ مهام Gradle لإنتاج حزمة APK النهائية."
            BuildStageId.ALIGNING_APK -> "تشغيل أداة zipalign (-p -f 4) والتحقق من محاذاة 4 بايت."
            BuildStageId.SIGNING_APK -> "توقيع الحزمة بأداة apksigner (v1/v2/v3) دون كشف بيانات المفاتيح."
            BuildStageId.DOWNLOADING_APK -> "تنزيل ملف APK الموقّع من GitHub Actions إلى مساحة تخزين الجهاز."
            BuildStageId.VERIFYING_APK -> "فحص الحجم الفعلي وملفات DEX و ARSC و ELF في libPlay.so والتوقيع."
        }.ifEmpty { fallback }
    },
    buildHaltedPrefix = "توقف البناء عند",
    errorCodePrefix = "رمز الخطأ",
    nextStepPrefix = "الخطوة التالية",
    apkVerifiedTitle = "تم بناء وتوقيع APK والتحقق منه بنجاح",
    outputApkPathLabel = "مسار ملف APK",
    apkSizeLabel = "الحجم الفعلي",
    verifiedAbisLabel = "المعماريات المتحققة",
    certSha256Label = "بصمة الشهادة SHA-256",
    remoteRunUrlLabel = "رابط التشغيل على GitHub Actions",
    standaloneLimitationTitle = "ملاحظة حول ملف ISO",
    runBuildBtn = "بناء وتوقيع APK",
    buildingBtn = "جارٍ بناء APK...",
    resetBtn = "إعادة ضبط",
    openBackendSettingsBtn = "إعداد خادم البناء البعيد",
    launchIsoReadyBtn = "تشغيل ملف ISO عبر نواة Play!",
    launchIsoMissingLibBtn = "يتطلب التشغيل توفر مكتبة libPlay.so مترجمة",
    engineHeadline = "محرك Play! وجسر NDK",
    nativeCoreStatusTitle = "حالة نواة Play! الأصلية (libPlay.so)",
    inspectingBridgeText = "جارٍ فحص جسر JNI الأصلي...",
    licenseHleTemplate = "%s · نظام HLE BIOS مدمج",
    licenseRepoPrefix = "الترخيص",
    abiVerifiedLabel = "تم التحقق",
    abiUnverifiedLabel = "غير متحقق (يتطلب بناء NDK)",
    abiUnsupportedLabel = "غير مدعوم",
    rescanLibBtn = "إعادة فحص libPlay.so",
    moduleDescriptions = mapOf(
        ":app" to "واجهة Jetpack Compose ومنتقي SAF وخادم GitHub Actions البعيد والإعدادات و PlayGameActivity ووحدة التحكم اللمسية.",
        ":emulator-api" to "عقد Ps2EmulatorEngine المستقل وتقارير فحص المعماريات وفاحص ترويسة ISO-9660/SYSTEM.CNF.",
        ":emulator-ndk-bridge" to "فئات Play! JNI الرسمية وملف GameConfig.xml وبناء CMakeLists.txt الرسمي لإنتاج libPlay.so.",
        ":apk-packager" to "مسار بناء APK من 10 مراحل وفاحص ApkArchiveVerifier (ZIP/DEX/ARSC/ELF/التوقيع) ومولّد Manifest."
    ),
    defaultGameTitle = "لعبة PlayStation 2",
    missingIsoUriError = "لم يتم تمرير رابط ISO إلى PlayGameActivity.",
    bootIsoFailedError = "فشل إقلاع ملف ISO عبر محرك Play!.",
    backBtn = "رجوع",
    settingsHeadline = "الإعدادات",
    settingsSubtitle = "إعداد خادم بناء Gradle البعيد واللغة والمظهر ومعلومات محرك Play!.",
    backendSectionTitle = "خادم بناء Gradle البعيد (GitHub Actions)",
    backendSectionDesc = "يشغّل مسار Gradle + Android SDK 35 + NDK 25.2 + AAPT2/D8/zipalign/apksigner الحقيقي وينزّل ملف APK بعد التحقق منه.",
    remoteOwnerLabel = "مالك المستودع",
    remoteRepoLabel = "اسم المستودع",
    remoteBranchLabel = "الفرع (Branch)",
    signingModeLabel = "وضع توقيع APK",
    signingModeReleaseTitle = "مفتاح إصدار مؤقت (v1/v2/v3)",
    signingModeReleaseDesc = "ينشئ مفتاح PKCS#12 مؤقتًا لكل بناء ثم يحذفه مباشرة بعد apksigner.",
    signingModeDebugTitle = "مفتاح تجريبي (Debug CI)",
    signingModeDebugDesc = "توقيع تجريبي سريع لاختبار التثبيت الجانبي.",
    githubTokenLabel = "رمز GitHub (صلاحية Actions قراءة وكتابة)",
    githubTokenPlaceholder = "github_pat_... أو ghp_...",
    saveBackendBtn = "حفظ إعدادات الخادم",
    clearTokenBtn = "مسح الرمز",
    testConnectionBtn = "اختبار الاتصال",
    testingConnectionBtn = "جارٍ الاختبار...",
    languageSectionTitle = "اللغة واتجاه الواجهة",
    languageSectionDesc = "يُحفظ الاختيار تلقائياً بعد إعادة تشغيل التطبيق. العربية تفعّل اتجاه العرض من اليمين إلى اليسار (RTL).",
    languageEnglish = "English",
    languageEnglishDesc = "واجهة إنجليزية من اليسار إلى اليسار (LTR)",
    languageArabic = "العربية",
    languageArabicDesc = "واجهة عربية كاملة من اليمين إلى اليسار (RTL)",
    appearanceSectionTitle = "المظهر",
    appearanceSectionDesc = "الوضع الداكن هو الافتراضي ويمكن التبديل في أي وقت.",
    themeDarkTitle = "الوضع الداكن (Dark Mode)",
    themeDarkDesc = "واجهة داكنة مريحة وعالية التباين (#0B0F17)",
    themeLightTitle = "الوضع الفاتح (Light Mode)",
    themeLightDesc = "ألوان نهارية واضحة ومشرقة (#F8FAFC)",
    themeSystemTitle = "افتراضي النظام (System Default)",
    themeSystemDesc = "اتباع سمة أندرويد التلقائية (فاتح / داكن)",
    aboutSectionTitle = "حول التطبيق",
    aboutAppSummary = "أداة أندرويد لفحص أقراص PS2 وبناء وتوقيع حزم APK حول محاكي Play! مفتوح المصدر المعتمد على HLE BIOS مدمج.",
    versionLabel = "إصدار التطبيق",
    appIdLabel = "معرّف الحزمة",
    engineCoreLabel = "نواة المحاكاة",
    engineCoreValue = "Play! (jpd002/Play-) · HLE BIOS مدمج",
    licenseLabel = "الترخيص",
    licenseValue = "رخصة BSD ثنائية البنود (2-Clause BSD)",
    systemInfoSectionTitle = "معلومات النظام",
    androidVersionLabel = "نظام أندرويد",
    deviceModelLabel = "طراز الجهاز",
    deviceAbisLabel = "معماريات المعالج المدعومة",
    buildAbiLabel = "معمارية بناء APK",
    nativeLibStateLabel = "حالة مكتبة libPlay.so",
    nativeLibReadyValue = "محمّلة ومتحقق من صيغة ELF",
    nativeLibMissingValue = "غير مترجمة / مفقودة للمعمارية النشطة",
    nativeLibCheckingValue = "جارٍ الفحص..."
)

fun appStringsFor(language: AppLanguage): AppStrings = when (language) {
    AppLanguage.ENGLISH -> EnglishStrings
    AppLanguage.ARABIC -> ArabicStrings
}

val LocalAppStrings = staticCompositionLocalOf { EnglishStrings }`,
    },
    {
      path: 'app/src/main/java/com/ps2apkbuilder/app/settings/SettingsPreferences.kt',
      module: ':app',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.app.settings

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ps2apkbuilder.packager.ApkSigningMode
import com.ps2apkbuilder.packager.RemoteBuildConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "ps2_apk_builder_settings"
)

enum class AppLanguage(val code: String) {
    ENGLISH("en"),
    ARABIC("ar");

    companion object {
        fun fromCode(code: String?): AppLanguage =
            entries.firstOrNull { it.code == code } ?: ENGLISH
    }
}

enum class AppThemeMode(val storageKey: String) {
    DARK("dark"),
    LIGHT("light"),
    SYSTEM("system");

    companion object {
        fun fromKey(key: String?): AppThemeMode =
            entries.firstOrNull { it.storageKey == key } ?: DARK
    }
}

data class UserSettings(
    val language: AppLanguage = AppLanguage.ENGLISH,
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val remoteOwner: String = RemoteBuildConfig.DEFAULT_OWNER,
    val remoteRepo: String = RemoteBuildConfig.DEFAULT_REPO,
    val remoteBranch: String = RemoteBuildConfig.DEFAULT_BRANCH,
    val githubToken: String = "",
    val signingMode: ApkSigningMode = ApkSigningMode.EPHEMERAL_RELEASE
) {
    fun toRemoteBuildConfig(): RemoteBuildConfig = RemoteBuildConfig(
        owner = remoteOwner.trim().ifEmpty { RemoteBuildConfig.DEFAULT_OWNER },
        repo = remoteRepo.trim().ifEmpty { RemoteBuildConfig.DEFAULT_REPO },
        branch = remoteBranch.trim().ifEmpty { RemoteBuildConfig.DEFAULT_BRANCH },
        workflowFile = RemoteBuildConfig.DEFAULT_WORKFLOW,
        githubToken = githubToken.trim()
    )
}

class SettingsRepository(private val context: Context) {

    private object Keys {
        val LANGUAGE = stringPreferencesKey("app_language")
        val THEME_MODE = stringPreferencesKey("app_theme_mode")
        val REMOTE_OWNER = stringPreferencesKey("remote_owner")
        val REMOTE_REPO = stringPreferencesKey("remote_repo")
        val REMOTE_BRANCH = stringPreferencesKey("remote_branch")
        val GITHUB_TOKEN = stringPreferencesKey("remote_github_token")
        val SIGNING_MODE = stringPreferencesKey("apk_signing_mode")
    }

    val settingsFlow: Flow<UserSettings> = context.settingsDataStore.data
        .catch { exception ->
            if (exception is IOException) {
                emit(androidx.datastore.preferences.core.emptyPreferences())
            } else {
                throw exception
            }
        }
        .map { prefs ->
            UserSettings(
                language = AppLanguage.fromCode(prefs[Keys.LANGUAGE]),
                themeMode = AppThemeMode.fromKey(prefs[Keys.THEME_MODE]),
                remoteOwner = prefs[Keys.REMOTE_OWNER]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_OWNER,
                remoteRepo = prefs[Keys.REMOTE_REPO]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_REPO,
                remoteBranch = prefs[Keys.REMOTE_BRANCH]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_BRANCH,
                githubToken = prefs[Keys.GITHUB_TOKEN] ?: "",
                signingMode = ApkSigningMode.fromWorkflowValue(prefs[Keys.SIGNING_MODE])
            )
        }

    suspend fun setLanguage(language: AppLanguage) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.LANGUAGE] = language.code
        }
    }

    suspend fun setThemeMode(mode: AppThemeMode) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.THEME_MODE] = mode.storageKey
        }
    }

    suspend fun setRemoteRepository(owner: String, repo: String, branch: String) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.REMOTE_OWNER] = owner.trim()
            prefs[Keys.REMOTE_REPO] = repo.trim()
            prefs[Keys.REMOTE_BRANCH] = branch.trim()
        }
    }

    suspend fun setGithubToken(token: String) {
        context.settingsDataStore.edit { prefs ->
            val trimmed = token.trim()
            if (trimmed.isEmpty()) {
                prefs.remove(Keys.GITHUB_TOKEN)
            } else {
                prefs[Keys.GITHUB_TOKEN] = trimmed
            }
        }
    }

    suspend fun setSigningMode(mode: ApkSigningMode) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.SIGNING_MODE] = mode.workflowValue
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

import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

data class BuildSnapshot(
    val stages: List<BuildStageProgress>,
    val outcome: ApkBuildOutcome
)

/**
 * Coordinates the 10-stage APK build pipeline:
 * 1. Preparing ISO (sector-16 + SYSTEM.CNF BOOT2 verification)
 * 2. Preparing build inputs (manifest, package ID, ABI & signing configuration)
 * 3..10. Delegated to a real [ApkBuildBackend] (remote GitHub Actions Gradle/SDK runner
 *        that runs AAPT2, D8, Play! NDK compilation, Gradle assembly, zipalign, apksigner,
 *        artifact download, and binary APK verification).
 *
 * Strictly honest: never reports 100% or [ApkBuildOutcome.Succeeded] before a real,
 * nonzero, signed, aligned, ELF-verified APK exists and passes inspection.
 */
class ApkBuildPipeline(
    private val emulatorEngine: Ps2EmulatorEngine,
    private val verifyIsoReadable: suspend (String) -> Result<IsoMetadata>,
    private val buildBackend: ApkBuildBackend = UnconfiguredBuildBackend()
) {
    fun initialStages(): List<BuildStageProgress> = listOf(
        BuildStageProgress(
            id = BuildStageId.PREPARING_ISO,
            title = "Preparing ISO",
            description = "Verify ISO-9660 Sector 16 (CD001), SYSTEM.CNF BOOT2 entry, and readable SAF stream."
        ),
        BuildStageProgress(
            id = BuildStageId.PREPARING_BUILD_INPUTS,
            title = "Preparing build inputs",
            description = "Validate game title, Android applicationId, target ABIs, and wrapper manifest inputs."
        ),
        BuildStageProgress(
            id = BuildStageId.COMPILING_RESOURCES,
            title = "Compiling resources",
            description = "Validate Android SDK / AAPT2 toolchain and compile Android XML/mipmap resources."
        ),
        BuildStageProgress(
            id = BuildStageId.COMPILING_DEX,
            title = "Compiling DEX",
            description = "Compile Kotlin/Java sources (including Play! JNI bridge) into DEX via D8."
        ),
        BuildStageProgress(
            id = BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
            title = "Integrating native libraries",
            description = "Compile & package Play! native engine (libPlay.so) for selected ARM64/ARM32 ABIs."
        ),
        BuildStageProgress(
            id = BuildStageId.ASSEMBLING_APK,
            title = "Assembling APK",
            description = "Execute Gradle release assembly (:app:assembleArm64Release / :app:assembleArm32Release)."
        ),
        BuildStageProgress(
            id = BuildStageId.ALIGNING_APK,
            title = "Aligning APK",
            description = "Run Android SDK zipalign (-p -f 4) and verify 4-byte ZIP entry alignment."
        ),
        BuildStageProgress(
            id = BuildStageId.SIGNING_APK,
            title = "Signing APK",
            description = "Sign APK with apksigner (v1/v2/v3) without exposing keystore credentials."
        ),
        BuildStageProgress(
            id = BuildStageId.DOWNLOADING_APK,
            title = "Downloading APK",
            description = if (buildBackend.isRemoteBackend) {
                "Download signed APK artifact from \${buildBackend.backendDisplayName} to device storage."
            } else {
                "Transfer generated APK artifact to verified local output storage."
            }
        ),
        BuildStageProgress(
            id = BuildStageId.VERIFYING_APK,
            title = "Verifying APK",
            description = "Verify nonzero APK file size, ZIP/DEX/ARSC/ELF headers, alignment, and signature."
        )
    )

    fun execute(request: ApkBuildRequest): Flow<BuildSnapshot> = flow {
        val stages = initialStages().toMutableList()
        val indexByStage = stages.withIndex().associate { it.value.id to it.index }

        fun updateStage(
            stageId: BuildStageId,
            status: StepStatus,
            detail: String? = null
        ) {
            val idx = indexByStage[stageId] ?: return
            stages[idx] = stages[idx].copy(
                status = status,
                detailMessage = detail ?: stages[idx].detailMessage
            )
        }

        fun emitSnapshot(outcome: ApkBuildOutcome) = BuildSnapshot(stages.toList(), outcome)

        // Stage 1: Preparing ISO
        updateStage(BuildStageId.PREPARING_ISO, StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.05f, BuildStageId.PREPARING_ISO)))

        val verifiedResult = verifyIsoReadable(request.isoUri)
        if (verifiedResult.isFailure) {
            val err = verifiedResult.exceptionOrNull()?.message
                ?: "Selected ISO URI is no longer readable or permission was revoked."
            updateStage(BuildStageId.PREPARING_ISO, StepStatus.FAILED, err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_ISO,
                        errorCode = BuildErrorCode.INVALID_ISO,
                        reason = err,
                        remediation = "Re-select the .iso file using the Android file picker to restore read permission."
                    )
                )
            )
            return@flow
        }

        val liveMetadata = verifiedResult.getOrThrow()
        if (!liveMetadata.hasIso9660Signature || !liveMetadata.isPlayStation2Disc || liveMetadata.sizeBytes <= 0L) {
            updateStage(BuildStageId.PREPARING_ISO, StepStatus.FAILED, liveMetadata.validationDetail)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_ISO,
                        errorCode = BuildErrorCode.INVALID_ISO,
                        reason = liveMetadata.validationDetail,
                        remediation = "Select a valid, uncompressed PlayStation 2 .iso disc image containing CD001 & SYSTEM.CNF."
                    )
                )
            )
            return@flow
        }

        updateStage(
            BuildStageId.PREPARING_ISO,
            StepStatus.PASSED,
            liveMetadata.validationDetail
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.12f, BuildStageId.PREPARING_BUILD_INPUTS)))

        // Stage 2: Preparing build inputs
        updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.15f, BuildStageId.PREPARING_BUILD_INPUTS)))

        if (request.gameName.isBlank() ||
            !ManifestTemplateGenerator.isValidPackageName(request.packageName) ||
            request.targetAbis.isEmpty()
        ) {
            val msg = "Invalid game name, package identifier, or empty ABI target list."
            updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.FAILED, msg)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_BUILD_INPUTS,
                        errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                        reason = msg,
                        remediation = "Provide a non-empty game name, valid reverse-domain applicationId, and at least one ABI."
                    )
                )
            )
            return@flow
        }

        val manifestXml = ManifestTemplateGenerator.generateAndroidManifestXml(
            gameName = request.gameName.trim(),
            packageName = request.packageName.trim(),
            targetAbis = request.targetAbis
        )
        val runtimePropsResult = emulatorEngine.prepareRuntimeManifest(
            RuntimeConfig(
                packageName = request.packageName.trim(),
                gameTitle = request.gameName.trim(),
                targetAbis = request.targetAbis
            )
        )
        if (runtimePropsResult.isFailure) {
            val err = runtimePropsResult.exceptionOrNull()?.message ?: "Failed to prepare runtime manifest."
            updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.FAILED, err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_BUILD_INPUTS,
                        errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                        reason = err,
                        remediation = "Verify emulator runtime configuration."
                    )
                )
            )
            return@flow
        }

        val serialInfo = liveMetadata.volumeIdentifier?.takeIf { it.isNotBlank() } ?: liveMetadata.displayName
        updateStage(
            BuildStageId.PREPARING_BUILD_INPUTS,
            StepStatus.PASSED,
            "Prepared inputs (\${manifestXml.length}B manifest, \${request.packageName.trim()}, ISO ID: $serialInfo, mode: \${request.signingMode.workflowValue})."
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.20f, BuildStageId.COMPILING_RESOURCES)))

        // Stages 3..10: Real APK Build Backend Execution
        var terminalReceived = false
        buildBackend.buildAndVerifyApk(request).collect { event ->
            when (event) {
                is BackendEvent.StageUpdate -> {
                    updateStage(event.stage, event.status, event.detail)
                    val clampedProgress = event.overallProgress.coerceIn(0.20f, 0.99f)
                    emit(
                        emitSnapshot(
                            ApkBuildOutcome.InProgress(
                                overallProgress = clampedProgress,
                                activeStage = event.stage,
                                statusNote = event.statusNote
                            )
                        )
                    )
                }

                is BackendEvent.Failed -> {
                    terminalReceived = true
                    updateStage(event.failedStage, StepStatus.FAILED, event.reason)
                    val failedIdx = indexByStage[event.failedStage] ?: stages.lastIndex
                    for (i in (failedIdx + 1) until stages.size) {
                        if (stages[i].status == StepStatus.PENDING || stages[i].status == StepStatus.RUNNING) {
                            stages[i] = stages[i].copy(
                                status = StepStatus.BLOCKED,
                                detailMessage = "Blocked due to failure at \${stages[failedIdx].title}."
                            )
                        }
                    }
                    emit(
                        emitSnapshot(
                            ApkBuildOutcome.Failed(
                                failedStage = event.failedStage,
                                errorCode = event.errorCode,
                                reason = event.reason,
                                remediation = event.remediation
                            )
                        )
                    )
                }

                is BackendEvent.Completed -> {
                    if (!event.report.signatureVerified || event.report.apkSizeBytes <= 0L) {
                        terminalReceived = true
                        val err = "Backend completed without a verified nonzero signed APK."
                        updateStage(BuildStageId.VERIFYING_APK, StepStatus.FAILED, err)
                        emit(
                            emitSnapshot(
                                ApkBuildOutcome.Failed(
                                    failedStage = BuildStageId.VERIFYING_APK,
                                    errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                                    reason = err,
                                    remediation = "Inspect remote workflow logs and retry build."
                                )
                            )
                        )
                    } else {
                        terminalReceived = true
                        for (i in stages.indices) {
                            if (stages[i].status != StepStatus.PASSED) {
                                stages[i] = stages[i].copy(status = StepStatus.PASSED)
                            }
                        }
                        emit(emitSnapshot(ApkBuildOutcome.Succeeded(event.report)))
                    }
                }
            }
        }

        if (!terminalReceived) {
            updateStage(
                BuildStageId.VERIFYING_APK,
                StepStatus.FAILED,
                "Build backend terminated before producing a verified APK."
            )
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = "Build backend stream ended unexpectedly without APK verification.",
                        remediation = "Check network connectivity and retry."
                    )
                )
            )
        }
    }
}`,
    },
    {
      path: 'apk-packager/src/test/java/com/ps2apkbuilder/packager/ApkBuildPipelineTest.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.AbiSupportReport
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.EmulatorCapabilities
import com.ps2apkbuilder.emulator.api.EngineLicenseInfo
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ApkBuildPipelineTest {

    private val testLicenseInfo = EngineLicenseInfo(
        engineName = "Play! (jpd002/Play-)",
        repositoryUrl = "https://github.com/jpd002/Play-",
        licenseName = "2-Clause BSD License",
        usesHleBios = true
    )

    private val testAbiReports = listOf(
        AbiSupportReport(
            abi = EmulatorAbi.ARM64_V8A,
            state = AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
            notes = "ARM64 test fixture"
        ),
        AbiSupportReport(
            abi = EmulatorAbi.ARMEABI_V7A,
            state = AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
            notes = "ARM32 test fixture"
        )
    )

    private val testCapabilities = EmulatorCapabilities(
        engineId = "play-ps2-emulator",
        engineName = "Play! PS2 Emulator",
        engineVersion = "jpd002/Play-",
        licenseInfo = testLicenseInfo,
        abiReports = testAbiReports,
        isCoreBundled = false,
        notes = "Pure JVM test fixture capabilities"
    )

    private val fakeEngine = object : Ps2EmulatorEngine {
        override suspend fun inspectCapabilities(): EngineStatus = EngineStatus.MissingNativeCore(
            reason = "Pure JVM test environment does not bundle native libPlay.so.",
            expectedSharedLibraries = listOf("libPlay.so"),
            abiReports = testCapabilities.abiReports,
            licenseInfo = testCapabilities.licenseInfo
        )

        override suspend fun verifyNativeLibrariesForAbis(
            abis: Set<EmulatorAbi>
        ): Result<List<String>> = Result.failure(
            IllegalStateException("Native libraries require Android NDK compilation.")
        )

        override suspend fun prepareRuntimeManifest(
            config: RuntimeConfig
        ): Result<Map<String, String>> = Result.success(
            mapOf(
                "ps2.engine" to "play-bsd2",
                "ps2.package_name" to config.packageName,
                "ps2.game_title" to config.gameTitle,
                "ps2.target_abis" to config.targetAbis.joinToString(",") { it.abiName }
            )
        )

        override suspend fun bootIsoUri(isoUriString: String): Result<Unit> = Result.success(Unit)
    }

    private val validMetadata = IsoMetadata(
        displayName = "ArmyMenRTS.iso",
        filePath = "/storage/emulated/0/ArmyMenRTS.iso",
        sizeBytes = 700_000_000L,
        hasIso9660Signature = true,
        isPlayStation2Disc = true,
        volumeIdentifier = "SLUS_20461",
        systemIdentifier = "PLAYSTATION",
        bootExecutable = "cdrom0:\\\\SLUS_204.61;1",
        videoMode = "NTSC",
        logicalBlockSize = 2048,
        volumeSpaceBlocks = 341_796L,
        validationDetail = "Verified ISO-9660 CD001 & PLAYSTATION BOOT2"
    )

    private fun sampleRequest() = ApkBuildRequest(
        isoUri = "content://com.android.externalstorage.documents/document/primary%3AArmyMenRTS.iso",
        isoMetadata = validMetadata,
        gameName = "Army Men RTS",
        packageName = "com.ps2game.armymenrts",
        targetAbis = setOf(EmulatorAbi.ARM64_V8A)
    )

    @Test
    fun initialStages_containsAllTenExplicitBuildStages() {
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) })
        val stages = pipeline.initialStages()
        assertEquals(10, stages.size)
        assertEquals(BuildStageId.PREPARING_ISO, stages.first().id)
        assertEquals(BuildStageId.VERIFYING_APK, stages.last().id)
    }

    @Test
    fun execute_withUnconfiguredBackend_neverFakesSuccess() = runBlocking {
        val pipeline = ApkBuildPipeline(
            emulatorEngine = fakeEngine,
            verifyIsoReadable = { Result.success(validMetadata) },
            buildBackend = UnconfiguredBuildBackend()
        )
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val terminal = snapshots.last()
        assertTrue(terminal.outcome is ApkBuildOutcome.Failed)
        val failed = terminal.outcome as ApkBuildOutcome.Failed
        assertEquals(BuildErrorCode.MISSING_ANDROID_SDK, failed.errorCode)
        assertEquals(BuildStageId.COMPILING_RESOURCES, failed.failedStage)
        assertEquals(StepStatus.PASSED, terminal.stages[0].status)
        assertEquals(StepStatus.PASSED, terminal.stages[1].status)
        assertEquals(StepStatus.FAILED, terminal.stages[2].status)
        assertTrue(terminal.stages.drop(3).all { it.status == StepStatus.BLOCKED })
    }

    @Test
    fun execute_rejectsUnverifiedZeroByteBackendCompletion() = runBlocking {
        val dishonestBackend = object : ApkBuildBackend {
            override val isRemoteBackend: Boolean = true
            override val backendDisplayName: String = "Test Backend"
            override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
                emit(
                    BackendEvent.Completed(
                        VerifiedApkReport(
                            outputApkPath = "/tmp/fake.apk",
                            apkSizeBytes = 0L,
                            verifiedAbis = emptyList(),
                            packageName = request.packageName,
                            isRemoteBuild = true,
                            signatureVerified = false,
                            alignmentVerified = false,
                            signingMode = ApkSigningMode.EPHEMERAL_RELEASE,
                            engineIntegrationSummary = "none",
                            standaloneIsoLimitation = "none"
                        )
                    )
                )
            }
        }
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) }, dishonestBackend)
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val failed = snapshots.last().outcome as ApkBuildOutcome.Failed
        assertEquals(BuildErrorCode.APK_VERIFICATION_FAILURE, failed.errorCode)
        assertEquals(BuildStageId.VERIFYING_APK, failed.failedStage)
    }

    @Test
    fun execute_succeedsOnlyAfterVerifiedSignedNonzeroReport() = runBlocking {
        val verifiedBackend = object : ApkBuildBackend {
            override val isRemoteBackend: Boolean = true
            override val backendDisplayName: String = "GitHub Actions Gradle Runner"
            override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
                emit(
                    BackendEvent.StageUpdate(
                        stage = BuildStageId.ASSEMBLING_APK,
                        status = StepStatus.RUNNING,
                        detail = "Running :app:assembleArm64Release",
                        overallProgress = 0.70f
                    )
                )
                emit(
                    BackendEvent.Completed(
                        VerifiedApkReport(
                            outputApkPath = "/storage/emulated/0/Download/ps2-arm64-v8a.apk",
                            apkSizeBytes = 98_500_000L,
                            verifiedAbis = listOf(EmulatorAbi.ARM64_V8A),
                            packageName = request.packageName,
                            isRemoteBuild = true,
                            remoteRunUrl = "https://github.com/mohamedtaher7019-crypto/ps2-to-apk/actions/runs/17",
                            signatureVerified = true,
                            alignmentVerified = true,
                            signingMode = ApkSigningMode.EPHEMERAL_RELEASE,
                            certificateSha256 = "AA:BB:CC",
                            engineIntegrationSummary = "libPlay.so compiled for arm64-v8a",
                            standaloneIsoLimitation = "Booted via SAF"
                        )
                    )
                )
            }
        }
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) }, verifiedBackend)
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val terminal = snapshots.last()
        assertTrue(terminal.outcome is ApkBuildOutcome.Succeeded)
        assertTrue(terminal.stages.all { it.status == StepStatus.PASSED })
    }
}`,
    },
    {
      path: 'apk-packager/src/test/java/com/ps2apkbuilder/packager/ApkArchiveVerifierTest.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class ApkArchiveVerifierTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    @Test
    fun verify_rejectsEmptyFile() {
        val emptyFile = tempFolder.newFile("empty.apk")
        val result = ApkArchiveVerifier.verify(emptyFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertEquals(0L, result.fileSizeBytes)
    }

    @Test
    fun verify_rejectsUnsignedArchive() {
        val apkFile = tempFolder.newFile("unsigned.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = true))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertTrue(result.hasManifest)
        assertTrue(result.hasDex)
        assertTrue(result.hasResources)
        assertTrue(result.hasPlayGameConfig)
        assertEquals(listOf(EmulatorAbi.ARM64_V8A), result.verifiedAbis)
        assertFalse(result.hasV1Signature)
        assertFalse(result.hasApkSigBlockV2OrV3)
    }

    @Test
    fun verify_rejectsWrongAbiElfHeader() {
        val apkFile = tempFolder.newFile("wrong-abi.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            // Provide 32-bit ARM ELF under arm64-v8a directory -> must fail ABI check
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = false))
            writeZipEntry(zos, "META-INF/MANIFEST.MF", "Manifest-Version: 1.0\\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.SF", "Signature-Version: 1.0\\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.RSA", byteArrayOf(0x30, 0x82.toByte(), 0x01, 0x00))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertTrue(result.verifiedAbis.isEmpty())
    }

    @Test
    fun verify_acceptsValidSignedArchiveWithMatchingElf() {
        val apkFile = tempFolder.newFile("valid-signed.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = true))
            writeZipEntry(zos, "META-INF/MANIFEST.MF", "Manifest-Version: 1.0\\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.SF", "Signature-Version: 1.0\\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.RSA", byteArrayOf(0x30, 0x82.toByte(), 0x01, 0x00))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertTrue(result.isValidSignedApk)
        assertTrue(result.hasV1Signature)
        assertEquals(listOf(EmulatorAbi.ARM64_V8A), result.verifiedAbis)
    }

    private fun writeZipEntry(zos: ZipOutputStream, name: String, bytes: ByteArray) {
        zos.putNextEntry(ZipEntry(name))
        zos.write(bytes)
        zos.closeEntry()
    }

    private fun createMinimalElfHeader(is64Bit: Boolean): ByteArray {
        val header = ByteArray(24)
        header[0] = 0x7F
        header[1] = 'E'.code.toByte()
        header[2] = 'L'.code.toByte()
        header[3] = 'F'.code.toByte()
        header[4] = if (is64Bit) 2 else 1 // ELF64 vs ELF32
        header[5] = 1 // Little endian
        header[6] = 1 // EV_CURRENT
        val machine = if (is64Bit) 183 else 40 // EM_AARCH64 vs EM_ARM
        ByteBuffer.wrap(header, 18, 2)
            .order(ByteOrder.LITTLE_ENDIAN)
            .putShort(machine.toShort())
        return header
    }
}`,
    },
    {
      path: 'apk-packager/src/main/java/com/ps2apkbuilder/packager/ApkArchiveVerifier.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.charset.StandardCharsets
import java.util.zip.ZipFile

data class ApkArchiveInspection(
    val fileSizeBytes: Long,
    val hasManifest: Boolean,
    val hasDex: Boolean,
    val hasResources: Boolean,
    val hasPlayGameConfig: Boolean,
    val verifiedAbis: List<EmulatorAbi>,
    val hasV1Signature: Boolean,
    val hasApkSigBlockV2OrV3: Boolean,
    val isZipAligned4Bytes: Boolean,
    val failureReason: String? = null
) {
    val isValidSignedApk: Boolean
        get() = failureReason == null &&
            fileSizeBytes > 0L &&
            hasManifest &&
            hasDex &&
            hasResources &&
            hasPlayGameConfig &&
            verifiedAbis.isNotEmpty() &&
            (hasApkSigBlockV2OrV3 || hasV1Signature)
}

/**
 * Pure JVM + Android binary verifier for built APK files.
 * Verifies ZIP container integrity, DEX/Manifest/ARSC presence, Play! GameConfig.xml,
 * genuine ELF32/ELF64 headers inside lib/<abi>/libPlay.so, and APK Signing Block v2/v3 or JAR v1 signature.
 */
object ApkArchiveVerifier {

    private const val APK_SIG_BLOCK_MAGIC = "APK Sig Block 42"
    private const val ELF_CLASS_32 = 1
    private const val ELF_CLASS_64 = 2
    private const val ELF_MACHINE_ARM = 40
    private const val ELF_MACHINE_AARCH64 = 183

    fun verify(apkFile: File, expectedAbis: Set<EmulatorAbi>): ApkArchiveInspection {
        if (!apkFile.exists() || !apkFile.isFile) {
            return ApkArchiveInspection(
                fileSizeBytes = 0L,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "APK file does not exist at \${apkFile.absolutePath}."
            )
        }

        val sizeBytes = apkFile.length()
        if (sizeBytes <= 0L) {
            return ApkArchiveInspection(
                fileSizeBytes = 0L,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "APK file is empty (0 bytes) at \${apkFile.absolutePath}."
            )
        }

        return try {
            var hasManifest = false
            var hasDex = false
            var hasResources = false
            var hasGameConfig = false
            var hasManifestMf = false
            var hasSigFile = false
            var hasCertFile = false
            val verifiedAbis = mutableListOf<EmulatorAbi>()

            ZipFile(apkFile).use { zip ->
                hasManifest = zip.getEntry("AndroidManifest.xml") != null
                hasDex = zip.getEntry("classes.dex") != null
                hasResources = zip.getEntry("resources.arsc") != null
                hasGameConfig = zip.getEntry("assets/GameConfig.xml") != null

                val entries = zip.entries()
                while (entries.hasMoreElements()) {
                    val name = entries.nextElement().name
                    if (name.equals("META-INF/MANIFEST.MF", ignoreCase = true)) {
                        hasManifestMf = true
                    } else if (name.startsWith("META-INF/", ignoreCase = true) && name.endsWith(".SF", ignoreCase = true)) {
                        hasSigFile = true
                    } else if (
                        name.startsWith("META-INF/", ignoreCase = true) &&
                        (name.endsWith(".RSA", ignoreCase = true) ||
                            name.endsWith(".EC", ignoreCase = true) ||
                            name.endsWith(".DSA", ignoreCase = true))
                    ) {
                        hasCertFile = true
                    }
                }

                for (abi in expectedAbis) {
                    val soEntry = zip.getEntry("lib/\${abi.abiName}/libPlay.so") ?: continue
                    val header = ByteArray(24)
                    val bytesRead = zip.getInputStream(soEntry).use { input ->
                        var total = 0
                        while (total < header.size) {
                            val r = input.read(header, total, header.size - total)
                            if (r <= 0) break
                            total += r
                        }
                        total
                    }
                    if (bytesRead >= 20 && isValidElfForAbi(header, abi)) {
                        verifiedAbis += abi
                    }
                }
            }

            val hasV1 = hasManifestMf && hasSigFile && hasCertFile
            val hasV2OrV3 = hasApkSigningBlockMagic(apkFile)
            val aligned4Bytes = checkStoredEntriesAligned(apkFile)

            val failure = when {
                !hasManifest -> "Missing compiled AndroidManifest.xml in APK."
                !hasDex -> "Missing classes.dex (D8 DEX output) in APK."
                !hasResources -> "Missing resources.arsc (AAPT2 compiled resources) in APK."
                !hasGameConfig -> "Missing assets/GameConfig.xml from Play! engine assets."
                verifiedAbis.size != expectedAbis.size -> {
                    val missing = expectedAbis.filterNot { verifiedAbis.contains(it) }
                        .joinToString(", ") { "lib/\${it.abiName}/libPlay.so" }
                    "Missing or invalid ELF native Play! libraries: $missing."
                }
                !hasV2OrV3 && !hasV1 -> "APK is unsigned (missing APK Signing Block v2/v3 and META-INF v1 signature)."
                else -> null
            }

            ApkArchiveInspection(
                fileSizeBytes = sizeBytes,
                hasManifest = hasManifest,
                hasDex = hasDex,
                hasResources = hasResources,
                hasPlayGameConfig = hasGameConfig,
                verifiedAbis = verifiedAbis,
                hasV1Signature = hasV1,
                hasApkSigBlockV2OrV3 = hasV2OrV3,
                isZipAligned4Bytes = aligned4Bytes,
                failureReason = failure
            )
        } catch (err: Exception) {
            ApkArchiveInspection(
                fileSizeBytes = sizeBytes,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "Corrupted or unreadable APK archive: \${err.message}"
            )
        }
    }

    private fun isValidElfForAbi(header: ByteArray, abi: EmulatorAbi): Boolean {
        if (header[0] != 0x7F.toByte() ||
            header[1] != 'E'.code.toByte() ||
            header[2] != 'L'.code.toByte() ||
            header[3] != 'F'.code.toByte()
        ) {
            return false
        }
        val elfClass = header[4].toInt() and 0xFF
        val eMachine = ByteBuffer.wrap(header, 18, 2)
            .order(ByteOrder.LITTLE_ENDIAN)
            .short.toInt() and 0xFFFF

        return when (abi) {
            EmulatorAbi.ARM64_V8A -> elfClass == ELF_CLASS_64 && eMachine == ELF_MACHINE_AARCH64
            EmulatorAbi.ARMEABI_V7A -> elfClass == ELF_CLASS_32 && eMachine == ELF_MACHINE_ARM
        }
    }

    private fun hasApkSigningBlockMagic(apkFile: File): Boolean {
        if (apkFile.length() < 64L) return false
        return try {
            RandomAccessFile(apkFile, "r").use { raf ->
                val eocdOffset = findEocdOffset(raf) ?: return false
                if (eocdOffset < 24L) return false
                raf.seek(eocdOffset + 16L)
                val cdOffsetBuf = ByteArray(4)
                raf.readFully(cdOffsetBuf)
                val cdOffset = ByteBuffer.wrap(cdOffsetBuf).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
                if (cdOffset < 24L || cdOffset > raf.length()) return false
                raf.seek(cdOffset - 16L)
                val magicBuf = ByteArray(16)
                raf.readFully(magicBuf)
                String(magicBuf, StandardCharsets.US_ASCII) == APK_SIG_BLOCK_MAGIC
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun checkStoredEntriesAligned(apkFile: File): Boolean {
        return try {
            RandomAccessFile(apkFile, "r").use { raf ->
                val eocdOffset = findEocdOffset(raf) ?: return false
                raf.seek(eocdOffset + 10L)
                val meta = ByteArray(10)
                raf.readFully(meta)
                val buf = ByteBuffer.wrap(meta).order(ByteOrder.LITTLE_ENDIAN)
                val totalEntries = buf.short.toInt() and 0xFFFF
                buf.int // cd size
                val cdOffset = buf.int.toLong() and 0xFFFFFFFFL

                raf.seek(cdOffset)
                for (i in 0 until totalEntries) {
                    val cdHeader = ByteArray(46)
                    raf.readFully(cdHeader)
                    val cdBuf = ByteBuffer.wrap(cdHeader).order(ByteOrder.LITTLE_ENDIAN)
                    val sig = cdBuf.int
                    if (sig != 0x02014b50) return false
                    cdBuf.position(10)
                    val compressionMethod = cdBuf.short.toInt() and 0xFFFF
                    cdBuf.position(28)
                    val nameLen = cdBuf.short.toInt() and 0xFFFF
                    val extraLen = cdBuf.short.toInt() and 0xFFFF
                    val commentLen = cdBuf.short.toInt() and 0xFFFF
                    cdBuf.position(42)
                    val localHeaderOffset = cdBuf.int.toLong() and 0xFFFFFFFFL

                    val nameBytes = ByteArray(nameLen)
                    raf.readFully(nameBytes)
                    raf.skipBytes(extraLen + commentLen)

                    if (compressionMethod == 0) { // STORED
                        val savedPos = raf.filePointer
                        raf.seek(localHeaderOffset + 26L)
                        val lhLens = ByteArray(4)
                        raf.readFully(lhLens)
                        val lhBuf = ByteBuffer.wrap(lhLens).order(ByteOrder.LITTLE_ENDIAN)
                        val lhNameLen = lhBuf.short.toInt() and 0xFFFF
                        val lhExtraLen = lhBuf.short.toInt() and 0xFFFF
                        val dataOffset = localHeaderOffset + 30L + lhNameLen + lhExtraLen
                        if (dataOffset % 4L != 0L) {
                            return false
                        }
                        raf.seek(savedPos)
                    }
                }
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun findEocdOffset(raf: RandomAccessFile): Long? {
        val len = raf.length()
        if (len < 22L) return null
        val maxSearch = minOf(len, 65535L + 22L).toInt()
        val start = len - maxSearch
        raf.seek(start)
        val tail = ByteArray(maxSearch)
        raf.readFully(tail)
        for (i in tail.size - 22 downTo 0) {
            if (tail[i] == 0x50.toByte() &&
                tail[i + 1] == 0x4b.toByte() &&
                tail[i + 2] == 0x05.toByte() &&
                tail[i + 3] == 0x06.toByte()
            ) {
                return start + i
            }
        }
        return null
    }
}`,
    },
    {
      path: 'apk-packager/src/main/java/com/ps2apkbuilder/packager/ApkBuildBackend.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

sealed class BackendEvent {
    data class StageUpdate(
        val stage: BuildStageId,
        val status: StepStatus,
        val detail: String,
        val overallProgress: Float,
        val statusNote: String? = null
    ) : BackendEvent()

    data class Completed(val report: VerifiedApkReport) : BackendEvent()

    data class Failed(
        val failedStage: BuildStageId,
        val errorCode: BuildErrorCode,
        val reason: String,
        val remediation: String
    ) : BackendEvent()
}

interface ApkBuildBackend {
    val isRemoteBackend: Boolean
    val backendDisplayName: String

    fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent>
}

class UnconfiguredBuildBackend : ApkBuildBackend {
    override val isRemoteBackend: Boolean = false
    override val backendDisplayName: String = "No Android SDK / Remote Runner Configured"

    override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
        emit(
            BackendEvent.Failed(
                failedStage = BuildStageId.COMPILING_RESOURCES,
                errorCode = BuildErrorCode.MISSING_ANDROID_SDK,
                reason = "On-device AAPT2 / D8 / zipalign / apksigner toolchain is not bundled inside the Android app, and no remote Gradle build backend token is configured.",
                remediation = "Open Settings -> Remote Gradle Build Backend and configure a GitHub Actions token for mohamedtaher7019-crypto/ps2-to-apk."
            )
        )
    }
}`,
    },
    {
      path: 'apk-packager/src/main/java/com/ps2apkbuilder/packager/ApkBuildModels.kt',
      module: ':apk-packager',
      language: 'kotlin',
      content: `package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.IsoMetadata

enum class ApkSigningMode(val workflowValue: String) {
    EPHEMERAL_RELEASE("ephemeral-release"),
    DEBUG("debug");

    companion object {
        fun fromWorkflowValue(value: String?): ApkSigningMode =
            entries.firstOrNull { it.workflowValue == value } ?: EPHEMERAL_RELEASE
    }
}

data class RemoteBuildConfig(
    val owner: String = DEFAULT_OWNER,
    val repo: String = DEFAULT_REPO,
    val branch: String = DEFAULT_BRANCH,
    val workflowFile: String = DEFAULT_WORKFLOW,
    val githubToken: String = ""
) {
    companion object {
        const val DEFAULT_OWNER = "mohamedtaher7019-crypto"
        const val DEFAULT_REPO = "ps2-to-apk"
        const val DEFAULT_BRANCH = "main"
        const val DEFAULT_WORKFLOW = "build-android.yml"
        private val IDENTIFIER_REGEX = Regex("^[A-Za-z0-9_.-]+$")
    }

    fun isRepositoryValid(): Boolean =
        IDENTIFIER_REGEX.matches(owner.trim()) &&
            IDENTIFIER_REGEX.matches(repo.trim()) &&
            IDENTIFIER_REGEX.matches(branch.trim()) &&
            IDENTIFIER_REGEX.matches(workflowFile.trim())

    fun hasToken(): Boolean = githubToken.isNotBlank()
}

data class ApkBuildRequest(
    val isoUri: String,
    val isoMetadata: IsoMetadata,
    val gameName: String,
    val packageName: String,
    val customIconUri: String? = null,
    val targetAbis: Set<EmulatorAbi>,
    val signingMode: ApkSigningMode = ApkSigningMode.EPHEMERAL_RELEASE,
    val remoteConfig: RemoteBuildConfig = RemoteBuildConfig()
)

enum class BuildStageId {
    PREPARING_ISO,
    PREPARING_BUILD_INPUTS,
    COMPILING_RESOURCES,
    COMPILING_DEX,
    INTEGRATING_NATIVE_LIBRARIES,
    ASSEMBLING_APK,
    ALIGNING_APK,
    SIGNING_APK,
    DOWNLOADING_APK,
    VERIFYING_APK
}

enum class BuildErrorCode {
    INVALID_ISO,
    MISSING_ANDROID_SDK,
    MISSING_AAPT2,
    MISSING_D8,
    MISSING_ZIPALIGN,
    MISSING_APKSIGNER,
    GRADLE_EXECUTION_FAILURE,
    MISSING_NATIVE_LIBRARIES,
    SIGNING_FAILURE,
    ARTIFACT_DOWNLOAD_FAILURE,
    APK_VERIFICATION_FAILURE,
    BACKEND_NOT_CONFIGURED
}

enum class StepStatus {
    PENDING,
    RUNNING,
    PASSED,
    FAILED,
    BLOCKED
}

data class BuildStageProgress(
    val id: BuildStageId,
    val title: String,
    val description: String,
    val status: StepStatus = StepStatus.PENDING,
    val detailMessage: String? = null
)

data class VerifiedApkReport(
    val outputApkPath: String,
    val additionalApkPaths: List<String> = emptyList(),
    val apkSizeBytes: Long,
    val verifiedAbis: List<EmulatorAbi>,
    val packageName: String,
    val isRemoteBuild: Boolean,
    val remoteRunUrl: String? = null,
    val signatureVerified: Boolean,
    val alignmentVerified: Boolean,
    val signingMode: ApkSigningMode,
    val certificateSha256: String? = null,
    val engineIntegrationSummary: String,
    val standaloneIsoLimitation: String
)

sealed class ApkBuildOutcome {
    data object Idle : ApkBuildOutcome()
    data class InProgress(
        val overallProgress: Float,
        val activeStage: BuildStageId,
        val statusNote: String? = null
    ) : ApkBuildOutcome()

    data class Failed(
        val failedStage: BuildStageId,
        val errorCode: BuildErrorCode,
        val reason: String,
        val remediation: String
    ) : ApkBuildOutcome()

    data class Succeeded(
        val report: VerifiedApkReport
    ) : ApkBuildOutcome()
}`,
    },
  ];
}
