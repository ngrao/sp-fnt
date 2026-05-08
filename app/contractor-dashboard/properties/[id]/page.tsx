"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import LeftSidebar from "@/shared//components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { ArrowLeft, MapPin, Mail, Phone, User, Building2, Calendar, FileText, Clock, ImageIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";

interface PropertyContact {
    name: string;
    role: string;
    email?: string;
    phone?: string;
}

interface Job {
    id: string;
    status: string;
    priority: string;
    scopeJson: any;
    createdAt: string;
    updatedAt: string;
}

interface QuoteItem {
    desc: string;
    qty: number;
    unitPrice: number;
}

interface Quote {
    id: string;
    status: string;
    items: QuoteItem[];
    contact: {
        name: string;
        email?: string;
    };
    createdAt: string;
}

interface PropertyPhoto {
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    path: string;
    createdAt: string;
}

interface PropertyData {
    id: string;
    name: string;
    address: string;
    lat?: number;
    lng?: number;
    notes?: string;
    parsedNotes?: {
        postalAddress?: string;
        invoiceTo?: string;
        invoiceFreq?: string;
        propertyType?: string;
        sp?: string;
    };
    contacts: Array<{
        propertyId: string;
        contactId: string;
        role: string;
        contact: {
            id: string;
            name: string;
            email?: string;
            phone?: string;
        };
    }>;
    jobs: Job[];
    quotes: Quote[];
    files: Array<{
        id: string;
        filename: string;
        url: string;
        createdAt: string;
    }>;
    propertyPhotos: PropertyPhoto[];
    createdAt: string;
    updatedAt: string;
}

function PropertyViewContent() {
    const router = useRouter();
    const params = useParams();
    const propertyId = params.id as string;

    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [property, setProperty] = useState<PropertyData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [hoveredPhoto, setHoveredPhoto] = useState<string | null>(null);

    // Check if mobile
    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (mobile) setSidebarCollapsed(true);
        };

        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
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

                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
                const response = await fetch(`${apiUrl}/properties/${propertyId}`);

                if (!response.ok) {
                    throw new Error(`Failed to fetch property: ${response.statusText}`);
                }

                const data = await response.json();
                setProperty(data);
            } catch (err) {
                console.error('Error fetching property:', err);
                setError(err instanceof Error ? err.message : 'Failed to fetch property');
            } finally {
                setLoading(false);
            }
        };

        fetchProperty();
    }, [propertyId]);

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-AU', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const getStatusBadge = (status: string) => {
        const statusColors: Record<string, string> = {
            'scheduled': 'bg-blue-100 text-blue-800',
            'in-progress': 'bg-yellow-100 text-yellow-800',
            'completed': 'bg-green-100 text-green-800',
            'cancelled': 'bg-red-100 text-red-800',
            'draft': 'bg-gray-100 text-gray-800',
            'sent': 'bg-blue-100 text-blue-800',
            'approved': 'bg-green-100 text-green-800',
            'rejected': 'bg-red-100 text-red-800',
        };

        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[status] || 'bg-gray-100 text-gray-800'}`}>
                {status}
            </span>
        );
    };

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
                <ContractorTopNavBar
                    isMobile={isMobile}
                    onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                    title="Property"
                    subtitle="View property with contacts"
                />                <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-gray-500">Loading property...</div>
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-red-500">{error}</div>
                        </div>
                    ) : !property ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-gray-500">Property not found</div>
                        </div>
                    ) : (
                        <div className="max-w-7xl mx-auto space-y-6">
                            {/* Header */}
                            <div>
                                <a
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        router.back();
                                    }}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '16px',
                                        paddingLeft: '8px',
                                        color: '#F97316',
                                        textDecoration: 'none',
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        transition: 'color 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.color = '#EA580C';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.color = '#F97316';
                                    }}
                                >
                                    <ArrowLeft className="mr-2 h-4 w-4" style={{ marginRight: '0px' }} />
                                    Back to Properties
                                </a>

                                <div className="flex items-start justify-between">
                                    <div>
                                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{property.name}</h1>
                                        <div className="flex items-center gap-2 text-sm sm:text-base text-muted-foreground mt-2">
                                            <MapPin className="h-4 w-4" />
                                            <span>{property.address}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* Property Details */}
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <Building2 className="h-5 w-5 text-primary" />
                                        <div>
                                            <CardTitle>Property Information</CardTitle>
                                            <CardDescription>View detailed property information</CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-6 lg:gap-x-8 gap-y-4 sm:gap-y-6">
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-muted-foreground">Property Name</p>
                                            <p className="text-base font-semibold">{property.name}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-muted-foreground">Address</p>
                                            <div className="flex items-start gap-2">
                                                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                                                <p className="text-base">{property.address}</p>
                                            </div>
                                        </div>
                                        {property.parsedNotes?.postalAddress && (
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium text-muted-foreground">Postal Address</p>
                                                <p className="text-base">{property.parsedNotes.postalAddress}</p>
                                            </div>
                                        )}
                                        {property.parsedNotes?.propertyType && (
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium text-muted-foreground">Property Type</p>
                                                <Badge variant="outline" className="font-normal">{property.parsedNotes.propertyType}</Badge>
                                            </div>
                                        )}
                                        {property.parsedNotes?.sp && (
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium text-muted-foreground">Strata Plan</p>
                                                <p className="text-base font-mono">{property.parsedNotes.sp}</p>
                                            </div>
                                        )}
                                        {property.parsedNotes?.invoiceFreq && (
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium text-muted-foreground">Invoice Frequency</p>
                                                <p className="text-base">{property.parsedNotes.invoiceFreq}</p>
                                            </div>
                                        )}
                                        {property.parsedNotes?.invoiceTo && (
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium text-muted-foreground">Invoices To</p>
                                                <div className="flex items-center gap-2">
                                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                                    <a href={`mailto:${property.parsedNotes.invoiceTo}`} className="text-base text-primary hover:underline">
                                                        {property.parsedNotes.invoiceTo}
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-muted-foreground">Created</p>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                                <p className="text-base">{formatDate(property.createdAt)}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-muted-foreground">Last Updated</p>
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-4 w-4 text-muted-foreground" />
                                                <p className="text-base">{formatDate(property.updatedAt)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Contacts */}
                            <Card className="mt-6">
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <User className="h-5 w-5 text-primary" />
                                        <div>
                                            <CardTitle>Contacts</CardTitle>
                                            <CardDescription>
                                                {property.contacts.length === 0
                                                    ? 'No contacts found'
                                                    : `${property.contacts.length} contact${property.contacts.length > 1 ? 's' : ''}`}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {property.contacts.length === 0 ? (
                                        <div className="flex items-center justify-center h-40">
                                            <p className="text-muted-foreground">No contacts found</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                                            {property.contacts.map((pc) => (
                                                <Card key={pc.contactId} className="border-2">
                                                    <CardHeader>
                                                        <div className="flex items-center gap-2">
                                                            <User className="h-5 w-5 text-primary" />
                                                            <CardTitle className="text-lg">{pc.contact.name}</CardTitle>
                                                        </div>
                                                        <CardDescription>{pc.role}</CardDescription>
                                                    </CardHeader>
                                                    <CardContent className="space-y-2">
                                                        {pc.contact.email && (
                                                            <div className="flex items-center gap-2 text-sm">
                                                                <Mail className="h-4 w-4 text-muted-foreground" />
                                                                <a href={`mailto:${pc.contact.email}`} className="text-primary hover:underline truncate">
                                                                    {pc.contact.email}
                                                                </a>
                                                            </div>
                                                        )}
                                                        {pc.contact.phone && (
                                                            <div className="flex items-center gap-2 text-sm">
                                                                <Phone className="h-4 w-4 text-muted-foreground" />
                                                                <a href={`tel:${pc.contact.phone}`} className="text-primary hover:underline">
                                                                    {pc.contact.phone}
                                                                </a>
                                                            </div>
                                                        )}
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                            {/* Property Gallery Section */}
                            <Card className="mt-6">
                                <CardHeader>
                                    <div className="flex items-center gap-2">
                                        <ImageIcon className="h-5 w-5 text-primary" />
                                        <div>
                                            <CardTitle>Property Gallery</CardTitle>
                                            <CardDescription>
                                                {!property.propertyPhotos || property.propertyPhotos.length === 0
                                                    ? 'No photos uploaded'
                                                    : `${property.propertyPhotos.length} photo${property.propertyPhotos.length > 1 ? 's' : ''}`}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {!property.propertyPhotos || property.propertyPhotos.length === 0 ? (
                                        <div className="flex items-center justify-center h-40">
                                            <p className="text-muted-foreground">No photos uploaded yet</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                            {property.propertyPhotos.map((photo) => {
                                                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
                                                const photoUrl = photo.path.startsWith('http') ? photo.path : `${apiUrl}${photo.path}`;
                                                return (
                                                    <div
                                                        key={photo.id}
                                                        className="relative group cursor-pointer"
                                                        onMouseEnter={() => setHoveredPhoto(photo.id)}
                                                        onMouseLeave={() => setHoveredPhoto(null)}
                                                    >
                                                        <div className="aspect-square rounded-lg overflow-hidden border border-gray-200">
                                                            <img
                                                                src={photoUrl}
                                                                alt={photo.originalName}
                                                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                                            />
                                                        </div>
                                                        <p className="text-xs text-muted-foreground mt-1 truncate">{photo.originalName}</p>

                                                        {/* Hover enlarged preview */}
                                                        {hoveredPhoto === photo.id && (
                                                            <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-3 pointer-events-none">
                                                                <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-2">
                                                                    <img
                                                                        src={photoUrl}
                                                                        alt={photo.originalName}
                                                                        className="w-72 h-72 object-contain rounded-lg"
                                                                    />
                                                                    <p className="text-xs text-center text-gray-500 mt-1 truncate max-w-[288px]">{photo.originalName}</p>
                                                                </div>
                                                                {/* Arrow pointing down */}
                                                                <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-4 h-4 bg-white border-r border-b border-gray-200 rotate-45" />
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Action Buttons */}
                            <div className="flex justify-end gap-2 sm:gap-3 mt-4 sm:mt-6">
                                <button
                                    onClick={() => router.back()}
                                    style={{
                                        backgroundColor: '#828385',
                                        color: '#ffffff',
                                        padding: '8px 24px',
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        borderRadius: '6px',
                                        border: 'none',
                                        cursor: 'pointer',
                                        transition: 'background-color 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#6b7280';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = '#828385';
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function PropertyViewPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
            <PropertyViewContent />
        </Suspense>
    );
}
