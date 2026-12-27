package com.renalease.app

import android.content.ContentValues
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.widget.Toast
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity
import java.io.File
import java.io.FileOutputStream

class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(HealthConnectPlugin::class.java)
        registerPlugin(QuickLogNotificationPlugin::class.java)
        super.onCreate(savedInstanceState)

        // Apply clean system-bar insets so Android 15+ enforced edge-to-edge never overlaps
        // the sticky app header behind the status bar or the bottom nav behind the gesture bar.
        val rootView = findViewById<ViewGroup>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(rootView) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        applySystemBarColors("standard")

        // Preserve native Downloads bridge + add system bar theme sync for Standard / Big Dark / Big Light
        bridge?.webView?.addJavascriptInterface(AndroidBridge(), "RenalEaseAndroid")
    }

    @Suppress("DEPRECATION")
    private fun applySystemBarColors(mode: String) {
        val (bgColor, darkIcons) = when (mode) {
            "hc-dark" -> Pair(Color.parseColor("#000000"), false)
            "hc-light" -> Pair(Color.parseColor("#FFFFFF"), true)
            else -> Pair(Color.parseColor("#EFF4F7"), true)
        }
        window.statusBarColor = bgColor
        window.navigationBarColor = bgColor
        window.decorView.setBackgroundColor(bgColor)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = darkIcons
        controller.isAppearanceLightNavigationBars = darkIcons
    }

    private inner class AndroidBridge {
        @JavascriptInterface
        fun setSystemBarTheme(mode: String?) {
            val safeMode = when (mode) {
                "hc-dark", "hc-light", "standard" -> mode
                else -> "standard"
            }
            runOnUiThread {
                applySystemBarColors(safeMode)
            }
        }

        @JavascriptInterface
        fun saveBase64File(filename: String?, mimeType: String?, base64Data: String) {
            try {
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                val safeName = if (filename.isNullOrBlank()) {
                    "renalease-export.dat"
                } else {
                    filename.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(
                            MediaStore.Downloads.MIME_TYPE,
                            if (!mimeType.isNullOrBlank()) mimeType else "application/octet-stream"
                        )
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val resolver = contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        resolver.openOutputStream(uri)?.use { out ->
                            out.write(bytes)
                        }
                    }
                } else {
                    val downloads =
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    if (!downloads.exists()) {
                        downloads.mkdirs()
                    }
                    val outFile = File(downloads, safeName)
                    FileOutputStream(outFile).use { fos ->
                        fos.write(bytes)
                    }
                }

                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Saved $safeName to Downloads",
                        Toast.LENGTH_LONG
                    ).show()
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Could not save file: ${e.message}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }
}
