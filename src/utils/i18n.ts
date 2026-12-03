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
  resetBtn: string;
  runBuildBtn: string;
  verifyingBtn: string;
  targetAppLabel: string;
  sourceIsoLabel: string;
  targetAbisLabel: string;
  progressLabel: string;
  noneSelected: string;
  buildStoppedTitle: string;
  nextStepLabel: string;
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
      'Kotlin · Jetpack Compose Material 3 · Play! Emulator JNI/NDK Bridge · ARM64 and ARM32 ABI Targets',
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
      'Select target architectures for Gradle abiFilters and CMake. Both ARM64 and ARM32 require independent local NDK verification.',
    arm64Title: 'ARM64 (arm64-v8a)',
    arm64Detail: '64-bit AArch64 · Primary Play! CodeGen JIT target (requires local NDK build)',
    arm32Title: 'ARM32 (armeabi-v7a)',
    arm32Detail: '32-bit ARMv7-A NEON · Experimental; constrained by 32-bit address space',
    readyForBuildNote: 'Valid PS2 ISO preserved and configuration ready for APK build verification.',
    notReadyForBuildNote:
      'Select a valid readable PS2 .iso image, game name, valid package ID, and at least one ABI.',
    openBuildScreenBtn: 'Open APK Build Screen',
    buildTitle: 'APK Build Pipeline',
    buildDesc:
      'Executes genuine pre-flight validation on your selected ISO header, package configuration, manifest template, and Play! native library (libPlay.so) availability.',
    resetBtn: 'Reset',
    runBuildBtn: 'Run Verification & Build',
    verifyingBtn: 'Verifying...',
    targetAppLabel: 'Target Application',
    sourceIsoLabel: 'Source ISO Image',
    targetAbisLabel: 'Target NDK ABIs',
    progressLabel: 'Progress',
    noneSelected: 'None selected',
    buildStoppedTitle: 'Build Stopped',
    nextStepLabel: 'Next step',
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
    playMissingDepsTitle: 'Missing Dependencies Preventing Compilation in This Environment',
    playAbiTableTitle: 'Separate ARM64 & ARM32 Compatibility Verification',
    abiColAbi: 'ABI',
    abiColArch: 'Architecture',
    abiColStatus: 'Verification Status',
    abiColNotes: 'Technical Notes',
    arm64StatusText: 'Unverified (Requires local NDK build)',
    arm64NotesText:
      'Primary Play! target (AArch64 CodeGen JIT, OpenGL ES / Vulkan). Requires cloning third_party/Play- submodules + Android NDK + CMake 3.31.1.',
    arm32StatusText: 'Unverified (Experimental / Must verify separately)',
    arm32NotesText:
      'Listed in upstream build_android/build.gradle with -DANDROID_ARM_NEON=TRUE, but limited by 32-bit virtual memory; cannot be claimed supported until compiled and booted.',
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
      'Kotlin · Jetpack Compose Material 3 · جسر محاكي Play! عبر JNI/NDK · معماريات ARM64 و ARM32',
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
      'اختر المعماريات المستهدفة في Gradle و CMake. تتطلب كل من ARM64 و ARM32 بناءً واختباراً محلياً منفصلاً عبر NDK.',
    arm64Title: 'ARM64 (arm64-v8a)',
    arm64Detail: 'معمارية 64-bit AArch64 · الهدف الأساسي لمترجم Play! JIT (يتطلب بناء NDK محلي)',
    arm32Title: 'ARM32 (armeabi-v7a)',
    arm32Detail: 'معمارية 32-bit ARMv7-A NEON · تجريبية ومحدودة بمساحة عنونة 32-bit',
    readyForBuildNote: 'تم حفظ مرجع ملف PS2 ISO الصالح والإعدادات جاهزة للتحقق والبناء.',
    notReadyForBuildNote:
      'اختر ملف PS2 .iso صالحاً وقابلاً للقراءة، واسم لعبة، واسم حزمة صحيح، ومعمارية ABI واحدة على الأقل.',
    openBuildScreenBtn: 'الانتقال إلى شاشة بناء APK',
    buildTitle: 'مسار بناء ملف APK',
    buildDesc:
      'ينفذ تحققاً فعلياً من ترويسة ملف ISO، وإعدادات الحزمة، وملف AndroidManifest.xml، وتوفر مكتبة محاكي Play! الأصلية (libPlay.so).',
    resetBtn: 'إعادة ضبط',
    runBuildBtn: 'بدء التحقق والبناء',
    verifyingBtn: 'جارٍ التحقق...',
    targetAppLabel: 'التطبيق المستهدف',
    sourceIsoLabel: 'ملف ISO المصدر',
    targetAbisLabel: 'معماريات NDK المستهدفة',
    progressLabel: 'التقدم',
    noneSelected: 'غير محدد',
    buildStoppedTitle: 'توقف البناء عند مرحلة',
    nextStepLabel: 'الخطوة التالية',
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
    playMissingDepsTitle: 'التبعيات الناقصة التي تمنع البناء الكامل داخل هذه البيئة',
    playAbiTableTitle: 'فحص توافق ARM64 و ARM32 بشكل منفصل',
    abiColAbi: 'المعمارية (ABI)',
    abiColArch: 'البنية',
    abiColStatus: 'حالة التحقق',
    abiColNotes: 'ملاحظات تقنية',
    arm64StatusText: 'غير متحقق منه بعد (يتطلب بناء NDK محلي)',
    arm64NotesText:
      'الهدف الأساسي لمحاكي Play! (معالج AArch64 JIT ورسوميات OpenGL ES / Vulkan). يتطلب استنساخ submodules في third_party/Play- و Android NDK و CMake 3.31.1.',
    arm32StatusText: 'غير متحقق منه بعد (تجريبي / يجب اختباره منفصلاً)',
    arm32NotesText:
      'مدرج في build_android/build.gradle مع خيار NEON، لكنه مقيّد بذاكرة 32-bit؛ ولا يمكن ادّعاء دعمه قبل نجاح الترجمة والإقلاع الفعلي.',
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
