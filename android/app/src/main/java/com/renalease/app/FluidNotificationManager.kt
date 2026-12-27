package com.renalease.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

object FluidNotificationManager {
    const val CHANNEL_ID = "renalease_fluid_quicklog"
    const val NOTIFICATION_ID = 4102
    const val REMINDER_WORK_NAME = "renalease_fluid_reminder_work"

    const val ACTION_QUICK_LOG = "com.renalease.app.ACTION_QUICK_LOG_FLUID"
    const val EXTRA_AMOUNT_ML = "extra_amount_ml"
    const val EXTRA_LABEL = "extra_label"

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun ensureChannel(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val existing = manager.getNotificationChannel(CHANNEL_ID)
        if (existing == null) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Fluid Quick-Log (Phone & Watch)",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Quick-add fluid buttons for your phone notification shade and paired Galaxy Watch."
                enableVibration(true)
                setShowBadge(false)
            }
            manager.createNotificationChannel(channel)
        }
    }

    fun showOrUpdateNotification(
        context: Context,
        snapshot: QuickLogSnapshot = FluidStorage.getSnapshot(context),
        isTest: Boolean = false,
        lastAddedText: String? = null
    ): Boolean {
        if (!hasNotificationPermission(context)) return false
        ensureChannel(context)

        val totalDisplay = FluidStorage.formatAmountShort(snapshot.totalMl, snapshot.unitSystem)
        val title = if (snapshot.targetMl != null && snapshot.targetMl > 0) {
            val targetDisplay = FluidStorage.formatAmountShort(snapshot.targetMl, snapshot.unitSystem)
            val totalNumOnly = totalDisplay.replace(" oz", "").replace(" mL", "")
            "Fluid Today: $totalNumOnly / $targetDisplay"
        } else {
            "Fluid Today: $totalDisplay"
        }

        val body = when {
            isTest -> "Test alert sent — tap a button below on your phone or Galaxy Watch to log fluid."
            lastAddedText != null -> "Logged $lastAddedText • Tap again anytime to add more."
            else -> "Tap a quick-add button to log a drink from your phone or watch."
        }

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPendingIntent = PendingIntent.getActivity(
            context,
            100,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_water)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(contentPendingIntent)
            .setWhen(System.currentTimeMillis())
            .setShowWhen(true)
            .setPriority(
                if (isTest) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT
            )
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(snapshot.pinned && !isTest)
            .setOnlyAlertOnce(!isTest)
            .setAutoCancel(false)

        val wearableExtender = NotificationCompat.WearableExtender()

        snapshot.presetsMl.take(3).forEachIndexed { index, amountMl ->
            val buttonLabel = FluidStorage.formatActionButton(amountMl, snapshot.unitSystem)
            val actionIntent = Intent(context, FluidActionReceiver::class.java).apply {
                action = ACTION_QUICK_LOG
                putExtra(EXTRA_AMOUNT_ML, amountMl)
                putExtra(EXTRA_LABEL, "Water ($buttonLabel)")
            }
            val pendingAction = PendingIntent.getBroadcast(
                context,
                101 + index,
                actionIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val action = NotificationCompat.Action.Builder(
                R.drawable.ic_stat_water,
                buttonLabel,
                pendingAction
            ).build()

            builder.addAction(action)
            wearableExtender.addAction(action)
        }

        builder.extend(wearableExtender)

        return try {
            val nm = NotificationManagerCompat.from(context)
            if (isTest) {
                // Cancel existing pinned card first so Wear OS / Galaxy Watch reliably alerts
                nm.cancel(NOTIFICATION_ID)
            }
            nm.notify(NOTIFICATION_ID, builder.build())
            true
        } catch (_: SecurityException) {
            false
        }
    }

    fun dismissNotification(context: Context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }

    fun updateReminderSchedule(context: Context, intervalHours: Int) {
        val workManager = WorkManager.getInstance(context.applicationContext)
        if (intervalHours <= 0) {
            workManager.cancelUniqueWork(REMINDER_WORK_NAME)
            return
        }

        val safeHours = intervalHours.coerceIn(1, 12).toLong()
        val request = PeriodicWorkRequestBuilder<QuickLogReminderWorker>(safeHours, TimeUnit.HOURS)
            .build()

        workManager.enqueueUniquePeriodicWork(
            REMINDER_WORK_NAME,
            ExistingPeriodicWorkPolicy.UPDATE,
            request
        )
    }
}
