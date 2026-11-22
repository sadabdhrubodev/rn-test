/** Strip the password hash before a DB row leaves the API. */
export function withoutPassword<T extends { password?: unknown }>(row: T): Omit<T, 'password'> {
  const { password: _dropped, ...rest } = row;
  return rest;
}
