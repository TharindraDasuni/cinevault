export function safeNextPath(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.startsWith("/login") ||
    value.startsWith("/auth")
  ) {
    return "/";
  }
  return value;
}
