# Preserve official Play! JNI classes and fields accessed from libPlay.so
-keep class com.virtualapplications.play.Bootable { *; }
-keep class com.virtualapplications.play.BootablesInterop { *; }
-keep class com.virtualapplications.play.Constants { *; }
-keep class com.virtualapplications.play.InputManager { *; }
-keep class com.virtualapplications.play.InputManagerConstants { *; }
-keep class com.virtualapplications.play.NativeInterop { *; }
-keep class com.virtualapplications.play.SettingsManager { *; }
-keep class com.virtualapplications.play.StatsManager { *; }
