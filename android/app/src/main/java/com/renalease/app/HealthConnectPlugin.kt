package com.renalease.app

import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "HealthConnect")
class HealthConnectPlugin : Plugin() {

    private val pluginScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var permissionLauncher: ActivityResultLauncher<Set<String>>? = null
    private var pendingPermissionCall: PluginCall? = null

    override fun load() {
        super.load()
        val contract = PermissionController.createRequestPermissionResultContract()
        permissionLauncher = activity.activityResultRegistry.register(
            "renalease_health_connect_permissions",
            contract
        ) { granted ->
            val call = pendingPermissionCall
            pendingPermissionCall = null
            if (call != null) {
                val hasAll = granted.containsAll(HealthConnectHelper.REQUIRED_PERMISSIONS)
                val result = JSObject().apply {
                    put("granted", hasAll)
                    put("grantedCount", granted.size)
                    put("requiredCount", HealthConnectHelper.REQUIRED_PERMISSIONS.size)
                }
                call.resolve(result)
            }
        }
    }

    override fun handleOnDestroy() {
        super.handleOnDestroy()
        permissionLauncher?.unregister()
        permissionLauncher = null
        pluginScope.cancel()
    }

    @PluginMethod
    fun checkAvailability(call: PluginCall) {
        val statusCode = HealthConnectHelper.getSdkStatus(context)
        val statusText = HealthConnectHelper.getStatusString(statusCode)
        val available = statusCode == HealthConnectClient.SDK_AVAILABLE

        if (!available) {
            call.resolve(JSObject().apply {
                put("available", false)
                put("status", statusText)
                put("hasPermissions", false)
                put("grantedCount", 0)
                put("requiredCount", HealthConnectHelper.REQUIRED_PERMISSIONS.size)
            })
            return
        }

        pluginScope.launch {
            try {
                val granted = HealthConnectHelper.getGrantedPermissions(context)
                val hasAll = granted.containsAll(HealthConnectHelper.REQUIRED_PERMISSIONS)
                call.resolve(JSObject().apply {
                    put("available", true)
                    put("status", statusText)
                    put("hasPermissions", hasAll)
                    put("grantedCount", granted.size)
                    put("requiredCount", HealthConnectHelper.REQUIRED_PERMISSIONS.size)
                })
            } catch (e: Exception) {
                call.reject("Failed to check Health Connect permissions: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    override fun requestPermissions(call: PluginCall) {
        val statusCode = HealthConnectHelper.getSdkStatus(context)
        if (statusCode != HealthConnectClient.SDK_AVAILABLE) {
            call.resolve(JSObject().apply {
                put("granted", false)
                put("status", HealthConnectHelper.getStatusString(statusCode))
            })
            return
        }

        pluginScope.launch {
            val alreadyGranted = HealthConnectHelper.hasAllPermissions(context)
            if (alreadyGranted) {
                call.resolve(JSObject().apply {
                    put("granted", true)
                    put("grantedCount", HealthConnectHelper.REQUIRED_PERMISSIONS.size)
                    put("requiredCount", HealthConnectHelper.REQUIRED_PERMISSIONS.size)
                })
                return@launch
            }

            activity.runOnUiThread {
                val launcher = permissionLauncher
                if (launcher == null) {
                    call.reject("Health Connect permission launcher is not ready.")
                    return@runOnUiThread
                }
                pendingPermissionCall = call
                try {
                    launcher.launch(HealthConnectHelper.REQUIRED_PERMISSIONS)
                } catch (e: Exception) {
                    pendingPermissionCall = null
                    call.reject("Could not open Health Connect permissions: ${e.message}", e)
                }
            }
        }
    }

    @PluginMethod
    fun syncFromHealthConnect(call: PluginCall) {
        val statusCode = HealthConnectHelper.getSdkStatus(context)
        if (statusCode != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available (${HealthConnectHelper.getStatusString(statusCode)}).")
            return
        }

        pluginScope.launch {
            try {
                val data = HealthConnectHelper.syncLast7Days(context)
                call.resolve(JSObject.fromJSONObject(data))
            } catch (e: Exception) {
                call.reject("Health Connect sync failed: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    fun writeHydration(call: PluginCall) {
        val volumeMl = call.getDouble("volumeMl") ?: 0.0
        val timestamp = call.getLong("timestamp") ?: System.currentTimeMillis()
        if (volumeMl <= 0.0) {
            call.reject("volumeMl must be greater than 0")
            return
        }

        pluginScope.launch {
            try {
                val written = HealthConnectHelper.writeHydrationIfPermitted(
                    context = context,
                    volumeMl = volumeMl,
                    timestampMillis = timestamp
                )
                call.resolve(JSObject().apply {
                    put("written", written)
                })
            } catch (e: Exception) {
                call.reject("Failed to write hydration to Health Connect: ${e.message}", e)
            }
        }
    }
}
