import { describe, expect, it, vi } from "vitest";
import {
  HighsCuttingSolver,
  type SolverPattern,
} from "../src/faconnage/highs-cutting-solver";
import { CuttingOptimizer } from "../src/faconnage/cutting-optimizer";

function pattern(rawLengthMm: number, cuts: number[], usedLengthMm: number): SolverPattern {
  return {
    rawLengthMm,
    cuts,
    usedLengthMm,
    wasteMm: rawLengthMm - usedLengthMm,
  };
}

function producedQuantities(patterns: SolverPattern[], counts: number[]): number[] {
  return patterns[0].cuts.map((_, pieceIndex) =>
    patterns.reduce((sum, current, patternIndex) => sum + current.cuts[pieceIndex] * (counts[patternIndex] ?? 0), 0),
  );
}

describe("HighsCuttingSolver", () => {
  it("solves an exact stock-limited MIP with sequential zero-based columns", async () => {
    const solver = new HighsCuttingSolver();
    const patterns = [
      pattern(6_000, [1, 1, 0], 4_206),
      pattern(6_000, [0, 0, 1], 1_203),
      pattern(6_000, [0, 1, 0], 1_803),
    ];

    const result = await solver.solveIntegerMaster(
      [
        { lengthMm: 2_400, quantity: 1 },
        { lengthMm: 1_800, quantity: 1 },
        { lengthMm: 1_200, quantity: 1 },
      ],
      patterns,
      [1, 2, 2],
      12,
      [{ lengthMm: 6_000, quantity: 2 }],
    );

    expect(result).not.toBeNull();
    expect(result?.feasible).toBe(true);
    expect(result?.optimal).toBe(true);
    expect(result?.counts).toHaveLength(patterns.length);
    expect(producedQuantities(patterns, result?.counts ?? [])).toEqual([1, 1, 1]);
  });

  it("solves the restricted master LP and returns row duals", async () => {
    const solver = new HighsCuttingSolver();
    const result = await solver.solveRestrictedMasterLp(
      [
        { lengthMm: 2_400, quantity: 1 },
        { lengthMm: 1_800, quantity: 1 },
      ],
      [
        pattern(6_000, [1, 0], 2_403),
        pattern(6_000, [0, 1], 1_803),
      ],
      [1, 1],
    );

    expect(result).not.toBeNull();
    expect(result?.optimal).toBe(true);
    expect(result?.rowDuals).toHaveLength(2);
    expect(result?.objectiveValue).toBe(2);
  });
});

describe("CuttingOptimizer with the HiGHS adapter", () => {
  it("keeps kerf and raw-stock limits while selecting an exact HiGHS plan", async () => {
    const optimizer = new CuttingOptimizer();
    const result = await optimizer.optimize({
      profile: "IPE200",
      kerfMm: 3,
      requirements: [
        { lengthMm: 2_400, quantity: 1 },
        { lengthMm: 1_800, quantity: 2 },
      ],
      rawLengths: [{ lengthMm: 6_000, quantity: 2 }],
    });

    expect(result.status).toBe("OPTIMAL");
    expect(result.diagnostics.method).toBe("HIGHS_MILP_EXHAUSTIVE");
    expect(result.diagnostics.solver).toBe("HIGHS");
    expect(result.requirementSummary).toEqual([
      { lengthMm: 2_400, requestedQuantity: 1, producedQuantity: 1 },
      { lengthMm: 1_800, requestedQuantity: 2, producedQuantity: 2 },
    ]);
    expect(result.totalBars).toBeLessThanOrEqual(2);
    for (const bar of result.bars) {
      const used = bar.cuts.reduce((sum, cut) => sum + (cut.lengthMm + 3) * cut.quantity, 0);
      expect(bar.usedLengthMm).toBe(used);
      expect(used).toBeLessThanOrEqual(bar.rawLengthMm);
    }
  });

  it("labels an injected adapter failure as an internal fallback", async () => {
    const optimizer = new CuttingOptimizer();
    const failedSolver = {
      available: vi.fn().mockResolvedValue(true),
      solveIntegerMaster: vi.fn().mockResolvedValue(null),
      solveRestrictedMasterLp: vi.fn().mockResolvedValue(null),
    };
    (optimizer as unknown as { highs: typeof failedSolver }).highs = failedSolver;

    const result = await optimizer.optimize({
      profile: "IPE200",
      kerfMm: 3,
      requirements: [{ lengthMm: 2_400, quantity: 1 }],
      rawLengths: [{ lengthMm: 6_000 }],
    });

    expect(result.diagnostics.method).toBe("PATTERN_INTEGER_SEARCH_FALLBACK");
    expect(result.diagnostics.solver).toBe("INTERNAL");
    expect(failedSolver.available).toHaveBeenCalledOnce();
    expect(failedSolver.solveIntegerMaster).toHaveBeenCalledTimes(2);
    expect(failedSolver.solveRestrictedMasterLp).toHaveBeenCalledOnce();
  });

  it("activates column generation when exhaustive patterns are truncated", async () => {
    const optimizer = new CuttingOptimizer();
    const result = await optimizer.optimize({
      profile: "COLUMN_GENERATION",
      kerfMm: 3,
      requirements: Array.from({ length: 8 }, (_, index) => ({
        lengthMm: 200 + index * 37,
        quantity: 40,
      })),
      rawLengths: [{ lengthMm: 6_000 }, { lengthMm: 9_000 }, { lengthMm: 12_000 }],
    });

    expect(result.diagnostics.exhaustivePatternSet).toBe(false);
    expect(result.diagnostics.columnGenerationIterations).toBeGreaterThan(0);
    expect(result.diagnostics.columnGenerationConverged).toBe(true);
    expect(result.diagnostics.method).toBe("COLUMN_GENERATION_MILP");
    expect(result.requirementSummary.every((item) => item.requestedQuantity === item.producedQuantity)).toBe(true);
  });
});
