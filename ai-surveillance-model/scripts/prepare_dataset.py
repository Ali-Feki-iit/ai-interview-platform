from pathlib import Path
import shutil
import yaml


# ============================================================
# CONFIGURATION
# ============================================================

SOURCE = Path("dataset/raw/extracted")
OUTPUT = Path("dataset/processed")

# Classes que nous voulons conserver
TARGET_CLASSES = {
    "cell phone": 0,
    "person": 1,
}


# ============================================================
# LECTURE DU DATASET
# ============================================================

yaml_path = SOURCE / "data.yaml"

if not yaml_path.exists():
    raise FileNotFoundError(
        f"data.yaml introuvable : {yaml_path}"
    )

with open(yaml_path, "r", encoding="utf-8") as f:
    data = yaml.safe_load(f)


names = data.get("names")

if isinstance(names, list):
    original_classes = {
        index: name
        for index, name in enumerate(names)
    }
elif isinstance(names, dict):
    original_classes = {
        int(index): name
        for index, name in names.items()
    }
else:
    raise ValueError(
        "Format de 'names' dans data.yaml non reconnu."
    )


print("\nClasses trouvées :")

for class_id, class_name in original_classes.items():
    print(f"  {class_id} -> {class_name}")


# ============================================================
# CREATION DU MAPPING
# ============================================================

class_mapping = {}

for old_id, class_name in original_classes.items():

    if class_name in TARGET_CLASSES:
        new_id = TARGET_CLASSES[class_name]
        class_mapping[old_id] = new_id


print("\nClasses conservées :")

for old_id, new_id in class_mapping.items():
    print(
        f"  {old_id} -> {new_id} "
        f"({original_classes[old_id]})"
    )


# ============================================================
# CREATION DES DOSSIERS
# ============================================================

for split in ["train", "val", "test"]:

    (OUTPUT / "images" / split).mkdir(
        parents=True,
        exist_ok=True
    )

    (OUTPUT / "labels" / split).mkdir(
        parents=True,
        exist_ok=True
    )


# ============================================================
# TRAITEMENT DES IMAGES / LABELS
# ============================================================

total_images = 0
total_labels = 0
ignored_labels = 0


for split in ["train", "val", "test"]:

    source_images = SOURCE / split / "images"
    source_labels = SOURCE / split / "labels"

    if not source_images.exists():
        print(
            f"\n[INFO] Split absent : {split}"
        )
        continue

    print(f"\nTraitement : {split}")

    image_files = []

    for extension in [
        "*.jpg",
        "*.jpeg",
        "*.png",
        "*.JPG",
        "*.JPEG",
        "*.PNG",
    ]:
        image_files.extend(
            source_images.glob(extension)
        )

    for image_path in image_files:

        label_path = (
            source_labels /
            f"{image_path.stem}.txt"
        )

        # ----------------------------------------------------
        # Copier l'image
        # ----------------------------------------------------

        output_image = (
            OUTPUT /
            "images" /
            split /
            image_path.name
        )

        shutil.copy2(
            image_path,
            output_image
        )

        total_images += 1

        # ----------------------------------------------------
        # Traiter les annotations
        # ----------------------------------------------------

        output_label = (
            OUTPUT /
            "labels" /
            split /
            f"{image_path.stem}.txt"
        )

        new_annotations = []

        if label_path.exists():

            with open(
                label_path,
                "r",
                encoding="utf-8"
            ) as f:

                lines = f.readlines()

            for line in lines:

                parts = line.strip().split()

                if len(parts) != 5:
                    continue

                old_class_id = int(parts[0])

                # Classe que nous voulons garder
                if old_class_id in class_mapping:

                    new_class_id = class_mapping[
                        old_class_id
                    ]

                    new_line = " ".join(
                        [
                            str(new_class_id),
                            *parts[1:]
                        ]
                    )

                    new_annotations.append(
                        new_line
                    )

                else:
                    ignored_labels += 1

        # ----------------------------------------------------
        # Sauvegarder les annotations
        # ----------------------------------------------------

        with open(
            output_label,
            "w",
            encoding="utf-8"
        ) as f:

            if new_annotations:
                f.write(
                    "\n".join(new_annotations)
                    + "\n"
                )

                total_labels += len(
                    new_annotations
                )


# ============================================================
# CREATION DU NOUVEAU DATA.YAML
# ============================================================

output_yaml = OUTPUT / "data.yaml"

new_data = {
    "path": str(OUTPUT.resolve()),
    "train": "images/train",
    "val": "images/val",
    "test": "images/test",
    "names": {
        0: "cell phone",
        1: "person",
    },
}


with open(
    output_yaml,
    "w",
    encoding="utf-8"
) as f:

    yaml.safe_dump(
        new_data,
        f,
        sort_keys=False,
        allow_unicode=True
    )


# ============================================================
# RESULTAT
# ============================================================

print("\n" + "=" * 60)

print("DATASET PREPARE")
print("=" * 60)

print(f"Images : {total_images}")
print(f"Annotations conservees : {total_labels}")
print(f"Annotations ignorees : {ignored_labels}")

print(f"\nDataset final :")
print(OUTPUT.resolve())

print("\nClasses finales :")
print("0 -> cell phone")
print("1 -> person")

print("\nTermine.")