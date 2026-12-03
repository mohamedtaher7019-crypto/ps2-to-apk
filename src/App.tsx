import { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { FolderArchive, Languages } from 'lucide-react';
import {
  inspectIsoFile,
  IsoInspectionResult,
  suggestGameAndPackage,
} from './utils/isoParser';
import {
  generateAndroidProjectFiles,
  TargetAbi,
} from './utils/projectFiles';
import {
  BuildPipelineState,
  createInitialStages,
  DEFAULT_REMOTE_BACKEND_CONFIG,
  RemoteBackendConfig,
  runRealBuildPipeline,
  testGitHubBackendConnection,
} from './utils/buildPipeline';
import { AppLanguage, TRANSLATIONS } from './utils/i18n';
import { ConfigWorkspace } from './components/ConfigWorkspace';
import { BuildPipelineView } from './components/BuildPipelineView';
import { ProjectExplorerView } from './components/ProjectExplorerView';
import { ArchitectureView } from './components/ArchitectureView';
import {
  ComposeDevicePreview,
  ComposeTab,
  PreviewThemeMode,
} from './components/ComposeDevicePreview';

type WorkspaceSection = 'configure' | 'build' | 'files' | 'architecture';

export default function App() {
  const [lang, setLang] = useState<AppLanguage>('en');
  const [previewTheme, setPreviewTheme] = useState<PreviewThemeMode>('dark');
  const [section, setSection] = useState<WorkspaceSection>('configure');
  const [composeTab, setComposeTab] = useState<ComposeTab>('configure');

  const [isoFile, setIsoFile] = useState<File | null>(null);
  const [iso, setIso] = useState<IsoInspectionResult | null>(null);
  const [isInspectingIso, setIsInspectingIso] = useState(false);
  const [isoError, setIsoError] = useState<string | null>(null);

  const [gameName, setGameName] = useState('');
  const [packageName, setPackageName] = useState('com.ps2game.');
  const [targetAbis, setTargetAbis] = useState<TargetAbi[]>([
    'arm64-v8a',
    'armeabi-v7a',
  ]);

  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string | null>(null);

  // Memory-only remote build configuration (PAT is never stored in localStorage/sessionStorage)
  const [remoteConfig, setRemoteConfig] = useState<RemoteBackendConfig>(
    DEFAULT_REMOTE_BACKEND_CONFIG
  );
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [buildState, setBuildState] = useState<BuildPipelineState>({
    isRunning: false,
    progress: 0,
    statusNote: null,
    stages: createInitialStages(),
    generatedManifestXml: null,
    failureSummary: null,
    verifiedReport: null,
  });

  const isoInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[lang];

  const projectFiles = useMemo(
    () =>
      generateAndroidProjectFiles({
        gameName,
        packageName,
        targetAbis,
      }),
    [gameName, packageName, targetAbis]
  );

  const resetBuildOutputs = () => {
    setBuildState((prev) => {
      if (prev.verifiedReport) {
        URL.revokeObjectURL(prev.verifiedReport.primaryApk.downloadUrl);
        prev.verifiedReport.additionalApks.forEach((a) =>
          URL.revokeObjectURL(a.downloadUrl)
        );
      }
      return {
        isRunning: false,
        progress: 0,
        statusNote: null,
        stages: createInitialStages(),
        generatedManifestXml: null,
        failureSummary: null,
        verifiedReport: null,
      };
    });
  };

  const handleIsoFilePicked = async (file: File) => {
    setIsInspectingIso(true);
    setIsoError(null);
    try {
      const inspection = await inspectIsoFile(file);
      setIsoFile(file);
      setIso(inspection);
      if (!inspection.isValidReadablePs2Iso) {
        setIsoError(inspection.headerStatusMessage);
      } else {
        const suggested = suggestGameAndPackage(
          inspection.fileName,
          inspection.volumeIdentifier
        );
        setGameName((prev) => (prev.trim() ? prev : suggested.gameName));
        setPackageName((prev) =>
          prev === 'com.ps2game.' || !prev.trim() ? suggested.packageName : prev
        );
      }
      resetBuildOutputs();
    } catch (err) {
      setIsoFile(null);
      setIso(null);
      setIsoError(
        err instanceof Error ? err.message : 'Unable to inspect selected ISO file.'
      );
    } finally {
      setIsInspectingIso(false);
    }
  };

  const handleClearIso = () => {
    setIsoFile(null);
    setIso(null);
    setIsoError(null);
    resetBuildOutputs();
  };

  const handleIconFilePicked = (file: File) => {
    if (iconPreviewUrl) {
      URL.revokeObjectURL(iconPreviewUrl);
    }
    setIconFile(file);
    setIconPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearIcon = () => {
    if (iconPreviewUrl) {
      URL.revokeObjectURL(iconPreviewUrl);
    }
    setIconFile(null);
    setIconPreviewUrl(null);
  };

  const handleToggleAbi = (abi: TargetAbi) => {
    setTargetAbis((prev) =>
      prev.includes(abi) ? prev.filter((item) => item !== abi) : [...prev, abi]
    );
  };

  const handleTestConnection = async () => {
    setIsTestingConnection(true);
    setConnectionStatus(null);
    try {
      const result = await testGitHubBackendConnection(remoteConfig);
      setConnectionStatus(result);
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleRunBuild = async () => {
    setSection('build');
    setComposeTab('build');
    resetBuildOutputs();
    await runRealBuildPipeline(
      {
        isoFile,
        iso,
        gameName,
        packageName,
        targetAbis,
        hasCustomIcon: iconFile !== null,
        remoteConfig,
      },
      setBuildState
    );
  };

  const handleResetBuild = () => {
    resetBuildOutputs();
  };

  const handleExportProjectZip = async () => {
    setIsExporting(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('ps2-apk-builder');
      if (!root) return;

      for (const file of projectFiles) {
        root.file(file.path, file.content);
      }

      if (iconFile) {
        const ext = iconFile.name.split('.').pop()?.toLowerCase() || 'png';
        const safeExt = ['png', 'jpg', 'jpeg', 'webp'].includes(ext) ? ext : 'png';
        const iconBuffer = await iconFile.arrayBuffer();
        root.file(`app/src/main/res/drawable/ic_launcher_custom.${safeExt}`, iconBuffer);
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ps2-apk-builder-android-project.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleComposeTabChange = (tab: ComposeTab) => {
    setComposeTab(tab);
    if (tab === 'configure') setSection('configure');
    if (tab === 'build') setSection('build');
    if (tab === 'engine') setSection('architecture');
  };

  const handleSectionSelect = (next: WorkspaceSection) => {
    setSection(next);
    if (next === 'configure') setComposeTab('configure');
    if (next === 'build') setComposeTab('build');
    if (next === 'architecture') setComposeTab('engine');
  };

  const showDevicePreview = section === 'configure' || section === 'build';

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#0B0F17] text-[#F8FAFC]">
      {/* Hidden native file inputs */}
      <input
        ref={isoInputRef}
        type="file"
        accept=".iso,application/x-iso9660-image"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleIsoFilePicked(file);
          e.target.value = '';
        }}
      />
      <input
        ref={iconInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleIconFilePicked(file);
          e.target.value = '';
        }}
      />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => handleSectionSelect('configure')}
            className="text-start text-base font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            {t.brandTitle}
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
            {(
              [
                ['configure', t.navConfigure],
                ['build', t.navBuild],
                ['files', t.navFiles],
                ['architecture', t.navArchitecture],
              ] as const
            ).map(([key, label]) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSectionSelect(key)}
                  className={`border-b-2 pb-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#3B82F6] text-[#F8FAFC]'
                      : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleExportProjectZip}
            disabled={isExporting}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FolderArchive className="h-3.5 w-3.5" />
            <span>{isExporting ? t.exporting : t.exportProject}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1360px] px-6 py-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#1E293B] pb-6">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC] text-balance sm:text-3xl">
              {t.heroTitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              {t.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div dir="ltr" className="font-mono text-xs text-[#64748B]">
              {t.modulesSummary}
            </div>

            {/* Arabic / English Switch */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E293B] bg-[#111827] p-1"
            >
              <Languages className="mx-1.5 h-3.5 w-3.5 text-[#64748B]" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'ar'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                العربية
              </button>
            </div>
          </div>
        </div>

        <div
          className={
            showDevicePreview
              ? 'grid items-start gap-8 lg:grid-cols-[1fr_370px]'
              : 'block'
          }
        >
          <div className="min-w-0">
            {section === 'configure' && (
              <ConfigWorkspace
                t={t}
                lang={lang}
                iso={iso}
                isInspectingIso={isInspectingIso}
                isoError={isoError}
                gameName={gameName}
                packageName={packageName}
                iconPreviewUrl={iconPreviewUrl}
                iconFileName={iconFile?.name ?? null}
                targetAbis={targetAbis}
                onIsoFilePicked={handleIsoFilePicked}
                onClearIso={handleClearIso}
                onGameNameChange={setGameName}
                onPackageNameChange={setPackageName}
                onTriggerIsoPicker={() => isoInputRef.current?.click()}
                onTriggerIconPicker={() => iconInputRef.current?.click()}
                onClearIcon={handleClearIcon}
                onToggleAbi={handleToggleAbi}
                onProceedToBuild={() => {
                  setSection('build');
                  setComposeTab('build');
                }}
              />
            )}

            {section === 'build' && (
              <BuildPipelineView
                t={t}
                iso={iso}
                gameName={gameName}
                packageName={packageName}
                targetAbis={targetAbis}
                remoteConfig={remoteConfig}
                connectionStatus={connectionStatus}
                isTestingConnection={isTestingConnection}
                onRemoteConfigChange={setRemoteConfig}
                onTestConnection={handleTestConnection}
                buildState={buildState}
                onRunBuild={handleRunBuild}
                onResetBuild={handleResetBuild}
                onExportProjectZip={handleExportProjectZip}
              />
            )}

            {section === 'files' && (
              <ProjectExplorerView
                t={t}
                files={projectFiles}
                onExportProjectZip={handleExportProjectZip}
                isExporting={isExporting}
              />
            )}

            {section === 'architecture' && (
              <ArchitectureView t={t} lang={lang} targetAbis={targetAbis} />
            )}
          </div>

          {showDevicePreview && (
            <aside className="lg:sticky lg:top-24">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-xs font-medium text-[#94A3B8]">
                  {t.previewHeader}
                </span>
                <span dir="ltr" className="font-mono text-[11px] text-[#64748B]">
                  {targetAbis.join(' · ') || 'No ABI'}
                </span>
              </div>
              <ComposeDevicePreview
                t={t}
                lang={lang}
                onLangChange={setLang}
                previewTheme={previewTheme}
                onPreviewThemeChange={setPreviewTheme}
                activeTab={composeTab}
                onTabChange={handleComposeTabChange}
                iso={iso}
                gameName={gameName}
                packageName={packageName}
                iconPreviewUrl={iconPreviewUrl}
                targetAbis={targetAbis}
                buildState={buildState}
                onPickIso={() => isoInputRef.current?.click()}
                onPickIcon={() => iconInputRef.current?.click()}
                onGameNameChange={setGameName}
                onPackageNameChange={setPackageName}
                onToggleAbi={handleToggleAbi}
                onRunBuild={handleRunBuild}
              />
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
