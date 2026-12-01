"""Offline phrasebook translation for the synthetic check-in demo."""

import csv
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Optional


LANGUAGE_ALIASES = {
    "hi": "hindi",
    "hindi": "hindi",
    "mr": "marathi",
    "marathi": "marathi",
    "bn": "bengali",
    "bengali": "bengali",
    "ta": "tamil",
    "tamil": "tamil",
    "en": "english",
    "english": "english",
    "auto": "auto",
}
PHRASEBOOK_PATH = (
    Path(__file__).resolve().parent.parent
    / "ml"
    / "data"
    / "synthetic_health_parallel.csv"
)


class TranslationError(Exception):
    """A safe, user-facing offline translation failure."""


@dataclass
class TranslationResult:
    original_language: str
    english_translation: Optional[str]
    translation_status: str
    translation_error: Optional[str] = None


def _normalize_sentence(sentence: str) -> str:
    normalized = unicodedata.normalize("NFC", sentence)
    normalized = " ".join(normalized.split()).casefold()
    return normalized.rstrip("।.!?").strip()


def _load_phrasebook() -> Dict[str, Dict[str, str]]:
    phrasebook: Dict[str, Dict[str, str]] = {}
    with PHRASEBOOK_PATH.open(encoding="utf-8", newline="") as phrase_file:
        for row in csv.DictReader(phrase_file):
            language = row["language"].strip().lower()
            source = _normalize_sentence(row["source_text"])
            english = row["english_text"].strip()
            translations = phrasebook.setdefault(language, {})
            previous = translations.get(source)
            if previous is not None and previous != english:
                raise ValueError(f"Conflicting phrasebook entry for {language}.")
            translations[source] = english
    if not phrasebook:
        raise ValueError(f"No offline translation phrases found in {PHRASEBOOK_PATH}.")
    return phrasebook


PHRASEBOOK = _load_phrasebook()


def normalize_language(language: Optional[str]) -> str:
    """Normalize supported language names/codes and reject unsupported values."""
    normalized = (language or "auto").strip().lower()
    if normalized not in LANGUAGE_ALIASES:
        raise ValueError(
            "Unsupported language. Choose Hindi, Marathi, Bengali, Tamil, or English."
        )
    return LANGUAGE_ALIASES[normalized]


def _detect_language(message: str) -> str:
    """Best-effort script detection for requests using the auto option."""
    for character in message:
        code_point = ord(character)
        if 0x0980 <= code_point <= 0x09FF:
            return "bengali"
        if 0x0B80 <= code_point <= 0x0BFF:
            return "tamil"
        if 0x0900 <= code_point <= 0x097F:
            return "hindi"
    return "english"


def resolve_language(message: Optional[str], language: Optional[str]) -> str:
    selected_language = normalize_language(language)
    if selected_language != "auto":
        return selected_language
    if not message or not message.strip():
        return "english"
    return _detect_language(message)


def _is_english_text(message: str) -> bool:
    letters = [character for character in message if character.isalpha()]
    return bool(letters) and all(character.isascii() for character in letters)


def translate_message(
    message: Optional[str],
    language: Optional[str],
) -> TranslationResult:
    """Translate only phrases in the local synthetic phrasebook; never use a network API."""
    original = message or ""
    original_language = resolve_language(original, language)

    if not original.strip():
        return TranslationResult(original_language, None, "not_required")

    if original_language == "english" or _is_english_text(original):
        return TranslationResult(original_language, original, "not_required")

    language_phrases = PHRASEBOOK.get(original_language, {})
    sentences = [
        sentence.strip()
        for sentence in re.split(r"(?<=[.!?।])\s+|\n+", original.strip())
        if sentence.strip()
    ]
    translated_sentences = []
    for sentence in sentences:
        translated = language_phrases.get(_normalize_sentence(sentence))
        if translated is None:
            raise TranslationError(
                "This offline demo only translates its listed synthetic medical "
                "sentences. Your original message was saved without translation."
            )
        translated_sentences.append(translated)

    return TranslationResult(
        original_language,
        " ".join(translated_sentences),
        "translated",
    )
