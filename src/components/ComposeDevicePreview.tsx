import React from 'react';
import {
  Disc3,
  Image as ImageIcon,
  SlidersHorizontal,
  Hammer,
  Cpu,
  Settings,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
} from 'lucide-react';
import { formatBytes, IsoInspectionResult, validateAndroidPackageName } from '../utils/isoParser';
import { BuildPipelineState } from '../utils/buildPipeline';
import { AppLanguage, Translations } from '../utils/i18n';
import { TargetAbi } from '../utils/projectFiles';

export type ComposeTab = 'configure' | 'build' | 'engine' | 'settings';
export type PreviewThemeMode = 'dark' | 'light' | 'system';

interface ComposeDevicePreviewProps {
  t: Translations;
  lang: AppLanguage;
  onLangChange: (lang: AppLanguage) => void;
  previewTheme: PreviewThemeMode;
  onPreviewThemeChange: (mode: PreviewThemeMode) => void;
  activeTab: ComposeTab;
  onTabChange: (tab: ComposeTab) => void;
  iso: IsoInspectionResult | null;
  gameName: string;
  packageName: string;
  iconPreviewUrl: string | null;
  targetAbis: TargetAbi[];
  buildState: BuildPipelineState;
  onPickIso: () => void;
  onPickIcon: () => void;
  onGameNameChange: (val: string) => void;
  onPackageNameChange: (val: string) => void;
  onToggleAbi: (abi: TargetAbi) => void;
  onRunBuild: () => void;
}

export const ComposeDevicePreview: React.FC<ComposeDevicePreviewProps> = ({
  t,
  lang,
  onLangChange,
  previewTheme,
  onPreviewThemeChange,
  activeTab,
  onTabChange,
  iso,
  gameName,
  packageName,
  iconPreviewUrl,
  targetAbis,
  buildState,
  onPickIso,
  onPickIcon,
  onGameNameChange,
  onPackageNameChange,
  onToggleAbi,
  onRunBuild,
}) => {
  const isLight = previewTheme === 'light';
  const packageError = validateAndroidPackageName(packageName);
  const canStartBuild =
    iso !== null &&
    iso.isValidReadablePs2Iso &&
    gameName.trim().length > 0 &&
    packageError === null &&
    targetAbis.length > 0;

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-[360px] rounded-[28px] border border-[#1E293B] bg-[#070A10] p-2.5">
        <div
          className={`flex h-[670px] flex-col overflow-hidden rounded-[22px] border ${
            isLight
              ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]'
              : 'border-[#1E293B]/80 bg-[#0B0F17] text-[#F8FAFC]'
          }`}
        >
          {/* Android TopAppBar */}
          <div
            className={`flex items-center justify-between border-b px-4 py-3.5 ${
              isLight ? 'border-[#E2E8F0] bg-[#F8FAFC]' : 'border-[#1E293B] bg-[#0B0F17]'
            }`}
          >
            <span
              className={`text-[15px] font-semibold tracking-tight ${
                isLight ? 'text-[#0F172A]' : 'text-[#F8FAFC]'
              }`}
            >
              {t.brandTitle}
            </span>
            <button
              type="button"
              onClick={() => onTabChange('settings')}
              aria-label={t.navSettings}
              className={`rounded-lg p-1.5 transition-colors ${
                activeTab === 'settings'
                  ? 'text-[#3B82F6]'
                  : isLight
                    ? 'text-[#475569] hover:text-[#0F172A]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Screen Content */}
          <div className="flex-1 overflow-y-auto p-3.5">
            {activeTab === 'configure' && (
              <div className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  {t.isoSectionTitle}
                </h3>

                {/* ISO Picker Card */}
                <div className="space-y-2.5 rounded-xl border border-[#1E293B] bg-[#111827] p-3">
                  <div className="text-xs font-medium text-[#E2E8F0]">
                    {t.sourceIsoLabel}
                  </div>
                  {iso ? (
                    <div className="space-y-1 border-t border-[#1E293B] pt-2">
                      <div dir="ltr" className="truncate text-start font-mono text-xs text-[#F8FAFC]">
                        {iso.fileName}
                      </div>
                      <div dir="ltr" className="truncate text-start font-mono text-[10px] text-[#64748B]">
                        {t.pathLabel}: {iso.filePath}
                      </div>
                      <div dir="ltr" className="text-start font-mono text-[11px] tabular-nums text-[#94A3B8]">
                        {formatBytes(iso.sizeBytes)} · {iso.sizeBytes.toLocaleString('en-US')} bytes
                      </div>
                      <div
                        className={`text-[11px] ${
                          iso.isValidReadablePs2Iso ? 'text-[#60A5FA]' : 'text-[#F87171]'
                        }`}
                      >
                        {iso.headerStatusMessage}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[#94A3B8]">
                      {t.dropIsoDesc}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={onPickIso}
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#334155] bg-[#161F30] px-3 py-2 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6] hover:bg-[#1E293B]"
                  >
                    <Disc3 className="h-3.5 w-3.5 text-[#60A5FA]" />
                    <span>{iso ? t.changeIsoBtn : t.selectIsoBtn}</span>
                  </button>
                </div>

                {/* App Identity Card */}
                <div className="space-y-2.5 rounded-xl border border-[#1E293B] bg-[#111827] p-3">
                  <div className="text-xs font-medium text-[#E2E8F0]">{t.targetAppLabel}</div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={onPickIcon}
                      aria-label="Choose custom launcher icon"
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#334155] bg-[#161F30] transition-colors hover:border-[#3B82F6]"
                    >
                      {iconPreviewUrl ? (
                        <img
                          src={iconPreviewUrl}
                          alt="Selected app icon"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-[#64748B]" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#E2E8F0]">{t.customIconLabel}</div>
                      <button
                        type="button"
                        onClick={onPickIcon}
                        className="mt-1 text-[11px] font-medium text-[#60A5FA] hover:underline"
                      >
                        {iconPreviewUrl ? t.replaceIconBtn : t.chooseIconBtn}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-[#94A3B8]">
                      {t.gameNameLabel}
                    </label>
                    <input
                      type="text"
                      value={gameName}
                      onChange={(e) => onGameNameChange(e.target.value)}
                      placeholder="Shadow of the Colossus"
                      className="w-full rounded-lg border border-[#334155] bg-[#0B0F17] px-2.5 py-2 text-xs text-[#F8FAFC] placeholder-[#475569] focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-[#94A3B8]">
                      {t.packageNameLabel}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={packageName}
                      onChange={(e) => onPackageNameChange(e.target.value)}
                      placeholder="com.ps2game.title"
                      className={`w-full rounded-lg border bg-[#0B0F17] px-2.5 py-2 font-mono text-xs text-[#F8FAFC] placeholder-[#475569] focus:outline-none ${
                        packageError
                          ? 'border-[#EF4444] focus:border-[#EF4444]'
                          : 'border-[#334155] focus:border-[#3B82F6]'
                      }`}
                    />
                    {packageError && (
                      <p className="mt-1 text-[10px] text-[#F87171]">{packageError}</p>
                    )}
                  </div>
                </div>

                {/* ABI Selector */}
                <div className="space-y-1.5 rounded-xl border border-[#1E293B] bg-[#111827] p-3">
                  <div className="text-xs font-medium text-[#E2E8F0]">{t.targetAbisLabel}</div>
                  {(['arm64-v8a', 'armeabi-v7a'] as TargetAbi[]).map((abi) => {
                    const checked = targetAbis.includes(abi);
                    return (
                      <label
                        key={abi}
                        className="flex cursor-pointer items-center justify-between rounded-md py-1 text-xs text-[#CBD5E1]"
                      >
                        <span dir="ltr" className="font-mono text-[11px]">
                          {abi === 'arm64-v8a' ? t.arm64Title : t.arm32Title}
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleAbi(abi)}
                          className="h-3.5 w-3.5 accent-[#2563EB]"
                        />
                      </label>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!canStartBuild}
                  onClick={() => onTabChange('build')}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#1E293B] disabled:text-[#64748B]"
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>{t.openBuildScreenBtn}</span>
                </button>
              </div>
            )}

            {activeTab === 'build' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">{t.buildTitle}</h3>
                  <span dir="ltr" className="font-mono text-[11px] text-[#60A5FA]">
                    {buildState.progress}%
                  </span>
                </div>

                <div className="space-y-2 rounded-xl border border-[#1E293B] bg-[#111827] p-3">
                  <div className="truncate text-xs font-semibold text-[#F8FAFC]">
                    {gameName.trim() || t.noneSelected}
                  </div>
                  <div dir="ltr" className="truncate text-start font-mono text-[11px] text-[#94A3B8]">
                    {packageName.trim() || 'com.ps2game.unset'}
                  </div>
                  {buildState.statusNote && (
                    <div className="truncate text-[10px] text-[#60A5FA]">
                      {buildState.statusNote}
                    </div>
                  )}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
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
                </div>

                <div className="space-y-2">
                  {buildState.stages.map((stage) => (
                    <div
                      key={stage.id}
                      className="flex items-start gap-2.5 rounded-xl border border-[#1E293B] bg-[#111827] p-2.5"
                    >
                      <div className="mt-0.5 shrink-0">
                        {stage.status === 'passed' && (
                          <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                        )}
                        {stage.status === 'failed' && (
                          <AlertCircle className="h-4 w-4 text-[#EF4444]" />
                        )}
                        {stage.status === 'running' && (
                          <Loader2 className="h-4 w-4 animate-spin text-[#3B82F6]" />
                        )}
                        {(stage.status === 'pending' || stage.status === 'blocked') && (
                          <Clock className="h-4 w-4 text-[#64748B]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#F8FAFC]">{stage.title}</div>
                        <div
                          className={`mt-0.5 text-[11px] leading-snug ${
                            stage.status === 'failed' ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'
                          }`}
                        >
                          {stage.detail || stage.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!canStartBuild || buildState.isRunning}
                  onClick={onRunBuild}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#1E293B] disabled:text-[#64748B]"
                >
                  <span>{buildState.isRunning ? t.verifyingBtn : t.runBuildBtn}</span>
                </button>
              </div>
            )}

            {activeTab === 'engine' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">{t.archTitle}</h3>

                <div className="space-y-1.5 rounded-xl border border-[#1E293B] bg-[#111827] p-3">
                  <div className="text-xs font-semibold text-[#F8FAFC]">libPlay.so (jpd002/Play-)</div>
                  <p className="text-[11px] leading-relaxed text-[#FCA5A5]">
                    {t.arm64StatusText}
                  </p>
                  <div dir="ltr" className="font-mono text-[10px] text-[#94A3B8]">
                    2-Clause BSD · HLE BIOS
                  </div>
                </div>

                {[
                  [':app', 'Compose UI, SAF pickers, PlayGameActivity & touch pad'],
                  [':emulator-api', 'Ps2EmulatorEngine & ISO-9660/SYSTEM.CNF inspector'],
                  [':emulator-ndk-bridge', 'Play! JNI (NativeInterop/InputManager) + CMake'],
                  [':apk-packager', 'Manifest generator & honest APK verification'],
                ].map(([mod, desc]) => (
                  <div
                    key={mod}
                    className="rounded-xl border border-[#1E293B] bg-[#111827] p-2.5"
                  >
                    <div dir="ltr" className="text-start font-mono text-xs font-semibold text-[#60A5FA]">
                      {mod}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#94A3B8]">{desc}</div>
                  </div>
                ))}
              </div>
            )}
            {activeTab === 'settings' && (
              <div className="space-y-3">
                <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0F172A]' : 'text-[#F8FAFC]'}`}>
                  {t.settingsTitle}
                </h3>

                <div
                  className={`space-y-2 rounded-xl border p-3 ${
                    isLight ? 'border-[#CBD5E1] bg-white' : 'border-[#1E293B] bg-[#111827]'
                  }`}
                >
                  <div className="text-xs font-medium">{t.languageLabel}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['en', 'ar'] as AppLanguage[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onLangChange(code)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          lang === code
                            ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                            : isLight
                              ? 'border-[#CBD5E1] text-[#334155]'
                              : 'border-[#334155] text-[#CBD5E1]'
                        }`}
                      >
                        {code === 'en' ? 'English' : 'العربية'}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`space-y-2 rounded-xl border p-3 ${
                    isLight ? 'border-[#CBD5E1] bg-white' : 'border-[#1E293B] bg-[#111827]'
                  }`}
                >
                  <div className="text-xs font-medium">{t.appearanceLabel}</div>
                  <div className="space-y-1.5">
                    {(
                      [
                        ['dark', t.themeDark],
                        ['light', t.themeLight],
                        ['system', t.themeSystem],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onPreviewThemeChange(mode)}
                        className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                          previewTheme === mode
                            ? 'border-[#3B82F6] bg-[#2563EB]/15 font-semibold text-[#3B82F6]'
                            : isLight
                              ? 'border-[#E2E8F0] text-[#334155]'
                              : 'border-[#1E293B] text-[#94A3B8]'
                        }`}
                      >
                        <span>{label}</span>
                        <span>{previewTheme === mode ? '✓' : ''}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`space-y-1 rounded-xl border p-3 ${
                    isLight ? 'border-[#CBD5E1] bg-white' : 'border-[#1E293B] bg-[#111827]'
                  }`}
                >
                  <div className="text-xs font-medium">{t.aboutLabel}</div>
                  <div dir="ltr" className="font-mono text-[10px] text-[#64748B]">
                    v1.0.0 · Play! (jpd002/Play-)
                  </div>
                </div>

                <div
                  className={`space-y-1 rounded-xl border p-3 ${
                    isLight ? 'border-[#CBD5E1] bg-white' : 'border-[#1E293B] bg-[#111827]'
                  }`}
                >
                  <div className="text-xs font-medium">{t.systemInfoLabel}</div>
                  <div dir="ltr" className="font-mono text-[10px] text-[#64748B]">
                    ABIs: {targetAbis.join(', ') || 'arm64-v8a'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Android NavigationBar */}
          <div
            className={`grid grid-cols-4 border-t ${
              isLight ? 'border-[#E2E8F0] bg-white' : 'border-[#1E293B] bg-[#111827]'
            }`}
          >
            {(
              [
                ['configure', t.navConfigure, SlidersHorizontal],
                ['build', t.navBuild, Hammer],
                ['engine', t.navArchitecture, Cpu],
                ['settings', t.navSettings, Settings],
              ] as const
            ).map(([tabKey, label, IconComp]) => {
              const active = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => onTabChange(tabKey)}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                    active
                      ? 'text-[#3B82F6]'
                      : isLight
                        ? 'text-[#475569] hover:text-[#0F172A]'
                        : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                >
                  <IconComp className="h-4 w-4" />
                  <span className="truncate max-w-[74px]">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
