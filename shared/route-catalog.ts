import { assignRouteToHub, type HubId } from "./ecosystem-hubs";

export type CatalogRoute = {
  path: string;
  hub: HubId;
};

export function catalogRoutesFromAppSource(appSource: string): CatalogRoute[] {
  const paths = [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1]);
  const unique = [...new Set(paths)].filter((path) => !path.includes(":"));
  return unique.map((path) => ({ path, hub: assignRouteToHub(path) }));
}

export function crawlPassRate(routes: CatalogRoute[], resolves: (path: string) => boolean): {
  total: number;
  passed: number;
  rate: number;
} {
  const total = routes.length;
  const passed = routes.filter((route) => resolves(route.path)).length;
  return { total, passed, rate: total === 0 ? 0 : passed / total };
}
