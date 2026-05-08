/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { useEffect, useState } from "react";

function isMobileOrTablet() {
  // @ts-expect-error
  const uaMobile = navigator.userAgentData?.mobile === true;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const smallScreen = window.matchMedia("(max-width: 1024px)").matches;
  const ua = navigator.userAgent || "";
  const isIPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  return uaMobile || isIPadOS || (coarsePointer && smallScreen);
}

export default function ManifestLink() {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    setHref(isMobileOrTablet() ? "/manifest.mobile.webmanifest" : "/manifest.desktop.webmanifest");
  }, []);

  if (!href) return null;

  return <link rel="manifest" href={href} />;
}
