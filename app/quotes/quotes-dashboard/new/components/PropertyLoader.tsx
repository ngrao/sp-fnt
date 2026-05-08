"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuoteForm } from "./QuotesFormContext"; // adjust path

export function PropertiesLoader() {
  const sp = useSearchParams();
  const tenantId = sp.get("tenantId") || "";
  const { reloadProperties } = useQuoteForm();

  useEffect(() => {
    console.log("tenantId from URL =", tenantId);
    if (tenantId) reloadProperties(tenantId);
  }, [tenantId]);

  return null;
}
