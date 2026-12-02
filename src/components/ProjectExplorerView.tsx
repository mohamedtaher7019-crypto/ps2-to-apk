import React, { useMemo, useState } from 'react';
import { Copy, Check, FolderArchive, FileCode2 } from 'lucide-react';
import { Translations } from '../utils/i18n';
import { ProjectFileEntry } from '../utils/projectFiles';

interface ProjectExplorerViewProps {
  t: Translations;
  files: ProjectFileEntry[];
  onExportProjectZip: () => void;
  isExporting: boolean;
}

export const ProjectExplorerView: React.FC<ProjectExplorerViewProps> = ({
  t,
  files,
  onExportProjectZip,
  isExporting,
}) => {
  const [selectedPath, setSelectedPath] = useState<string>(
    files[0]?.path ?? 'settings.gradle.kts'
  );
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    if (moduleFilter === 'all') return files;
    return files.filter((f) => f.module === moduleFilter);
  }, [files, moduleFilter]);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? files[0],
    [files, filteredFiles, selectedPath]
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.projectFilesTitle}</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">{t.projectFilesDesc}</p>
          </div>
          <button
            type="button"
            onClick={onExportProjectZip}
            disabled={isExporting}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FolderArchive className="h-4 w-4" />
            <span>{isExporting ? t.generatingZipBtn : t.exportZipLongBtn}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 rounded-lg bg-[#0B0F17] p-1">
          {(['all', 'root', ':app', ':emulator-api', ':emulator-ndk-bridge', ':apk-packager'] as const).map(
            (mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuleFilter(mod)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                  moduleFilter === mod
                    ? 'bg-[#1E293B] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {mod === 'all' ? `${t.allModules} (${files.length})` : mod}
              </button>
            )
          )}
        </div>
      </section>

      <div dir="ltr" className="grid gap-6 lg:grid-cols-[310px_1fr]">
        {/* File List */}
        <div className="rounded-xl border border-[#1E293B] bg-[#111827] overflow-hidden">
          <div className="border-b border-[#1E293B] px-4 py-3 text-xs font-medium text-[#94A3B8]">
            {t.filesCountLabel} ({filteredFiles.length})
          </div>
          <div className="max-h-[580px] overflow-y-auto divide-y divide-[#1E293B]/60">
            {filteredFiles.map((file) => {
              const selected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors ${
                    selected ? 'bg-[#161F30]' : 'hover:bg-[#161F30]/50'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      selected ? 'text-[#60A5FA]' : 'text-[#64748B]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-medium text-[#F8FAFC]">
                      {file.path.split('/').pop()}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-[#64748B]">
                      {file.module} · {file.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        {activeFile && (
          <div className="flex flex-col overflow-hidden rounded-xl border border-[#1E293B] bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] px-4 py-3">
              <div className="min-w-0">
                <div className="truncate font-mono text-xs font-semibold text-[#F8FAFC]">
                  {activeFile.path}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                  {activeFile.module} · {activeFile.language} ·{' '}
                  {activeFile.content.split('\n').length} lines
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6] hover:text-white whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                    <span>{t.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t.copyBtn}</span>
                  </>
                )}
              </button>
            </div>

            <pre className="max-h-[580px] flex-1 overflow-auto bg-[#0B0F17] p-4 font-mono text-xs leading-relaxed text-[#E2E8F0]">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
