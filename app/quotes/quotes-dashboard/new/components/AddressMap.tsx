"use client";

export function AddressMap({ address }: { address: string }) {
  if (!address?.trim()) {
    return (
      <div className="w-full h-[260px] bg-gray-100 rounded border flex items-center justify-center text-sm text-gray-500">
        Select an address to show map
      </div>
    );
  }

  // Google maps embed without API key
  const src = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;

  return (
    <div className="w-full h-[260px] rounded border overflow-hidden bg-white">
      <iframe title="Property location" src={src} width="100%" height="100%" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </div>
  );
}
