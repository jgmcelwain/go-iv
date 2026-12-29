export function isPokemonList(ids: unknown): ids is string[] {
  return (
    Array.isArray(ids) &&
    ids.every((id) => typeof id === 'string' && id.length > 0)
  );
}
