package com.renalease.app

import android.content.ContentValues
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.widget.Toast
import com.getcapacitor.BridgeActivity
import java.io.File
import java.io.FileOutputStream

class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(HealthConnectPlugin::class.java)
        registerPlugin(QuickLogNotificationPlugin::class.java)
        super.onCreate(savedInstanceState)

        // Preserve native Downloads saving bridge for Doctor Visit PDF, CSV, and JSON Backup exports
        bridge?.webView?.addJavascriptInterface(DownloadBridge(), "RenalEaseAndroid")
    }

    private inner class DownloadBridge {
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
