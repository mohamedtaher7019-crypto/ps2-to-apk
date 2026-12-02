import React, { useState } from 'react';
import {
  Disc3,
  Upload,
  Image as ImageIcon,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  formatBytes,
  formatExactBytes,
  IsoInspectionResult,
  validateAndroidPackageName,
} from '../utils/isoParser';
import { AppLanguage, Translations } from '../utils/i18n';
import { TargetAbi } from '../utils/projectFiles';

interface ConfigWorkspaceProps {
  t: Translations;
  lang: AppLanguage;
  iso: IsoInspectionResult | null;
  isInspectingIso: boolean;
  isoError: string | null;
  gameName: string;
  packageName: string;
  iconPreviewUrl: string | null;
  iconFileName: string | null;
  targetAbis: TargetAbi[];
  onIsoFilePicked: (file: File) => void;
  onClearIso: () => void;
  onGameNameChange: (value: string) => void;
  onPackageNameChange: (value: string) => void;
  onTriggerIsoPicker: () => void;
  onTriggerIconPicker: () => void;
  onClearIcon: () => void;
  onToggleAbi: (abi: TargetAbi) => void;
  onProceedToBuild: () => void;
}

export const ConfigWorkspace: React.FC<ConfigWorkspaceProps> = ({
  t,
  lang,
  iso,
  isInspectingIso,
  isoError,
  gameName,
  packageName,
  iconPreviewUrl,
  iconFileName,
  targetAbis,
  onIsoFilePicked,
  onClearIso,
  onGameNameChange,
  onPackageNameChange,
  onTriggerIsoPicker,
  onTriggerIconPicker,
  onClearIcon,
  onToggleAbi,
  onProceedToBuild,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [iconShape, setIconShape] = useState<'squircle' | 'circle' | 'rounded'>('squircle');

  const packageError = validateAndroidPackageName(packageName);
  const isReadyForBuild =
    iso !== null &&
    iso.isValidReadablePs2Iso &&
    isoError === null &&
    gameName.trim().length > 0 &&
    packageError === null &&
    targetAbis.length > 0;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onIsoFilePicked(file);
    }
  };

  const iconRadiusClass =
    iconShape === 'circle'
      ? 'rounded-full'
      : iconShape === 'rounded'
      ? 'rounded-xl'
      : 'rounded-[22px]';

  const ProceedIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      {/* Section 1: ISO File Picker */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.isoSectionTitle}</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{t.isoSectionDesc}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {iso && (
              <button
                type="button"
                onClick={onClearIso}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#334155] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#475569] hover:text-white whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.clearBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTriggerIsoPicker}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <Disc3 className="h-4 w-4" />
              <span>{iso ? t.changeIsoBtn : t.selectIsoBtn}</span>
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`mt-5 rounded-lg border border-dashed p-5 transition-colors ${
            isDragOver
              ? 'border-[#3B82F6] bg-[#161F30]'
              : 'border-[#334155] bg-[#0B0F17]/60'
          }`}
        >
          {isInspectingIso ? (
            <div className="py-4 text-center text-sm text-[#94A3B8]">{t.inspectingIsoMsg}</div>
          ) : iso ? (
            <div className="grid gap-5 md:grid-cols-3">
              <div className="md:col-span-2">
                <div className="text-xs font-medium text-[#94A3B8]">{t.selectedFilename}</div>
                <div dir="ltr" className="mt-1 truncate text-start font-mono text-sm font-medium text-[#F8FAFC]">
                  {iso.fileName}
                </div>
                <div
                  dir="ltr"
                  className="mt-1 truncate text-start font-mono text-xs text-[#64748B]"
                  title={iso.filePath}
                >
                  {t.pathLabel}: {iso.filePath}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                  {iso.isValidReadablePs2Iso ? (
                    <span className="inline-flex items-center gap-1.5 text-[#4ADE80]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {iso.bootExecutable
                        ? `PS2 ISO verified (${iso.bootExecutable})`
                        : 'PlayStation ISO-9660 verified'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {iso.headerStatusMessage}
                    </span>
                  )}
                  {iso.volumeIdentifier && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono text-[#CBD5E1]">
                        Volume {iso.volumeIdentifier}
                      </span>
                    </>
                  )}
                  {iso.logicalBlockSize > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono tabular-nums text-[#CBD5E1]">
                        {iso.logicalBlockSize} B sector
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="border-t border-[#1E293B] pt-4 md:border-t-0 md:border-s md:ps-5 md:pt-0">
                <div className="text-xs font-medium text-[#94A3B8]">{t.fileSizeLabel}</div>
                <div dir="ltr" className="mt-1 text-start font-mono text-lg font-semibold tabular-nums text-[#F8FAFC]">
                  {formatBytes(iso.sizeBytes)}
                </div>
                <div dir="ltr" className="mt-0.5 text-start font-mono text-xs tabular-nums text-[#64748B]">
                  {formatExactBytes(iso.sizeBytes)} bytes
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <Upload className="h-6 w-6 text-[#64748B]" />
              <p className="mt-2.5 text-sm font-medium text-[#E2E8F0]">{t.dropIsoTitle}</p>
              <p className="mt-1 text-xs text-[#64748B]">{t.dropIsoDesc}</p>
            </div>
          )}

          {isoError && <p className="mt-3 text-xs font-medium text-[#F87171]">{isoError}</p>}
        </div>
      </section>

      {/* Section 2: Application Metadata & Custom Icon */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.identitySectionTitle}</h2>
        <p className="mt-1 text-sm text-[#94A3B8]">{t.identitySectionDesc}</p>

        <div className="mt-6 grid gap-6 md:grid-cols-[200px_1fr]">
          {/* Custom Icon Picker */}
          <div className="flex flex-col items-start">
            <span className="text-xs font-medium text-[#CBD5E1]">{t.customIconLabel}</span>
            <button
              type="button"
              onClick={onTriggerIconPicker}
              className={`mt-2.5 flex h-28 w-28 items-center justify-center overflow-hidden border border-[#334155] bg-[#0B0F17] transition-colors hover:border-[#3B82F6] ${iconRadiusClass}`}
            >
              {iconPreviewUrl ? (
                <img
                  src={iconPreviewUrl}
                  alt="Custom Android launcher icon preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-[#64748B]">
                  <ImageIcon className="h-6 w-6" />
                  <span className="text-[11px]">512×512 PNG</span>
                </div>
              )}
            </button>

            <div className="mt-3 flex items-center gap-1 rounded-lg bg-[#0B0F17] p-1">
              {(['squircle', 'rounded', 'circle'] as const).map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => setIconShape(shape)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    iconShape === shape
                      ? 'bg-[#1E293B] text-[#F8FAFC]'
                      : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  {shape}
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onTriggerIconPicker}
                className="min-h-[36px] rounded-lg border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-[#3B82F6] whitespace-nowrap shrink-0"
              >
                {iconPreviewUrl ? t.replaceIconBtn : t.chooseIconBtn}
              </button>
              {iconPreviewUrl && (
                <button
                  type="button"
                  onClick={onClearIcon}
                  className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-white whitespace-nowrap shrink-0"
                >
                  {t.clearBtn}
                </button>
              )}
            </div>
            {iconFileName && (
              <span dir="ltr" className="mt-1.5 max-w-[190px] truncate font-mono text-[11px] text-[#64748B]">
                {iconFileName}
              </span>
            )}
          </div>

          {/* Game Name & Package Name Fields */}
          <div className="space-y-5">
            <div>
              <label htmlFor="game-name-input" className="block text-xs font-medium text-[#CBD5E1]">
                {t.gameNameLabel}
              </label>
              <input
                id="game-name-input"
                type="text"
                value={gameName}
                onChange={(e) => onGameNameChange(e.target.value)}
                placeholder="e.g. Shadow of the Colossus"
                className="mt-2 w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#475569] focus:border-[#3B82F6] focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-[#64748B]">{t.gameNameHelp}</p>
            </div>

            <div>
              <label
                htmlFor="package-name-input"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                {t.packageNameLabel}
              </label>
              <input
                id="package-name-input"
                type="text"
                dir="ltr"
                value={packageName}
                onChange={(e) => onPackageNameChange(e.target.value)}
                placeholder="com.ps2game.shadowcolossus"
                className={`mt-2 w-full rounded-lg border bg-[#0B0F17] px-3.5 py-2.5 font-mono text-sm text-[#F8FAFC] placeholder-[#475569] focus:outline-none ${
                  packageError
                    ? 'border-[#EF4444] focus:border-[#EF4444]'
                    : 'border-[#334155] focus:border-[#3B82F6]'
                }`}
              />
              {packageError ? (
                <p className="mt-1.5 text-xs font-medium text-[#F87171]">{packageError}</p>
              ) : (
                <p className="mt-1.5 text-xs text-[#64748B]">{t.packageNameHelp}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: NDK ABI Targets */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.abiSectionTitle}</h2>
        <p className="mt-1 text-sm text-[#94A3B8]">{t.abiSectionDesc}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(
            [
              {
                abi: 'arm64-v8a' as TargetAbi,
                title: t.arm64Title,
                detail: t.arm64Detail,
              },
              {
                abi: 'armeabi-v7a' as TargetAbi,
                title: t.arm32Title,
                detail: t.arm32Detail,
              },
            ] as const
          ).map((item) => {
            const selected = targetAbis.includes(item.abi);
            return (
              <label
                key={item.abi}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                  selected
                    ? 'border-[#3B82F6] bg-[#161F30]'
                    : 'border-[#1E293B] bg-[#0B0F17]/60 hover:border-[#334155]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleAbi(item.abi)}
                  className="mt-0.5 h-4 w-4 accent-[#2563EB]"
                />
                <div>
                  <div dir="ltr" className="text-start font-mono text-sm font-semibold text-[#F8FAFC]">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{item.detail}</div>
                </div>
              </label>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1E293B] pt-5">
          <div className="text-xs text-[#94A3B8]">
            {isReadyForBuild ? t.readyForBuildNote : t.notReadyForBuildNote}
          </div>
          <button
            type="button"
            disabled={!isReadyForBuild}
            onClick={onProceedToBuild}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#1E293B] disabled:text-[#64748B] whitespace-nowrap shrink-0"
          >
            <span>{t.openBuildScreenBtn}</span>
            <ProceedIcon className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
