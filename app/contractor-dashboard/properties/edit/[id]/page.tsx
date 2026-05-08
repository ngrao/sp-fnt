/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, Suspense, useRef, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { Plus } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { useJsApiLoader } from '@react-google-maps/api';

const GOOGLE_MAPS_LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];

export const dynamic = 'force-dynamic';

interface PersonFormData {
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

function EditPropertyContent() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const propertyId = params.id as string;
    const tenantId = searchParams.get('tenantId');

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showSuccess, setShowSuccess] = useState(false);
    const [fetchedTenantId, setFetchedTenantId] = useState<string | null>(null);
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

    // Google Maps
    const { isLoaded: googleMapsLoaded } = useJsApiLoader({
        googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        libraries: GOOGLE_MAPS_LIBRARIES,
    });
    const addressInputRef = useRef<HTMLInputElement>(null);
    const postalAddressInputRef = useRef<HTMLInputElement>(null);
    const autocompleteAddressRef = useRef<any>(null);
    const autocompletePostalRef = useRef<any>(null);

    // Form state
    const [formData, setFormData] = useState({
        address: "",
        postalAddress: "",
        sameAsAbove: false,
        invoiceTo: "",
        invoiceFreq: "Daily",
        propertyType: "Strata Plan",
        sp: "",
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
        }
    ]);

    // Property photos state
    const [propertyPhotos, setPropertyPhotos] = useState<File[]>([]);
    const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
    const [existingPhotos, setExistingPhotos] = useState<{ id: string; url: string }[]>([]);

    // Check if mobile
    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (mobile) setSidebarCollapsed(true);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Fetch property data
    useEffect(() => {
        const fetchProperty = async () => {
            if (!propertyId) {
                setError('No property ID provided');
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(null);

                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
                const response = await fetch(`${apiUrl}/properties/${propertyId}`);

                if (!response.ok) {
                    throw new Error(`Failed to fetch property: ${response.statusText}`);
                }

                const data = await response.json();

                if (data.tenantId) {
                    setFetchedTenantId(data.tenantId);
                }

                const notes = data.parsedNotes || {};
                const isPlainText = notes.rawNotes && Object.keys(notes).length === 1;

                setFormData({
                    address: data.address || "",
                    postalAddress: isPlainText ? "" : (notes.postalAddress || ""),
                    sameAsAbove: false,
                    invoiceTo: isPlainText ? "" : (notes.invoiceTo || ""),
                    invoiceFreq: isPlainText ? "Daily" : (notes.invoiceFreq || "Daily"),
                    propertyType: isPlainText ? "Strata Plan" : (notes.propertyType || "Strata Plan"),
                    sp: isPlainText ? "" : (notes.sp || ""),
                });

                // Set existing photos if available
                if (data.propertyPhotos && data.propertyPhotos.length > 0) {
                    setExistingPhotos(data.propertyPhotos.map((p: any) => ({
                        id: p.id,
                        url: p.url || p.path,
                    })));
                }

                if (data.contacts && data.contacts.length > 0) {
                    const mappedPersons = data.contacts.map((pc: any, index: number) => {
                        const nameParts = pc.contact.name.split(' ');
                        const firstName = nameParts[0] || '';
                        const lastName = nameParts.slice(1).join(' ') || '';

                        return {
                            id: index + 1,
                            email: pc.contact.email || "",
                            firstName,
                            lastName,
                            role: pc.role || "",
                            contractFor: "All",
                            unitNumber: pc.unitNumber || "",
                            phoneNumber: pc.contact.phone || "",
                            organisation: pc.organisation || "",
                            inviteToSamePage: pc.inviteToSamePage ?? false,
                        };
                    });
                    setPersons(mappedPersons);
                } else {
                    setPersons([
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
                        }
                    ]);
                }
            } catch (err) {
                console.error('Error fetching property:', err);
                setError(err instanceof Error ? err.message : 'Failed to fetch property');
            } finally {
                setLoading(false);
            }
        };

        fetchProperty();
    }, [propertyId]);

    // Generate preview URLs for new photos
    useEffect(() => {
        const urls = propertyPhotos.map(file => URL.createObjectURL(file));
        setPhotoPreviewUrls(urls);
        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [propertyPhotos]);

    // Initialize Google Maps Autocomplete
    const initializeAutocomplete = () => {
        if (!googleMapsLoaded || !window.google) {
            return;
        }

        try {
            if (addressInputRef.current && !autocompleteAddressRef.current) {
                const autocomplete = new window.google.maps.places.Autocomplete(
                    addressInputRef.current,
                    {
                        componentRestrictions: { country: 'au' },
                        fields: ['formatted_address', 'address_components', 'geometry'],
                        types: ['address']
                    }
                );

                autocomplete.addListener('place_changed', () => {
                    const place = autocomplete.getPlace();
                    if (place.formatted_address) {
                        setFormData(prev => ({
                            ...prev,
                            address: place.formatted_address || ''
                        }));
                    }
                });

                autocompleteAddressRef.current = autocomplete;
            }

            if (postalAddressInputRef.current && !autocompletePostalRef.current && !formData.sameAsAbove) {
                const autocomplete = new window.google.maps.places.Autocomplete(
                    postalAddressInputRef.current,
                    {
                        componentRestrictions: { country: 'au' },
                        fields: ['formatted_address', 'address_components', 'geometry'],
                        types: ['address']
                    }
                );

                autocomplete.addListener('place_changed', () => {
                    const place = autocomplete.getPlace();
                    if (place.formatted_address) {
                        setFormData(prev => ({
                            ...prev,
                            postalAddress: place.formatted_address || ''
                        }));
                    }
                });

                autocompletePostalRef.current = autocomplete;
            }
        } catch (error) {
            console.error('Error initializing autocomplete:', error);
        }
    };

    useEffect(() => {
        if (googleMapsLoaded) {
            initializeAutocomplete();
        }
    }, [googleMapsLoaded, formData.sameAsAbove]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (name === 'sameAsAbove' && checked) {
            setFormData(prev => ({
                ...prev,
                postalAddress: prev.address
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

    const addPerson = () => {
        const newId = Math.max(...persons.map(p => p.id)) + 1;
        setPersons(prev => [
            ...prev,
            {
                id: newId,
                email: "",
                firstName: "",
                lastName: "",
                role: "",
                contractFor: "All",
                unitNumber: "",
                phoneNumber: "",
                organisation: "",
                inviteToSamePage: false,
            }
        ]);
    };

    const removePerson = (index: number) => {
        if (persons.length > 1) {
            setPersons(prev => prev.filter((_, i) => i !== index));
        }
    };

    // Photo handlers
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        setValidationErrors({});
        const errors: { [key: string]: string } = {};

        if (!formData.address) {
            errors.address = 'Address is required';
        }
        if (!formData.sp) {
            errors.sp = 'Strata Plan is required';
        }
        if (!formData.invoiceTo) {
            errors.invoiceTo = 'Invoices To is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.invoiceTo)) {
            errors.ccInvoicesTo = 'Please enter a valid email address';
        }

        const validPersons = persons.filter(p =>
            p.email && p.firstName && p.phoneNumber && p.unitNumber
        );

        persons.forEach((person, index) => {
            if (!person.firstName) {
                errors[`person_${index}_firstName`] = 'First Name is required';
            }
            // if (!person.lastName) {
            //     errors[`person_${index}_lastName`] = 'Last Name is required';
            // }
            if (!person.email) {
                errors[`person_${index}_email`] = 'Email is required';
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email)) {
                errors[`person_${index}_email`] = 'Please enter a valid email address';
            }
            if (!person.phoneNumber) {
                errors[`person_${index}_phoneNumber`] = 'Phone is required';
            }
            // if (!person.role) {
            //     errors[`person_${index}_role`] = 'Role is required';
            // }
            if (!person.unitNumber) {
                errors[`person_${index}_unitNumber`] = 'Unit Number is required';
            }
        });

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return;
        }

        if (validPersons.length === 0) {
            return;
        }

        setIsSubmitting(true);

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

            const personsWithoutId = validPersons.map((person) => {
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
                persons: personsWithoutId,
                tenantId: tenantId,
            };

            const response = await fetch(`${apiUrl}/properties/${propertyId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to update property');
            }

            // Upload new photos if any
            if (propertyPhotos.length > 0) {
                try {
                    const fd = new FormData();
                    for (const f of propertyPhotos) {
                        fd.append('photos', f);
                    }
                    await fetch(`${apiUrl}/properties/${propertyId}/photos`, {
                        method: 'POST',
                        body: fd,
                    });
                    setPropertyPhotos([]);
                } catch (photoErr) {
                    console.error('Failed to upload property photos:', photoErr);
                }
            }

            setShowSuccess(true);
            setTimeout(() => {
                const currentTenantId = tenantId || fetchedTenantId;
                const redirectUrl = currentTenantId
                    ? `/contractor-dashboard?tenantId=${currentTenantId}&refresh=properties`
                    : '/contractor-dashboard?refresh=properties';
                router.push(redirectUrl);
            }, 1500);
        } catch (error) {
            console.error('Error updating property:', error);
            alert(error instanceof Error ? error.message : 'Failed to update property');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen overflow-hidden bg-gray-50">
                <LeftSidebar
                    collapsed={sidebarCollapsed}
                    setCollapsed={setSidebarCollapsed}
                    isMobile={isMobile}
                    mobileMenuOpen={mobileMenuOpen}
                    setMobileMenuOpen={setMobileMenuOpen}
                    activeItem="property"
                />
                <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>
                    <ContractorTopNavBar isMobile={isMobile} onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-gray-500">Loading property...</div>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex h-screen overflow-hidden bg-gray-50">
                <LeftSidebar
                    collapsed={sidebarCollapsed}
                    setCollapsed={setSidebarCollapsed}
                    isMobile={isMobile}
                    mobileMenuOpen={mobileMenuOpen}
                    setMobileMenuOpen={setMobileMenuOpen}
                    activeItem="property"
                />
                <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>
                    <ContractorTopNavBar isMobile={isMobile} onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-red-600">{error}</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="flex h-screen overflow-hidden bg-gray-50">
                <LeftSidebar
                    collapsed={sidebarCollapsed}
                    setCollapsed={setSidebarCollapsed}
                    mobileMenuOpen={mobileMenuOpen}
                    setMobileMenuOpen={setMobileMenuOpen}
                    isMobile={isMobile}
                    colorScheme="blue"
                    activeItem="property"
                    tenantId={tenantId || undefined}
                />

                <div
                    className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : isMobile ? "ml-0" : "ml-64"}`}
                >
                    <ContractorTopNavBar
                        isMobile={isMobile}
                        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                        title="Property"
                        subtitle="Edit property"
                    />

                    <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 pb-20 sm:pb-24 pt-16 sm:pt-20">
                        <div className="max-w-5xl mx-auto">
                            {showSuccess && (
                                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
                                    <Badge className="bg-green-500 text-white text-base py-2 px-4 shadow-lg">
                                        Property saved successfully!
                                    </Badge>
                                </div>
                            )}

                            <div className="bg-white rounded-lg shadow">
                                <form onSubmit={handleSubmit}>
                                    <div className="p-4 sm:p-6">
                                        {/* Property Info Section - Full Width Top */}
                                        <div>
                                            <h3 className="text-base sm:text-sm font-semibold text-gray-700 mb-3 sm:mb-4">Property Info</h3>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                {/* Address */}
                                                <div>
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
                                                    </div>
                                                    {validationErrors.address && <p className="text-sm text-red-500 mt-1">{validationErrors.address}</p>}
                                                </div>

                                                {/* CC Invoices To */}
                                                <div>
                                                    <label className="block text-sm text-gray-600 mb-1">
                                                        Invoices To <span className="text-red-500">*</span>
                                                    </label>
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
                                                    {validationErrors.ccInvoicesTo && <p className="text-sm text-red-500 mt-1">{validationErrors.ccInvoicesTo}</p>}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                {/* Postal Address */}
                                                <div>
                                                    <label className="block text-sm text-gray-600 mb-1">Postal Address</label>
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
                                                <div>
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
                                                        <option value="Fortnightly">Fortnightly</option>
                                                        <option value="Monthly">Monthly</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Property Type and SP */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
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
                                                        <option value="Building">Building</option>
                                                        <option value="Community Title">Community Title</option>
                                                        <option value="Single Plan">Single Plan</option>
                                                        <option value="Company">Company</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm text-gray-600 mb-1">
                                                        SP <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="sp"
                                                        value={formData.sp}
                                                        onChange={handleInputChange}
                                                        placeholder="e.g., SP12345"
                                                        disabled={true}
                                                        className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:border-transparent ${
                                                            validationErrors.sp ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"
                                                        }`}
                                                    />
                                                    {validationErrors.sp && <p className="text-sm text-red-500 mt-1">{validationErrors.sp}</p>}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bottom Section: Person Info (left) + Gallery (right) */}
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 mt-6">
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
                                                            {validationErrors[`person_${index}_email`] && (
                                                                <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_email`]}</p>
                                                            )}
                                                        </div>

                                                        {/* First Name */}
                                                        <div className="mb-4">
                                                            <label className="block text-sm text-gray-600 mb-1">
                                                                First Name <span className="text-red-500">*</span>
                                                            </label>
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
                                                            {validationErrors[`person_${index}_firstName`] && (
                                                                <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_firstName`]}</p>
                                                            )}
                                                        </div>

                                                        {/* Last Name */}
                                                        <div className="mb-4">
                                                            <label className="block text-sm text-gray-600 mb-1">
                                                                Last Name
                                                            </label>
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
                                                            {validationErrors[`person_${index}_lastName`] && (
                                                                <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_lastName`]}</p>
                                                            )}
                                                        </div>

                                                        {/* Role */}
                                                        <div className="mb-4">
                                                            <label className="block text-sm text-gray-600 mb-1">
                                                                Role
                                                            </label>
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
                                                                Unit Number <span className="text-red-500">*</span>
                                                            </label>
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
                                                            {validationErrors[`person_${index}_unitNumber`] && (
                                                                <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_unitNumber`]}</p>
                                                            )}
                                                        </div>

                                                        {/* Phone Number */}
                                                        <div className="mb-4">
                                                            <label className="block text-sm text-gray-600 mb-1">
                                                                Phone Number <span className="text-red-500">*</span>
                                                            </label>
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
                                                            {validationErrors[`person_${index}_phoneNumber`] && (
                                                                <p className="text-sm text-red-500 mt-1">{validationErrors[`person_${index}_phoneNumber`]}</p>
                                                            )}
                                                        </div>

                                                        {/* Organisation */}
                                                        <div className="mb-4">
                                                            <label className="block text-sm text-gray-600 mb-1">Organisation</label>
                                                            <input
                                                                type="text"
                                                                value={person.organisation}
                                                                onChange={(e) => handlePersonChange(index, "organisation", e.target.value)}
                                                                placeholder="Business Name (optional)"
                                                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                            />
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

                                            {/* Gallery Section */}
                                            <div>
                                                <h3 className="text-base sm:text-sm font-semibold text-gray-700 mb-3 sm:mb-4">Upload Property Images</h3>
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

                                                {/* Existing photos */}
                                                {existingPhotos.length > 0 && (
                                                    <div className="mt-3">
                                                        <div className="text-sm font-medium mb-1">Existing Photo(s):</div>
                                                        <div className="flex gap-2 flex-wrap">
                                                            {existingPhotos.map((photo) => (
                                                                <div key={photo.id} className="relative">
                                                                    <img src={photo.url} alt="Property photo" className="w-40 h-40 object-cover rounded border" />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* New photo previews */}
                                                {photoPreviewUrls.length > 0 && (
                                                    <div className="mt-3">
                                                        <div className="text-sm font-medium mb-1">New Photo(s):</div>
                                                        <div className="flex gap-2 flex-wrap">
                                                            {photoPreviewUrls.map((url, idx) => (
                                                                <div key={idx} className="relative">
                                                                    <img src={url} alt={`Property photo ${idx + 1}`} className="w-40 h-40 object-cover rounded border" />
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
                                                    <div className="mt-2 text-xs text-gray-700">{propertyPhotos.length} new file(s) selected</div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Footer Buttons */}
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 p-3 sm:p-4 border-t border-gray-200">
                                        <button
                                            type="button"
                                            onClick={() => router.back()}
                                            disabled={isSubmitting}
                                            style={{
                                                backgroundColor: '#828385',
                                                color: '#ffffff',
                                                padding: '8px 24px',
                                                fontSize: '14px',
                                                fontWeight: '500',
                                                borderRadius: '6px',
                                                border: 'none',
                                                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => !isSubmitting && (e.currentTarget.style.backgroundColor = '#6b7280')}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#828385'}
                                        >
                                            Cancel
                                        </button>
                                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 order-1 sm:order-2">
                                            <button
                                                type="button"
                                                onClick={addPerson}
                                                className="w-full sm:w-auto px-6 sm:px-8 py-2 border-2 border-orange-500 text-orange-500 text-sm font-medium rounded-full hover:bg-orange-50 hover:border-orange-600 hover:text-orange-600 transition-all flex items-center justify-center gap-2"
                                            >
                                                <Plus className="h-4 w-4" />
                                                Add Another Person
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                            >
                                                {isSubmitting ? 'Saving...' : 'Save'}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default function EditPropertyPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
            <EditPropertyContent />
        </Suspense>
    );
}
