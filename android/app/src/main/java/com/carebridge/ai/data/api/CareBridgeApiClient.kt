package com.carebridge.ai.data.api

import com.carebridge.ai.data.model.CheckIn
import com.carebridge.ai.data.model.CheckInCreateRequest
import com.carebridge.ai.data.model.DbHealthStatus
import com.carebridge.ai.data.model.HealthStatus
import com.carebridge.ai.data.model.NetworkInfo
import com.carebridge.ai.data.model.User
import com.carebridge.ai.data.model.UserCreateRequest
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

/**
 * Lightweight, zero-bloat HTTP API client for CareBridge AI.
 * Uses OkHttp and Gson directly for minimal binary size and maximum performance.
 */
object CareBridgeApiClient {

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val gson = Gson()

    private var baseUrl: String = "http://10.0.2.2:8000"

    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .writeTimeout(10, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    fun init(url: String) {
        baseUrl = url.trim().removeSuffix("/")
    }

    fun updateBaseUrl(newUrl: String) {
        baseUrl = newUrl.trim().removeSuffix("/")
    }

    fun getBaseUrl(): String = baseUrl

    suspend fun getHealth(): Result<HealthStatus> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$baseUrl/health")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException("Server error: ${response.code}"))
                }
                val body = response.body?.string() ?: ""
                val health = gson.fromJson(body, HealthStatus::class.java)
                Result.success(health)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getDbHealth(): Result<DbHealthStatus> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$baseUrl/db-health")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException("DB Check error: ${response.code}"))
                }
                val body = response.body?.string() ?: ""
                val dbHealth = gson.fromJson(body, DbHealthStatus::class.java)
                Result.success(dbHealth)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getNetworkInfo(): Result<NetworkInfo> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$baseUrl/network-info")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException("Network info error: ${response.code}"))
                }
                val body = response.body?.string() ?: ""
                val netInfo = gson.fromJson(body, NetworkInfo::class.java)
                Result.success(netInfo)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getUsers(): Result<List<User>> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$baseUrl/users")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException("Failed to fetch users: ${response.code}"))
                }
                val body = response.body?.string() ?: "[]"
                val type = object : TypeToken<List<User>>() {}.type
                val users: List<User> = gson.fromJson(body, type)
                Result.success(users)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun createUser(userReq: UserCreateRequest): Result<User> = withContext(Dispatchers.IO) {
        try {
            val json = gson.toJson(userReq)
            val requestBody = json.toRequestBody(jsonMediaType)

            val request = Request.Builder()
                .url("$baseUrl/users")
                .post(requestBody)
                .build()

            client.newCall(request).execute().use { response ->
                val body = response.body?.string() ?: ""
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException(body.ifEmpty { "Failed to create user (${response.code})" }))
                }
                val user = gson.fromJson(body, User::class.java)
                Result.success(user)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getCheckIns(): Result<List<CheckIn>> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$baseUrl/check-ins")
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException("Failed to fetch check-ins: ${response.code}"))
                }
                val body = response.body?.string() ?: "[]"
                val type = object : TypeToken<List<CheckIn>>() {}.type
                val records: List<CheckIn> = gson.fromJson(body, type)
                Result.success(records)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun createCheckIn(checkInReq: CheckInCreateRequest): Result<CheckIn> = withContext(Dispatchers.IO) {
        try {
            val json = gson.toJson(checkInReq)
            val requestBody = json.toRequestBody(jsonMediaType)

            val request = Request.Builder()
                .url("$baseUrl/check-ins")
                .post(requestBody)
                .build()

            client.newCall(request).execute().use { response ->
                val body = response.body?.string() ?: ""
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IOException(body.ifEmpty { "Failed to record check-in (${response.code})" }))
                }
                val record = gson.fromJson(body, CheckIn::class.java)
                Result.success(record)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
