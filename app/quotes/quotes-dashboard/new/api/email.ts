export async function sendQuoteEmail(payload: { to: string; subject: string; html: string; attachPdf?: boolean; pdfFileName?: string }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const res = await fetch(`${apiUrl}/email/send-quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(txt || "Failed to send email");
  }

  return res.json();
}
