"use client";

import React, { useState, useEffect, useRef } from "react";

const INITIAL_PROPERTY_FORM = {
  address: "",
  postalAddress: "",
  sameAsAbove: false,
  invoiceTo: "",
  invoiceFreq: "Daily",
  propertyType: "Strata Plan",
  sp: "",
};

const INITIAL_PERSON_FORM = {
  email: "",
  firstName: "",
  lastName: "",
  role: "",
  contractFor: "All",
  unitNumber: "",
  phoneNumber: "",
  inviteToSamePage: true,
};

export type PropertyResult = {
  id: string;
  address?: string;
  contact?: { id: string };
  [key: string]: unknown;
};

interface AddPropertyModalProps {
  open: boolean;
  onClose: () => void;
  tenantId: string | null;
  onSuccess: (property: PropertyResult) => void;
}

export default function AddPropertyModal({ open, onClose, tenantId, onSuccess }: AddPropertyModalProps) {
  const [propertyFormData, setPropertyFormData] = useState(INITIAL_PROPERTY_FORM);
  const [personFormData, setPersonFormData] = useState(INITIAL_PERSON_FORM);
  const [propertyErrors, setPropertyErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const autocompleteAddressRef = useRef<any>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setPropertyFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (name === "sameAsAbove" && checked) {
      setPropertyFormData((prev) => ({ ...prev, postalAddress: prev.address }));
    }
  };

  const handlePersonChange = (field: string, value: string) => {
    setPersonFormData((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setPropertyFormData(INITIAL_PROPERTY_FORM);
    setPersonFormData(INITIAL_PERSON_FORM);
    setPropertyErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPropertyErrors({});
    const errors: { [key: string]: string } = {};

    if (!propertyFormData.address) errors.address = "Address is required";
    if (!propertyFormData.invoiceTo) {
      errors.invoiceTo = "CC Invoices To is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(propertyFormData.invoiceTo)) {
      errors.invoiceTo = "Please enter a valid email address";
    }
    if (!personFormData.firstName) errors.person_firstName = "First Name is required";
    if (!personFormData.lastName) errors.person_lastName = "Last Name is required";
    if (!personFormData.email) {
      errors.person_email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personFormData.email)) {
      errors.person_email = "Please enter a valid email address";
    }
    if (!personFormData.phoneNumber) {
      errors.person_phoneNumber = "Phone Number is required";
    } else if (!/^04\d{2}\s?\d{3}\s?\d{3}$/.test(personFormData.phoneNumber.trim())) {
      errors.person_phoneNumber = "Phone number must start with 04 (e.g. 0491 570 159)";
    }
    if (!personFormData.role) errors.person_role = "Role is required";
    if (!personFormData.contractFor) errors.person_contractFor = "Contract for is required";

    if (Object.keys(errors).length > 0) {
      setPropertyErrors(errors);
      return;
    }

    if (!tenantId) return;
    setIsSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const payload = {
        address: propertyFormData.address,
        postalAddress: propertyFormData.postalAddress,
        sameAsAbove: propertyFormData.sameAsAbove,
        invoiceTo: propertyFormData.invoiceTo,
        invoiceFreq: propertyFormData.invoiceFreq,
        propertyType: propertyFormData.propertyType,
        sp: propertyFormData.sp,
        tenantId,
        persons: [personFormData],
      };

      const response = await fetch(`${apiUrl}/properties`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create property");
      }

      const result: PropertyResult = await response.json();
      setPropertyFormData(INITIAL_PROPERTY_FORM);
      setPersonFormData(INITIAL_PERSON_FORM);
      setPropertyErrors({});
      onSuccess(result);
      onClose();
      alert("Property created successfully!");
    } catch (error) {
      console.error("Property creation error:", error);
      alert(`Failed to create property: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!open) {
      if (autocompleteAddressRef.current && typeof google !== "undefined") {
        google.maps.event.clearInstanceListeners(autocompleteAddressRef.current);
        autocompleteAddressRef.current = null;
      }
      return;
    }

    const initAutocomplete = () => {
      if (typeof window === "undefined" || !window.google?.maps?.places || !addressInputRef.current) return false;
      try {
        if (autocompleteAddressRef.current) {
          google.maps.event.clearInstanceListeners(autocompleteAddressRef.current);
          autocompleteAddressRef.current = null;
        }
        const autocomplete = new google.maps.places.Autocomplete(addressInputRef.current, {
          componentRestrictions: { country: "au" },
          fields: ["formatted_address"],
          types: ["address"],
        });
        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place.formatted_address) {
            setPropertyFormData((prev) => ({ ...prev, address: place.formatted_address || "" }));
            setPropertyErrors((prev) => ({ ...prev, address: "" }));
          }
        });
        autocompleteAddressRef.current = autocomplete;
        return true;
      } catch {
        return false;
      }
    };

    let attempts = 0;
    const tryInit = () => {
      attempts++;
      if (initAutocomplete() || attempts >= 20) return;
      setTimeout(tryInit, 300);
    };
    const timer = setTimeout(tryInit, 100);
    return () => {
      clearTimeout(timer);
      if (autocompleteAddressRef.current && typeof google !== "undefined") {
        google.maps.event.clearInstanceListeners(autocompleteAddressRef.current);
      }
    };
  }, [open]);

  if (!open) return null;

  const inputCls = (hasError: boolean) =>
    `w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
      hasError ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
    }`;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[60]">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50 sticky top-0 z-10">
          <h3 className="text-lg font-semibold text-gray-900">Add New Property</h3>
          <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">×</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-gray-700">Property Info</h4>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Address <span className="text-red-500">*</span></label>
                <input
                  ref={addressInputRef}
                  type="text"
                  name="address"
                  maxLength={255}
                  value={propertyFormData.address}
                  onChange={handleInputChange}
                  placeholder="Start typing an address..."
                  autoComplete="off"
                  className={inputCls(!!propertyErrors.address)}
                />
                {propertyErrors.address && <p className="text-sm text-red-500 mt-1">{propertyErrors.address}</p>}
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Postal Address</label>
                <input
                  type="text"
                  name="postalAddress"
                  maxLength={255}
                  value={propertyFormData.postalAddress}
                  onChange={handleInputChange}
                  placeholder="Start typing an address..."
                  autoComplete="off"
                  disabled={propertyFormData.sameAsAbove}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                />
                <label className="flex items-center mt-2">
                  <input
                    type="checkbox"
                    name="sameAsAbove"
                    checked={propertyFormData.sameAsAbove}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-600">As above</span>
                </label>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Invoice To <span className="text-red-500">*</span></label>
                <input
                  type="email"
                  name="invoiceTo"
                  maxLength={255}
                  value={propertyFormData.invoiceTo}
                  onChange={handleInputChange}
                  placeholder="example@email.com"
                  className={inputCls(!!propertyErrors.invoiceTo)}
                />
                {propertyErrors.invoiceTo && <p className="text-sm text-red-500 mt-1">{propertyErrors.invoiceTo}</p>}
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Invoice Freq. <span className="text-red-500">*</span></label>
                <select name="invoiceFreq" value={propertyFormData.invoiceFreq} onChange={handleInputChange} className={inputCls(!!propertyErrors.invoiceFreq)}>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                </select>
                {propertyErrors.invoiceFreq && <p className="text-sm text-red-500 mt-1">{propertyErrors.invoiceFreq}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Property Type</label>
                  <select name="propertyType" value={propertyFormData.propertyType} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white">
                    <option value="Strata Plan">Strata Plan</option>
                    <option value="Community Plan">Community Plan</option>
                    <option value="Body Corporate">Body Corporate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">SP</label>
                  <input
                    type="text"
                    name="sp"
                    maxLength={255}
                    value={propertyFormData.sp}
                    onChange={handleInputChange}
                    placeholder="Number or Name"
                    className={inputCls(!!propertyErrors.sp)}
                  />
                  {propertyErrors.sp && <p className="text-sm text-red-500 mt-1">{propertyErrors.sp}</p>}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-gray-700">Person Info</h4>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Email <span className="text-red-500">*</span></label>
                <input
                  type="email"
                  maxLength={255}
                  value={personFormData.email}
                  onChange={(e) => handlePersonChange("email", e.target.value)}
                  placeholder="example@email.com"
                  className={inputCls(!!propertyErrors.person_email)}
                />
                {propertyErrors.person_email && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_email}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">First Name <span className="text-red-500">*</span></label>
                  <input type="text" maxLength={255} value={personFormData.firstName} onChange={(e) => handlePersonChange("firstName", e.target.value)} placeholder="John" className={inputCls(!!propertyErrors.person_firstName)} />
                  {propertyErrors.person_firstName && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_firstName}</p>}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Last Name <span className="text-red-500">*</span></label>
                  <input type="text" maxLength={255} value={personFormData.lastName} onChange={(e) => handlePersonChange("lastName", e.target.value)} placeholder="Doe" className={inputCls(!!propertyErrors.person_lastName)} />
                  {propertyErrors.person_lastName && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_lastName}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Role <span className="text-red-500">*</span></label>
                <select value={personFormData.role} onChange={(e) => handlePersonChange("role", e.target.value)} className={inputCls(!!propertyErrors.person_role)}>
                  <option value="" disabled>Select a role</option>
                  <option value="Owner">Owner</option>
                  <option value="Property Manager">Property Manager</option>
                  <option value="Tenant">Tenant</option>
                </select>
                {propertyErrors.person_role && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_role}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Contract for <span className="text-red-500">*</span></label>
                  <select value={personFormData.contractFor} onChange={(e) => handlePersonChange("contractFor", e.target.value)} className={inputCls(!!propertyErrors.person_contractFor)}>
                    <option value="All">All</option>
                    <option value="Specific Units">Specific Units</option>
                    <option value="Common Areas">Common Areas</option>
                  </select>
                  {propertyErrors.person_contractFor && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_contractFor}</p>}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Unit Number</label>
                  <input type="text" maxLength={255} value={personFormData.unitNumber} onChange={(e) => handlePersonChange("unitNumber", e.target.value)} placeholder="11" className={inputCls(!!propertyErrors.person_unitNumber)} />
                  {propertyErrors.person_unitNumber && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_unitNumber}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Phone Number <span className="text-red-500">*</span></label>
                <input
                  type="tel"
                  maxLength={255}
                  value={personFormData.phoneNumber}
                  onChange={(e) => handlePersonChange("phoneNumber", e.target.value)}
                  placeholder="0400 123 456"
                  className={inputCls(!!propertyErrors.person_phoneNumber)}
                />
                {propertyErrors.person_phoneNumber && <p className="text-sm text-red-500 mt-1">{propertyErrors.person_phoneNumber}</p>}
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-6 mt-6 border-t justify-end">
            <button type="button" onClick={resetForm} disabled={isSubmitting} className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${isSubmitting ? "bg-gray-400 text-white cursor-not-allowed" : "bg-blue-500 text-white hover:bg-blue-600 cursor-pointer"}`}>
              {isSubmitting ? "Creating..." : "Create Property"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
