/* eslint-disable @typescript-eslint/no-explicit-any */
// app/quotes/new/_api/saveQuoteDraft.ts  (keep name if you want, but it now creates quote)

export async function createQuote(dto: any) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp`; // ✅ matches @Controller("quotesApp") + @Post()

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Create quote failed (${res.status}): ${text}`);
  }

  return res.json();
}
