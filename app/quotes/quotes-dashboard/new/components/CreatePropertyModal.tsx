/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useQuoteForm } from "./QuotesFormContext";
import { useEffect, useMemo, useRef, useState } from "react";
import { useJsApiLoader } from "@react-google-maps/api";
import { createProperty, CreateContactDto } from "../api/createProperty";

const GOOGLE_MAPS_LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];

type Props = {
  tenantId: string;
  onCreated?: (created: { id: string; address: string }) => void;
  mode?: "modal" | "inline";
  onDone?: () => void;
};

const emptyPerson = (): CreateContactDto => ({
  email: "",
  firstName: "",
  lastName: "",
  role: "",
  contractFor: "All",
  unitNumber: "",
  phoneNumber: "",
  organisation: "",
  inviteToSamePage: false,
});

export function CreatePropertyModal({ tenantId, onCreated, mode = "inline", onDone }: Props) {
  const { setQuotesStep } = useQuoteForm();
  const { isCreatePropertyOpen, setIsCreatePropertyOpen } = useQuoteForm();

  const { reloadProperties, setAddress, setPropertyId } = useQuoteForm() as any;

  const [address, setAddressLocal] = useState("");
  const [postalAddress, setPostalAddress] = useState("");
  const [sameAsAbove, setSameAsAbove] = useState(true);

  const [ccInvoicesTo, setCcInvoicesTo] = useState("");
  const [invoiceFreq, setInvoiceFreq] = useState("Daily");
  const [propertyType, setPropertyType] = useState("Strata Plan");
  const [sp, setSp] = useState("");
  const [persons, setPersons] = useState<CreateContactDto[]>([emptyPerson()]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isLoaded: googleMapsLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  const addressInputRef = useRef<HTMLInputElement>(null);
  const postalInputRef = useRef<HTMLInputElement>(null);

  const addressAutocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const postalAutocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const finalPostalAddress = useMemo(() => (sameAsAbove ? address : postalAddress), [sameAsAbove, address, postalAddress]);

  const teardownAddressAutocomplete = () => {
    if (!window.google?.maps?.event) return;
    if (addressAutocompleteRef.current) {
      window.google.maps.event.clearInstanceListeners(addressAutocompleteRef.current);
      addressAutocompleteRef.current = null;
    }
  };

  const teardownPostalAutocomplete = () => {
    if (!window.google?.maps?.event) return;
    if (postalAutocompleteRef.current) {
      window.google.maps.event.clearInstanceListeners(postalAutocompleteRef.current);
      postalAutocompleteRef.current = null;
    }
  };

  useEffect(() => {
    if (!googleMapsLoaded) return;

    const el = addressInputRef.current;
    if (!el) return;

    if (!window.google?.maps?.places) return;

    if (!addressAutocompleteRef.current) {
      const ac = new window.google.maps.places.Autocomplete(el, {
        types: ["address"],
        componentRestrictions: { country: "au" },
        fields: ["formatted_address", "geometry"],
      });

      ac.addListener("place_changed", () => {
        const place = ac.getPlace();
        if (place?.formatted_address) setAddressLocal(place.formatted_address);
      });

      addressAutocompleteRef.current = ac;
    }

    return () => teardownAddressAutocomplete();
  }, [googleMapsLoaded]);

  useEffect(() => {
    if (!googleMapsLoaded) return;

    if (sameAsAbove) {
      teardownPostalAutocomplete();
      return;
    }

    const el = postalInputRef.current;
    if (!el) return;
    if (!window.google?.maps?.places) return;

    if (!postalAutocompleteRef.current) {
      const ac = new window.google.maps.places.Autocomplete(el, {
        types: ["address"],
        componentRestrictions: { country: "au" },
        fields: ["formatted_address", "geometry"],
      });

      ac.addListener("place_changed", () => {
        const place = ac.getPlace();
        if (place?.formatted_address) setPostalAddress(place.formatted_address);
      });

      postalAutocompleteRef.current = ac;
    }

    return () => teardownPostalAutocomplete();
  }, [googleMapsLoaded, sameAsAbove]);

  const updatePerson = (idx: number, patch: Partial<CreateContactDto>) =>
    setPersons((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));

  const addPerson = () => setPersons((prev) => [...prev, emptyPerson()]);
  const removePerson = (idx: number) => setPersons((prev) => prev.filter((_, i) => i !== idx));

  const validate = () => {
    if (!tenantId) return "Missing tenantId";
    if (!address.trim()) return "Address is required";
    if (!ccInvoicesTo.trim()) return "CC Invoices To is required";
    if (!invoiceFreq.trim()) return "Invoice Frequency is required";
    if (!propertyType.trim()) return "Property Type is required";
    if (!sp.trim()) return "SP is required";

    for (let i = 0; i < persons.length; i++) {
      const p = persons[i];
      if (!p.email.trim()) return `Person ${i + 1}: Email is required`;
      if (!p.firstName.trim()) return `Person ${i + 1}: First Name is required`;
      if (!p.lastName.trim()) return `Person ${i + 1}: Last Name is required`;
      if (!p.role.trim()) return `Person ${i + 1}: Role is required`;
      if (!p.contractFor.trim()) return `Person ${i + 1}: Contract for is required`;
      if (!p.unitNumber.trim()) return `Person ${i + 1}: Unit Number is required`;
      if (!p.phoneNumber.trim()) return `Person ${i + 1}: Phone Number is required`;
      if (!p.organisation?.trim()) return `Person ${i + 1}: Organisation is required`;
    }
    return null;
  };

  const handleCreate = async () => {
    const msg = validate();
    if (msg) return setError(msg);

    setSaving(true);
    setError(null);

    try {
      const created = await createProperty({
        tenantId,
        address: address.trim(),
        postalAddress: finalPostalAddress?.trim() || undefined,
        sameAsAbove,
        ccInvoicesTo: ccInvoicesTo.trim(),
        invoiceFreq,
        propertyType,
        sp: sp.trim(),
        persons,
      });

      await reloadProperties?.(tenantId);

      // ✅ Make quote form select the new property
      setPropertyId?.(created.id);
      setAddress(created.address ?? address.trim());

      onCreated?.({ id: created.id, address: created.address ?? address.trim() });

      close?.(); // inline mode: go back
    } catch (e: any) {
      setError(e?.message || "Failed to create property");
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    setQuotesStep("form");
    setIsCreatePropertyOpen(false);
  };
  return (
    <>
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-sm font-semibold mb-3">Property Info</div>

            <label className="block text-sm text-gray-700 mb-3">
              Address <span className="text-red-500">*</span>
              <input
                ref={addressInputRef}
                type="text"
                value={address}
                onChange={(e) => setAddressLocal(e.target.value)}
                placeholder="Start typing address..."
                className="mt-1 w-full border rounded px-3 py-2"
              />
            </label>

            <label className="block text-sm text-gray-700 mb-2">
              Postal Address
              <input
                ref={postalInputRef}
                type="text"
                value={sameAsAbove ? address : postalAddress}
                onChange={(e) => setPostalAddress(e.target.value)}
                disabled={sameAsAbove}
                placeholder="Start typing postal..."
                autoComplete="off"
                className="mt-1 w-full border rounded px-3 py-2"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-700 mb-4">
              <input type="checkbox" checked={sameAsAbove} onChange={(e) => setSameAsAbove(e.target.checked)} />
              As above
            </label>

            <label className="block text-sm text-gray-700 mb-3">
              CC Invoices To <span className="text-red-500">*</span>
              <input
                className="mt-1 w-full border rounded px-3 py-2"
                value={ccInvoicesTo}
                onChange={(e) => setCcInvoicesTo(e.target.value)}
              />
            </label>

            <label className="block text-sm text-gray-700 mb-3">
              Invoice Freq. <span className="text-red-500">*</span>
              <select className="mt-1 w-full border rounded px-3 py-2" value={invoiceFreq} onChange={(e) => setInvoiceFreq(e.target.value)}>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Fortnightly">Fortnightly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-gray-700">
                Property Type <span className="text-red-500">*</span>
                <select
                  className="mt-1 w-full border rounded px-3 py-2"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  <option value="Strata Plan">Strata Plan</option>
                  <option value="Company Title">Company Title</option>
                  <option value="Community">Community</option>
                </select>
              </label>

              <label className="block text-sm text-gray-700">
                SP <span className="text-red-500">*</span>
                <input
                  className="mt-1 w-full border rounded px-3 py-2"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={sp}
                  onChange={(e) => setSp(e.target.value.replace(/\D+/g, ""))}
                />
              </label>
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold mb-3">Person Info</div>

            {persons.map((p, idx) => (
              <div key={idx} className="border rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm font-semibold">Person {idx + 1}</div>
                  {persons.length > 1 && (
                    <button type="button" onClick={() => removePerson(idx)} className="text-sm text-red-600 hover:underline">
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <label className="text-sm text-gray-700">
                    Email <span className="text-red-500">*</span>
                    <input
                      className="mt-1 w-full border rounded px-3 py-2"
                      value={p.email}
                      onChange={(e) => updatePerson(idx, { email: e.target.value })}
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-sm text-gray-700">
                      First Name <span className="text-red-500">*</span>
                      <input
                        className="mt-1 w-full border rounded px-3 py-2"
                        value={p.firstName}
                        onChange={(e) => updatePerson(idx, { firstName: e.target.value })}
                      />
                    </label>

                    <label className="text-sm text-gray-700">
                      Last Name <span className="text-red-500">*</span>
                      <input
                        className="mt-1 w-full border rounded px-3 py-2"
                        value={p.lastName}
                        onChange={(e) => updatePerson(idx, { lastName: e.target.value })}
                      />
                    </label>
                  </div>

                  <label className="text-sm text-gray-700">
                    Role <span className="text-red-500">*</span>
                    <input
                      className="mt-1 w-full border rounded px-3 py-2"
                      value={p.role}
                      onChange={(e) => updatePerson(idx, { role: e.target.value })}
                    />
                  </label>

                  <label className="text-sm text-gray-700">
                    Contract for <span className="text-red-500">*</span>
                    <select
                      className="mt-1 w-full border rounded px-3 py-2"
                      value={p.contractFor}
                      onChange={(e) => updatePerson(idx, { contractFor: e.target.value })}
                    >
                      <option value="All">All</option>
                      <option value="Gardening">Gardening</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical">Electrical</option>
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-sm text-gray-700">
                      Unit Number <span className="text-red-500">*</span>
                      <input
                        className="mt-1 w-full border rounded px-3 py-2"
                        value={p.unitNumber}
                        onChange={(e) => updatePerson(idx, { unitNumber: e.target.value })}
                      />
                    </label>

                    <label className="text-sm text-gray-700">
                      Phone Number <span className="text-red-500">*</span>
                      <input
                        className="mt-1 w-full border rounded px-3 py-2"
                        value={p.phoneNumber}
                        onChange={(e) => updatePerson(idx, { phoneNumber: e.target.value })}
                      />
                    </label>
                  </div>

                  <label className="text-sm text-gray-700">
                    Organisation <span className="text-red-500">*</span>
                    <input
                      className="mt-1 w-full border rounded px-3 py-2"
                      value={p.organisation || ""}
                      onChange={(e) => updatePerson(idx, { organisation: e.target.value })}
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={p.inviteToSamePage}
                      onChange={(e) => updatePerson(idx, { inviteToSamePage: e.target.checked })}
                    />
                    Invite this person to SamePage
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && <div className="pt-3 text-sm text-red-600">{error}</div>}

        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={close} className="px-4 py-2 rounded border border-grey-600 text-grey-700" disabled={saving}>
            Back
          </button>

          <button type="button" onClick={handleCreate} className="px-4 py-2 rounded bg-blue-600 text-white" disabled={saving}>
            {saving ? "Creating..." : "Create Contact"}
          </button>
        </div>
      </div>
    </>
  );
}
