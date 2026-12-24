import java.util.Properties

plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

val url = (findProperty("wifqUrl") as String).trimEnd('/')
val sign = Properties().apply { rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use(::load) }

android {
    namespace = "com.delogen.wifq"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.delogen.wifq" // can never change after the first store upload
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }
    buildFeatures { buildConfig = true }
    signingConfigs {
        if (sign.isNotEmpty()) create("store") {
            storeFile = rootProject.file(sign.getProperty("file")); storePassword = sign.getProperty("password")
            keyAlias = sign.getProperty("alias"); keyPassword = sign.getProperty("password")
        }
    }
    buildTypes {
        debug { buildConfigField("String", "URL", "\"${url.ifEmpty { "http://localhost:4600" }}\"") }
        release {
            buildConfigField("String", "URL", "\"$url\"")
            isMinifyEnabled = true; isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "keep.pro")
            signingConfig = signingConfigs.findByName("store")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}

// A store build that points nowhere, or at an address without encryption, must not exist.
tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    val address = url
    doFirst { require(Regex("https://[a-z0-9.-]+").matches(address)) { "Set wifqUrl to the https:// address of the website in gradle.properties first." } }
}
