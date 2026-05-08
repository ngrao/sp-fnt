export async function uploadImages(files: File[]) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const form = new FormData();
  for (const f of files) form.append("files", f);

  const res = await fetch(`${apiUrl}/uploads/images`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || "Failed to upload images");
  }

  const data = await res.json();
  return (data?.urls || []) as string[];
}
