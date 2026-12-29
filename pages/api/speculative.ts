import { get } from '@vercel/edge-config';
import type { NextApiRequest, NextApiResponse } from 'next';
import { isPokemonList } from '../../lib/speculative';

export default async function handler(
  _req: NextApiRequest,
  res: NextApiResponse,
) {
  // `get` throws straight away when Edge Config isn't set up, so chain it.
  const ids = await Promise.resolve()
    .then(() => get('speculative_ids'))
    .catch(() => undefined);
  if (!isPokemonList(ids)) return res.status(503).end();

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400',
  );
  return res.json(ids);
}
