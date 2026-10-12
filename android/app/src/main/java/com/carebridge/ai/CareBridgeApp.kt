package com.carebridge.ai

import android.app.Application
import com.carebridge.ai.data.api.CareBridgeApiClient
import com.carebridge.ai.util.PreferenceManager

/**
 * Application class for CareBridge AI.
 * Initializes preferences and HTTP client.
 */
class CareBridgeApp : Application() {

    override fun onCreate() {
        super.onCreate()
        PreferenceManager.init(this)
        CareBridgeApiClient.init(PreferenceManager.getServerUrl())
    }
}
