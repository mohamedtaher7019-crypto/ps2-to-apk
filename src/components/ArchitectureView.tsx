import React from 'react';
import {
  Layers,
  Cpu,
  PackageCheck,
  Code2,
  ShieldCheck,
  AlertTriangle,
  Gamepad2,
} from 'lucide-react';
import { AppLanguage, Translations } from '../utils/i18n';
import { TargetAbi } from '../utils/projectFiles';

interface ArchitectureViewProps {
  t: Translations;
  lang: AppLanguage;
  targetAbis: TargetAbi[];
}

export const ArchitectureView: React.FC<ArchitectureViewProps> = ({
  t,
  lang,
  targetAbis,
}) => {
  const isAr = lang === 'ar';

  const modules = [
    {
      name: ':app',
      role: isAr ? 'واجهة Jetpack Compose و MVVM' : 'Jetpack Compose UI & MVVM',
      icon: Layers,
      summary: isAr
        ? 'واجهة داكنة بـ Material 3 مع منتقي ملفات SAF، وأيقونة مخصصة، وشاشة Build، ومُشغّل الألعاب PlayGameActivity مع أزرار اللمس.'
        : 'Material 3 dark interface with SAF ISO picker, custom launcher icon, APK build screen, PlayGameActivity ISO launcher, and touch controller overlay.',
      dependencies: ':emulator-api, :emulator-ndk-bridge, :apk-packager',
    },
    {
      name: ':emulator-api',
      role: isAr ? 'عقود المحاكي النقية بـ Kotlin' : 'Pure Kotlin Engine Boundary',
      icon: Code2,
      summary: isAr
        ? 'يعرّف Ps2EmulatorEngine و AbiSupportReport و EngineLicenseInfo وفاحص ISO-9660/SYSTEM.CNF دون ربط الواجهة بأي شيفرة C++.'
        : 'Defines Ps2EmulatorEngine, AbiSupportReport, EngineLicenseInfo, and IsoHeaderInspector. Keeps UI and packager decoupled from native Play! headers.',
      dependencies: 'kotlinx-coroutines-android',
    },
    {
      name: ':emulator-ndk-bridge',
      role: isAr ? 'جسر Play! الرسمي عبر JNI و CMake' : 'Official Play! JNI & Root CMake',
      icon: Cpu,
      summary: isAr
        ? 'يربط أصناف Play! الرسمية (Bootable, NativeInterop, InputManager, InputManagerConstants, BootablesInterop, SettingsManager, StatsManager) مع GameConfig.xml و CMakeLists.txt الجذري لبناء libPlay.so.'
        : 'Compiles official Play! Java/JNI sources (Bootable, NativeInterop, InputManager, InputManagerConstants, BootablesInterop, SettingsManager, StatsManager), copies GameConfig.xml, and builds libPlay.so via root CMakeLists.txt.',
      dependencies: ':emulator-api, Android NDK 25.2.9519653+, CMake 3.31.1',
    },
    {
      name: ':apk-packager',
      role: isAr ? 'التحقق من APK وتوليد Manifest' : 'APK Verification & Manifest Pipeline',
      icon: PackageCheck,
      summary: isAr
        ? 'يتحقق من ترويسة ISO-9660 Sector 16، ويولد AndroidManifest.xml مع allowNativeHeapPointerTagging="false"، ويتحقق من وجود libPlay.so الفعلي قبل التجميع.'
        : 'Validates ISO-9660 Sector 16 headers, generates standalone AndroidManifest.xml (allowNativeHeapPointerTagging="false"), and gates APK assembly on compiled libPlay.so.',
      dependencies: ':emulator-api',
    },
  ];

  const missingDependencies = isAr
    ? [
        'مستودع Play! والـ 14 submodule مستنسخة الآن في third_party/Play-، لكن أدوات البناء التالية غير مثبتة في هذه الحاوية:',
        'Android SDK (compileSdk 35 و build-tools 34.0.0) غير مثبت في هذه البيئة.',
        'Android NDK (25.2.9519653 أو 29.0.14206865) و CMake 3.31.1 و JDK 17 و Gradle 8.11.1 غير مثبتة محلياً.',
        'لا يمكن تجميع libPlay.so أو توليد ملفات .apk أو إقلاع ISO اختباري داخل بيئة الحاوية الحالية؛ يلزم تشغيل البناء عبر Android Studio أو GitHub Actions.',
      ]
    : [
        'third_party/Play- and all 14 recursive submodules are cloned locally, but the Android native build toolchain is absent in this container:',
        'Android SDK (compileSdk 35, build-tools 34.0.0) is not installed in this environment.',
        'Android NDK (25.2.9519653 / 29.0.14206865), CMake 3.31.1, JDK 17, and Gradle 8.11.1 are not installed.',
        'Because libPlay.so and .apk artifacts cannot be compiled or tested with an ISO here, builds must run in Android Studio or the included GitHub Actions workflow.',
      ];

  return (
    <div className="space-y-6">
      {/* Play! Inspection & Licensing Card */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <h2 className="text-lg font-semibold text-[#F8FAFC]">{t.archTitle}</h2>
        <p className="mt-1 text-sm text-[#94A3B8]">{t.archDesc}</p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#1E293B] bg-[#0B0F17]/80 p-5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F8FAFC]">
              <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />
              <span>{t.playLicenseTitle}</span>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div>
                <dt className="text-[#94A3B8]">{t.playRepoLabel}</dt>
                <dd dir="ltr" className="mt-0.5 text-start font-mono text-[#60A5FA]">
                  https://github.com/jpd002/Play-
                </dd>
              </div>
              <div>
                <dt className="text-[#94A3B8]">{t.playLicenseLabel}</dt>
                <dd className="mt-0.5 font-medium text-[#E2E8F0]">
                  2-Clause BSD License (Copyright 2006–2026 Jean-Philip Desjardins)
                </dd>
              </div>
              <div>
                <dt className="text-[#94A3B8]">{t.playBiosLabel}</dt>
                <dd className="mt-0.5 leading-relaxed text-[#CBD5E1]">{t.playBiosValue}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[#7F1D1D]/70 bg-[#1A1014]/90 p-5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FCA5A5]">
              <AlertTriangle className="h-4 w-4 text-[#F87171]" />
              <span>{t.playMissingDepsTitle}</span>
            </div>
            <ul className="mt-3 list-disc space-y-1.5 ps-4 text-xs leading-relaxed text-[#F1F5F9]">
              {missingDependencies.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Modular Boundary Cards */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.name}
                className="rounded-xl border border-[#1E293B] bg-[#0B0F17]/70 p-5"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-[#60A5FA]" />
                  <div>
                    <div dir="ltr" className="text-start font-mono text-sm font-semibold text-[#F8FAFC]">
                      {mod.name}
                    </div>
                    <div className="text-xs text-[#94A3B8]">{mod.role}</div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">{mod.summary}</p>
                <div dir="ltr" className="mt-3 border-t border-[#1E293B] pt-2.5 text-start font-mono text-[11px] text-[#64748B]">
                  Deps: {mod.dependencies}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Touchscreen Controller & Direct ISO Boot */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <div className="flex items-center gap-2.5">
          <Gamepad2 className="h-5 w-5 text-[#60A5FA]" />
          <h3 className="text-base font-semibold text-[#F8FAFC]">{t.touchControllerTitle}</h3>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
          {t.touchControllerDesc}
        </p>
        <div dir="ltr" className="mt-4 grid gap-3 font-mono text-xs text-[#CBD5E1] sm:grid-cols-3">
          <div className="rounded-lg border border-[#1E293B] bg-[#0B0F17] p-3">
            <div className="text-[#60A5FA]">NativeInterop.cpp</div>
            <div className="mt-1 text-[11px] text-[#94A3B8]">
              bootDiskImage(uri) · setupGsHandler(Surface) · setContentResolver
            </div>
          </div>
          <div className="rounded-lg border border-[#1E293B] bg-[#0B0F17] p-3">
            <div className="text-[#60A5FA]">InputManager.cpp</div>
            <div className="mt-1 text-[11px] text-[#94A3B8]">
              setButtonState(0..19) · setAxisState(ANALOG_L/R)
            </div>
          </div>
          <div className="rounded-lg border border-[#1E293B] bg-[#0B0F17] p-3">
            <div className="text-[#60A5FA]">GSH &amp; SPU Audio</div>
            <div className="mt-1 text-[11px] text-[#94A3B8]">
              GSH_OpenGLAndroid · GSH_VulkanAndroid · SH_OpenSL
            </div>
          </div>
        </div>
      </section>

      {/* Separate ARM64 / ARM32 Compatibility Table */}
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <h3 className="text-base font-semibold text-[#F8FAFC]">{t.playAbiTableTitle}</h3>
        <p className="mt-1 text-sm text-[#94A3B8]">
          {t.targetAbisLabel}:{' '}
          <span dir="ltr" className="font-mono text-xs text-[#F8FAFC]">
            {targetAbis.length > 0 ? targetAbis.join(', ') : t.noneSelected}
          </span>
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-[#1E293B] text-[#94A3B8]">
                <th className="py-2.5 pe-4 font-medium">{t.abiColAbi}</th>
                <th className="py-2.5 pe-4 font-medium">{t.abiColArch}</th>
                <th className="py-2.5 pe-4 font-medium">{t.abiColStatus}</th>
                <th className="py-2.5 font-medium">{t.abiColNotes}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-[#E2E8F0]">
              <tr>
                <td dir="ltr" className="py-3 pe-4 font-mono">arm64-v8a</td>
                <td dir="ltr" className="py-3 pe-4 font-mono">64-bit AArch64</td>
                <td className="py-3 pe-4 font-medium text-[#FBBF24]">{t.arm64StatusText}</td>
                <td className="py-3 text-[#CBD5E1]">{t.arm64NotesText}</td>
              </tr>
              <tr>
                <td dir="ltr" className="py-3 pe-4 font-mono">armeabi-v7a</td>
                <td dir="ltr" className="py-3 pe-4 font-mono">32-bit ARMv7-A</td>
                <td className="py-3 pe-4 font-medium text-[#FBBF24]">{t.arm32StatusText}</td>
                <td className="py-3 text-[#CBD5E1]">{t.arm32NotesText}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
