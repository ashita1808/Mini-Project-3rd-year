package com.carebridge.ai.data.model

import com.google.gson.annotations.SerializedName

/**
 * CheckIn data models for post-discharge monitoring and AI risk assessment.
 */
data class CheckIn(
    val id: Int,
    @SerializedName("patient_id")
    val patientId: Int? = null,
    @SerializedName("patient_name")
    val patientName: String,
    @SerializedName("pain_level")
    val painLevel: Int = 0,
    @SerializedName("medications_taken")
    val medicationsTaken: Boolean = true,
    val fever: Boolean = false,
    @SerializedName("shortness_of_breath")
    val shortnessOfBreath: Boolean = false,
    val swelling: Boolean = false,
    @SerializedName("symptoms_notes")
    val symptomsNotes: String? = null,
    @SerializedName("risk_level")
    val riskLevel: String = "low",
    @SerializedName("ai_recommendation")
    val aiRecommendation: String,
    @SerializedName("created_at")
    val createdAt: String? = null
)

data class CheckInCreateRequest(
    @SerializedName("patient_id")
    val patientId: Int? = null,
    @SerializedName("patient_name")
    val patientName: String,
    @SerializedName("pain_level")
    val painLevel: Int = 0,
    @SerializedName("medications_taken")
    val medicationsTaken: Boolean = true,
    val fever: Boolean = false,
    @SerializedName("shortness_of_breath")
    val shortnessOfBreath: Boolean = false,
    val swelling: Boolean = false,
    @SerializedName("symptoms_notes")
    val symptomsNotes: String? = null,
    @SerializedName("risk_level")
    val riskLevel: String? = null,
    @SerializedName("ai_recommendation")
    val aiRecommendation: String? = null
)
