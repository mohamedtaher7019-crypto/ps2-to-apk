plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

val releaseStoreFileProp = (project.findProperty("PS2_RELEASE_STORE_FILE") as? String)?.takeIf { it.isNotBlank() }
    ?: System.getenv("PS2_RELEASE_STORE_FILE")?.takeIf { it.isNotBlank() }
val releaseStorePasswordProp = (project.findProperty("PS2_RELEASE_STORE_PASSWORD") as? String)
    ?: System.getenv("PS2_RELEASE_STORE_PASSWORD")
val releaseKeyAliasProp = (project.findProperty("PS2_RELEASE_KEY_ALIAS") as? String)
    ?: System.getenv("PS2_RELEASE_KEY_ALIAS")
val releaseKeyPasswordProp = (project.findProperty("PS2_RELEASE_KEY_PASSWORD") as? String)
    ?: System.getenv("PS2_RELEASE_KEY_PASSWORD")

val hasReleaseSigning = releaseStoreFileProp != null &&
    file(releaseStoreFileProp).isFile &&
    !releaseStorePasswordProp.isNullOrEmpty() &&
    !releaseKeyAliasProp.isNullOrEmpty() &&
    !releaseKeyPasswordProp.isNullOrEmpty()

val ps2PackageRegex = Regex("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$")
val ps2AppIdProp = (project.findProperty("ps2AppId") as? String)
    ?.trim()
    ?.takeIf { ps2PackageRegex.matches(it) }
    ?: "com.ps2apkbuilder.app"
val ps2ExactAppId = ((project.findProperty("ps2ExactAppId") as? String)?.trim()?.equals("true", ignoreCase = true)) == true
val ps2GameNameProp = (project.findProperty("ps2GameName") as? String)
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
val ps2IsoBootTargetProp = (project.findProperty("ps2IsoBootTarget") as? String)
    ?.trim()
    .orEmpty()

android {
    namespace = "com.ps2apkbuilder.app"
    compileSdk = 35
    buildToolsVersion = "34.0.0"

    defaultConfig {
        applicationId = ps2AppIdProp
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        manifestPlaceholders["appLabel"] = ps2GameNameProp ?: "@string/app_name"
        manifestPlaceholders["isoBootTarget"] = ps2IsoBootTargetProp
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(releaseStoreFileProp!!)
                storePassword = releaseStorePasswordProp
                keyAlias = releaseKeyAliasProp
                keyPassword = releaseKeyPasswordProp
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    flavorDimensions += "abi"
    productFlavors {
        create("arm64") {
            dimension = "abi"
            if (!ps2ExactAppId) {
                applicationIdSuffix = ".arm64"
            }
            versionNameSuffix = "-arm64-v8a"
            ndk {
                abiFilters += "arm64-v8a"
            }
        }
        create("arm32") {
            dimension = "abi"
            if (!ps2ExactAppId) {
                applicationIdSuffix = ".arm32"
            }
            versionNameSuffix = "-armeabi-v7a"
            ndk {
                abiFilters += "armeabi-v7a"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        jniLibs {
            useLegacyPackaging = true
        }
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(project(":emulator-api"))
    implementation(project(":emulator-ndk-bridge"))
    implementation(project(":apk-packager"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.documentfile)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.coil.compose)

    debugImplementation(libs.androidx.ui.tooling)
}
