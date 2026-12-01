import csv
from collections import Counter
from pathlib import Path


DATASET_PATH = (
    Path(__file__).resolve().parents[1]
    / "ml"
    / "data"
    / "synthetic_health_parallel.csv"
)


def test_synthetic_translation_dataset_has_valid_parallel_splits():
    with DATASET_PATH.open(encoding="utf-8", newline="") as dataset_file:
        rows = list(csv.DictReader(dataset_file))

    counts = Counter((row["language"], row["split"]) for row in rows)
    languages = {"hindi", "marathi", "bengali", "tamil"}

    assert set(counts) == {
        (language, split)
        for language in languages
        for split in ("train", "dev")
    }
    assert all(counts[(language, "train")] == 20 for language in languages)
    assert all(counts[(language, "dev")] == 4 for language in languages)
    assert all(
        row["source_text"].strip() and row["english_text"].strip()
        for row in rows
    )
