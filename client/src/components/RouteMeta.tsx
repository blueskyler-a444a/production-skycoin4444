import { useEffect } from "react";
import { useLocation } from "wouter";
import { OG_IMAGE_PATH, routeMetaForPath } from "@shared/route-meta";
import { jsonLdForPath } from "@shared/seo";

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function RouteMeta() {
  const [location] = useLocation();

  useEffect(() => {
    const meta = routeMetaForPath(location);
    const origin = window.location.origin;
    const path = location.split("?")[0] || "/";
    const url = `${origin}${path === "/" ? "/" : path}`;
    const image = `${origin}${OG_IMAGE_PATH}`;
    document.title = meta.title;
    upsertMeta("name", "description", meta.description);
    upsertMeta("property", "og:title", meta.title);
    upsertMeta("property", "og:description", meta.description);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:image", image);
    upsertMeta("name", "twitter:title", meta.title);
    upsertMeta("name", "twitter:description", meta.description);
    upsertMeta("name", "twitter:image", image);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "robots", meta.robots ?? "index, follow");
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", url);
    let jsonLd = document.head.querySelector('script[type="application/ld+json"]');
    if (!jsonLd) {
      jsonLd = document.createElement("script");
      jsonLd.setAttribute("type", "application/ld+json");
      document.head.appendChild(jsonLd);
    }
    jsonLd.textContent = JSON.stringify(jsonLdForPath(path, origin, meta));
  }, [location]);

  return null;
}
