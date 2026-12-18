# HiGHS adapter investigation

Date: 2026-12-10 (Africa/Tunis)

## Finding

HiGHS is installed and loads successfully in the application environment:

- package: `highs@1.15.3`
- runtime: `1.15.1`
- `createModel`: available
- adapter `available()`: `true`

The fallback is caused by an adapter API mismatch, not by HiGHS availability or by an infeasible benchmark model.

In `apps/api/src/faconnage/highs-cutting-solver.ts:109`, `addPatternColumn()` calls `model.getNumCol()`. The HiGHS JavaScript model returned by `highs@1.15.3` does not expose `getNumCol`; the call throws:

```text
TypeError: model.getNumCol is not a function
```

Both `solveIntegerMaster()` and `solveRestrictedMasterLp()` catch this exception and return `null`. `CuttingOptimizer` therefore receives no HiGHS solution and executes its legitimate fallback path. Its diagnostics currently report `solver: "HIGHS"` from availability, even though the selected method is a fallback; that is the diagnostic ambiguity observed in the benchmark output.

## Evidence

The benchmark-only diagnostic run through the actual adapter reported:

```json
{
  "available": true,
  "integerMasterReturned": false,
  "lpReturned": false
}
```

The same model construction reproduced the exception before solving. A benchmark-only reproduction that replaces `getNumCol()` with a local column counter solved both models successfully:

- MIP: status `optimal`, counts `[0, 2, 0]`, objective `60002`, warnings `[]`
- LP: status `optimal`, row duals `[15000.5, 15000.5]`, objective `60002`, warnings `[]`

This confirms that the installed HiGHS runtime and the model formulation can solve the minimal cutting problem.

## Column-generation activation

`CuttingOptimizer` enters column generation when HiGHS is available, no stock quantity limit is supplied, and either the exhaustive pattern set is truncated or the exhaustive MIP remains in `HEURISTIC` status (`cutting-optimizer.ts:172`). The adapter exception occurs on the first restricted-master LP construction, so the loop exits with:

- `columnGenerationIterations: 0`
- `columnGenerationConverged: false`

For extended instances with truncated exhaustive patterns, column generation is selected by the activation condition but fails at that first LP call for the same reason.

## Proposed correction (not applied in this investigation)

Track the column index in `addPatternColumn()` (or use the supported model dimension API) instead of calling the missing `getNumCol()` method. Preserve the existing fallback behavior. After that correction, expose the adapter exception/status in benchmark-only diagnostics or make the production diagnostic distinguish solver availability from solver invocation/resolution.

No production source, optimization engine, Prisma schema, migration, PFE report, or benchmark protocol was modified for this investigation.
