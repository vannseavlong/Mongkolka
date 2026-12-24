/** True for a key inside `couples/<coupleId>/` that cannot climb out of it. */
export function isOwnKey(coupleId: string, key: string): boolean {
  return key.startsWith(`couples/${coupleId}/`) && !key.split("/").includes("..");
}
