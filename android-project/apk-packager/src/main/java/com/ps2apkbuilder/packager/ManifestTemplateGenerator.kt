package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi

object ManifestTemplateGenerator {
    private val PACKAGE_REGEX = Regex("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$")

    fun isValidPackageName(packageName: String): Boolean =
        PACKAGE_REGEX.matches(packageName.trim())

    fun generateAndroidManifestXml(
        gameName: String,
        packageName: String,
        targetAbis: Set<EmulatorAbi>
    ): String {
        val escapedName = gameName
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
        val abiMetadata = targetAbis.joinToString(",") { it.abiName }

        return """
            <?xml version="1.0" encoding="utf-8"?>
            <manifest xmlns:android="http://schemas.android.com/apk/res/android"
                package="$packageName"
                android:versionCode="1"
                android:versionName="1.0.0">

                <uses-feature android:glEsVersion="0x00030002" android:required="true" />
                <uses-feature android:name="android.hardware.gamepad" android:required="false" />

                <application
                    android:label="$escapedName"
                    android:icon="@mipmap/ic_launcher"
                    android:roundIcon="@mipmap/ic_launcher_round"
                    android:allowBackup="false"
                    android:allowNativeHeapPointerTagging="false"
                    android:hasFragileUserData="true"
                    android:extractNativeLibs="true"
                    android:largeHeap="true"
                    android:theme="@android:style/Theme.NoTitleBar.Fullscreen">
                    <meta-data
                        android:name="com.ps2apkbuilder.target_abis"
                        android:value="$abiMetadata" />
                    <activity
                        android:name=".Ps2WrapperActivity"
                        android:exported="true"
                        android:screenOrientation="sensorLandscape"
                        android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize">
                        <intent-filter>
                            <action android:name="android.intent.action.MAIN" />
                            <category android:name="android.intent.category.LAUNCHER" />
                        </intent-filter>
                    </activity>
                </application>
            </manifest>
        """.trimIndent()
    }
}
