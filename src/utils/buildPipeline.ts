import JSZip from 'jszip';
import {
  formatBytes,
  inspectIsoFile,
  IsoInspectionResult,
  validateAndroidPackageName,
} from './isoParser';
import { TargetAbi } from './projectFiles';

export type StageStatus = 'pending' | 'running' | 'passed' | 'failed' | 'blocked';

export type BuildStageId =
  | 'PREPARING_ISO'
  | 'PREPARING_BUILD_INPUTS'
  | 'COMPILING_RESOURCES'
  | 'COMPILING_DEX'
  | 'INTEGRATING_NATIVE_LIBRARIES'
  | 'ASSEMBLING_APK'
  | 'ALIGNING_APK'
  | 'SIGNING_APK'
  | 'DOWNLOADING_APK'
  | 'VERIFYING_APK';

export type BuildErrorCode =
  | 'INVALID_ISO'
  | 'MISSING_ANDROID_SDK'
  | 'MISSING_AAPT2'
  | 'MISSING_D8'
  | 'MISSING_ZIPALIGN'
  | 'MISSING_APKSIGNER'
  | 'GRADLE_EXECUTION_FAILURE'
  | 'MISSING_NATIVE_LIBRARIES'
  | 'SIGNING_FAILURE'
  | 'ARTIFACT_DOWNLOAD_FAILURE'
  | 'APK_VERIFICATION_FAILURE'
  | 'BACKEND_NOT_CONFIGURED';

export type ApkSigningMode = 'ephemeral-release' | 'debug';

export interface RemoteBackendConfig {
  owner: string;
  repo: string;
  branch: string;
  workflowFile: string;
  githubToken: string;
  signingMode: ApkSigningMode;
}

export const DEFAULT_REMOTE_BACKEND_CONFIG: RemoteBackendConfig = {
  owner: 'mohamedtaher7019-crypto',
  repo: 'ps2-to-apk',
  branch: 'main',
  workflowFile: 'build-android.yml',
  githubToken: '',
  signingMode: 'ephemeral-release',
};

export interface BuildStage {
  id: BuildStageId;
  title: string;
  description: string;
  status: StageStatus;
  detail?: string;
}

export interface VerifiedApkArtifact {
  fileName: string;
  abi: TargetAbi;
  sizeBytes: number;
  downloadUrl: string;
  hasManifest: boolean;
  hasDex: boolean;
  hasResources: boolean;
  hasPlayConfig: boolean;
  hasElfSo: boolean;
  hasSignature: boolean;
}

export interface VerifiedApkReport {
  primaryApk: VerifiedApkArtifact;
  additionalApks: VerifiedApkArtifact[];
  packageName: string;
  signingMode: ApkSigningMode;
  remoteRunUrl: string;
  standaloneIsoLimitation: string;
}

export interface BuildPipelineState {
  isRunning: boolean;
  progress: number;
  statusNote: string | null;
  stages: BuildStage[];
  generatedManifestXml: string | null;
  failureSummary: {
    stageId: BuildStageId;
    stageTitle: string;
    errorCode: BuildErrorCode;
    reason: string;
    remediation: string;
  } | null;
  verifiedReport: VerifiedApkReport | null;
}

const IDENTIFIER_REGEX = /^[A-Za-z0-9_.-]+$/;

export function createInitialStages(): BuildStage[] {
  return [
    {
      id: 'PREPARING_ISO',
      title: 'Preparing ISO',
      description:
        'Verify ISO-9660 Sector 16 (CD001), SYSTEM.CNF BOOT2 entry, and readable disc stream.',
      status: 'pending',
    },
    {
      id: 'PREPARING_BUILD_INPUTS',
      title: 'Preparing build inputs',
      description:
        'Validate game title, Android applicationId, target ABIs, and wrapper AndroidManifest.xml.',
      status: 'pending',
    },
    {
      id: 'COMPILING_RESOURCES',
      title: 'Compiling resources',
      description:
        'Validate Android SDK 35 / AAPT2 toolchain and compile Android XML and mipmap resources.',
      status: 'pending',
    },
    {
      id: 'COMPILING_DEX',
      title: 'Compiling DEX',
      description: 'Compile Kotlin/Java sources and Play! JNI bridge into DEX via D8.',
      status: 'pending',
    },
    {
      id: 'INTEGRATING_NATIVE_LIBRARIES',
      title: 'Integrating native libraries',
      description:
        'Compile & bundle genuine Play! native engine (libPlay.so) for selected ARM64/ARM32 ABIs.',
      status: 'pending',
    },
    {
      id: 'ASSEMBLING_APK',
      title: 'Assembling APK',
      description:
        'Execute Gradle release assembly (:app:assembleArm64Release / :app:assembleArm32Release).',
      status: 'pending',
    },
    {
      id: 'ALIGNING_APK',
      title: 'Aligning APK',
      description: 'Run Android SDK zipalign (-p -f 4) and verify 4-byte entry alignment.',
      status: 'pending',
    },
    {
      id: 'SIGNING_APK',
      title: 'Signing APK',
      description: 'Sign APK with apksigner (v1/v2/v3) using ephemeral release or CI debug key.',
      status: 'pending',
    },
    {
      id: 'DOWNLOADING_APK',
      title: 'Downloading APK',
      description: 'Download signed APK artifact ZIP from GitHub Actions runner.',
      status: 'pending',
    },
    {
      id: 'VERIFYING_APK',
      title: 'Verifying APK',
      description:
        'Verify nonzero APK size, DEX/ARSC/Manifest/GameConfig, ELF headers, and signing block.',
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

    <uses-permission android:name="android.permission.INTERNET" />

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

export async function testGitHubBackendConnection(
  config: RemoteBackendConfig
): Promise<{ ok: boolean; message: string }> {
  const owner = config.owner.trim();
  const repo = config.repo.trim();
  const branch = config.branch.trim();
  const token = config.githubToken.trim();

  if (
    !IDENTIFIER_REGEX.test(owner) ||
    !IDENTIFIER_REGEX.test(repo) ||
    !IDENTIFIER_REGEX.test(branch)
  ) {
    return { ok: false, message: 'Invalid GitHub owner, repository name, or branch identifier.' };
  }
  if (!token) {
    return {
      ok: false,
      message: 'Enter a GitHub Personal Access Token (Actions Read/Write) to test connection.',
    };
  }

  try {
    const resp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${config.workflowFile}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
      }
    );
    if (resp.status === 401 || resp.status === 403) {
      return {
        ok: false,
        message: `GitHub rejected token (HTTP ${resp.status}). Grant Actions read/write scope.`,
      };
    }
    if (!resp.ok) {
      return {
        ok: false,
        message: `Workflow ${config.workflowFile} lookup returned HTTP ${resp.status}.`,
      };
    }
    const json = (await resp.json()) as { name?: string; state?: string };
    return {
      ok: true,
      message: `Connected to ${owner}/${repo} (${json.name ?? config.workflowFile} · ${json.state ?? 'active'})`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error connecting to GitHub API.',
    };
  }
}

export interface RunBuildInput {
  isoFile: File | null;
  iso: IsoInspectionResult | null;
  gameName: string;
  packageName: string;
  targetAbis: TargetAbi[];
  hasCustomIcon: boolean;
  remoteConfig: RemoteBackendConfig;
}

function mapWorkflowStepToStage(stepName: string): BuildStageId {
  const lower = stepName.toLowerCase();
  if (lower.includes('sign') || lower.includes('badging') || lower.includes('elf/jni')) {
    return 'SIGNING_APK';
  }
  if (lower.includes('align')) return 'ALIGNING_APK';
  if (lower.includes('assemble') || lower.includes('release apk')) return 'ASSEMBLING_APK';
  if (lower.includes('submodule') || lower.includes('play!') || lower.includes('ndk')) {
    return 'INTEGRATING_NATIVE_LIBRARIES';
  }
  if (lower.includes('kotlin') || lower.includes('unit test') || lower.includes('gradle')) {
    return 'COMPILING_DEX';
  }
  return 'COMPILING_RESOURCES';
}

function mapStepFailureCode(stepName: string | null): {
  stage: BuildStageId;
  code: BuildErrorCode;
} {
  const lower = (stepName || '').toLowerCase();
  if (lower.includes('license') || lower.includes('sdk')) {
    return { stage: 'COMPILING_RESOURCES', code: 'MISSING_ANDROID_SDK' };
  }
  if (lower.includes('aapt2')) {
    return { stage: 'COMPILING_RESOURCES', code: 'MISSING_AAPT2' };
  }
  if (lower.includes('d8') || lower.includes('kotlin') || lower.includes('unit test')) {
    return { stage: 'COMPILING_DEX', code: 'MISSING_D8' };
  }
  if (lower.includes('submodule') || lower.includes('play!') || lower.includes('elf')) {
    return { stage: 'INTEGRATING_NATIVE_LIBRARIES', code: 'MISSING_NATIVE_LIBRARIES' };
  }
  if (lower.includes('zipalign')) {
    return { stage: 'ALIGNING_APK', code: 'MISSING_ZIPALIGN' };
  }
  if (lower.includes('sign') || lower.includes('apksigner')) {
    return { stage: 'SIGNING_APK', code: 'SIGNING_FAILURE' };
  }
  return { stage: mapWorkflowStepToStage(stepName || ''), code: 'GRADLE_EXECUTION_FAILURE' };
}

function verifyElfHeader(bytes: Uint8Array, abi: TargetAbi): boolean {
  if (bytes.length < 20) return false;
  if (bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) {
    return false;
  }
  const elfClass = bytes[4];
  const eMachine = bytes[18] | (bytes[19] << 8);
  if (abi === 'arm64-v8a') return elfClass === 2 && eMachine === 183;
  return elfClass === 1 && eMachine === 40;
}

function hasApkSigningBlockMagic(bytes: Uint8Array): boolean {
  const target = 'APK Sig Block 42';
  if (bytes.length < 64) return false;
  // Scan last 8 MB tail or EOCD region for APK Sig Block 42 magic
  const scanStart = Math.max(0, bytes.length - 4 * 1024 * 1024);
  const decoder = new TextDecoder('ascii');
  const tail = decoder.decode(bytes.subarray(scanStart));
  return tail.includes(target);
}

export async function runRealBuildPipeline(
  input: RunBuildInput,
  onProgress: (state: BuildPipelineState) => void
): Promise<void> {
  const stages = createInitialStages();
  const stageIndex = new Map(stages.map((s, idx) => [s.id, idx]));
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const setStage = (id: BuildStageId, status: StageStatus, detail?: string) => {
    const idx = stageIndex.get(id);
    if (idx === undefined) return;
    stages[idx] = {
      ...stages[idx],
      status,
      detail: detail ?? stages[idx].detail,
    };
  };

  const emit = (
    isRunning: boolean,
    progress: number,
    statusNote: string | null = null,
    generatedManifestXml: string | null = null,
    failureSummary: BuildPipelineState['failureSummary'] = null,
    verifiedReport: VerifiedApkReport | null = null
  ) => {
    onProgress({
      isRunning,
      progress,
      statusNote,
      stages: stages.map((s) => ({ ...s })),
      generatedManifestXml,
      failureSummary,
      verifiedReport,
    });
  };

  const blockRemainingAfter = (failedId: BuildStageId) => {
    const idx = stageIndex.get(failedId) ?? stages.length - 1;
    for (let i = idx + 1; i < stages.length; i++) {
      if (stages[i].status === 'pending' || stages[i].status === 'running') {
        stages[i] = {
          ...stages[i],
          status: 'blocked',
          detail: `Blocked due to failure at ${stages[idx].title}.`,
        };
      }
    }
  };

  // Stage 1: Preparing ISO
  setStage('PREPARING_ISO', 'running');
  emit(true, 5, 'Inspecting ISO-9660 Sector 16 & SYSTEM.CNF...');
  await pause(120);

  if (!input.isoFile || !input.iso) {
    setStage('PREPARING_ISO', 'failed', 'No PS2 ISO file selected.');
    blockRemainingAfter('PREPARING_ISO');
    emit(false, 5, null, null, {
      stageId: 'PREPARING_ISO',
      stageTitle: stages[0].title,
      errorCode: 'INVALID_ISO',
      reason: 'No PlayStation 2 ISO file has been selected.',
      remediation: 'Select a legally owned PlayStation 2 .iso disc image first.',
    });
    return;
  }

  let liveInspection: IsoInspectionResult;
  try {
    liveInspection = await inspectIsoFile(input.isoFile);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Unable to read selected ISO file.';
    setStage('PREPARING_ISO', 'failed', reason);
    blockRemainingAfter('PREPARING_ISO');
    emit(false, 5, null, null, {
      stageId: 'PREPARING_ISO',
      stageTitle: stages[0].title,
      errorCode: 'INVALID_ISO',
      reason,
      remediation: 'Re-select the .iso file to restore read access.',
    });
    return;
  }

  if (!liveInspection.isValidReadablePs2Iso || liveInspection.sizeBytes <= 0) {
    setStage('PREPARING_ISO', 'failed', liveInspection.headerStatusMessage);
    blockRemainingAfter('PREPARING_ISO');
    emit(false, 8, null, null, {
      stageId: 'PREPARING_ISO',
      stageTitle: stages[0].title,
      errorCode: 'INVALID_ISO',
      reason: liveInspection.headerStatusMessage,
      remediation:
        'Select a valid uncompressed PlayStation 2 .iso disc image containing ISO-9660 CD001 and SYSTEM.CNF BOOT2.',
    });
    return;
  }

  setStage(
    'PREPARING_ISO',
    'passed',
    `${liveInspection.headerStatusMessage} · ${formatBytes(liveInspection.sizeBytes)}.`
  );
  emit(true, 12, 'Preparing Gradle build inputs...');

  // Stage 2: Preparing build inputs
  setStage('PREPARING_BUILD_INPUTS', 'running');
  emit(true, 15, 'Validating package identifier & AndroidManifest.xml...');
  await pause(100);

  const pkgError = validateAndroidPackageName(input.packageName);
  if (!input.gameName.trim() || pkgError || input.targetAbis.length === 0) {
    const reason = !input.gameName.trim()
      ? 'Game name cannot be empty.'
      : pkgError || 'Select at least one target NDK ABI (arm64-v8a or armeabi-v7a).';
    setStage('PREPARING_BUILD_INPUTS', 'failed', reason);
    blockRemainingAfter('PREPARING_BUILD_INPUTS');
    emit(false, 15, null, null, {
      stageId: 'PREPARING_BUILD_INPUTS',
      stageTitle: stages[1].title,
      errorCode: 'GRADLE_EXECUTION_FAILURE',
      reason,
      remediation: 'Complete Game Name, Package Name, and ABI target selection.',
    });
    return;
  }

  const manifestXml = buildWrapperManifestXml(
    input.gameName,
    input.packageName,
    input.targetAbis
  );
  setStage(
    'PREPARING_BUILD_INPUTS',
    'passed',
    `Prepared AndroidManifest.xml (${manifestXml.length} chars) · ${input.packageName.trim()} (${input.targetAbis.join(', ')}).`
  );
  emit(true, 20, 'Checking Android SDK / remote Gradle backend...', manifestXml);

  // Stage 3+: Real Remote Gradle Build Backend (GitHub Actions)
  const owner = input.remoteConfig.owner.trim();
  const repo = input.remoteConfig.repo.trim();
  const branch = input.remoteConfig.branch.trim();
  const workflowFile = input.remoteConfig.workflowFile.trim();
  const token = input.remoteConfig.githubToken.trim();

  if (
    !IDENTIFIER_REGEX.test(owner) ||
    !IDENTIFIER_REGEX.test(repo) ||
    !IDENTIFIER_REGEX.test(branch)
  ) {
    const reason = 'Invalid GitHub repository owner, name, or branch identifier.';
    setStage('COMPILING_RESOURCES', 'failed', reason);
    blockRemainingAfter('COMPILING_RESOURCES');
    emit(false, 20, null, manifestXml, {
      stageId: 'COMPILING_RESOURCES',
      stageTitle: stages[2].title,
      errorCode: 'BACKEND_NOT_CONFIGURED',
      reason,
      remediation: 'Enter valid owner/repo/branch identifiers in the Remote Gradle Backend panel.',
    });
    return;
  }

  if (!token) {
    const reason =
      'Local browser environments do not bundle Android SDK 35 (AAPT2 / D8 / zipalign / apksigner) or Android NDK. Enter a GitHub Actions PAT in Remote Gradle Backend above to run the real APK build on GitHub Actions, or export the Android Studio project ZIP.';
    setStage('COMPILING_RESOURCES', 'failed', reason);
    blockRemainingAfter('COMPILING_RESOURCES');
    emit(false, 20, null, manifestXml, {
      stageId: 'COMPILING_RESOURCES',
      stageTitle: stages[2].title,
      errorCode: 'MISSING_ANDROID_SDK',
      reason,
      remediation:
        'Provide a GitHub Personal Access Token (Actions Read & Write) in the Remote Gradle Build Backend panel, or export the Android Studio project (.zip).',
    });
    return;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const targetAbiInput =
    input.targetAbis.includes('arm64-v8a') && input.targetAbis.includes('armeabi-v7a')
      ? 'both'
      : input.targetAbis.includes('arm64-v8a')
      ? 'arm64-v8a'
      : 'armeabi-v7a';

  setStage(
    'COMPILING_RESOURCES',
    'running',
    `Dispatching ${workflowFile} on ${owner}/${repo} (${branch}) for ${targetAbiInput}...`
  );
  emit(true, 22, 'Dispatching remote GitHub Actions Gradle workflow...', manifestXml);

  const dispatchEpochMs = Date.now();
  const dispatchResp = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/dispatches`,
    {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref: branch,
        inputs: {
          game_name: input.gameName.trim().slice(0, 80),
          application_id: input.packageName.trim(),
          target_abi: targetAbiInput,
          iso_boot_target: (liveInspection.volumeIdentifier || liveInspection.fileName).slice(0, 80),
          signing_mode: input.remoteConfig.signingMode,
        },
      }),
    }
  );

  if (!dispatchResp.ok) {
    const errCode: BuildErrorCode =
      dispatchResp.status === 401 || dispatchResp.status === 403 || dispatchResp.status === 404
        ? 'BACKEND_NOT_CONFIGURED'
        : 'GRADLE_EXECUTION_FAILURE';
    const reason = `GitHub Actions workflow_dispatch failed (HTTP ${dispatchResp.status}).`;
    setStage('COMPILING_RESOURCES', 'failed', reason);
    blockRemainingAfter('COMPILING_RESOURCES');
    emit(false, 22, null, manifestXml, {
      stageId: 'COMPILING_RESOURCES',
      stageTitle: stages[2].title,
      errorCode: errCode,
      reason,
      remediation: 'Verify repository, branch, and GitHub PAT workflow/Actions permissions.',
    });
    return;
  }

  // Locate newly triggered run
  let runId: number | null = null;
  let runUrl = `https://github.com/${owner}/${repo}/actions`;
  for (let attempt = 0; attempt < 12; attempt++) {
    await pause(2500);
    const runsResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/runs?event=workflow_dispatch&branch=${encodeURIComponent(
        branch
      )}&per_page=10`,
      { headers }
    );
    if (runsResp.ok) {
      const data = (await runsResp.json()) as {
        workflow_runs?: Array<{ id: number; created_at: string; html_url: string }>;
      };
      const match = data.workflow_runs?.find(
        (r) => Date.parse(r.created_at) >= dispatchEpochMs - 20_000
      );
      if (match) {
        runId = match.id;
        runUrl = match.html_url;
        break;
      }
    }
  }

  if (!runId) {
    const reason = 'Workflow dispatched, but timed out locating the active GitHub Actions run.';
    setStage('COMPILING_RESOURCES', 'failed', reason);
    blockRemainingAfter('COMPILING_RESOURCES');
    emit(false, 25, null, manifestXml, {
      stageId: 'COMPILING_RESOURCES',
      stageTitle: stages[2].title,
      errorCode: 'GRADLE_EXECUTION_FAILURE',
      reason,
      remediation: `Check ${runUrl} directly.`,
    });
    return;
  }

  const orderedRemoteStages: BuildStageId[] = [
    'COMPILING_RESOURCES',
    'COMPILING_DEX',
    'INTEGRATING_NATIVE_LIBRARIES',
    'ASSEMBLING_APK',
    'ALIGNING_APK',
    'SIGNING_APK',
  ];
  const progressByStage: Record<BuildStageId, number> = {
    PREPARING_ISO: 10,
    PREPARING_BUILD_INPUTS: 18,
    COMPILING_RESOURCES: 30,
    COMPILING_DEX: 44,
    INTEGRATING_NATIVE_LIBRARIES: 58,
    ASSEMBLING_APK: 70,
    ALIGNING_APK: 78,
    SIGNING_APK: 84,
    DOWNLOADING_APK: 91,
    VERIFYING_APK: 97,
  };

  let highestRemoteStage: BuildStageId = 'COMPILING_RESOURCES';
  let runConclusion: string | null = null;

  for (let poll = 0; poll < 600; poll++) {
    const runResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}`,
      { headers }
    );
    if (runResp.ok) {
      const runJson = (await runResp.json()) as {
        status: string;
        conclusion: string | null;
        html_url: string;
      };
      runUrl = runJson.html_url || runUrl;

      const jobsResp = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/jobs?per_page=20`,
        { headers }
      );
      let activeDetail = `GitHub Run #${runId}: ${runJson.status}`;
      let failedStep: string | null = null;

      if (jobsResp.ok) {
        const jobsData = (await jobsResp.json()) as {
          jobs?: Array<{
            name: string;
            conclusion: string | null;
            steps?: Array<{ name: string; status: string; conclusion: string | null }>;
          }>;
        };
        for (const job of jobsData.jobs ?? []) {
          for (const step of job.steps ?? []) {
            const mapped = mapWorkflowStepToStage(step.name);
            if (step.status === 'in_progress' || step.conclusion === 'success') {
              if (
                orderedRemoteStages.indexOf(mapped) >=
                orderedRemoteStages.indexOf(highestRemoteStage)
              ) {
                highestRemoteStage = mapped;
                activeDetail = `${job.name} · ${step.name}`;
              }
            }
            if (step.conclusion === 'failure') {
              failedStep = step.name;
            }
          }
        }
      }

      const activeIdx = orderedRemoteStages.indexOf(highestRemoteStage);
      for (let i = 0; i < activeIdx; i++) {
        setStage(
          orderedRemoteStages[i],
          'passed',
          `Completed on remote GitHub Actions runner (Run #${runId}).`
        );
      }
      setStage(highestRemoteStage, 'running', activeDetail);
      emit(
        true,
        progressByStage[highestRemoteStage],
        `Run #${runId} · ${activeDetail}`,
        manifestXml
      );

      if (runJson.status === 'completed') {
        runConclusion = runJson.conclusion;
        if (runConclusion !== 'success') {
          const mappedErr = mapStepFailureCode(failedStep);
          const reason = `Remote workflow failed (${runConclusion ?? 'error'})${
            failedStep ? ` at step '${failedStep}'` : ''
          }.`;
          setStage(mappedErr.stage, 'failed', reason);
          blockRemainingAfter(mappedErr.stage);
          emit(false, progressByStage[mappedErr.stage], null, manifestXml, {
            stageId: mappedErr.stage,
            stageTitle: stages[stageIndex.get(mappedErr.stage) ?? 2].title,
            errorCode: mappedErr.code,
            reason,
            remediation: `Inspect full CI build logs at ${runUrl}.`,
          });
          return;
        }
        break;
      }
    }
    await pause(4000);
  }

  if (runConclusion !== 'success') {
    const reason = 'Remote Gradle workflow timed out before finishing.';
    setStage(highestRemoteStage, 'failed', reason);
    blockRemainingAfter(highestRemoteStage);
    emit(false, progressByStage[highestRemoteStage], null, manifestXml, {
      stageId: highestRemoteStage,
      stageTitle: stages[stageIndex.get(highestRemoteStage) ?? 2].title,
      errorCode: 'GRADLE_EXECUTION_FAILURE',
      reason,
      remediation: `Inspect ${runUrl}.`,
    });
    return;
  }

  for (const st of orderedRemoteStages) {
    setStage(st, 'passed', `Completed on GitHub Actions Run #${runId}.`);
  }

  // Stage 9: Downloading APK artifact(s)
  setStage('DOWNLOADING_APK', 'running', `Listing artifacts for Run #${runId}...`);
  emit(true, 88, 'Downloading signed APK artifact ZIP...', manifestXml);

  const artifactsResp = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/artifacts`,
    { headers }
  );
  if (!artifactsResp.ok) {
    const reason = `Failed listing workflow artifacts (HTTP ${artifactsResp.status}).`;
    setStage('DOWNLOADING_APK', 'failed', reason);
    blockRemainingAfter('DOWNLOADING_APK');
    emit(false, 88, null, manifestXml, {
      stageId: 'DOWNLOADING_APK',
      stageTitle: stages[8].title,
      errorCode: 'ARTIFACT_DOWNLOAD_FAILURE',
      reason,
      remediation: `Download the APK manually from ${runUrl}.`,
    });
    return;
  }

  const artifactsData = (await artifactsResp.json()) as {
    artifacts?: Array<{ name: string; archive_download_url: string; expired: boolean }>;
  };
  const expectedArtifacts: Array<{ abi: TargetAbi; name: string }> = [];
  if (input.targetAbis.includes('arm64-v8a')) {
    expectedArtifacts.push({ abi: 'arm64-v8a', name: 'ps2-apk-builder-arm64' });
  }
  if (input.targetAbis.includes('armeabi-v7a')) {
    expectedArtifacts.push({ abi: 'armeabi-v7a', name: 'ps2-apk-builder-arm32' });
  }

  const extractedApks: Array<{
    abi: TargetAbi;
    fileName: string;
    bytes: Uint8Array;
  }> = [];

  for (const item of expectedArtifacts) {
    const found = artifactsData.artifacts?.find((a) => a.name === item.name && !a.expired);
    if (!found) {
      const reason = `Artifact '${item.name}' was not found on Run #${runId}.`;
      setStage('DOWNLOADING_APK', 'failed', reason);
      blockRemainingAfter('DOWNLOADING_APK');
      emit(false, 89, null, manifestXml, {
        stageId: 'DOWNLOADING_APK',
        stageTitle: stages[8].title,
        errorCode: 'ARTIFACT_DOWNLOAD_FAILURE',
        reason,
        remediation: `Inspect ${runUrl} for upload logs.`,
      });
      return;
    }

    try {
      const dlResp = await fetch(found.archive_download_url, { headers });
      if (!dlResp.ok) {
        throw new Error(`HTTP ${dlResp.status}`);
      }
      const zipBuf = await dlResp.arrayBuffer();
      const outerZip = await JSZip.loadAsync(zipBuf);
      const apkEntryName = Object.keys(outerZip.files).find((k) =>
        k.toLowerCase().endsWith('.apk')
      );
      if (!apkEntryName) {
        throw new Error(`No .apk entry found inside ${item.name}`);
      }
      const apkBytes = await outerZip.files[apkEntryName].async('uint8array');
      if (apkBytes.length <= 0) {
        throw new Error(`Extracted ${apkEntryName} is 0 bytes`);
      }
      extractedApks.push({
        abi: item.abi,
        fileName: `${input.packageName.trim()}-${item.abi}.apk`,
        bytes: apkBytes,
      });
    } catch (err) {
      const reason = `Failed downloading artifact '${item.name}': ${
        err instanceof Error ? err.message : 'CORS or network error'
      }.`;
      setStage('DOWNLOADING_APK', 'failed', reason);
      blockRemainingAfter('DOWNLOADING_APK');
      emit(false, 90, null, manifestXml, {
        stageId: 'DOWNLOADING_APK',
        stageTitle: stages[8].title,
        errorCode: 'ARTIFACT_DOWNLOAD_FAILURE',
        reason,
        remediation: `Check network/CORS or download directly from ${runUrl}.`,
      });
      return;
    }
  }

  setStage(
    'DOWNLOADING_APK',
    'passed',
    `Downloaded ${extractedApks.length} signed APK artifact(s).`
  );
  setStage(
    'VERIFYING_APK',
    'running',
    'Verifying ZIP entries, DEX, ARSC, ELF libPlay.so headers, and APK signature...'
  );
  emit(true, 95, 'Verifying downloaded APK archive...', manifestXml);

  const verifiedArtifacts: VerifiedApkArtifact[] = [];
  for (const apk of extractedApks) {
    try {
      const apkZip = await JSZip.loadAsync(apk.bytes);
      const hasManifest = apkZip.file('AndroidManifest.xml') !== null;
      const hasDex = apkZip.file('classes.dex') !== null;
      const hasResources = apkZip.file('resources.arsc') !== null;
      const hasPlayConfig = apkZip.file('assets/GameConfig.xml') !== null;
      const soEntry = apkZip.file(`lib/${apk.abi}/libPlay.so`);
      const hasElfSo = soEntry
        ? verifyElfHeader((await soEntry.async('uint8array')).subarray(0, 24), apk.abi)
        : false;
      const hasV1 =
        Object.keys(apkZip.files).some((n) => n.toUpperCase() === 'META-INF/MANIFEST.MF') &&
        Object.keys(apkZip.files).some((n) => n.toUpperCase().endsWith('.SF'));
      const hasSignature = hasV1 || hasApkSigningBlockMagic(apk.bytes);

      if (!hasManifest || !hasDex || !hasResources || !hasPlayConfig || !hasElfSo || !hasSignature) {
        const reason = `APK verification failed for ${apk.fileName}: manifest=${hasManifest}, dex=${hasDex}, arsc=${hasResources}, gameConfig=${hasPlayConfig}, elf=${hasElfSo}, signature=${hasSignature}.`;
        setStage('VERIFYING_APK', 'failed', reason);
        emit(false, 95, null, manifestXml, {
          stageId: 'VERIFYING_APK',
          stageTitle: stages[9].title,
          errorCode: 'APK_VERIFICATION_FAILURE',
          reason,
          remediation: `Inspect CI logs at ${runUrl}.`,
        });
        return;
      }

      const blob = new Blob([apk.bytes as unknown as BlobPart], {
        type: 'application/vnd.android.package-archive',
      });
      verifiedArtifacts.push({
        fileName: apk.fileName,
        abi: apk.abi,
        sizeBytes: apk.bytes.length,
        downloadUrl: URL.createObjectURL(blob),
        hasManifest,
        hasDex,
        hasResources,
        hasPlayConfig,
        hasElfSo,
        hasSignature,
      });
    } catch (err) {
      const reason = `Failed inspecting ${apk.fileName}: ${
        err instanceof Error ? err.message : 'corrupted APK ZIP'
      }`;
      setStage('VERIFYING_APK', 'failed', reason);
      emit(false, 95, null, manifestXml, {
        stageId: 'VERIFYING_APK',
        stageTitle: stages[9].title,
        errorCode: 'APK_VERIFICATION_FAILURE',
        reason,
        remediation: `Inspect CI logs at ${runUrl}.`,
      });
      return;
    }
  }

  setStage(
    'VERIFYING_APK',
    'passed',
    `Verified ${verifiedArtifacts.length} signed, ELF-checked APK archive(s).`
  );
  emit(true, 99, 'APK verification passed.', manifestXml);

  emit(false, 100, 'Completed', manifestXml, null, {
    primaryApk: verifiedArtifacts[0],
    additionalApks: verifiedArtifacts.slice(1),
    packageName: input.packageName.trim(),
    signingMode: input.remoteConfig.signingMode,
    remoteRunUrl: runUrl,
    standaloneIsoLimitation:
      'The generated APK embeds the compiled Play! engine and game metadata; the full multi-GB PS2 ISO stays on device storage and is opened via SAF on launch rather than bundled inside the APK.',
  });
}
