package com.renalease.app

import android.Manifest
import android.os.Build
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONObject

@CapacitorPlugin(
    name = "QuickLogNotification",
    permissions = [
        Permission(
            alias = "notifications",
            strings = [Manifest.permission.POST_NOTIFICATIONS]
        )
    ]
)
class QuickLogNotificationPlugin : Plugin() {

    companion object {
        @Volatile
        private var activeInstance: QuickLogNotificationPlugin? = null

        fun emitFluidQuickLogged(entry: JSONObject) {
            val instance = activeInstance ?: return
            try {
                instance.notifyListeners("fluidQuickLogged", JSObject.fromJSONObject(entry))
            } catch (_: Exception) {
                // App may be backgrounded; entry remains safely in SharedPreferences queue
            }
        }
    }

    override fun load() {
        super.load()
        activeInstance = this
        FluidNotificationManager.ensureChannel(context)
    }

    override fun handleOnDestroy() {
        if (activeInstance === this) {
            activeInstance = null
        }
        super.handleOnDestroy()
    }

    @PluginMethod
    fun checkPermission(call: PluginCall) {
        val granted = FluidNotificationManager.hasNotificationPermission(context)
        call.resolve(JSObject().apply {
            put("granted", granted)
        })
    }

    @PluginMethod
    fun requestPermission(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            call.resolve(JSObject().apply { put("granted", true) })
            return
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve(JSObject().apply { put("granted", true) })
            return
        }
        requestPermissionForAlias("notifications", call, "notificationPermsCallback")
    }

    @PermissionCallback
    private fun notificationPermsCallback(call: PluginCall) {
        val granted = FluidNotificationManager.hasNotificationPermission(context)
        call.resolve(JSObject().apply {
            put("granted", granted)
        })
    }

    @PluginMethod
    fun updateState(call: PluginCall) {
        val totalMl = call.getDouble("totalMl") ?: 0.0
        val targetMl = if (call.hasOption("targetMl") && !call.data.isNull("targetMl")) {
            call.getDouble("targetMl")
        } else {
            null
        }
        val unitSystem = call.getString("unitSystem") ?: "imperial"
        val pinned = call.getBoolean("pinned") ?: false
        val reminderIntervalHours = call.getInt("reminderIntervalHours") ?: 0

        val presetsArray = call.getArray("presetsMl")
        val presetsList = mutableListOf<Double>()
        if (presetsArray != null) {
            for (i in 0 until presetsArray.length()) {
                val v = presetsArray.optDouble(i, -1.0)
                if (v > 0.0) presetsList.add(v)
            }
        }

        val snapshot = FluidStorage.updateFromWeb(
            context = context,
            totalMl = totalMl,
            targetMl = targetMl,
            unitSystem = unitSystem,
            pinned = pinned,
            reminderIntervalHours = reminderIntervalHours,
            presetsMl = presetsList
        )

        FluidNotificationManager.updateReminderSchedule(context, snapshot.reminderIntervalHours)

        val shown = if (snapshot.pinned) {
            FluidNotificationManager.showOrUpdateNotification(context, snapshot, isTest = false)
        } else {
            FluidNotificationManager.dismissNotification(context)
            false
        }

        call.resolve(JSObject().apply {
            put("updated", true)
            put("notificationActive", shown)
            put("permissionGranted", FluidNotificationManager.hasNotificationPermission(context))
        })
    }

    @PluginMethod
    fun sendTestNotification(call: PluginCall) {
        if (!FluidNotificationManager.hasNotificationPermission(context)) {
            call.resolve(JSObject().apply {
                put("sent", false)
                put("reason", "permission_denied")
            })
            return
        }

        val snapshot = FluidStorage.getSnapshot(context)
        val sent = FluidNotificationManager.showOrUpdateNotification(
            context = context,
            snapshot = snapshot,
            isTest = true
        )
        call.resolve(JSObject().apply {
            put("sent", sent)
        })
    }

    @PluginMethod
    fun drainPendingFluidLogs(call: PluginCall) {
        val drained = FluidStorage.drainPendingLogs(context)
        val jsArray = JSArray()
        for (i in 0 until drained.length()) {
            val item = drained.optJSONObject(i)
            if (item != null) {
                jsArray.put(JSObject.fromJSONObject(item))
            }
        }
        call.resolve(JSObject().apply {
            put("entries", jsArray)
        })
    }
}
