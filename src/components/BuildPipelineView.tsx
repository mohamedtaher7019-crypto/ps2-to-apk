import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  FolderArchive,
  Cloud,
  Download,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import {
  ApkSigningMode,
  BuildPipelineState,
  RemoteBackendConfig,
} from '../utils/buildPipeline';
import { formatBytes, IsoInspectionResult, validateAndroidPackageName } from '../utils/isoParser';
import { Translations } from '../utils/i18n';
import { TargetAbi } from '../utils/projectFiles';

interface BuildPipelineViewProps {
  t: Translations;
  iso: IsoInspectionResult | null;
  gameName: string;
  packageName: string;
  targetAbis: TargetAbi[];
  remoteConfig: RemoteBackendConfig;
  connectionStatus: { ok: boolean; message: string } | null;
  isTestingConnection: boolean;
  onRemoteConfigChange: (next: RemoteBackendConfig) => void;
  onTestConnection: () => void;
  buildState: BuildPipelineState;
  onRunBuild: () => void;
  onResetBuild: () => void;
  onExportProjectZip: () => void;
}

export const BuildPipelineView: React.FC<BuildPipelineViewProps> = ({
  t,
  iso,
  gameName,
  packageName,
  targetAbis,
  remoteConfig,
  connectionStatus,
  isTestingConnection,
  onRemoteConfigChange,
  onTestConnection,
  buildState,
  onRunBuild,
  onResetBuild,
  onExportProjectZip,
}) => {
  const pkgError = validateAndroidPackageName(packageName);
  const canRun =
    iso !== null &&
    iso.isValidReadablePs2Iso &&
    gameName.trim().length > 0 &&
    pkgError === null &&
    targetAbis.length > 0 &&
    !buildState.isRunning;

  return (
    <div className="space-y-6">
      {/* Build Target Summary & Progress Bar */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.buildTitle}</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{t.buildDesc}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetBuild}
              disabled={buildState.isRunning}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#334155] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#475569] hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.resetBtn}</span>
            </button>
            <button
              type="button"
              disabled={!canRun}
              onClick={onRunBuild}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#1E293B] disabled:text-[#64748B] whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{buildState.isRunning ? t.verifyingBtn : t.runBuildBtn}</span>
            </button>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="mt-5 grid gap-4 border-t border-[#1E293B] pt-5 sm:grid-cols-3">
          <div>
            <div className="text-xs text-[#94A3B8]">{t.targetAppLabel}</div>
            <div className="mt-1 truncate text-sm font-semibold text-[#F8FAFC]">
              {gameName.trim() || t.noneSelected}
            </div>
            <div dir="ltr" className="mt-0.5 truncate text-start font-mono text-xs text-[#64748B]">
              {packageName.trim() || '—'}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94A3B8]">{t.sourceIsoLabel}</div>
            <div dir="ltr" className="mt-1 truncate text-start font-mono text-sm text-[#F8FAFC]">
              {iso ? iso.fileName : t.noneSelected}
            </div>
            <div dir="ltr" className="mt-0.5 truncate text-start font-mono text-xs tabular-nums text-[#64748B]">
              {iso ? `${formatBytes(iso.sizeBytes)} · ${iso.filePath}` : '0 B'}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94A3B8]">{t.targetAbisLabel}</div>
            <div dir="ltr" className="mt-1 text-start font-mono text-sm text-[#F8FAFC]">
              {targetAbis.length > 0 ? targetAbis.join(', ') : t.noneSelected}
            </div>
            <div className="mt-0.5 font-mono text-xs tabular-nums text-[#64748B]">
              {t.progressLabel}: {buildState.progress}%
              {buildState.statusNote ? ` · ${buildState.statusNote}` : ''}
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#0B0F17]">
          <div
            className={`h-full transition-all duration-200 ${
              buildState.failureSummary
                ? 'bg-[#EF4444]'
                : buildState.verifiedReport
                ? 'bg-[#22C55E]'
                : 'bg-[#3B82F6]'
            }`}
            style={{ width: `${buildState.progress}%` }}
          />
        </div>
      </section>

      {/* Remote Gradle Build Backend Config */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{t.remoteBackendTitle}</h3>
            <p className="mt-0.5 text-xs text-[#94A3B8]">{t.remoteBackendDesc}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">{t.remoteOwnerLabel}</label>
            <input
              type="text"
              dir="ltr"
              value={remoteConfig.owner}
              onChange={(e) =>
                onRemoteConfigChange({ ...remoteConfig, owner: e.target.value })
              }
              className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3 py-2 font-mono text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">{t.remoteRepoLabel}</label>
            <input
              type="text"
              dir="ltr"
              value={remoteConfig.repo}
              onChange={(e) =>
                onRemoteConfigChange({ ...remoteConfig, repo: e.target.value })
              }
              className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3 py-2 font-mono text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">{t.remoteBranchLabel}</label>
            <input
              type="text"
              dir="ltr"
              value={remoteConfig.branch}
              onChange={(e) =>
                onRemoteConfigChange({ ...remoteConfig, branch: e.target.value })
              }
              className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3 py-2 font-mono text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">{t.githubTokenLabel}</label>
            <input
              type="password"
              dir="ltr"
              autoComplete="off"
              value={remoteConfig.githubToken}
              placeholder="github_pat_... or ghp_..."
              onChange={(e) =>
                onRemoteConfigChange({ ...remoteConfig, githubToken: e.target.value })
              }
              className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3 py-2 font-mono text-xs text-[#F8FAFC] placeholder-[#475569] focus:border-[#3B82F6] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">{t.githubTokenMemoryNote}</p>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">{t.signingModeLabel}</label>
            <select
              value={remoteConfig.signingMode}
              onChange={(e) =>
                onRemoteConfigChange({
                  ...remoteConfig,
                  signingMode: e.target.value as ApkSigningMode,
                })
              }
              className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="ephemeral-release">{t.signingModeRelease}</option>
              <option value="debug">{t.signingModeDebug}</option>
            </select>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isTestingConnection || !remoteConfig.githubToken.trim()}
                onClick={onTestConnection}
                className="rounded-lg border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#3B82F6] hover:text-white disabled:opacity-50"
              >
                {isTestingConnection ? t.testingConnectionBtn : t.testConnectionBtn}
              </button>
              {remoteConfig.githubToken.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    onRemoteConfigChange({ ...remoteConfig, githubToken: '' })
                  }
                  className="rounded-lg border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#FCA5A5] hover:border-[#EF4444]"
                >
                  {t.clearTokenBtn}
                </button>
              )}
            </div>
          </div>
        </div>

        {connectionStatus && (
          <div
            className={`text-xs ${
              connectionStatus.ok ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'
            }`}
          >
            {connectionStatus.message}
          </div>
        )}
      </section>

      {/* Stage List (10 explicit stages) */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] divide-y divide-[#1E293B]">
        {buildState.stages.map((stage, index) => (
          <div key={stage.id} className="flex items-start gap-4 p-4">
            <div className="mt-0.5 shrink-0">
              {stage.status === 'passed' && (
                <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
              )}
              {stage.status === 'failed' && (
                <AlertCircle className="h-5 w-5 text-[#EF4444]" />
              )}
              {stage.status === 'running' && (
                <Loader2 className="h-5 w-5 animate-spin text-[#3B82F6]" />
              )}
              {(stage.status === 'pending' || stage.status === 'blocked') && (
                <Clock className="h-5 w-5 text-[#64748B]" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  {String(index + 1).padStart(2, '0')}. {stage.title}
                </h3>
                <span
                  dir="ltr"
                  className={`font-mono text-xs uppercase ${
                    stage.status === 'passed'
                      ? 'text-[#4ADE80]'
                      : stage.status === 'failed'
                      ? 'text-[#F87171]'
                      : stage.status === 'running'
                      ? 'text-[#60A5FA]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {stage.status}
                </span>
              </div>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  stage.status === 'failed' ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'
                }`}
              >
                {stage.detail || stage.description}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Verified Signed APK Output Card */}
      {buildState.verifiedReport && (
        <section className="rounded-xl border border-[#166534] bg-[#0B1F14] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]" />
            <div className="min-w-0 flex-1 space-y-2">
              <h3 className="text-sm font-semibold text-[#4ADE80]">{t.apkVerifiedTitle}</h3>
              <div dir="ltr" className="font-mono text-xs text-[#E2E8F0]">
                {buildState.verifiedReport.primaryApk.fileName} ·{' '}
                {formatBytes(buildState.verifiedReport.primaryApk.sizeBytes)} (
                {buildState.verifiedReport.primaryApk.sizeBytes.toLocaleString('en-US')} bytes) ·{' '}
                {buildState.verifiedReport.primaryApk.abi}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={buildState.verifiedReport.primaryApk.downloadUrl}
                  download={buildState.verifiedReport.primaryApk.fileName}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {t.downloadApkBtn} ({buildState.verifiedReport.primaryApk.abi})
                  </span>
                </a>

                {buildState.verifiedReport.additionalApks.map((extra) => (
                  <a
                    key={extra.abi}
                    href={extra.downloadUrl}
                    download={extra.fileName}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#166534] bg-[#111827] px-4 py-2 text-xs font-semibold text-[#4ADE80] hover:border-[#22C55E]"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {t.downloadApkBtn} ({extra.abi} · {formatBytes(extra.sizeBytes)})
                    </span>
                  </a>
                ))}

                <a
                  href={buildState.verifiedReport.remoteRunUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#334155] px-3 py-2 text-xs text-[#60A5FA] hover:border-[#3B82F6]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{t.openRunLogsLabel}</span>
                </a>
              </div>

              <p className="text-xs leading-relaxed text-[#FDE68A]">
                {t.standaloneLimitationLabel}: {buildState.verifiedReport.standaloneIsoLimitation}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Honest Failure Diagnostic */}
      {buildState.failureSummary && (
        <section className="rounded-xl border border-[#7F1D1D] bg-[#1A1014] p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
            <div className="min-w-0 flex-1 space-y-2">
              <h3 className="text-sm font-semibold text-[#FCA5A5]">
                {t.buildStoppedTitle}: {buildState.failureSummary.stageTitle}
              </h3>
              <div dir="ltr" className="font-mono text-xs text-[#F87171]">
                {t.errorCodeLabel}: {buildState.failureSummary.errorCode}
              </div>
              <p className="text-sm leading-relaxed text-[#F8FAFC]">
                {buildState.failureSummary.reason}
              </p>
              <p className="text-xs leading-relaxed text-[#CBD5E1]">
                {t.nextStepLabel}: {buildState.failureSummary.remediation}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onExportProjectZip}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#334155] bg-[#111827] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6] whitespace-nowrap shrink-0"
                >
                  <FolderArchive className="h-4 w-4 text-[#60A5FA]" />
                  <span>{t.exportConfiguredZipBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Generated Manifest Output */}
      {buildState.generatedManifestXml && (
        <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              {t.generatedManifestTitle}
            </h3>
            <span dir="ltr" className="font-mono text-xs text-[#64748B]">:apk-packager output</span>
          </div>
          <pre
            dir="ltr"
            className="mt-3 overflow-x-auto rounded-lg border border-[#1E293B] bg-[#0B0F17] p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]"
          >
            {buildState.generatedManifestXml}
          </pre>
        </section>
      )}
    </div>
  );
};
