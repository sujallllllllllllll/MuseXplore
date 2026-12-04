#!/usr/bin/env python3
"""Validate captured 78-feature landmark rows and export a frontend KNN template set.

CSV columns: kind,label,f0,...,f77. `kind` is `gesture` or `sign`.
The KNN model is template-based, so its training set is the exported JSON samples.
"""

import csv
import json
import math
import sys
from pathlib import Path

FEATURE_COUNT = 78


def export_templates(csv_path: Path, json_path: Path) -> int:
    samples = []
    with csv_path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        expected = {"kind", "label", *(f"f{index}" for index in range(FEATURE_COUNT))}
        if reader.fieldnames is None or not expected.issubset(reader.fieldnames):
            raise ValueError("CSV must include kind,label and f0 through f77 columns.")

        for line_number, row in enumerate(reader, start=2):
            kind = row["kind"].strip()
            label = row["label"].strip()
            if kind not in {"gesture", "sign"} or not label:
                raise ValueError(f"Invalid kind or empty label on CSV line {line_number}.")
            try:
                features = [float(row[f"f{index}"]) for index in range(FEATURE_COUNT)]
            except (TypeError, ValueError) as error:
                raise ValueError(f"Invalid feature value on CSV line {line_number}.") from error
            if not all(math.isfinite(value) for value in features):
                raise ValueError(f"Non-finite feature value on CSV line {line_number}.")
            samples.append({
                "kind": kind,
                "label": label,
                "features": features,
                "featureVersion": 1,
            })

    if not samples:
        raise ValueError("No training samples were found.")

    model = {
        "featureVersion": 1,
        "featureCount": FEATURE_COUNT,
        "algorithm": "euclidean-knn",
        "samples": samples,
    }
    json_path.write_text(json.dumps(model, separators=(",", ":")) + "\n", encoding="utf-8")
    return len(samples)


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: python train_knn.py captured_samples.csv model.json", file=sys.stderr)
        return 2
    try:
        count = export_templates(Path(sys.argv[1]), Path(sys.argv[2]))
    except (OSError, ValueError) as error:
        print(f"Training export failed: {error}", file=sys.stderr)
        return 1
    print(f"Exported {count} KNN templates to {sys.argv[2]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
