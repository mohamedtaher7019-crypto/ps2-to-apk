export type AppLanguage = 'en' | 'ar';

export interface Translations {
  brandTitle: string;
  navConfigure: string;
  navBuild: string;
  navFiles: string;
  navArchitecture: string;
  navSettings: string;
  exportProject: string;
  exporting: string;
  heroTitle: string;
  heroSubtitle: string;
  modulesSummary: string;
  previewHeader: string;
  // Configure screen
  isoSectionTitle: string;
  isoSectionDesc: string;
  selectIsoBtn: string;
  changeIsoBtn: string;
  clearBtn: string;
  inspectingIsoMsg: string;
  selectedFilename: string;
  fileSizeLabel: string;
  pathLabel: string;
  dropIsoTitle: string;
  dropIsoDesc: string;
  identitySectionTitle: string;
  identitySectionDesc: string;
  customIconLabel: string;
  chooseIconBtn: string;
  replaceIconBtn: string;
  gameNameLabel: string;
  gameNameHelp: string;
  packageNameLabel: string;
  packageNameHelp: string;
  abiSectionTitle: string;
  abiSectionDesc: string;
  arm64Title: string;
  arm64Detail: string;
  arm32Title: string;
  arm32Detail: string;
  readyForBuildNote: string;
  notReadyForBuildNote: string;
  openBuildScreenBtn: string;
  // Build screen
  buildTitle: string;
  buildDesc: string;
  remoteBackendTitle: string;
  remoteBackendDesc: string;
  remoteOwnerLabel: string;
  remoteRepoLabel: string;
  remoteBranchLabel: string;
  signingModeLabel: string;
  signingModeRelease: string;
  signingModeDebug: string;
  githubTokenLabel: string;
  githubTokenMemoryNote: string;
  testConnectionBtn: string;
  testingConnectionBtn: string;
  clearTokenBtn: string;
  resetBtn: string;
  runBuildBtn: string;
  verifyingBtn: string;
  targetAppLabel: string;
  sourceIsoLabel: string;
  targetAbisLabel: string;
  progressLabel: string;
  noneSelected: string;
  buildStoppedTitle: string;
  errorCodeLabel: string;
  nextStepLabel: string;
  apkVerifiedTitle: string;
  downloadApkBtn: string;
  openRunLogsLabel: string;
  standaloneLimitationLabel: string;
  exportConfiguredZipBtn: string;
  generatedManifestTitle: string;
  // Project files screen
  projectFilesTitle: string;
  projectFilesDesc: string;
  exportZipLongBtn: string;
  generatingZipBtn: string;
  allModules: string;
  filesCountLabel: string;
  copyBtn: string;
  copiedBtn: string;
  // Architecture & Play! screen
  archTitle: string;
  archDesc: string;
  playInspectionTitle: string;
  playLicenseTitle: string;
  playRepoLabel: string;
  playLicenseLabel: string;
  playBiosLabel: string;
  playBiosValue: string;
  playMissingDepsTitle: string;
  playAbiTableTitle: string;
  abiColAbi: string;
  abiColArch: string;
  abiColStatus: string;
  abiColNotes: string;
  arm64StatusText: string;
  arm64NotesText: string;
  arm32StatusText: string;
  arm32NotesText: string;
  touchControllerTitle: string;
  touchControllerDesc: string;
  settingsTitle: string;
  languageLabel: string;
  appearanceLabel: string;
  themeDark: string;
  themeLight: string;
  themeSystem: string;
  aboutLabel: string;
  systemInfoLabel: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    brandTitle: 'PS2 APK Builder',
    navConfigure: 'Configure',
    navBuild: 'APK Build',
    navFiles: 'Project Files',
    navArchitecture: 'Architecture',
    navSettings: 'Settings',
    exportProject: 'Export Project',
    exporting: 'Exporting...',
    heroTitle: 'PlayStation 2 ISO to Android APK Studio',
    heroSubtitle:
      'Kotlin · Jetpack Compose Material 3 · Play! Emulator JNI/NDK Bridge · Remote GitHub Actions Gradle APK Runner',
    modulesSummary: 'Modules: :app · :emulator-api · :emulator-ndk-bridge · :apk-packager',
    previewHeader: 'Jetpack Compose UI Preview',
    isoSectionTitle: '01. PlayStation 2 ISO Image Source',
    isoSectionDesc:
      'Select a legally owned PlayStation 2 disc image (.iso). Only the first 64 KB header and SYSTEM.CNF are inspected locally without loading the full ISO into RAM.',
    selectIsoBtn: 'Select ISO File',
    changeIsoBtn: 'Change ISO File',
    clearBtn: 'Clear',
    inspectingIsoMsg:
      'Inspecting ISO-9660 Sector 16 (0x8000) & SYSTEM.CNF via byte-range slice...',
    selectedFilename: 'Selected Filename',
    fileSizeLabel: 'File Size',
    pathLabel: 'Path',
    dropIsoTitle: 'Drop a PlayStation 2 .iso file here or click Select ISO File',
    dropIsoDesc:
      'Supports large >1 GB .iso disc images via streaming header slice · Zero RAM load',
    identitySectionTitle: '02. Standalone APK Identity & Launcher Icon',
    identitySectionDesc:
      'Configure the display label, reverse-domain Android applicationId, and adaptive launcher icon written into the generated Android Studio project.',
    customIconLabel: 'Custom App Icon',
    chooseIconBtn: 'Choose Icon',
    replaceIconBtn: 'Replace Icon',
    gameNameLabel: 'Game Name (android:label)',
    gameNameHelp: 'Shown under the icon on the Android home screen and app drawer.',
    packageNameLabel: 'Android Package Name (applicationId)',
    packageNameHelp: 'Valid reverse-domain identifier required by AndroidManifest.xml and Gradle.',
    abiSectionTitle: '03. Android NDK ABI Architecture Targets',
    abiSectionDesc:
      'Select target architectures for Gradle abiFilters and CMake. Both ARM64 and ARM32 compile libPlay.so cleanly on the remote GitHub Actions NDK runner.',
    arm64Title: 'ARM64 (arm64-v8a)',
    arm64Detail: '64-bit AArch64 · Primary Play! CodeGen JIT target',
    arm32Title: 'ARM32 (armeabi-v7a)',
    arm32Detail: '32-bit ARMv7-A NEON · Experimental; constrained by 32-bit address space',
    readyForBuildNote: 'Valid PS2 ISO preserved and configuration ready for APK build & signing.',
    notReadyForBuildNote:
      'Select a valid readable PS2 .iso image, game name, valid package ID, and at least one ABI.',
    openBuildScreenBtn: 'Open APK Build Screen',
    buildTitle: 'APK Build Pipeline',
    buildDesc:
      'Runs genuine ISO + manifest validation, dispatches the GitHub Actions Gradle/SDK/NDK build (.github/workflows/build-android.yml), downloads the signed APK artifact, and verifies DEX/ARSC/ELF/signature.',
    remoteBackendTitle: 'Remote Gradle Build Backend (GitHub Actions)',
    remoteBackendDesc:
      'Dispatches build-android.yml with your game label, applicationId, target ABI, and signing profile, then downloads and verifies the compiled APK.',
    remoteOwnerLabel: 'Repository Owner',
    remoteRepoLabel: 'Repository Name',
    remoteBranchLabel: 'Git Branch',
    signingModeLabel: 'Signing Mode',
    signingModeRelease: 'Release Ephemeral Key (v1/v2/v3)',
    signingModeDebug: 'CI Debug Key',
    githubTokenLabel: 'GitHub PAT (Actions Read/Write · Memory-only)',
    githubTokenMemoryNote: 'Stored strictly in browser memory for this session and cleared on reload.',
    testConnectionBtn: 'Test Connection',
    testingConnectionBtn: 'Testing...',
    clearTokenBtn: 'Clear Token',
    resetBtn: 'Reset',
    runBuildBtn: 'Build & Sign APK',
    verifyingBtn: 'Building...',
    targetAppLabel: 'Target Application',
    sourceIsoLabel: 'Source ISO Image',
    targetAbisLabel: 'Target NDK ABIs',
    progressLabel: 'Progress',
    noneSelected: 'None selected',
    buildStoppedTitle: 'Build Stopped',
    errorCodeLabel: 'Error Code',
    nextStepLabel: 'Next step',
    apkVerifiedTitle: 'Verified Signed APK Built',
    downloadApkBtn: 'Download Signed APK',
    openRunLogsLabel: 'GitHub Actions Run',
    standaloneLimitationLabel: 'Storage Scope Note',
    exportConfiguredZipBtn: 'Export Configured Android Studio Project (.zip)',
    generatedManifestTitle: 'Generated Wrapper AndroidManifest.xml',
    projectFilesTitle: 'Android Studio Project Structure',
    projectFilesDesc:
      'Complete multi-module Gradle, Kotlin, Jetpack Compose, Play! JNI bridge, and CMake NDK workspace synchronized with your active configuration.',
    exportZipLongBtn: 'Export Android Studio Project (.zip)',
    generatingZipBtn: 'Generating ZIP...',
    allModules: 'All Modules',
    filesCountLabel: 'Project Files',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    archTitle: 'Play! Engine Integration & NDK Boundary',
    archDesc:
      'Modular integration architecture connecting :app and :emulator-api to the official open-source Play! emulator (jpd002/Play-) via Android NDK and JNI without mock engines.',
    playInspectionTitle: 'Official Play! Repository Inspection & Build Requirements',
    playLicenseTitle: 'License & Third-Party Compliance',
    playRepoLabel: 'Repository',
    playLicenseLabel: 'License',
    playBiosLabel: 'BIOS Architecture',
    playBiosValue: 'Built-in High-Level Emulation (HLE) BIOS — no external copyrighted Sony BIOS needed',
    playMissingDepsTitle: 'Toolchain Requirements for On-Device vs Remote CI Builds',
    playAbiTableTitle: 'Separate ARM64 & ARM32 Compatibility Verification',
    abiColAbi: 'ABI',
    abiColArch: 'Architecture',
    abiColStatus: 'Verification Status',
    abiColNotes: 'Technical Notes',
    arm64StatusText: 'Compiled via Remote CI / Local NDK',
    arm64NotesText:
      'Primary Play! target (AArch64 CodeGen JIT, OpenGL ES / Vulkan). Built in GitHub Actions build_arm64 with NDK 25.2 & CMake 3.31.1.',
    arm32StatusText: 'Experimental (Verified in ARM32 CI build)',
    arm32NotesText:
      'Listed in upstream build_android/build.gradle with -DANDROID_ARM_NEON=TRUE, limited by 32-bit virtual memory; requires per-game device boot testing.',
    touchControllerTitle: 'Touchscreen Controller & Direct ISO Boot',
    touchControllerDesc:
      'PlayGameActivity boots the selected SAF ISO URI via NativeInterop.bootDiskImage and renders PlayTouchControllerOverlay mapped 1:1 to InputManagerConstants (0..19).',
    settingsTitle: 'Settings',
    languageLabel: 'Language',
    appearanceLabel: 'Appearance',
    themeDark: 'Dark Mode',
    themeLight: 'Light Mode',
    themeSystem: 'System Default',
    aboutLabel: 'About PS2 APK Builder',
    systemInfoLabel: 'System Information',
  },
  ar: {
    brandTitle: 'PS2 APK Builder',
    navConfigure: 'الإعداد',
    navBuild: 'بناء APK',
    navFiles: 'ملفات المشروع',
    navArchitecture: 'البنية والمحرك',
    navSettings: 'الإعدادات',
    exportProject: 'تصدير المشروع',
    exporting: 'جارٍ التصدير...',
    heroTitle: 'أداة تحويل ألعاب PlayStation 2 ISO إلى تطبيقات أندرويد',
    heroSubtitle:
      'Kotlin · Jetpack Compose Material 3 · جسر محاكي Play! عبر JNI/NDK · خادم بناء Gradle عن بُعد عبر GitHub Actions',
    modulesSummary: 'الوحدات: :app · :emulator-api · :emulator-ndk-bridge · :apk-packager',
    previewHeader: 'معاينة واجهة Jetpack Compose',
    isoSectionTitle: '01. مصدر ملف PlayStation 2 ISO',
    isoSectionDesc:
      'اختر ملف ISO قانوني مملوك لك. يتم فحص أول 64 كيلوبايت فقط وملف SYSTEM.CNF محلياً دون تحميل كامل ملف اللعبة في الذاكرة RAM.',
    selectIsoBtn: 'اختيار ملف ISO',
    changeIsoBtn: 'تغيير ملف ISO',
    clearBtn: 'مسح',
    inspectingIsoMsg:
      'جارٍ فحص ترويسة ISO-9660 Sector 16 (0x8000) وملف SYSTEM.CNF عبر قراءة جزئية...',
    selectedFilename: 'اسم الملف المختار',
    fileSizeLabel: 'حجم الملف',
    pathLabel: 'المسار',
    dropIsoTitle: 'اسحب ملف PlayStation 2 .iso هنا أو اضغط على اختيار ملف ISO',
    dropIsoDesc:
      'يدعم الملفات الكبيرة الأكبر من 1 جيجابايت عبر القراءة الجزئية · بدون استهلاك RAM',
    identitySectionTitle: '02. هوية التطبيق والأيقونة المخصصة',
    identitySectionDesc:
      'اضبط اسم اللعبة الظاهر، ومعرّف الحزمة (applicationId)، وأيقونة التشغيل المخصصة التي تُكتب داخل مشروع Android Studio.',
    customIconLabel: 'أيقونة التطبيق المخصصة',
    chooseIconBtn: 'اختيار أيقونة',
    replaceIconBtn: 'تغيير الأيقونة',
    gameNameLabel: 'اسم اللعبة (android:label)',
    gameNameHelp: 'يظهر أسفل الأيقونة على الشاشة الرئيسية وفي درج التطبيقات.',
    packageNameLabel: 'اسم الحزمة (applicationId)',
    packageNameHelp: 'معرّف بصيغة reverse-domain مطلوب لملفي AndroidManifest.xml و Gradle.',
    abiSectionTitle: '03. معماريات Android NDK المستهدفة',
    abiSectionDesc:
      'اختر المعماريات المستهدفة في Gradle و CMake. يتم بناء libPlay.so للمعماريتين ARM64 و ARM32 عبر خادم GitHub Actions NDK.',
    arm64Title: 'ARM64 (arm64-v8a)',
    arm64Detail: 'معمارية 64-bit AArch64 · الهدف الأساسي لمترجم Play! JIT',
    arm32Title: 'ARM32 (armeabi-v7a)',
    arm32Detail: 'معمارية 32-bit ARMv7-A NEON · تجريبية ومحدودة بمساحة عنونة 32-bit',
    readyForBuildNote: 'تم حفظ مرجع ملف PS2 ISO الصالح والإعدادات جاهزة لبناء وتوقيع APK.',
    notReadyForBuildNote:
      'اختر ملف PS2 .iso صالحاً وقابلاً للقراءة، واسم لعبة، واسم حزمة صحيح، ومعمارية ABI واحدة على الأقل.',
    openBuildScreenBtn: 'الانتقال إلى شاشة بناء APK',
    buildTitle: 'مسار بناء ملف APK',
    buildDesc:
      'ينفذ تحققاً فعلياً من ترويسة ISO والمدخلات، ثم يطلق مسار Gradle/SDK/NDK عبر GitHub Actions وينزّل ملف APK الموقّع ويتحقق من صيغته.',
    remoteBackendTitle: 'خادم بناء Gradle البعيد (GitHub Actions)',
    remoteBackendDesc:
      'يشغّل build-android.yml باسم اللعبة و applicationId والمعمارية المختارة ثم ينزّل APK الموقّع ويفحصه.',
    remoteOwnerLabel: 'مالك المستودع',
    remoteRepoLabel: 'اسم المستودع',
    remoteBranchLabel: 'الفرع (Branch)',
    signingModeLabel: 'وضع التوقيع',
    signingModeRelease: 'مفتاح إصدار مؤقت (v1/v2/v3)',
    signingModeDebug: 'مفتاح تجريبي (Debug CI)',
    githubTokenLabel: 'رمز GitHub (صلاحية Actions قراءة وكتابة · في الذاكرة فقط)',
    githubTokenMemoryNote: 'يُحفظ في ذاكرة المتصفح فقط لهذه الجلسة ويُمسح عند إعادة التحميل.',
    testConnectionBtn: 'اختبار الاتصال',
    testingConnectionBtn: 'جارٍ الاختبار...',
    clearTokenBtn: 'مسح الرمز',
    resetBtn: 'إعادة ضبط',
    runBuildBtn: 'بناء وتوقيع APK',
    verifyingBtn: 'جارٍ البناء...',
    targetAppLabel: 'التطبيق المستهدف',
    sourceIsoLabel: 'ملف ISO المصدر',
    targetAbisLabel: 'معماريات NDK المستهدفة',
    progressLabel: 'التقدم',
    noneSelected: 'غير محدد',
    buildStoppedTitle: 'توقف البناء عند مرحلة',
    errorCodeLabel: 'رمز الخطأ',
    nextStepLabel: 'الخطوة التالية',
    apkVerifiedTitle: 'تم بناء وتوقيع APK والتحقق منه',
    downloadApkBtn: 'تنزيل APK الموقّع',
    openRunLogsLabel: 'سجل التشغيل على GitHub Actions',
    standaloneLimitationLabel: 'ملاحظة حول ملف ISO',
    exportConfiguredZipBtn: 'تصدير مشروع Android Studio المجهّز (.zip)',
    generatedManifestTitle: 'ملف AndroidManifest.xml المُولّد',
    projectFilesTitle: 'هيكل مشروع Android Studio',
    projectFilesDesc:
      'مشروع Gradle و Kotlin و Jetpack Compose وجسر Play! JNI و CMake NDK متكامل ومزامن مع إعداداتك الحالية.',
    exportZipLongBtn: 'تصدير مشروع Android Studio (.zip)',
    generatingZipBtn: 'جارٍ إنشاء ملف ZIP...',
    allModules: 'كل الوحدات',
    filesCountLabel: 'ملفات المشروع',
    copyBtn: 'نسخ',
    copiedBtn: 'تم النسخ',
    archTitle: 'تكامل محاكي Play! وبنية NDK المعيارية',
    archDesc:
      'بنية معيارية تفصل الواجهة (:app) وعقود المحاكي (:emulator-api) عن نواة محاكي Play! مفتوح المصدر (jpd002/Play-) عبر Android NDK و JNI بدون أي محاكاة وهمية.',
    playInspectionTitle: 'نتائج فحص مستودع Play! الرسمي ومتطلبات البناء',
    playLicenseTitle: 'الترخيص والامتثال القانوني',
    playRepoLabel: 'المستودع الرسمي',
    playLicenseLabel: 'الترخيص',
    playBiosLabel: 'نظام BIOS',
    playBiosValue: 'يعتمد Play! على محاكاة HLE BIOS مدمجة — لا يحتاج أو يقبل ملفات Sony BIOS محمية بحقوق النشر',
    playMissingDepsTitle: 'متطلبات أدوات البناء بين الجهاز وخادم CI البعيد',
    playAbiTableTitle: 'فحص توافق ARM64 و ARM32 بشكل منفصل',
    abiColAbi: 'المعمارية (ABI)',
    abiColArch: 'البنية',
    abiColStatus: 'حالة التحقق',
    abiColNotes: 'ملاحظات تقنية',
    arm64StatusText: 'مُترجم عبر CI البعيد / NDK المحلي',
    arm64NotesText:
      'الهدف الأساسي لمحاكي Play! (معالج AArch64 JIT ورسوميات OpenGL ES / Vulkan) عبر NDK 25.2 و CMake 3.31.1.',
    arm32StatusText: 'تجريبي (متحقق في بناء ARM32 CI)',
    arm32NotesText:
      'مدرج في build_android/build.gradle مع خيار NEON، لكنه مقيّد بذاكرة 32-bit؛ ويتطلب اختبار التشغيل الفعلي للألعاب على الجهاز.',
    touchControllerTitle: 'وحدة التحكم اللمسية وتشغيل ISO مباشرة',
    touchControllerDesc:
      'يقوم PlayGameActivity بتشغيل رابط SAF ISO عبر NativeInterop.bootDiskImage وعرض PlayTouchControllerOverlay المرتبط مباشرة بـ InputManagerConstants (0..19).',
    settingsTitle: 'الإعدادات',
    languageLabel: 'اللغة',
    appearanceLabel: 'المظهر',
    themeDark: 'الوضع الداكن',
    themeLight: 'الوضع الفاتح',
    themeSystem: 'افتراضي النظام',
    aboutLabel: 'حول التطبيق',
    systemInfoLabel: 'معلومات النظام',
  },
};
