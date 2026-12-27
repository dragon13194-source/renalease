package com.renalease.app

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import java.time.LocalTime

class QuickLogReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        // Gentle daytime window only (8:00 AM - 8:59 PM local time)
        val hour = LocalTime.now().hour
        if (hour in 8..20) {
            val snapshot = FluidStorage.getSnapshot(applicationContext)
            if (snapshot.reminderIntervalHours > 0) {
                FluidNotificationManager.showOrUpdateNotification(
                    context = applicationContext,
                    snapshot = snapshot,
                    isTest = false
                )
            }
        }
        return Result.success()
    }
}
