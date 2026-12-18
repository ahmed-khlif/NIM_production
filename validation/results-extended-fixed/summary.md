# Fixed extended benchmark summary

Command: `node validation/benchmarks/run-comparison.cjs apps/api --mode both --suite extended --reps 3 --out validation/results-extended-fixed`

Full-engine rows (HiGHS available):

| Instance | Method | Status | Bars | Raw mm | Waste mm | Utilization | Median ms | Column iterations |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E1 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 12 | 144,000 | 8,775 | 93.91% | 34.530700 | 0 |
| E2 | HIGHS_MILP_EXHAUSTIVE | OPTIMAL | 18 | 213,000 | 1,640 | 99.23% | 11.668400 | 0 |
| E3 | COLUMN_GENERATION_MILP | FEASIBLE | 16 | 156,000 | 3,648 | 97.66% | 1,723.292000 | 19 |
| E4 | COLUMN_GENERATION_MILP | FEASIBLE | 32 | 327,000 | 2,040 | 99.38% | 15,137.762200 | 19 |

Column generation converged on E3 and E4. The internal comparison retained `PATTERN_INTEGER_SEARCH_FALLBACK` for E1/E2 and `BEST_FIT_DECREASING_FALLBACK` for E3/E4. The campaign also passed all four expected raw-stock/kerf rejection checks.
