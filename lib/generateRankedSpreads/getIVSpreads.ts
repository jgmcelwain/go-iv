import { PokemonIVs } from '../../data/pokedex';
import { IV } from '../../data/iv';
import { IVFloor } from '../../data/ivFloor';

export function forEachIVSpread(
  floor: IVFloor,
  visit: (ivs: PokemonIVs) => void,
) {
  for (let atk: IV = floor as IV; atk <= 15; atk++) {
    for (let def: IV = floor as IV; def <= 15; def++) {
      for (let sta: IV = floor as IV; sta <= 15; sta++) {
        visit({ atk, def, sta });
      }
    }
  }
}
