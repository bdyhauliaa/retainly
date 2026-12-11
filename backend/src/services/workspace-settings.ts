import { DEFAULT_SETTINGS, type WorkspaceSettings } from "../db/schema";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Menyatukan settings dari database dengan default, sekaligus menjaga nilai
 * lama atau rusak agar tetap berada di rentang yang aman.
 */
export function normalizeSettings(
  value: Partial<WorkspaceSettings> | null | undefined
): WorkspaceSettings {
  const churnMultiplier = Number(value?.churnMultiplier);
  const clvMargin = Number(value?.clvMargin);
  const clvLifespanMonths = Number(value?.clvLifespanMonths);

  return {
    churnMultiplier:
      Number.isFinite(churnMultiplier) && churnMultiplier >= 1
        ? clamp(churnMultiplier, 1, 10)
        : DEFAULT_SETTINGS.churnMultiplier,
    clvMargin:
      Number.isFinite(clvMargin) && clvMargin >= 0
        ? clamp(clvMargin, 0, 1)
        : DEFAULT_SETTINGS.clvMargin,
    clvLifespanMonths:
      Number.isFinite(clvLifespanMonths) && clvLifespanMonths >= 1
        ? clamp(Math.round(clvLifespanMonths), 1, 60)
        : DEFAULT_SETTINGS.clvLifespanMonths,
  };
}
