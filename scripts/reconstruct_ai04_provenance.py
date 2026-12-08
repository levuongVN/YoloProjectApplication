"""Recover Clean Retrain provenance from archive bytes and Medium Baseline metadata (Python 3.10+)."""

import argparse
import csv
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

SPLITS = ("train", "val", "test")
BASELINE = dict(zip(SPLITS, (9699, 659, 420)))
CLEAN = dict(zip(SPLITS, (3431, 404, 404)))
EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"}
FIELDS = ("image_src", "image_dest", "split", "group", "sha256", "source_name", "label_sha256")
SOURCE_PREFIX = "Tomato leaf diseases dataset for Object Detection/Dataset without augmentation/"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def rows(path):
    with path.open(newline="", encoding="utf-8-sig") as stream:
        return list(csv.DictReader(stream))


def source_name(path):
    stem = PurePosixPath(path).stem.lower()
    stem = re.sub(r"\.rf\.[0-9a-f]{16,64}$", "", stem)
    return re.sub(r"[^a-z0-9]+", "", stem)


def raw_sources(baseline, duplicates):
    """Correlate every removed path with the retained row for the exact same bytes."""
    kept_by_path = {row["rel"]: row for row in baseline}
    assert len(kept_by_path) == len(baseline)
    raw = []
    for row in duplicates:
        kept = kept_by_path[row["kept"]]
        assert row["sha"] == kept["sha"]
        if row["removed"].startswith(SOURCE_PREFIX):
            relative = row["removed"][len(SOURCE_PREFIX):]
            raw.append((row["removed_split"], relative, row["sha"], int(kept["phash"], 16)))
    assert not any(path.startswith(SOURCE_PREFIX) for path in kept_by_path)
    assert len({row[1] for row in raw}) == len({row[2] for row in raw}) == len(raw)
    return sorted(raw, key=lambda row: (SPLITS.index(row[0]), row[1]))


def build_components(raw):
    """Use the source stem, SHA-256 and pHash rules in Clean Retrain cell 14."""
    parents = list(range(len(raw)))
    sizes = [1] * len(raw)

    def find(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    def union(left, right):
        left, right = find(left), find(right)
        if left == right:
            return
        if sizes[left] < sizes[right]:
            left, right = right, left
        parents[right] = left
        sizes[left] += sizes[right]

    stems, hashes = {}, {}
    buckets = defaultdict(list)
    for index, (_, path, sha, phash) in enumerate(raw):
        union(index, stems.setdefault(source_name(path), index))
        union(index, hashes.setdefault(sha, index))
        blocks = [(offset, (phash >> (16 * offset)) & 0xffff) for offset in range(4)]
        candidates = {neighbor for block in blocks for neighbor in buckets[block]}
        for neighbor in candidates:
            if (phash ^ raw[neighbor][3]).bit_count() <= 3:
                union(index, neighbor)
        for block in blocks:
            buckets[block].append(index)

    groups = defaultdict(list)
    for index in range(len(raw)):
        groups[find(index)].append(index)
    return groups, {index: root for root, members in groups.items() for index in members}


def annotation(raw, classes):
    labels = []
    counts = Counter()
    for line in raw.decode("utf-8").splitlines():
        if not line.strip():
            continue
        kind, x, y, w, h = line.split()
        kind = int(kind)
        x, y, w, h = map(float, (x, y, w, h))
        assert 0 <= kind < len(classes) and all(map(math.isfinite, (x, y, w, h)))
        assert 0 < x < 1 and 0 < y < 1 and w > 0 and h > 0
        assert x - w / 2 >= -.001 and x + w / 2 <= 1.001
        assert y - h / 2 >= -.001 and y + h / 2 <= 1.001
        labels.append(f"{kind} {x:.9f} {y:.9f} {w:.9f} {h:.9f}")
        counts[kind] += 1
    label_text = "\n".join(labels)
    assert raw == (label_text + ("\n" if labels else "")).encode("utf-8")
    return digest(label_text.encode("utf-8")), counts


def verify_archive(archive_path, classes):
    with ZipFile(archive_path) as archive:
        filenames = archive.namelist()
        assert len(filenames) == len(set(filenames))
        result = {}
        box_counts = defaultdict(Counter)
        for filename in filenames:
            path = PurePosixPath(filename)
            if len(path.parts) != 3 or path.parts[0] != "images" or path.suffix not in EXTENSIONS:
                continue
            _, split, _ = path.parts
            annotation_hash, counts = annotation(archive.read(f"labels/{split}/{path.stem}.txt"), classes)
            box_counts[split].update(counts)
            result[filename] = (digest(archive.read(filename)), annotation_hash)
        assert len({value[0] for value in result.values()}) == len(result) == sum(CLEAN.values())
        assert Counter(name.split("/")[1] for name in result) == CLEAN
        assert all(set(box_counts[split]) == set(range(len(classes))) for split in SPLITS)
        assert {name for name in filenames if name.startswith("labels/")} == {
            f"labels/{PurePosixPath(name).parent.name}/{PurePosixPath(name).stem}.txt" for name in result
        }
    return result, box_counts


def verify_notebook_audit(notebook, classes, box_counts, excluded):
    """Check the saved Clean Retrain audit tables without executing notebook code."""
    cell = json.loads(notebook.read_bytes())["cells"][16]
    displays = ["".join(output.get("data", {}).get("text/plain", [])) for output in cell["outputs"]]
    distribution = next(table for table in displays if "class_name" in table and "test  train  val" in table)
    for class_id, name in enumerate(classes):
        line = next(line for line in distribution.splitlines() if line.startswith(name + " "))
        observed = [int(value) for value in line[len(name):].split()]
        assert observed == [box_counts[split][class_id] for split in ("test", "train", "val")]
    quarantine = next(table for table in displays if "group_id" in table and "class_sets" in table)
    recorded = {
        int(root): int(count)
        for root, count in re.findall(r"^ *\d+ +(\d+) +(\d+) +", quarantine.split("\n\n", 1)[0], re.MULTILINE)
    }
    assert recorded == {root: len(members) for root, members in excluded}
    return len(recorded)


def reconstruct(metadata, clean_lock, archive, notebook, golden, test_evidence, output):
    baseline_path = metadata / "canonical_manifest.csv"
    duplicates_path = metadata / "audit_exact_duplicates_removed.csv"
    old_lock = json.loads((metadata / "dataset_lock.json").read_bytes())
    protocol = json.loads((metadata / "training_protocol.json").read_bytes())
    clean = json.loads(clean_lock.read_bytes())
    baseline, duplicates = rows(baseline_path), rows(duplicates_path)
    classes = clean["class_names"]
    assert len(classes) == 9 and classes == old_lock["class_names"]
    mapping = (metadata / "data_template.yaml").read_text().split("names:\n", 1)[1]
    assert mapping.splitlines() == [f"  {index}: {name}" for index, name in enumerate(classes)]
    assert old_lock["fingerprint_sha256"] == protocol["dataset_fingerprint_sha256"]
    assert old_lock["fingerprint_sha256"] != clean["fingerprint_sha256"]
    old_by_sha = {row["sha"]: row for row in baseline}
    assert len(old_by_sha) == len(baseline) == old_lock["images"] == sum(BASELINE.values())
    assert Counter(row["split"] for row in baseline) == BASELINE

    raw = raw_sources(baseline, duplicates)
    assert clean["selected_source"].endswith(SOURCE_PREFIX.rstrip("/"))
    assert len(raw) == clean["n_raw_images"]
    raw_by_sha = {row[2]: index for index, row in enumerate(raw)}
    images, box_counts = verify_archive(archive, classes)
    assert len(images) == clean["images"]

    provenance = {}
    old_split_counts = defaultdict(Counter)
    for path, (sha, label_sha) in images.items():
        split = PurePosixPath(path).parent.name
        old = old_by_sha.get(sha)
        old_split_counts[split][old["split"] if old else "unmatched"] += 1
        if old and sha in raw_by_sha:
            provenance[path] = (raw_by_sha[sha], sha, label_sha)

    # Every safe group contributes at least one image under the notebook's selection rules.
    # Recover safe group ordinals from the fixed archive and the raw graph, without reassigning splits.
    assert len(provenance) == len(images), f"Source coverage {len(provenance)}/{len(images)}"
    groups, root_by_member = build_components(raw)
    represented = {root_by_member[raw_index] for raw_index, _, _ in provenance.values()}
    safe = {root: index for index, root in enumerate(root for root in groups if root in represented)}
    excluded = [(root, members) for root, members in groups.items() if root not in represented]
    excluded_image_count = sum(len(members) for _, members in excluded)
    assert len(safe) == clean["group_count"]
    assert excluded_image_count == clean["quarantined_images"]
    audited_groups = verify_notebook_audit(notebook, classes, box_counts, excluded)

    recovered = []
    observed_members = defaultdict(list)
    for path, (raw_index, sha, label_sha) in provenance.items():
        _, relative, _, _ = raw[raw_index]
        split = PurePosixPath(path).parent.name
        group = safe[root_by_member[raw_index]]
        observed_members[group].append((raw_index, split))
        recovered.append(dict(image_src=relative, image_dest=path, split=split, group=group,
                              sha256=sha, source_name=source_name(relative), label_sha256=label_sha))
    for root, group in safe.items():
        members = observed_members[group]
        split, = {split for _, split in members}
        if split == "train":
            assert {index for index, _ in members} == set(groups[root])
        else:
            assert len(members) == 1 and members[0][0] == min(groups[root], key=lambda i: raw[i][1])
    recovered.sort(key=lambda row: (row["split"], row["group"], row["image_src"]))
    for index, row in enumerate(recovered):
        assert PurePosixPath(row["image_dest"]).stem == f"sample_{index:06d}"
    payload = json.dumps({"classes": classes, "rows": recovered}, sort_keys=True, ensure_ascii=False)
    fingerprint = digest(payload.encode("utf-8"))
    assert fingerprint == clean["fingerprint_sha256"], fingerprint

    validation = Counter()
    for sample in json.loads(golden.read_bytes())["samples"]:
        path = f"images/val/{sample['image']}"
        if path in images:
            sha = sample["sha256"]
            assert sha == images[path][0]
            validation[old_by_sha[sha]["split"]] += 1
    assert sum(validation.values()) == 34
    test = json.loads(test_evidence.read_bytes())["samples"][0]
    assert test["sha256"] == images[f"images/test/{test['image']}"][0]

    output.mkdir(parents=True, exist_ok=True)
    manifest = output / "clean_manifest.reconstructed.csv"
    with manifest.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(recovered)
    summary = {
        "baselineFingerprintDeclared": old_lock["fingerprint_sha256"],
        "cleanFingerprintDeclared": clean["fingerprint_sha256"],
        "cleanFingerprintReconstructed": fingerprint,
        "originalCleanManifestAvailable": False,
        "oldCanonicalManifestSha256": digest(baseline_path.read_bytes()),
        "oldExactDuplicatesAuditSha256": digest(duplicates_path.read_bytes()),
        "reconstructedCsvSha256": digest(manifest.read_bytes()),
        "baselineCounts": BASELINE,
        "cleanCounts": CLEAN,
        "oldCanonicalSplitByCleanSplit": {split: dict(old_split_counts[split]) for split in SPLITS},
        "totalImageHashesChecked": len(images),
        "matchedOldCanonicalSha256": len(provenance),
        "unmatchedOldCanonicalSha256": len(images) - len(provenance),
        "unresolvedSourcePaths": len(images) - len(provenance),
        "sourcePathsFromExactDuplicateAudit": len(provenance),
        "recalculatedAnnotationSha256": len(images),
        "rawWithoutAugmentation": len(raw),
        "rawComponents": len(groups),
        "representedComponents": len(safe),
        "unrepresentedComponents": len(excluded),
        "imagesInUnrepresentedComponents": excluded_image_count,
        "additionalImagesOmittedByHeldOutRepresentativeRule": len(raw) - len(images) - excluded_image_count,
        "notebookSha256": digest(notebook.read_bytes()),
        "notebookClassDistributionMatched": True,
        "notebookQuarantineGroupIdsAndSizesMatched": audited_groups,
        "groupsByCleanSplit": {split: len({row["group"] for row in recovered if row["split"] == split})
                               for split in SPLITS},
        "classes": classes,
        "annotationBoxCountsByClassId": {split: dict(sorted(box_counts[split].items())) for split in SPLITS},
        "validationReferenceOldSplits": {split: validation[split] for split in SPLITS},
        "testReferenceOriginalCanonicalSplit": old_by_sha[test["sha256"]]["split"],
    }
    (output / "provenance.reconstructed.summary.json").write_text(
        json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ("metadata", "clean_lock", "archive", "notebook", "golden", "test_evidence", "output"):
        parser.add_argument(argument, type=Path)
    args = parser.parse_args()
    reconstruct(args.metadata, args.clean_lock, args.archive, args.notebook, args.golden, args.test_evidence, args.output)
