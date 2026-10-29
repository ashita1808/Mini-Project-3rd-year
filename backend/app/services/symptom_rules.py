"""
symptom_rules.py - Clinical safety triage heuristic & review flag generation engine.

NOTICE: This engine evaluates post-discharge self-reports against standard clinical safety
heuristics. It is an educational and workflow triage tool, NOT a diagnostic medical device.
"""

from typing import List, Tuple
from app.models import FlagSeverity


class SymptomFlagRuleResult:
    def __init__(self, flag_type: str, severity: FlagSeverity, reason: str):
        self.flag_type = flag_type
        self.severity = severity
        self.reason = reason


def evaluate_checkin_symptoms(
    fever: bool,
    increased_pain: bool,
    wound_redness_or_discharge: bool,
    unusual_weight_gain_or_swelling: bool,
    medication_adherence: bool,
    condition: str = "",
) -> Tuple[List[SymptomFlagRuleResult], str, str]:
    """
    Examines submitted patient check-in responses and returns:
    1. A list of triggered ReviewFlag descriptors (with severity and transparent clinical rationale).
    2. An overall check-in review status ('normal', 'flagged').
    3. An urgent advisory message for the patient if concerning symptoms exist.
    """
    flags: List[SymptomFlagRuleResult] = []

    # Rule 1: Fever detection
    if fever:
        flags.append(
            SymptomFlagRuleResult(
                flag_type="fever_detected",
                severity=FlagSeverity.HIGH if (increased_pain or wound_redness_or_discharge) else FlagSeverity.MEDIUM,
                reason="Patient reported fever/chills. Elevated body temperature following discharge may indicate systemic infection or surgical site complication.",
            )
        )

    # Rule 2: Increased or worsening pain
    if increased_pain:
        flags.append(
            SymptomFlagRuleResult(
                flag_type="increased_pain",
                severity=FlagSeverity.MEDIUM,
                reason="Patient reported increased or worsening pain. Indicates potential breakthrough pain, inadequate analgesia, or early inflammatory complications.",
            )
        )

    # Rule 3: Wound redness, swelling, or drainage
    if wound_redness_or_discharge:
        flags.append(
            SymptomFlagRuleResult(
                flag_type="wound_concern",
                severity=FlagSeverity.HIGH,
                reason="Erythema, swelling, or drainage noticed around the surgical wound site. Requires urgent visual evaluation to rule out surgical site infection (SSI).",
            )
        )

    # Rule 4: Sudden weight gain or peripheral edema
    if unusual_weight_gain_or_swelling:
        is_cardiac = any(k in condition.lower() for k in ["heart", "cardiac", "chf", "bypass", "valve"])
        severity = FlagSeverity.HIGH if is_cardiac else FlagSeverity.MEDIUM
        flags.append(
            SymptomFlagRuleResult(
                flag_type="fluid_retention_swelling",
                severity=severity,
                reason="Unusual weight gain or localized swelling reported. In cardiac/post-surgical recovery, sudden fluid retention can signal acute congestive decompensation or venous thromboembolism (VTE).",
            )
        )

    # Rule 5: Medication non-adherence
    if not medication_adherence:
        flags.append(
            SymptomFlagRuleResult(
                flag_type="medication_non_adherence",
                severity=FlagSeverity.MEDIUM,
                reason="Patient reported difficulty following prescribed medication schedule. Missed antibiotics, anticoagulants, or cardioprotective agents significantly increase 30-day readmission risk.",
            )
        )

    # Determine status & advisory message
    if not flags:
        review_status = "normal"
        urgent_advisory = (
            "Recovery is progressing normally. No concerning symptoms were reported today. "
            "Please continue following your prescribed recovery plan and medication schedule."
        )
    else:
        review_status = "flagged"
        has_high_severity = any(f.severity == FlagSeverity.HIGH for f in flags)
        if has_high_severity:
            urgent_advisory = (
                "⚠️ IMPORTANT SAFETY NOTICE: One or more concerning symptoms were detected in today's check-in. "
                "Your care team has been alerted for priority review. If you experience worsening breathlessness, "
                "severe pain, sudden wound discharge, or high fever, please contact your hospital care team or local emergency services immediately."
            )
        else:
            urgent_advisory = (
                "ℹ️ CLINICAL NOTICE: Your reported symptoms have been logged and flagged for routine review by your care team. "
                "A nurse may follow up with you. Please monitor your symptoms carefully and follow your discharge instructions."
            )

    return flags, review_status, urgent_advisory
