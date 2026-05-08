export type QuotePhotoRecord = {
  id: string;
  quoteId: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  createdAt: string;
};

export async function uploadQuotePhotos(
  quoteId: string,
  files: File[]
): Promise<QuotePhotoRecord[]> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotes/${encodeURIComponent(quoteId)}/photos`;

  const fd = new FormData();
  for (const f of files) {
    fd.append("photos", f);
  }

  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upload quote photos failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function getQuotePhotos(
  quoteId: string
): Promise<QuotePhotoRecord[]> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotes/${encodeURIComponent(quoteId)}/photos`;

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Get quote photos failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function deleteQuotePhoto(
  quoteId: string,
  photoId: string
): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotes/${encodeURIComponent(quoteId)}/photos/${encodeURIComponent(photoId)}`;

  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Delete quote photo failed (${res.status}): ${text}`);
  }
}

export async function updateQuoteDescription(
  quoteId: string,
  description: string
): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotes/${encodeURIComponent(quoteId)}/description`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Update quote description failed (${res.status}): ${text}`);
  }
}
