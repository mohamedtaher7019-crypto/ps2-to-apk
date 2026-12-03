import java.io.File

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

val playRootDir = file("../third_party/Play-")
val generatedPlayAssetsDir = layout.buildDirectory.dir("generated/playAssets")
val generatedPlayJavaDir = layout.buildDirectory.dir("generated/playJava")
val playNdkVersion = (project.findProperty("playNdkVersion") as? String) ?: "25.2.9519653"

val copyPlayGameConfig by tasks.registering(Copy::class) {
    from(File(playRootDir, "GameConfig.xml"))
    into(generatedPlayAssetsDir)
}

val syncPlayJavaSources by tasks.registering(Sync::class) {
    includeEmptyDirs = false
    from(File(playRootDir, "Source/ui_android/java")) {
        include(
            "com/virtualapplications/play/Bootable.java",
            "com/virtualapplications/play/BootablesInterop.java",
            "com/virtualapplications/play/Constants.java",
            "com/virtualapplications/play/InputManager.java",
            "com/virtualapplications/play/InputManagerConstants.java",
            "com/virtualapplications/play/NativeInterop.java",
            "com/virtualapplications/play/SettingsManager.java",
            "com/virtualapplications/play/StatsManager.java"
        )
    }
    into(generatedPlayJavaDir)
}

android {
    namespace = "com.ps2apkbuilder.emulator.ndk"
    compileSdk = 35
    buildToolsVersion = "34.0.0"
    ndkVersion = playNdkVersion

    buildFeatures {
        buildConfig = true
    }

    defaultConfig {
        minSdk = 26
        consumerProguardFiles("consumer-rules.pro")

        externalNativeBuild {
            cmake {
                // Preserves upstream jpd002/Play- build_android/build.gradle and root CMakeLists.txt flags
                arguments += listOf(
                    "-DANDROID_ARM_NEON=TRUE",
                    "-DANDROID_TOOLCHAIN=clang",
                    "-DANDROID_CPP_FEATURES=exceptions rtti",
                    "-DANDROID_STL=c++_static",
                    "-DBUILD_PLAY=ON",
                    "-DBUILD_TESTS=OFF",
                    "-DBUILD_PSFPLAYER=OFF"
                )
                cppFlags += listOf("-frtti")
                targets += listOf("Play")
            }
        }
    }

    flavorDimensions += "abi"
    productFlavors {
        create("arm64") {
            dimension = "abi"
            buildConfigField("String", "TARGET_ABI", "\"arm64-v8a\"")
            ndk {
                abiFilters += "arm64-v8a"
            }
        }
        create("arm32") {
            dimension = "abi"
            buildConfigField("String", "TARGET_ABI", "\"armeabi-v7a\"")
            ndk {
                abiFilters += "armeabi-v7a"
            }
        }
    }

    sourceSets {
        named("main") {
            java.srcDir(generatedPlayJavaDir)
            assets.srcDir(generatedPlayAssetsDir)
        }
    }

    externalNativeBuild {
        cmake {
            path("../third_party/Play-/CMakeLists.txt")
            version = "3.31.1"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

afterEvaluate {
    tasks.named("preBuild") {
        dependsOn(copyPlayGameConfig, syncPlayJavaSources)
    }
    tasks.matching {
        it.name.startsWith("compile") &&
            (it.name.endsWith("JavaWithJavac") || it.name.endsWith("Kotlin"))
    }.configureEach {
        dependsOn(syncPlayJavaSources)
    }
}

dependencies {
    api(project(":emulator-api"))
    implementation(libs.kotlinx.coroutines.android)
}
