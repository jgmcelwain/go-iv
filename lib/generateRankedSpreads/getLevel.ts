import { CPMs } from '../../data/cpm';
import { LeagueCPCap } from '../../data/league';
import { LevelCapNumber } from '../../data/levelCap';

// CP is floored, so the next whole CP sets the exclusive limit on attack² × defense × stamina.
const cpLimits = (cap: LeagueCPCap) =>
  CPMs.map((cpm) => (100 * (cap + 1) ** 2) / cpm ** 4);

export const limitsByCap = {
  500: cpLimits(500),
  1500: cpLimits(1500),
  2500: cpLimits(2500),
  10000: CPMs.map(() => Infinity),
};

export function getLevel(
  atk: number,
  def: number,
  sta: number,
  maxCP: LeagueCPCap,
  maxLevel: LevelCapNumber,
) {
  if (maxCP === 10000) return maxLevel;

  const limits = limitsByCap[maxCP];
  const weight = atk * atk * def * sta;
  let low = 0;
  let high = (maxLevel - 1) * 2;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (weight < limits[mid]) low = mid;
    else high = mid - 1;
  }
  return 1 + low / 2;
}
