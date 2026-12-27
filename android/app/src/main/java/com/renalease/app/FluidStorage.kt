package com.renalease.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.Instant
import java.util.UUID
import kotlin.math.roundToInt

data class QuickLogSnapshot(
    val dateKey: String,
    val totalMl: Double,
    val targetMl: Double?,
    val unitSystem: String,
    val pinned: Boolean,
    val reminderIntervalHours: Int,
    val presetsMl: List<Double>
)

object FluidStorage {
    private const val PREFS_NAME = "renalease_quicklog_prefs"
    private const val KEY_DATE = "today_date_key"
    private const val KEY_TOTAL_ML = "today_total_ml"
    private const val KEY_TARGET_ML = "daily_target_ml"
    private const val KEY_UNIT_SYSTEM = "unit_system"
    private const val KEY_PINNED = "pinned_enabled"
    private const val KEY_REMINDER_HOURS = "reminder_interval_hours"
    private const val KEY_PRESET_1 = "preset_1_ml"
    private const val KEY_PRESET_2 = "preset_2_ml"
    private const val KEY_PRESET_3 = "preset_3_ml"
    private const val KEY_PENDING_QUEUE = "pending_fluid_queue"

    const val ML_PER_OZ = 29.5735
    val DEFAULT_IMPERIAL_PRESETS_ML = listOf(4.0 * ML_PER_OZ, 8.0 * ML_PER_OZ, 12.0 * ML_PER_OZ)
    val DEFAULT_METRIC_PRESETS_ML = listOf(120.0, 240.0, 350.0)

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun todayDateKey(): String = LocalDate.now().toString()

    @Synchronized
    fun getSnapshot(context: Context): QuickLogSnapshot {
        val p = prefs(context)
        val today = todayDateKey()
        val storedDate = p.getString(KEY_DATE, today) ?: today
        val totalMl = if (storedDate == today) {
            p.getFloat(KEY_TOTAL_ML, 0f).toDouble()
        } else {
            p.edit().putString(KEY_DATE, today).putFloat(KEY_TOTAL_ML, 0f).apply()
            0.0
        }

        val rawTarget = p.getFloat(KEY_TARGET_ML, -1f).toDouble()
        val targetMl = if (rawTarget > 0) rawTarget else null
        val unitSystem = p.getString(KEY_UNIT_SYSTEM, "imperial") ?: "imperial"
        val pinned = p.getBoolean(KEY_PINNED, false)
        val reminderHours = p.getInt(KEY_REMINDER_HOURS, 0)

        val defaults = if (unitSystem == "metric") DEFAULT_METRIC_PRESETS_ML else DEFAULT_IMPERIAL_PRESETS_ML
        val p1 = p.getFloat(KEY_PRESET_1, defaults[0].toFloat()).toDouble()
        val p2 = p.getFloat(KEY_PRESET_2, defaults[1].toFloat()).toDouble()
        val p3 = p.getFloat(KEY_PRESET_3, defaults[2].toFloat()).toDouble()

        return QuickLogSnapshot(
            dateKey = today,
            totalMl = totalMl,
            targetMl = targetMl,
            unitSystem = unitSystem,
            pinned = pinned,
            reminderIntervalHours = reminderHours,
            presetsMl = listOf(p1, p2, p3)
        )
    }

    @Synchronized
    fun updateFromWeb(
        context: Context,
        totalMl: Double,
        targetMl: Double?,
        unitSystem: String,
        pinned: Boolean,
        reminderIntervalHours: Int,
        presetsMl: List<Double>
    ): QuickLogSnapshot {
        val today = todayDateKey()
        val safePresets = if (presetsMl.size == 3) presetsMl else {
            if (unitSystem == "metric") DEFAULT_METRIC_PRESETS_ML else DEFAULT_IMPERIAL_PRESETS_ML
        }
        prefs(context).edit()
            .putString(KEY_DATE, today)
            .putFloat(KEY_TOTAL_ML, totalMl.coerceAtLeast(0.0).toFloat())
            .putFloat(KEY_TARGET_ML, targetMl?.takeIf { it > 0 }?.toFloat() ?: -1f)
            .putString(KEY_UNIT_SYSTEM, if (unitSystem == "metric") "metric" else "imperial")
            .putBoolean(KEY_PINNED, pinned)
            .putInt(KEY_REMINDER_HOURS, reminderIntervalHours.coerceAtLeast(0))
            .putFloat(KEY_PRESET_1, safePresets[0].toFloat())
            .putFloat(KEY_PRESET_2, safePresets[1].toFloat())
            .putFloat(KEY_PRESET_3, safePresets[2].toFloat())
            .apply()
        return getSnapshot(context)
    }

    @Synchronized
    fun enqueueQuickLog(
        context: Context,
        amountMl: Double,
        label: String,
        syncedToHealthConnect: Boolean
    ): Pair<JSONObject, QuickLogSnapshot> {
        val current = getSnapshot(context)
        val newTotal = current.totalMl + amountMl
        val nowIso = Instant.now().toString()
        val entry = JSONObject().apply {
            put("id", "ql_${System.currentTimeMillis()}_${UUID.randomUUID().toString().take(6)}")
            put("date", current.dateKey)
            put("timestamp", nowIso)
            put("label", label)
            put("amountMl", (amountMl * 10.0).roundToInt() / 10.0)
            put("syncedToHealthConnect", syncedToHealthConnect)
        }

        val p = prefs(context)
        val existingRaw = p.getString(KEY_PENDING_QUEUE, "[]") ?: "[]"
        val queue = try {
            JSONArray(existingRaw)
        } catch (_: Exception) {
            JSONArray()
        }
        queue.put(entry)

        p.edit()
            .putString(KEY_DATE, current.dateKey)
            .putFloat(KEY_TOTAL_ML, newTotal.toFloat())
            .putString(KEY_PENDING_QUEUE, queue.toString())
            .apply()

        return Pair(entry, getSnapshot(context))
    }

    @Synchronized
    fun drainPendingLogs(context: Context): JSONArray {
        val p = prefs(context)
        val raw = p.getString(KEY_PENDING_QUEUE, "[]") ?: "[]"
        val queue = try {
            JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
        if (queue.length() > 0) {
            p.edit().putString(KEY_PENDING_QUEUE, "[]").apply()
        }
        return queue
    }

    fun formatAmountShort(ml: Double, unitSystem: String): String {
        return if (unitSystem == "metric") {
            "${ml.roundToInt()} mL"
        } else {
            val oz = ml / ML_PER_OZ
            val rounded = (oz * 10.0).roundToInt() / 10.0
            if (rounded == rounded.toInt().toDouble()) {
                "${rounded.toInt()} oz"
            } else {
                "$rounded oz"
            }
        }
    }

    fun formatActionButton(ml: Double, unitSystem: String): String {
        return "+${formatAmountShort(ml, unitSystem)}"
    }
}
