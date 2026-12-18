# Fixed reference benchmark summary

Command: `node validation/benchmarks/run-comparison.cjs apps/api --mode both --suite reference --reps 21 --out validation/results-reference-fixed`

Full-engine rows (HiGHS available):

| Instance | Method | Status | Bars | Raw mm | Waste mm | Utilization | Median ms | Column iterations |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| I1 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 2 | 12,000 | 0 | 100% | 9.615700 | 0 |
| I2 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 2 | 18,000 | 1,000 | 94.44% | 8.913000 | 0 |
| I3 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 4 | 27,000 | 1,064 | 96.06% | 9.806100 | 0 |
| I4 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 1 | 12,000 | 0 | 100% | 7.056000 | 0 |
| I5 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 4 | 45,000 | 2,728 | 93.94% | 55.594100 | 0 |
| I6 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 2 | 18,000 | 2,991 | 83.38% | 0.470100 | 0 |
| I7 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 6 | 36,000 | 3,546 | 90.15% | 5.013700 | 0 |
| I8 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 5 | 42,000 | 3,552 | 91.54% | 12.250100 | 0 |

The internal comparison retained `PATTERN_INTEGER_SEARCH_FALLBACK` with the same plan metrics for all eight cases. The campaign also passed all four expected raw-stock/kerf rejection checks.
