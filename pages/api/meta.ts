import { NextApiRequest, NextApiResponse } from 'next';

import { LEAGUES } from '../../data/league';
import { fetchMeta } from '../../lib/fetchMeta';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const cp = LEAGUES.find((league) => String(league.cp) === req.query.cp)?.cp;
  if (!cp) {
    return res.status(400).json({ error: 'Unknown league' });
  }

  const meta = await fetchMeta(
    cp,
    String(req.query.cup ?? ''),
    process.env.PVPOKE_DATA,
  );
  if (!meta)
    return res.status(502).json({ error: "Couldn't load PvPoke's rankings" });

  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400',
  );
  return res.status(200).json(meta);
}
