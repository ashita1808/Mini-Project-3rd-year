package com.carebridge.ai.util

import android.content.Context
import android.content.SharedPreferences

/**
 * Lightweight helper to persist user settings and server base URL.
 */
object PreferenceManager {

    private const val PREF_NAME = "carebridge_ai_prefs"
    private const val KEY_SERVER_URL = "key_server_url"
    private const val DEFAULT_SERVER_URL = "http://10.0.2.2:8000"

    private lateinit var prefs: SharedPreferences

    fun init(context: Context) {
        prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
    }

    fun getServerUrl(): String {
        return prefs.getString(KEY_SERVER_URL, DEFAULT_SERVER_URL) ?: DEFAULT_SERVER_URL
    }

    fun setServerUrl(url: String) {
        val cleanUrl = url.trim().removeSuffix("/")
        prefs.edit().putString(KEY_SERVER_URL, cleanUrl).apply()
    }
}
