"""Targeting gain: share of estimated cases found when the riskiest homes or areas are inspected first."""

import duckdb
import pandas as pd

from src.score.aggregate import targeting_gain


def test_ranking_homes_beats_areas_at_the_same_number_of_homes(tmp_path):
    # Area A averages 0.28 (one very risky home); area B averages 0.20. Ten homes in total.
    homes = pd.DataFrame(
        {"msoa21cd": ["A"] * 5 + ["B"] * 5, "risk": [0.8, 0.2, 0.2, 0.1, 0.1, 0.2, 0.2, 0.2, 0.2, 0.2]}
    )
    path = tmp_path / "scored.parquet"
    homes.to_parquet(path)
    gain = targeting_gain(duckdb.connect(), path, share=0.1)
    assert gain["share_inspected"] == 10
    assert gain["homes"] == 33.3  # the single riskiest home holds 0.8 of 2.4 expected cases
    # A fifth of area A (half of all homes, 1.4 of 2.4 cases) finds a fifth of its cases
    assert gain["neighbourhoods"] == 11.7
