import { compare, hash } from 'bcryptjs';

const BCRYPT_COST = 12;

// One cached dummy hash per scope so unknown emails cost the same bcrypt
// work as a wrong password — response timing can't enumerate accounts.
const dummyHashes = new Map<string, Promise<string>>();

function getDummyHash(scope: string): Promise<string> {
  let pending = dummyHashes.get(scope);
  if (!pending) {
    pending = hash(`login-timing-equaliser:${scope}`, BCRYPT_COST);
    dummyHashes.set(scope, pending);
  }
  return pending;
}

export function hashPassword(plain: string): Promise<string> {
  return hash(plain, BCRYPT_COST);
}

/** Compare against the stored hash, falling back to a cached dummy hash
 *  when none exists. Scope isolates user vs admin timing pools. */
export async function verifyPassword(
  plain: string,
  storedHash: string | null | undefined,
  scope: string,
): Promise<boolean> {
  return compare(plain, storedHash ?? (await getDummyHash(scope)));
}
