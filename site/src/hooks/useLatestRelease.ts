import { useEffect, useMemo, useState } from "react";

export const REPO = "kemalozyon/bilkent-asistan";
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_LATEST_URL = `${REPO_URL}/releases/latest`;
export const UV_INSTALL_URL = "https://docs.astral.sh/uv/getting-started/installation/";

export type AssetKey =
  | "mac-arm"
  | "mac-intel"
  | "win"
  | "linux"
  | "linux-deb"
  | "mcpb";

export type RecommendedOs = "mac-arm" | "win" | "linux" | null;

export const OS_LABEL: Record<Exclude<RecommendedOs, null>, string> = {
  "mac-arm": "macOS",
  win: "Windows",
  linux: "Linux",
};

const ASSET_MATCHERS: Record<AssetKey, RegExp> = {
  "mac-arm": /aarch64\.dmg$/i,
  "mac-intel": /x64\.dmg$/i,
  win: /setup\.exe$/i,
  linux: /\.AppImage$/i,
  "linux-deb": /\.deb$/i,
  mcpb: /\.mcpb$/i,
};

interface GitHubAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  assets?: GitHubAsset[];
}

export function detectRecommendedOs(): RecommendedOs {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "win";
  if (/Mac OS X|Macintosh/i.test(ua)) return "mac-arm";
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return null;
}

export function useLatestRelease() {
  const recOs = useMemo(() => detectRecommendedOs(), []);
  const [assetUrls, setAssetUrls] = useState<Partial<Record<AssetKey, string>>>({});

  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<GitHubRelease>) : null))
      .then((rel) => {
        if (!rel || !Array.isArray(rel.assets)) return;
        const resolved: Partial<Record<AssetKey, string>> = {};
        (Object.keys(ASSET_MATCHERS) as AssetKey[]).forEach((key) => {
          const match = rel.assets!.find((asset) => ASSET_MATCHERS[key].test(asset.name));
          if (match?.browser_download_url) {
            resolved[key] = match.browser_download_url;
          }
        });
        setAssetUrls(resolved);
      })
      .catch(() => {
        // Fallback to releases/latest page
      });

    return () => controller.abort();
  }, []);

  const getDownloadUrl = (key: AssetKey) => assetUrls[key] ?? RELEASES_LATEST_URL;
  const recommendedUrl = recOs ? assetUrls[recOs] : undefined;
  const heroHref =
    recommendedUrl && recommendedUrl.includes("/download/") ? recommendedUrl : "#kurulum";

  return {
    recOs,
    osLabel: recOs ? OS_LABEL[recOs] : null,
    getDownloadUrl,
    heroHref,
  };
}
