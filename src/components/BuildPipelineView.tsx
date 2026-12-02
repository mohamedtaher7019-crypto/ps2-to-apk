import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  FolderArchive,
} from 'lucide-react';
import { BuildPipelineState } from '../utils/buildPipeline';
import { formatBytes, IsoInspectionResult, validateAndroidPackageName } from '../utils/isoParser';
import { Translations } from '../utils/i18n';
import { TargetAbi } from '../utils/projectFiles';

interface BuildPipelineViewProps {
  t: Translations;
  iso: IsoInspectionResult | null;
  gameName: string;
  packageName: string;
  targetAbis: TargetAbi[];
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
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#0B0F17]">
          <div
            className={`h-full transition-all duration-200 ${
              buildState.failureSummary ? 'bg-[#EF4444]' : 'bg-[#3B82F6]'
            }`}
            style={{ width: `${buildState.progress}%` }}
          />
        </div>
      </section>

      {/* Stage List */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] divide-y divide-[#1E293B]">
        {buildState.stages.map((stage, index) => (
          <div key={stage.id} className="flex items-start gap-4 p-5">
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

      {/* Honest Failure Diagnostic */}
      {buildState.failureSummary && (
        <section className="rounded-xl border border-[#7F1D1D] bg-[#1A1014] p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
            <div className="min-w-0 flex-1 space-y-2">
              <h3 className="text-sm font-semibold text-[#FCA5A5]">
                {t.buildStoppedTitle}: {buildState.failureSummary.stageTitle}
              </h3>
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
