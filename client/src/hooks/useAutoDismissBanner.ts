import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Banner } from "../types/user";

const bannerDuration = 7000;

export function useAutoDismissBanner(
  banner: Banner | null,
  setBanner: Dispatch<SetStateAction<Banner | null>>,
): void {
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), bannerDuration);
    return () => window.clearTimeout(timer);
  }, [banner, setBanner]);
}
