export function isActiveNavPath(pathname: string, menuPath: string) {
  const current = pathname.replace(/\/+$/, "") || "/";
  const target = `/${menuPath.replace(/^\/+|\/+$/g, "")}`;

  if (target === "/") return current === "/";
  if (target === "/lottery") {
    return current === target || current.startsWith("/lottery/") || current.startsWith("/lottery-details/");
  }

  return current === target || current.startsWith(`${target}/`);
}
