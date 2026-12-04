"""Compatibility wrapper for the offline synthetic translation phrasebook."""

from dataclasses import dataclass
from typing import Optional

from app.translation import TranslationError, translate_message


LANGUAGE_NAMES = {
    "hindi": "Hindi",
    "marathi": "Marathi",
    "bengali": "Bengali",
    "tamil": "Tamil",
    "english": "English",
}


@dataclass
class TranslationResult:
    detected_language: str
    language_name: str
    original_text: str
    translated_text: str
    is_translated: bool


def translate_to_english(
    text: Optional[str],
    preferred_lang: Optional[str] = None,
) -> TranslationResult:
    result = translate_message(text, preferred_lang)
    language = result.original_language
    return TranslationResult(
        detected_language=language,
        language_name=LANGUAGE_NAMES.get(language, "Unknown"),
        original_text=text or "",
        translated_text=result.english_translation or "",
        is_translated=result.translation_status == "translated",
    )
