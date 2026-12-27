package com.renalease.app

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.BloodPressureRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.HydrationRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Volume
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import kotlin.math.roundToInt

object HealthConnectHelper {
    const val PROVIDER_PACKAGE = "com.google.android.apps.healthdata"

    val REQUIRED_PERMISSIONS: Set<String> = setOf(
        HealthPermission.getReadPermission(HydrationRecord::class),
        HealthPermission.getWritePermission(HydrationRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getReadPermission(BloodPressureRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class)
    )

    val WRITE_HYDRATION_PERMISSION: String =
        HealthPermission.getWritePermission(HydrationRecord::class)

    fun getSdkStatus(context: Context): Int {
        return HealthConnectClient.getSdkStatus(context, PROVIDER_PACKAGE)
    }

    fun getStatusString(status: Int): String {
        return when (status) {
            HealthConnectClient.SDK_AVAILABLE -> "available"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update_required"
            else -> "unavailable"
        }
    }

    fun getClientOrNull(context: Context): HealthConnectClient? {
        return if (getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) {
            HealthConnectClient.getOrCreate(context)
        } else {
            null
        }
    }

    suspend fun getGrantedPermissions(context: Context): Set<String> {
        val client = getClientOrNull(context) ?: return emptySet()
        return try {
            client.permissionController.getGrantedPermissions()
        } catch (_: Exception) {
            emptySet()
        }
    }

    suspend fun hasAllPermissions(context: Context): Boolean {
        val granted = getGrantedPermissions(context)
        return granted.containsAll(REQUIRED_PERMISSIONS)
    }

    suspend fun writeHydrationIfPermitted(
        context: Context,
        volumeMl: Double,
        timestampMillis: Long
    ): Boolean {
        if (volumeMl <= 0.0) return false
        val client = getClientOrNull(context) ?: return false
        val granted = getGrantedPermissions(context)
        if (!granted.contains(WRITE_HYDRATION_PERMISSION)) return false

        val endTime = Instant.ofEpochMilli(timestampMillis)
        val startTime = endTime.minusSeconds(1)
        val zoneOffset = ZoneId.systemDefault().rules.getOffset(endTime)

        val record = HydrationRecord(
            startTime = startTime,
            startZoneOffset = zoneOffset,
            endTime = endTime,
            endZoneOffset = zoneOffset,
            volume = Volume.milliliters(volumeMl),
            metadata = Metadata.manualEntry()
        )
        client.insertRecords(listOf(record))
        return true
    }

    suspend fun syncLast7Days(context: Context): JSONObject {
        val client = getClientOrNull(context)
            ?: throw IllegalStateException("Health Connect is not available on this device.")

        val now = Instant.now()
        val start = now.minus(7, ChronoUnit.DAYS)
        val range = TimeRangeFilter.between(start, now)
        val granted = getGrantedPermissions(context)

        val weightsArray = JSONArray()
        if (granted.contains(HealthPermission.getReadPermission(WeightRecord::class))) {
            val response = client.readRecords(
                ReadRecordsRequest(WeightRecord::class, timeRangeFilter = range)
            )
            for (r in response.records) {
                weightsArray.put(JSONObject().apply {
                    put("id", r.metadata.id)
                    put("timestamp", r.time.toString())
                    put("weightKg", (r.weight.inKilograms * 100.0).roundToInt() / 100.0)
                    put("source", r.metadata.dataOrigin.packageName)
                })
            }
        }

        val bpArray = JSONArray()
        if (granted.contains(HealthPermission.getReadPermission(BloodPressureRecord::class))) {
            val response = client.readRecords(
                ReadRecordsRequest(BloodPressureRecord::class, timeRangeFilter = range)
            )
            for (r in response.records) {
                bpArray.put(JSONObject().apply {
                    put("id", r.metadata.id)
                    put("timestamp", r.time.toString())
                    put("systolic", r.systolic.inMillimetersOfMercury.roundToInt())
                    put("diastolic", r.diastolic.inMillimetersOfMercury.roundToInt())
                    put("source", r.metadata.dataOrigin.packageName)
                })
            }
        }

        val hrArray = JSONArray()
        if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) {
            val response = client.readRecords(
                ReadRecordsRequest(HeartRateRecord::class, timeRangeFilter = range)
            )
            for (r in response.records) {
                if (r.samples.isEmpty()) continue
                val avgBpm = r.samples.map { it.beatsPerMinute }.average().roundToInt()
                val minBpm = r.samples.minOf { it.beatsPerMinute }
                val maxBpm = r.samples.maxOf { it.beatsPerMinute }
                hrArray.put(JSONObject().apply {
                    put("id", r.metadata.id)
                    put("timestamp", r.endTime.toString())
                    put("bpm", avgBpm)
                    put("minBpm", minBpm)
                    put("maxBpm", maxBpm)
                    put("source", r.metadata.dataOrigin.packageName)
                })
            }
        }

        val hydrationArray = JSONArray()
        if (granted.contains(HealthPermission.getReadPermission(HydrationRecord::class))) {
            val response = client.readRecords(
                ReadRecordsRequest(HydrationRecord::class, timeRangeFilter = range)
            )
            for (r in response.records) {
                hydrationArray.put(JSONObject().apply {
                    put("id", r.metadata.id)
                    put("timestamp", r.endTime.toString())
                    put("volumeMl", (r.volume.inMilliliters * 10.0).roundToInt() / 10.0)
                    put("source", r.metadata.dataOrigin.packageName)
                })
            }
        }

        return JSONObject().apply {
            put("syncedAt", now.toString())
            put("weights", weightsArray)
            put("bloodPressures", bpArray)
            put("heartRates", hrArray)
            put("hydrations", hydrationArray)
        }
    }
}
