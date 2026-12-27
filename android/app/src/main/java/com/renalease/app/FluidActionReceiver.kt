package com.renalease.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class FluidActionReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != FluidNotificationManager.ACTION_QUICK_LOG) return

        val amountMl = intent.getDoubleExtra(FluidNotificationManager.EXTRA_AMOUNT_ML, 0.0)
        if (amountMl <= 0.0) return

        val label = intent.getStringExtra(FluidNotificationManager.EXTRA_LABEL) ?: "Water"
        val pendingResult = goAsync()

        CoroutineScope(Dispatchers.IO).launch {
            try {
                // Attempt to write back to Health Connect immediately if permissions are already granted
                val syncedToHc = try {
                    HealthConnectHelper.writeHydrationIfPermitted(
                        context = context,
                        volumeMl = amountMl,
                        timestampMillis = System.currentTimeMillis()
                    )
                } catch (_: Exception) {
                    false
                }

                // Store in SharedPreferences queue and update running daily total
                val (entryJson, updatedSnapshot) = FluidStorage.enqueueQuickLog(
                    context = context,
                    amountMl = amountMl,
                    label = label,
                    syncedToHealthConnect = syncedToHc
                )

                // Immediately refresh notification on phone shade and paired Galaxy Watch
                val amountLabel = FluidStorage.formatActionButton(amountMl, updatedSnapshot.unitSystem)
                FluidNotificationManager.showOrUpdateNotification(
                    context = context,
                    snapshot = updatedSnapshot,
                    isTest = false,
                    lastAddedText = amountLabel
                )

                // Emit live Capacitor event if app is open in memory
                QuickLogNotificationPlugin.emitFluidQuickLogged(entryJson)
            } finally {
                pendingResult.finish()
            }
        }
    }
}
