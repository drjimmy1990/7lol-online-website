import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.kotlin.compose)
}

// Firebase's config is made by Mohamed in his own Firebase project and is gitignored. Without it the
// app still builds, but FirebaseApp doesn't start, so there's no FCM token and «Ready to ring» says so.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}

// the release key lives outside the repo; keystore.properties (gitignored) says where
val keystore = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "online.hlol.calls"
    compileSdk = 35

    defaultConfig {
        applicationId = "online.hlol.calls"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        if (!keystore.isEmpty) {
            create("release") {
                storeFile = file(keystore.getProperty("storeFile"))
                storePassword = keystore.getProperty("storePassword")
                keyAlias = keystore.getProperty("keyAlias")
                keyPassword = keystore.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            // the dev server on the PC: localhost through `adb reverse tcp:3000 tcp:3000`, or the PC's
            // address on the home Wi-Fi with `-PdevBaseUrl=http://<pc-ip>:3000` (kept out of the repo)
            val devBaseUrl = providers.gradleProperty("devBaseUrl").getOrElse("http://localhost:3000")
            require(Regex("^https?://[^/\\s\"]+$").matches(devBaseUrl)) { "devBaseUrl must be http(s)://host[:port], got $devBaseUrl" }
            buildConfigField("String", "BASE_URL", "\"$devBaseUrl\"")
        }
        release {
            isMinifyEnabled = false
            buildConfigField("String", "BASE_URL", "\"https://7lol.online\"")
            signingConfigs.findByName("release")?.let { signingConfig = it }
        }
    }

    buildFeatures {
        buildConfig = true
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.okhttp)
    implementation(libs.okhttp.sse)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.messaging)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.core.telecom)
    implementation(libs.stream.webrtc)
    testImplementation(libs.junit)
    testImplementation(libs.okhttp.mockwebserver)
}
