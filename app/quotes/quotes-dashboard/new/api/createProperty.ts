export type CreateContactDto = {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  contractFor: string;
  unitNumber: string;
  phoneNumber: string;
  organisation?: string;
  inviteToSamePage: boolean;
};

export type CreatePropertyDto = {
  tenantId: string;
  address: string;
  postalAddress?: string;
  sameAsAbove?: boolean;
  ccInvoicesTo: string;
  invoiceFreq: string;
  propertyType: string;
  sp: string;
  persons: CreateContactDto[];
};

export async function createProperty(dto: CreatePropertyDto) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL!;
  const res = await fetch(`${baseUrl}/properties`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Create property failed (${res.status}): ${text}`);
  }
  return res.json(); // returns created property (id, address, etc.)
}
