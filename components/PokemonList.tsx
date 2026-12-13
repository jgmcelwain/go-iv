import { memo } from 'react';

export const PokemonList = memo(function PokemonList({
  id,
  pokemon,
}: {
  id: string;
  pokemon: readonly { id: string; name: string }[];
}) {
  return (
    <datalist id={id}>
      {pokemon.map(({ id, name }) => (
        <option key={id} value={name} />
      ))}
    </datalist>
  );
});
