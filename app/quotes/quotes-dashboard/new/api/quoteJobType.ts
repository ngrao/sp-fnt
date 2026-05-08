/* eslint-disable @typescript-eslint/no-explicit-any */
// app/quotes/new/_api/quoteJobTypeBlocks.ts

export async function upsertProblem(args: { quoteId: string; jobType: string; data: any; files: File[] }) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/job-types/${encodeURIComponent(args.jobType)}/problem`;

  const fd = new FormData();
  fd.append("data", JSON.stringify(args.data || {}));
  for (const f of args.files || []) fd.append("files", f);

  const res = await fetch(url, { method: "PUT", body: fd });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upsert problem failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function upsertSolution(args: { quoteId: string; jobType: string; data: any }) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/job-types/${encodeURIComponent(args.jobType)}/solution`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args.data || {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upsert solution failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function replaceItems(args: { quoteId: string; jobType: string; data: any }) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/job-types/${encodeURIComponent(args.jobType)}/items`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args.data || {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Replace items failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function replaceExtras(args: { quoteId: string; jobType: string; data: any }) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/job-types/${encodeURIComponent(args.jobType)}/extras`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args.data || {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Replace extras failed (${res.status}): ${text}`);
  }

  return res.json();
}

/* ── Bulk APIs for multiple problems / solutions ── */

export async function saveAllProblems(args: {
  quoteId: string;
  problems: { name: string; description: string }[];
  filesMap: Map<number, File[]>;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/problems`;

  const fd = new FormData();
  fd.append("data", JSON.stringify({ problems: args.problems }));

  for (const [index, files] of args.filesMap.entries()) {
    for (const f of files) {
      fd.append(`files_${index}`, f);
    }
  }

  const res = await fetch(url, { method: "PUT", body: fd });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Save problems failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function saveAllSolutions(args: {
  quoteId: string;
  solutions: any[];
}) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const url = `${baseUrl}/quotesApp/${encodeURIComponent(args.quoteId)}/solutions`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ solutions: args.solutions }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Save solutions failed (${res.status}): ${text}`);
  }
  return res.json();
}
