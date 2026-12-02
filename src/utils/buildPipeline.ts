import {
  formatBytes,
  inspectIsoFile,
  IsoInspectionResult,
  validateAndroidPackageName,
} from './isoParser';
import { TargetAbi } from './projectFiles';

export type StageStatus = 'pending' | 'running' | 'passed' | 'failed' | 'blocked';

export interface BuildStage {
  id:
    | 'validate-iso'
    | 'validate-config'
    | 'generate-manifest'
    | 'verify-native-core'
    | 'assemble-apk';
  title: string;
  description: string;
  status: StageStatus;
  detail?: string;
}

export interface BuildPipelineState {
  isRunning: boolean;
  progress: number;
  stages: BuildStage[];
  generatedManifestXml: string | null;
  failureSummary: {
    stageTitle: string;
    reason: string;
    remediation: string;
  } | null;
}

export function createInitialStages(): BuildStage[] {
  return [
    {
      id: 'validate-iso',
      title: 'Validate PS2 ISO-9660 Disc Image',
      description:
        'Verify Sector 16 (0x8000) CD001 descriptor, SYSTEM.CNF BOOT2 entry, and readable file reference.',
      status: 'pending',
    },
    {
      id: 'validate-config',
      title: 'Validate Game & Package Metadata',
      description: 'Verify game title, Android applicationId syntax, and selected NDK ABIs.',
      status: 'pending',
    },
    {
      id: 'generate-manifest',
      title: 'Prepare Wrapper Manifest & Resources',
      description: 'Generate standalone AndroidManifest.xml and custom launcher icon mapping.',
      status: 'pending',
    },
    {
      id: 'verify-native-core',
      title: 'Verify Compiled Play! Engine Core (libPlay.so)',
      description:
        'Verify jniLibs/<abi>/libPlay.so compiled from https://github.com/jpd002/Play- via Android NDK.',
      status: 'pending',
    },
    {
      id: 'assemble-apk',
      title: 'Compile Resources, Package & Sign APK',
      description: 'Invoke Android SDK AAPT2, D8 DEX compiler, zipalign, and apksigner.',
      status: 'pending',
    },
  ];
}

export function buildWrapperManifestXml(
  gameName: string,
  packageName: string,
  targetAbis: TargetAbi[]
): string {
  const escaped = gameName
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${packageName.trim()}"
    android:versionCode="1"
    android:versionName="1.0.0">

    <uses-feature android:glEsVersion="0x00030000" android:required="true" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <uses-feature android:name="android.hardware.gamepad" android:required="false" />

    <application
        android:label="${escaped}"
        android:icon="@mipmap/ic_launcher"
        android:allowBackup="false"
        android:allowNativeHeapPointerTagging="false"
        android:hasFragileUserData="true"
        android:extractNativeLibs="true"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen">
        <meta-data
            android:name="com.ps2apkbuilder.engine"
            android:value="play-bsd2" />
        <meta-data
            android:name="com.ps2apkbuilder.target_abis"
            android:value="${targetAbis.join(',')}" />
        <activity
            android:name="com.ps2apkbuilder.app.runtime.PlayGameActivity"
            android:exported="true"
            android:screenOrientation="sensorLandscape"
            android:configChanges="orientation|locale|keyboard|keyboardHidden|navigation|screenSize|smallestScreenSize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;
}

export interface RunBuildInput {
  isoFile: File | null;
  iso: IsoInspectionResult | null;
  gameName: string;
  packageName: string;
  targetAbis: TargetAbi[];
  hasCustomIcon: boolean;
}

export async function runHonestBuildVerification(
  input: RunBuildInput,
  onProgress: (state: BuildPipelineState) => void
): Promise<void> {
  const stages = createInitialStages();
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const emit = (
    isRunning: boolean,
    progress: number,
    generatedManifestXml: string | null = null,
    failureSummary: BuildPipelineState['failureSummary'] = null
  ) => {
    onProgress({
      isRunning,
      progress,
      stages: stages.map((s) => ({ ...s })),
      generatedManifestXml,
      failureSummary,
    });
  };

  // Stage 1: Re-verify preserved File reference readability & PS2 ISO validity
  stages[0].status = 'running';
  emit(true, 10);
  await pause(180);

  if (!input.isoFile || !input.iso) {
    stages[0].status = 'failed';
    stages[0].detail = 'No PS2 ISO file reference is preserved.';
    emit(false, 10, null, {
      stageTitle: stages[0].title,
      reason: 'No PlayStation 2 ISO file has been selected.',
      remediation: 'Use the ISO file picker to choose a legally owned .iso disc image.',
    });
    return;
  }

  let liveInspection: IsoInspectionResult;
  try {
    liveInspection = await inspectIsoFile(input.isoFile);
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : 'Permission error or file became unreadable.';
    stages[0].status = 'failed';
    stages[0].detail = reason;
    emit(false, 10, null, {
      stageTitle: stages[0].title,
      reason,
      remediation: 'Re-select the .iso file to restore read access.',
    });
    return;
  }

  if (!liveInspection.isValidReadablePs2Iso || liveInspection.sizeBytes <= 0) {
    stages[0].status = 'failed';
    stages[0].detail = liveInspection.headerStatusMessage;
    emit(false, 15, null, {
      stageTitle: stages[0].title,
      reason: liveInspection.headerStatusMessage,
      remediation:
        'Select a valid, uncompressed PlayStation 2 .iso disc image containing ISO-9660 CD001 and PLAYSTATION/SYSTEM.CNF metadata.',
    });
    return;
  }

  stages[0].status = 'passed';
  stages[0].detail = `${liveInspection.headerStatusMessage} · ${formatBytes(
    liveInspection.sizeBytes
  )} (${liveInspection.sizeBytes.toLocaleString('en-US')} bytes).`;
  emit(true, 28);
  await pause(180);

  // Stage 2: Package & Game metadata check
  stages[1].status = 'running';
  emit(true, 38);
  await pause(160);

  const pkgError = validateAndroidPackageName(input.packageName);
  if (!input.gameName.trim() || pkgError || input.targetAbis.length === 0) {
    stages[1].status = 'failed';
    const reason = !input.gameName.trim()
      ? 'Game name cannot be empty.'
      : pkgError || 'Select at least one target NDK ABI (arm64-v8a or armeabi-v7a).';
    stages[1].detail = reason;
    emit(false, 38, null, {
      stageTitle: stages[1].title,
      reason,
      remediation: 'Complete the Game Name, Package Name, and NDK ABI fields before building.',
    });
    return;
  }

  stages[1].status = 'passed';
  stages[1].detail = `${input.packageName.trim()} targeting ${input.targetAbis.join(', ')}.`;
  emit(true, 54);
  await pause(160);

  // Stage 3: Generate real wrapper manifest
  stages[2].status = 'running';
  emit(true, 62);
  await pause(180);

  const manifestXml = buildWrapperManifestXml(
    input.gameName,
    input.packageName,
    input.targetAbis
  );
  stages[2].status = 'passed';
  stages[2].detail = `Generated AndroidManifest.xml (${manifestXml.length} chars) · ${
    input.hasCustomIcon ? 'Custom launcher icon attached' : 'Default mipmap launcher icon'
  }.`;
  emit(true, 74, manifestXml);
  await pause(200);

  // Stage 4: Honest Play! Native C++ Engine Verification
  stages[3].status = 'running';
  emit(true, 82, manifestXml);
  await pause(220);

  const missingLibs = input.targetAbis.map((abi) => `jniLibs/${abi}/libPlay.so`);
  stages[3].status = 'failed';
  stages[3].detail = `Missing compiled Play! binaries: ${missingLibs.join(
    ', '
  )} (third_party/Play- submodules + Android NDK 25.2+ + CMake 3.31.1 are not present in this environment).`;

  stages[4].status = 'blocked';
  stages[4].detail =
    'Blocked: Android SDK 35 (AAPT2 / D8 / apksigner) and compiled libPlay.so are absent. No APK was created.';

  emit(false, 75, manifestXml, {
    stageTitle: stages[3].title,
    reason: `Play! C++ engine (libPlay.so from jpd002/Play-) has not been compiled for ${input.targetAbis.join(
      ' / '
    )} because Android SDK, Android NDK, CMake 3.31.1, and Play! git submodules are not installed in this web environment. No APK was generated and ABI compatibility remains unverified.`,
    remediation:
      'Export the Android Studio project (.zip), run scripts/setup_play_submodule.sh to fetch https://github.com/jpd002/Play-.git with submodules, and compile each target ABI (arm64-v8a / armeabi-v7a) separately in Android Studio with NDK.',
  });
}
