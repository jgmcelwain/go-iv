import { CPMs } from '../../data/cpm';
import { PokemonStats } from '../../data/pokedex';

export const getHP = (sta: number, cpm: number) =>
  Math.max(10, Math.floor(sta * cpm));

export function getStats(
  atk: PokemonStats['atk'],
  def: PokemonStats['def'],
  sta: PokemonStats['sta'],
  level: number,
): PokemonStats {
  const cpmIndex = (level - 1) * 2;
  const cpm = CPMs[cpmIndex];

  return {
    atk: atk * cpm,
    def: def * cpm,
    sta: getHP(sta, cpm),
  };
}
