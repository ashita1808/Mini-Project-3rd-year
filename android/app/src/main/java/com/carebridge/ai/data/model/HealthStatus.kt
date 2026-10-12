package com.carebridge.ai.data.model

import com.google.gson.annotations.SerializedName

/**
 * Health and diagnosis response models.
 */
data class HealthStatus(
    val status: String,
    @SerializedName("app_name")
    val appName: String,
    val version: String
)

data class DbHealthStatus(
    val status: String,
    val database: String,
    val message: String
)

data class NetworkInfo(
    @SerializedName("detected_ip")
    val detectedIp: String,
    val port: Int,
    @SerializedName("android_emulator_url")
    val androidEmulatorUrl: String,
    @SerializedName("physical_device_url")
    val physicalDeviceUrl: String,
    @SerializedName("all_ips")
    val allIps: List<String>
)
