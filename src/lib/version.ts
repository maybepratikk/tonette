/** Whether it's a version that's out. One that's still a trial isn't. */
export const isVersion = (version: unknown): version is string =>
  typeof version === "string" && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version);

/** Whether a version comes after another. */
export function after(version: unknown, than: string) {
  if (!isVersion(version)) return false;
  const other = than.split(".").map(Number);
  const by = version.split(".").map((part, i) => Number(part) - other[i]);
  return (by.find((part) => part !== 0) ?? 0) > 0;
}
