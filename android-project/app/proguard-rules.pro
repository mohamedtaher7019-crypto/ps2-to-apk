# ProGuard / R8 rules for :app
-keep class com.ps2apkbuilder.app.runtime.** { *; }
-keep class com.virtualapplications.play.** { *; }
-keepclassmembers class com.virtualapplications.play.Bootable {
    *;
}
