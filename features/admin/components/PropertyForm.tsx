/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, useRef, useEffect } from "react";

export interface PersonFormData {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  contractFor: string;
  unitNumber: string;
  phoneNumber: string;
  organisation: string;
  inviteToSamePage: boolean;
}

export interface PropertyFormData {
  address: string;
  postalAddress: string;
  sameAsAbove: boolean;
  invoiceTo: string;
  invoiceFreq: string;
  propertyType: string;
  sp: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  contractFor: string;
  unitNumber: string;
  phoneNumber: string;
  organisation: string;
  inviteToSamePage: boolean;
}

interface PropertyFormProps {
  tenantId: string | null;
  googleMapsLoaded: boolean;
  onSuccess: () => void;
  onCancel: () => void;
  onShowImport?: () => void;
}

export default function PropertyForm({
  tenantId,
  googleMapsLoaded,
  onSuccess,
  onCancel,
  onShowImport,
}: PropertyFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  const addressInputRef = useRef<HTMLInputElement>(null);
  const postalAddressInputRef = useRef<HTMLInputElement>(null);
  const autocompleteAddressRef = useRef<any>(null);
  const autocompletePostalRef = useRef<any>(null);

  const [formData, setFormData] = useState<PropertyFormData>({
    address: "",
    postalAddress: "",
    sameAsAbove: false,
    invoiceTo: "",
    invoiceFreq: "Daily",
    propertyType: "Strata Plan",
    sp: "",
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

  const [persons, setPersons] = useState<PersonFormData[]>([
    {
      id: 1,
      email: "",
      firstName: "",
      lastName: "",
      role: "",
      contractFor: "All",
      unitNumber: "",
      phoneNumber: "",
      organisation: "",
      inviteToSamePage: false,
    },
  ]);
  const [propertyPhotos, setPropertyPhotos] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);


  // Initialize Google Maps Autocomplete
  const initializeAutocomplete = () => {
    if (!googleMapsLoaded || !window.google) {
      return;
    }

    try {
      if (addressInputRef.current && !autocompleteAddressRef.current) {
        const autocomplete = new window.google.maps.places.Autocomplete(addressInputRef.current, {
          componentRestrictions: { country: "au" },
          fields: ["formatted_address", "address_components", "geometry"],
          types: ["address"],
        });

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place.formatted_address) {
            setFormData((prev) => ({
              ...prev,
              address: place.formatted_address || "",
            }));
          }
        });

        autocompleteAddressRef.current = autocomplete;
      }

      if (postalAddressInputRef.current && !autocompletePostalRef.current && !formData.sameAsAbove) {
        const autocomplete = new window.google.maps.places.Autocomplete(postalAddressInputRef.current, {
          componentRestrictions: { country: "au" },
          fields: ["formatted_address", "address_components", "geometry"],
          types: ["address"],
        });

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place.formatted_address) {
            setFormData((prev) => ({
              ...prev,
              postalAddress: place.formatted_address || "",
            }));
          }
        });

        autocompletePostalRef.current = autocomplete;
      }
    } catch (error) {
      console.error("Error initializing autocomplete:", error);
    }
  };

  useEffect(() => {
    if (!googleMapsLoaded) return;

    let attempts = 0;
    const maxAttempts = 20;
    let timer: NodeJS.Timeout;

    const tryInit = () => {
      attempts++;
      if (
        window.google &&
        window.google.maps &&
        window.google.maps.places &&
        addressInputRef.current
      ) {
        initializeAutocomplete();
        return;
      }
      if (attempts < maxAttempts) {
        timer = setTimeout(tryInit, 300);
      }
    };

    timer = setTimeout(tryInit, 100);

    return () => clearTimeout(timer);
  }, [googleMapsLoaded, formData.sameAsAbove]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (name === "sameAsAbove" && checked) {
      setFormData((prev) => ({
        ...prev,
        postalAddress: prev.address,
      }));
    }
  };

  const handlePersonChange = (index: number, field: string, value: string | boolean) => {
    const updatedPersons = [...persons];
    updatedPersons[index] = {
      ...updatedPersons[index],
      [field]: value,
    };
    setPersons(updatedPersons);
  };

  const addAnotherPerson = () => {
    setPersons([
      ...persons,
      {
        id: persons.length + 1,
        email: "",
        firstName: "",
        lastName: "",
        role: "",
        contractFor: "All",
        unitNumber: "",
        phoneNumber: "",
        organisation: "",
        inviteToSamePage: false,
      },
    ]);
  };

  const removePerson = (index: number) => {
    if (persons.length > 1) {
      setPersons(persons.filter((_, i) => i !== index));
    }
  };

  // Job photo handlers
  const onPickPropertyPhotos = (picked: FileList | null) => {
    if (!picked) return;
    setPropertyPhotos(prev => [...prev, ...Array.from(picked)]);
  };

  const onDropPropertyPhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    onPickPropertyPhotos(e.dataTransfer.files);
  };

  const onDragOverPropertyPhotos: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
  };

  const removePropertyPhoto = (index: number) => {
    setPropertyPhotos(prev => prev.filter((_, i) => i !== index));
  };

  // Generate preview URLs for job photos
  useEffect(() => {
    const urls = propertyPhotos.map(file => URL.createObjectURL(file));
    setPhotoPreviewUrls(urls);
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [propertyPhotos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!tenantId) {
      alert("Tenant ID is required");
      return;
    }

    setValidationErrors({});
    const errors: { [key: string]: string } = {};

    if (!formData.address) {
      errors.address = "Address is required";
    }
    if (!formData.invoiceTo) {
      errors.invoiceTo = "CC Invoices To is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.invoiceTo)) {
      errors.invoiceTo = "Please enter a valid email address";
    }

    persons.forEach((person, index) => {
      if (!person.firstName) {
        errors[`person_${index}_firstName`] = "First Name is required";
      }
      // if (!person.lastName) {
      //   errors[`person_${index}_lastName`] = "Last Name is required";
      // }
      if (!person.email) {
        errors[`person_${index}_email`] = "Email is required";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email)) {
        errors[`person_${index}_email`] = "Please enter a valid email address";
      }
      if (!person.phoneNumber) {
        errors[`person_${index}_phoneNumber`] = "Phone Number is required";
      } else if (!/^04\d{2}\s?\d{3}\s?\d{3}$/.test(person.phoneNumber.trim())) {
        errors[`person_${index}_phoneNumber`] = "Phone number must start with 04 (e.g. 0491 570 159)";
      }
      // if (!person.role) {
      //   errors[`person_${index}_role`] = "Role is required";
      // }
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setIsSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

      const personsWithoutId = persons.map((person) => {
        const { id, ...personData } = person;
        return personData;
      });

      const payload = {
        address: formData.address,
        postalAddress: formData.postalAddress,
        sameAsAbove: formData.sameAsAbove,
        invoiceTo: formData.invoiceTo,
        invoiceFreq: formData.invoiceFreq,
        propertyType: formData.propertyType,
        sp: formData.sp,
        tenantId: tenantId,
        persons: personsWithoutId,
      };

      const response = await fetch(`${apiUrl}/properties`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create property");
      }

      const result = await response.json();
      const proeprtyId = result.id
      if (propertyPhotos.length > 0 && proeprtyId) {
        try {
          const fd = new FormData();
          for (const f of propertyPhotos) {
            fd.append('photos', f);
          }
          await fetch(`${apiUrl}/properties/${proeprtyId}/photos`, {
            method: 'POST',
            body: fd,
          });
          setPropertyPhotos([]);
        } catch (photoErr) {
          console.error('Failed to upload job photos:', photoErr);
        }
      }
      onSuccess();
    } catch (error) {
      console.error("Error creating property:", error);
      alert("Failed to create property. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <form onSubmit={handleSubmit}>
        <div className="p-4 sm:p-6">
          {/* Import Link at top right */}
          {onShowImport && (
            <div className="flex justify-end mb-4">
              <a
                href="#"
                className="text-xs sm:text-sm text-orange-500 hover:text-orange-600 font-medium transition-colors"
                onClick={(e) => {
                  e.preventDefault();
                  onShowImport();
                }}
              >
                Import Property from CSV
              </a>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-1">
            {/* Property Info Section */}
            <div>
              <h3 className="text-base sm:text-sm font-semibold text-gray-700 mb-3 sm:mb-4">Property Info</h3>

              <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Address */}
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={addressInputRef}
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="Start typing an address..."
                      autoComplete="off"
                      className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                        validationErrors.address ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                      }`}
                    />
                    <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </button>
                  </div>
                  {validationErrors.address && <p className="text-sm text-red-500 mt-1">{validationErrors.address}</p>}
                </div>

                {/* CC Invoices To */}
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1">
                    Invoice To <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      name="invoiceTo"
                      value={formData.invoiceTo}
                      onChange={handleInputChange}
                      placeholder="example@email.com"
                      className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                        validationErrors.invoiceTo ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                      }`}
                    />
                    <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </button>
                  </div>
                  {validationErrors.invoiceTo && <p className="text-sm text-red-500 mt-1">{validationErrors.invoiceTo}</p>}
                </div>
              </div>
              

              
              <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Postal Address */}
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1">Postal Address</label>
                  <div className="relative">
                    <input
                      ref={postalAddressInputRef}
                      type="text"
                      name="postalAddress"
                      value={formData.postalAddress}
                      onChange={handleInputChange}
                      placeholder="Start typing an address..."
                      autoComplete="off"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={formData.sameAsAbove}
                    />
                    <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </button>
                  </div>
                  <label className="flex items-center mt-2">
                    <input
                      type="checkbox"
                      name="sameAsAbove"
                      checked={formData.sameAsAbove}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-600">As above</span>
                  </label>
                </div>

                {/* Invoice Freq */}
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1">
                    Invoice Freq.
                  </label>
                  <select
                    name="invoiceFreq"
                    value={formData.invoiceFreq}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>
              

              {/* Property Type and SP */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Property Type
                  </label>
                  <select
                    name="propertyType"
                    value={formData.propertyType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                  >
                    <option value="Strata Plan">Strata Plan</option>
                    <option value="Community Plan">Community Plan</option>
                    <option value="Body Corporate">Body Corporate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    SP
                  </label>
                  <input
                    type="text"
                    name="sp"
                    value={formData.sp}
                    onChange={handleInputChange}
                    disabled={true}
                    placeholder="Number of Names"
                    className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                      validationErrors.sp ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                    }`}
                  />
                  {validationErrors.sp && <p className="text-sm text-red-500 mt-1">{validationErrors.sp}</p>}
                </div>
              </div>
            </div>

            
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {/* Person Info Section */}
            <div>
              {persons.map((person, index) => (
                <div key={person.id} className="mb-4 sm:mb-6">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h3 className="text-base sm:text-sm font-semibold text-gray-700">Person {index + 1} Info</h3>
                    {persons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePerson(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Email */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={person.email}
                        onChange={(e) => handlePersonChange(index, "email", e.target.value)}
                        placeholder="example@email.com"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_email`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                      <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </button>
                    </div>
                    {validationErrors[`person_${index}_email`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_email`]}</p>
                    )}
                  </div>

                  {/* First Name */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={person.firstName}
                        onChange={(e) => handlePersonChange(index, "firstName", e.target.value)}
                        placeholder="John"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_firstName`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                      <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </button>
                    </div>
                    {validationErrors[`person_${index}_firstName`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_firstName`]}</p>
                    )}
                  </div>

                  {/* Last Name */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Last Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={person.lastName}
                        onChange={(e) => handlePersonChange(index, "lastName", e.target.value)}
                        placeholder="Doe"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_lastName`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                      <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </button>
                    </div>
                    {validationErrors[`person_${index}_lastName`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_lastName`]}</p>
                    )}
                  </div>

                  {/* Role */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Role
                    </label>
                    <div className="relative">
                      <select
                        value={person.role}
                        onChange={(e) => handlePersonChange(index, "role", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                      >
                        <option value="">Select Role</option>
                        <option value="owner">owner</option>
                        <option value="tenant">tenant</option>
                        <option value="strata manager">strata manager</option>
                        <option value="building manager">building manager</option>
                      </select>
                      {/* <input
                        type="text"
                        value={person.role}
                        onChange={(e) => handlePersonChange(index, "role", e.target.value)}
                        placeholder="Online Contact, Strata Manager etc"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_role`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                      <button type="button" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </button> */}
                    </div>
                    {validationErrors[`person_${index}_role`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_role`]}</p>
                    )}
                  </div>

                  {/* Contract for */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Contract for
                    </label>
                    <select
                      value={person.contractFor}
                      onChange={(e) => handlePersonChange(index, "contractFor", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                    >
                      <option value="All">All</option>
                      <option value="Specific Units">Specific Units</option>
                      <option value="Common Areas">Common Areas</option>
                    </select>
                  </div>

                  {/* Unit Number */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Unit Number
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={person.unitNumber}
                        onChange={(e) => handlePersonChange(index, "unitNumber", e.target.value)}
                        placeholder="11"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_unitNumber`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                    </div>
                    {validationErrors[`person_${index}_unitNumber`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_unitNumber`]}</p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={person.phoneNumber}
                        onChange={(e) => handlePersonChange(index, "phoneNumber", e.target.value)}
                        placeholder="0400 123 456"
                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                          validationErrors[`person_${index}_phoneNumber`]
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                        }`}
                      />
                    </div>
                    {validationErrors[`person_${index}_phoneNumber`] && (
                      <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_phoneNumber`]}</p>
                    )}
                  </div>

                  {/* Organisation */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-600 mb-1">Organisation</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={person.organisation}
                        onChange={(e) => handlePersonChange(index, "organisation", e.target.value)}
                        placeholder="Business Name (optional)"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Send Invite */}
                  <div className="mb-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={person.inviteToSamePage}
                        onChange={(e) => handlePersonChange(index, "inviteToSamePage", e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-600">
                        <span className="font-medium">Send Invite</span> Invite this person to SamePage
                      </span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <div>
                <h2 className="mb-5">Upload Property Images</h2>
                <div
                  onDrop={onDropPropertyPhotos}
                  onDragOver={onDragOverPropertyPhotos}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 cursor-pointer"
                >
                  <div className="text-2xl mb-2">🖼️</div>
                  <div className="text-sm text-gray-700">
                    Drag your file(s) or{" "}
                    <label className="text-blue-600 underline cursor-pointer">
                      browse
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.svg,.zip"
                        className="hidden"
                        onChange={(e) => onPickPropertyPhotos(e.target.files)}
                      />
                    </label>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Max 10 MB files are allowed</div>
                </div>

                <div className="text-xs text-gray-500 mt-1">Only support .jpg, .png and .svg and zip files</div>

                {photoPreviewUrls.length > 0 && (
                  <div className="mt-2">
                    <div className="text-sm font-medium mb-1">Photo(s):</div>
                    <div className="flex gap-2 flex-wrap">
                      {photoPreviewUrls.map((url, idx) => (
                        <div key={idx} className="relative">
                          <img src={url} alt={`Job photo ${idx + 1}`} className="w-40 h-40 object-cover rounded border" />
                          <button
                            type="button"
                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                            onClick={() => removePropertyPhoto(idx)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {propertyPhotos.length > 0 && (
                  <div className="mt-2 text-xs text-gray-700">{propertyPhotos.length} file(s) selected</div>
                )}
              </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 p-3 sm:p-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            style={{
              backgroundColor: "#828385",
              color: "#ffffff",
              padding: "8px 24px",
              fontSize: "14px",
              fontWeight: "500",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              transition: "background-color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#6b7280")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#828385")}
          >
            Cancel
          </button>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 order-1 sm:order-2">
            <button
              type="button"
              onClick={addAnotherPerson}
              className="w-full sm:w-auto px-6 sm:px-8 py-2 border-2 border-orange-500 text-orange-500 text-sm font-medium rounded-full hover:bg-orange-50 hover:border-orange-600 hover:text-orange-600 transition-all"
            >
              Add Another Person
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Creating..." : "Create Contact"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
