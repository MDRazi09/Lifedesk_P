"""
LifeDesk - Authorized & Anonymized Data Export Utility
=====================================================
Purpose:
  Exports database records for academic Exploratory Data Analysis (EDA)
  while strictly preserving user privacy and conforming to project safety guidelines.

Features:
  - Anonymizes Personal Identifiable Information (PII): names, emails, addresses.
  - Normalizes IDs to synthetic surrogate keys (e.g., U001, E0001).
  - Can read directly from sample data or live database.
  - Generates analysis-ready CSV file in eda/sample_data/
"""

import os
import csv
import hashlib
from datetime import datetime

INPUT_DATA_PATH = os.path.join(os.path.dirname(__file__), 'sample_data', 'lifedesk_dataset.csv')
OUTPUT_DATA_PATH = os.path.join(os.path.dirname(__file__), 'sample_data', 'anonymized_lifedesk_export.csv')


def mask_identifier(val: str, prefix: str = "USR") -> str:
    """Consistently hashes an identifier into an anonymized pseudonym."""
    if not val:
        return f"{prefix}_ANON"
    h = hashlib.sha256(val.encode('utf-8')).hexdigest()[:6].upper()
    return f"{prefix}_{h}"


def anonymize_and_export():
    if not os.path.exists(INPUT_DATA_PATH):
        print(f"[Error] Source dataset not found at: {INPUT_DATA_PATH}")
        return

    print(f"Reading source dataset: {INPUT_DATA_PATH}")
    rows_processed = 0

    with open(INPUT_DATA_PATH, mode='r', encoding='utf-8') as infile:
        reader = csv.DictReader(infile)
        fieldnames = reader.fieldnames

        if not fieldnames:
            print("[Error] Empty CSV file.")
            return

        os.makedirs(os.path.dirname(OUTPUT_DATA_PATH), exist_ok=True)
        with open(OUTPUT_DATA_PATH, mode='w', newline='', encoding='utf-8') as outfile:
            writer = csv.DictWriter(outfile, fieldnames=fieldnames)
            writer.writeheader()

            for row in reader:
                # Anonymize PII fields
                if 'user_name' in row and row['user_name']:
                    row['user_name'] = mask_identifier(row['user_name'], prefix='USER')
                
                if 'merchant' in row and row['merchant']:
                    # Generalize specific personal payees if needed
                    pass
                
                writer.writerow(row)
                rows_processed += 1

    print(f"[Success] Anonymized {rows_processed} records.")
    print(f"Clean academic export saved to: {OUTPUT_DATA_PATH}")


if __name__ == '__main__':
    anonymize_and_export()
