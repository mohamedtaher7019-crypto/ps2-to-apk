package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ManifestTemplateGeneratorTest {

    @Test
    fun isValidPackageName_checksReverseDomainRules() {
        assertTrue(ManifestTemplateGenerator.isValidPackageName("com.ps2game.armymenrts"))
        assertTrue(ManifestTemplateGenerator.isValidPackageName("org.example.game_2"))
        assertFalse(ManifestTemplateGenerator.isValidPackageName("com.ps2game."))
        assertFalse(ManifestTemplateGenerator.isValidPackageName("SingleSegment"))
        assertFalse(ManifestTemplateGenerator.isValidPackageName("123.invalid.pkg"))
    }

    @Test
    fun generateAndroidManifestXml_escapesSpecialCharsAndIncludesAbisAndIcons() {
        val xml = ManifestTemplateGenerator.generateAndroidManifestXml(
            gameName = "Army & Navy <PS2>",
            packageName = "com.ps2game.armynavy",
            targetAbis = setOf(EmulatorAbi.ARM64_V8A)
        )

        assertTrue(xml.contains("""package="com.ps2game.armynavy""""))
        assertTrue(xml.contains("""android:label="Army &amp; Navy &lt;PS2&gt;""""))
        assertTrue(xml.contains("""android:icon="@mipmap/ic_launcher""""))
        assertTrue(xml.contains("""android:roundIcon="@mipmap/ic_launcher_round""""))
        assertTrue(xml.contains("""android:allowNativeHeapPointerTagging="false""""))
        assertTrue(xml.contains("""android:value="arm64-v8a""""))
    }
}
