package com.carebridge.ai.data.model

import com.google.gson.annotations.SerializedName

/**
 * User data models matching the FastAPI backend schemas.
 */
data class User(
    val id: Int,
    val name: String,
    val email: String,
    val role: String,
    @SerializedName("created_at")
    val createdAt: String? = null
) {
    val isPatient: Boolean
        get() = role.equals("patient", ignoreCase = true)

    val isStaff: Boolean
        get() = role.equals("hospital_staff", ignoreCase = true)
}

data class UserCreateRequest(
    val name: String,
    val email: String,
    val password: String,
    val role: String
)
