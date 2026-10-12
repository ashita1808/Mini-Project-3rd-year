package com.carebridge.ai.util

data class RiskEvaluation(
    val level: String, // "low", "moderate", "high"
    val displayLabel: String,
    val recommendation: String,
    val badgeColorRes: Int,
    val badgeTextColorRes: Int
)

/**
 * Real-time clinical evaluation rules for post-discharge recovery monitoring.
 */
object RiskEvaluator {

    fun evaluate(
        painLevel: Int,
        medicationsTaken: Boolean,
        fever: Boolean,
        shortnessOfBreath: Boolean,
        swelling: Boolean
    ): RiskEvaluation {
        return when {
            shortnessOfBreath || (fever && swelling) || painLevel >= 8 || (!medicationsTaken && painLevel >= 7) -> {
                RiskEvaluation(
                    level = "high",
                    displayLabel = "Urgent Clinical Review",
                    recommendation = "Notice: Critical post-operative symptoms flagged. Please contact your attending care team or hospital emergency hotline immediately.",
                    badgeColorRes = com.carebridge.ai.R.color.risk_high_bg,
                    badgeTextColorRes = com.carebridge.ai.R.color.risk_high_text
                )
            }
            painLevel >= 5 || fever || swelling || !medicationsTaken -> {
                RiskEvaluation(
                    level = "moderate",
                    displayLabel = "Nurse Follow-Up Flagged",
                    recommendation = "Notice: Moderate symptoms logged. Ensure prescribed medications are taken on schedule. Your nursing care team will review during morning rounds.",
                    badgeColorRes = com.carebridge.ai.R.color.risk_moderate_bg,
                    badgeTextColorRes = com.carebridge.ai.R.color.risk_moderate_text
                )
            }
            else -> {
                RiskEvaluation(
                    level = "low",
                    displayLabel = "Recovery on Track",
                    recommendation = "Your reported vitals and symptoms align with expected post-discharge healing. Continue your scheduled medication regimen and gentle mobilization.",
                    badgeColorRes = com.carebridge.ai.R.color.risk_low_bg,
                    badgeTextColorRes = com.carebridge.ai.R.color.risk_low_text
                )
            }
        }
    }
}
