import { Candidate } from '.';
import { setCookie } from 'nookies';

export function cacheCandidate(candidate: Candidate) {
  setCookie(
    {},
    'candidate',
    JSON.stringify({ ...candidate, species: { id: candidate.species.id } }),
    {
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    },
  );
}
