"use client";
import React, { useState, Suspense, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { cardContainer } from "@/shared/lib/ui";
import Script from 'next/script';
import Input from "@/features/invoices/components/Input";
import Select from "@/features/invoices/components/Select";
import LineRow from "@/features/invoices/components/LineRow";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { ContactSelect } from "@/features/invoices/components/SelectContact";
import { JobSelect } from "@/features/invoices/components/JobSelect";
import { Contact, JobVisitOption, Property } from "@/features/invoices/types";
import { PropertySelect } from "@/features/invoices/components/PropertySelect";
import Button from "@/features/invoices/components/Button";
import { InvoicePropertySelect } from "@/features/invoices/components/InvoicePropertySelect";
import { InvoiceContactSelect } from "@/features/invoices/components/InvoiceContactSelect";

export const dynamic = 'force-dynamic';

interface LineItemFormData {
    id: number;
    description: string;
    quantity: number;
    unitPrice: number;
    tax: number;
    lineTotal: number;
    subTotal: number;
    taxAmount: number;
    totalAmount: number;
}

type JobWithQuote = {
  id: string;
  status: string;
  quote?: {
    id: string;
    contactId: string | null;
    contact?: {
      id: string;
      name: string | null;
      email: string | null;
    } | null;
  } | null;
};
function AddInvoiceContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tenantId = searchParams.get('tenantId') || '';
    const jobId = searchParams.get('jobId');
    const visitId = searchParams.get('visitId');

    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
    // const [jobDetails, setJobDetails] = useState(null)
    const [invoiceNumber, setInvoiceNumber] = useState<string>('')
    const [clientName, setClientName] = useState<string>('')
    const [clientEmail, setClientEmail] = useState<string | null>('')
    const [propertyName, setPropertyName] = useState<string>('')
    const [jobReference,setJobReference] = useState<string>('')
    const [invoiceDate, setInvoiceDate] = useState<string>('')
    const [invoiceDueDate, setInvoiceDueDate] = useState<string>('')
    const [invoiceSubTotal, setInvoiceSubTotal] = useState<number>(0)
    const [invoiceTaxAmount, setInvoiceTaxAmount] = useState<number>(0)
    const [invoiceTotalAmount, setInvoiceTotalAmount] = useState<string>('0')
    const [selectedJobId, setSelectedJobId] = useState<string>('')
    const [contactId, setContactId] = useState<string>('')
    const [quoteId, setQuoteId] = useState<string>('')
    const [selectedJob, setSelectedJob] = useState<JobVisitOption | null>(null);

    //direct invoice
    const [selectedContact, setSelectedContact] = useState<any>(null);
    // const [selectedJob, setSelectedJob] = useState<any | null>(null);  
    
    
    function formatDate(date: Date | undefined) {
        if (!date) {
            return ""
        }

        return date.toLocaleDateString("en-CA")
    }

    const generateInvoiceNumber = (tenantId: string, date: Date = new Date()) => {
        const year = date.getFullYear().toString().slice(-2); // "25"
        const month = String(date.getMonth() + 1).padStart(2, '0'); // "12"
        const prefix = tenantId.slice(-3).toUpperCase(); // "ABC" from tenantId
        const suffix = Math.random().toString(36).substr(2, 4).toUpperCase(); // "X7K9"
        
        return `INV-${year}${month}-${prefix}-${suffix}`; // "INV-2512-ABC-X7K9"
    };

    useEffect(() => {
        const dynamicInvoiceNumber = generateInvoiceNumber(tenantId)
        setInvoiceNumber(dynamicInvoiceNumber)
    }, [tenantId])

    useEffect(() => {
        setInvoiceDate(formatDate(new Date()))
        setInvoiceDueDate(formatDate(new Date()))
    }, [])

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const importContainerRef = useRef<HTMLDivElement>(null);
    const paymentTerms = [
        {label: '7 Days', value: '7'},
        {label: '14 Days', value: '14'},
        {label: '30 Days', value: '30'},
        {label: '60 Days', value: '60'},
        {label: '60+ Days', value: '60+'},
    ]
    const taxMode = [
        {label: 'Tax Inclusive', value: 'Inclusive'},
        {label: 'Tax Exclusive', value: 'Exclusive'},
    ]

    // Form state
    const [formData, setFormData] = useState({
        invoiceNo: "",
        invoiceDate: "",
        invoiceDue: "",
        client: "",
        property: "",
        jobReference: ""
    });

    const [lineItems, setLineItems] = useState<LineItemFormData[]>([
        // {
        //     id: 1,
        //     description: "",
        //     quantity: 0,
        //     unitPrice: 0,
        //     tax: 0,
        //     lineTotal: 0
        // }
    ]);

    const fetchVisitDetails = async (vId: string) => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const response = await fetch(`${apiUrl}/jobs/visits/${encodeURIComponent(vId)}?tenantId=${encodeURIComponent(tenantId)}`, { cache: 'no-store' });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to get visit');
        }

        const result = await response.json();
        if (result.visitId) {
            setClientName(result.client || '')
            setClientEmail(result.clientEmail || '')
            setPropertyName(result.propertyName || '')
            setJobReference(result.description || '')
            setSelectedJobId(vId)
            setContactId(result.clientId || '')
            setQuoteId(result.quoteId || '')

            // Populate line items from visit-level items
            const visitItems = result.items || [];
            if (visitItems.length > 0) {
                const newLineItems: LineItemFormData[] = visitItems.map((item: any, idx: number) => ({
                    id: idx + 1,
                    description: item.name || '',
                    quantity: item.quantity || 0,
                    unitPrice: item.price || 0,
                    tax: 0,
                    lineTotal: item.total || (item.quantity || 0) * (item.price || 0),
                    subTotal: (item.quantity || 0) * (item.price || 0),
                    taxAmount: 0,
                    totalAmount: item.total || (item.quantity || 0) * (item.price || 0),
                }));
                setLineItems(newLineItems);

                let subTotal = 0;
                let totalAmount = 0;
                newLineItems.forEach((li) => {
                    subTotal += li.subTotal;
                    totalAmount += li.lineTotal;
                });
                setInvoiceSubTotal(subTotal);
                setInvoiceTotalAmount(totalAmount.toFixed(2));
            }
        }
    }

    const fetchJobDetails = async (jId: string) => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

        const response = await fetch(`${apiUrl}/jobs/getJobById?jobId=${jId}`);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to get job');
        }

        const result = await response.json();
        if(result.id) {
            setClientName(result.client)
            setClientEmail(result.clientEmail)
            setPropertyName(result.propertyName)
            setJobReference(result.jobNotes)
            setSelectedJobId(result.id)
            setContactId(result.clientId)
            setQuoteId(result.quoteId)
            // items are visit-based; no visitId available from job URL param
        }
    }
    useEffect(() => {
        if (visitId) {
            fetchVisitDetails(visitId)
        } else if(jobId) {
            fetchJobDetails(jobId)
        }
    }, [visitId, jobId])

    const handleLineItemChange = async (index: number, field: string, value: string | boolean) => {
        // Clear the specific field error
        setValidationErrors(prev => {
            const next = { ...prev };
            delete next[`lineItem_${index - 1}_${field}`];
            return next;
        });
        const updatedLineIems = [...lineItems];

        updatedLineIems[index-1] = {
            ...updatedLineIems[index-1],
            [field]: value
        };
        const qty = parseFloat(String(updatedLineIems[index-1].quantity)) || 0;
        const price = parseFloat(String(updatedLineIems[index-1].unitPrice)) || 0;
        const tax = parseFloat(String(updatedLineIems[index-1].tax)) || 0;
        const totalData = await calculateTotal(qty, price, tax);
        updatedLineIems[index-1] = {
            ...updatedLineIems[index-1],
            lineTotal: totalData.total,
            subTotal: totalData.subtotal,
            taxAmount: totalData.taxAmount
        };
        let subTotal = 0
        let taxAmount = 0
        let totalAmount = 0
        updatedLineIems.map((lineItem) => {
            subTotal += lineItem.subTotal
            taxAmount += lineItem.taxAmount
            totalAmount += lineItem.lineTotal
        })
        setInvoiceSubTotal(subTotal)
        setInvoiceTaxAmount(taxAmount)
        setInvoiceTotalAmount(totalAmount.toFixed(2))
        setLineItems(updatedLineIems);
    };

    const r2 = (n: number) => parseFloat(n.toFixed(2));
    const calculateTotal = async (quantity: number, unitPrice: number, taxPercent: number)  => {
        const subtotal = r2(quantity * unitPrice);
        const taxAmount = r2(subtotal * (taxPercent / 100));
        const total = r2(subtotal + taxAmount);
        return {
            subtotal,
            taxAmount,
            total
        };
    }

    const [jobItemsError, setJobItemsError] = useState('');

    const fetchAndSetJobItems = async (vId: string) => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const jId = selectedJob?.jobId || jobId || '';

        const [jobItemsRes, jobTasksRes, visitTasksRes] = await Promise.all([
            fetch(`${apiUrl}/jobs/getJobItemsByVisitId?visitId=${vId}&tenantId=${tenantId}`),
            jId ? fetch(`${apiUrl}/tasks?tenantId=${tenantId}&jobId=${jId}&visitId=`) : Promise.resolve(null),
            jId ? fetch(`${apiUrl}/tasks?tenantId=${tenantId}&jobId=${jId}&visitId=${vId}`) : Promise.resolve(null),
        ]);

        const jobItems: any[] = jobItemsRes.ok ? await jobItemsRes.json() : [];
        const jobTasks: any[] = jobTasksRes?.ok ? await jobTasksRes.json() : [];
        const visitTasks: any[] = visitTasksRes?.ok ? await visitTasksRes.json() : [];

        // flatten task items from both job-level and visit-level tasks
        const taskItems: any[] = [...jobTasks, ...visitTasks].flatMap((task: any) =>
            (task.items || []).map((item: any) => ({
                name: item.name,
                quantity: parseFloat(item.quantity) || 1,
                price: parseFloat(item.price) || 0,
            }))
        );

        const combined = [...jobItems, ...taskItems];
        if (!combined.length) return;

        const newItems: LineItemFormData[] = combined.map((item: any, idx: number) => {
            const qty = parseFloat(item.quantity) || 0;
            const price = parseFloat(item.price || item.unitPrice) || 0;
            const sub = qty * price;
            const total = item.total || sub;
            return {
                id: idx + 1,
                description: item.name || item.description || '',
                quantity: qty,
                unitPrice: price,
                tax: 0,
                lineTotal: total,
                subTotal: sub,
                taxAmount: 0,
                totalAmount: total,
            };
        });

        setLineItems(newItems);
        let subTotal = 0;
        let totalAmount = 0;
        newItems.forEach((li) => {
            subTotal += li.subTotal;
            totalAmount += li.lineTotal;
        });
        setInvoiceSubTotal(subTotal);
        setInvoiceTaxAmount(0);
        setInvoiceTotalAmount(totalAmount.toFixed(2));
    };

    // Auto-fetch items whenever a visit is selected from JobSelect
    useEffect(() => {
        if (selectedJob) {
            fetchAndSetJobItems(selectedJob.id);
        }
    }, [selectedJob?.id]);

    const addLineItemFromJobItem = async () => {
        const vIdToUse = selectedJob?.id || visitId || '';
        if (!vIdToUse) {
            setJobItemsError('Please select a job visit first.');
            return;
        }
        setJobItemsError('');
        await fetchAndSetJobItems(vIdToUse);
    };

    const addLineItem = () => {
        setLineItems([...lineItems, {
            id: lineItems.length + 1,
            description: "",
            quantity: 0,
            unitPrice: 0,
            tax: 0,
            lineTotal: 0,
            subTotal: 0,
            taxAmount: 0,
            totalAmount: 0
        }]);
    };

    const removeLineItem = async (index: number) => {
        if (lineItems.length >= 1) {
            const updatedItems = lineItems.filter((_, i) => i !== index - 1);

            setLineItems(updatedItems);

            let subTotal = 0;
            let taxAmount = 0;
            let totalAmount = 0;

            updatedItems.forEach(item => {
                subTotal += item.subTotal;
                taxAmount += item.taxAmount;
                totalAmount += item.lineTotal;
            });

            setInvoiceSubTotal(subTotal);
            setInvoiceTaxAmount(taxAmount);
            setInvoiceTotalAmount(totalAmount.toFixed(2));
        }
    };

    const handleSubmit = async (status: string) => {
        if (!tenantId) {
            setSubmitError('Tenant ID is required');
            return;
        }
        setSubmitError('');
        // Clear previous errors
        setValidationErrors({});
        const errors: { [key: string]: string } = {};

        // Resolve contactId from all available sources
        const resolvedContactId = contactId
            || selectedContact?.id
            || selectedJob?.contact?.id
            || '';

        // Validate property fields
        if (!invoiceDate) {
            errors.invoiceDate = 'Invoice Date is required';
        }
        if (!invoiceDueDate) {
            errors.invoiceDue = 'Invoice Due required';
        }
        if (!resolvedContactId) {
            errors.client = 'Client is required';
        } 
        // if (!propertyName) {
        //     errors.property = 'Property is required';
        // } 
        // if (!jobReference) {
        //     errors.jobReference = 'Job reference is required';
        // } 

        if (!lineItems.length) {
            errors.lineItems = 'Line Items required';
        }

        // Validate each lineItem's fields
        lineItems.forEach((lineItem, index) => {
            if (!lineItem.description) {
                errors[`lineItem_${index}_description`] = 'Description is required';
            }
            if (lineItem.tax === null || lineItem.tax === undefined || lineItem.tax === ('' as any)) {
                errors[`lineItem_${index}_tax`] = 'Tax is required';
            }
            if (!lineItem.quantity) {
                errors[`lineItem_${index}_quantity`] = 'Quantity is required';
            }
            if (!lineItem.unitPrice) {
                errors[`lineItem_${index}_unitPrice`] = 'Unit Price is required';
            }
        });
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return;
        }

        setIsSubmitting(true);
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

            const items = lineItems.map((lineItem) => ({
                desc: lineItem.description,
                qty: parseFloat(String(lineItem.quantity)) || 0,
                taxRate: parseFloat(String(lineItem.tax)) || 0,
                unitPrice: parseFloat(String(lineItem.unitPrice)) || 0,
            }));
            const resolvedVisitId = visitId || selectedJob?.id || undefined;
            const resolvedJobId = visitId ? undefined : (selectedJob ? selectedJob.jobId : selectedJobId) || undefined;
            const payload = {
                tenantId,
                jobId: resolvedJobId,
                visitId: resolvedVisitId,
                contactId: resolvedContactId,
                quoteId,
                items,
                status,
                invoiceNumber,
                dueAt: invoiceDueDate,
                total: invoiceTotalAmount
            };
            const response = await fetch(`${apiUrl}/invoices`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to add invoice');
            }

            await response.json();
            router.push(`/invoices?tenantId=${tenantId}`);
        } catch (error) {
            setSubmitError(error instanceof Error ? error.message : 'Failed to create invoice. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => {
        const queryParams = tenantId ? `?tenantId=${tenantId}` : '';
        router.push(`/invoices${queryParams}`);
    };

    const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
    const [propertyDetails, setPropertyDetails] = useState<Property | null>(null);
    const [loadingProperty, setLoadingProperty] = useState(false);


    useEffect(() => {
        if (!selectedProperty) {
        setPropertyDetails(null);
        return;
        }

        setLoadingProperty(true);
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        fetch(`${apiUrl}/properties/getProperty/${selectedProperty.id}`)
        .then((r) => r.json())
        .then((data: Property) => {
            setPropertyDetails(data);

            // Auto-select a contact from this property, if not already selected
            const primaryPc = data.contacts[0];
            if (primaryPc?.contact) {
            setSelectedContact(primaryPc.contact);
            setContactId(primaryPc.contact.id)
            setClientEmail(primaryPc.contact?.email)
            }
        })
        .catch(() => {})
        .finally(() => setLoadingProperty(false));
        setSelectedJob(null)
    }, [selectedProperty]);


    return (
        <>
            <div className="flex min-h-screen bg-[#f7f8fa] overflow-x-hidden">
                <LeftSidebar
                    collapsed={sidebarCollapsed}
                    setCollapsed={setSidebarCollapsed}
                    mobileMenuOpen={mobileMenuOpen}
                    setMobileMenuOpen={setMobileMenuOpen}
                    isMobile={isMobile}
                    colorScheme="blue"
                    activeItem="invoice"
                    tenantId={tenantId || undefined}
                />

                <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"
                    }`}>
                    <ContractorTopNavBar
                        isMobile={isMobile}
                        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                        sidebarCollapsed={sidebarCollapsed}
                        title="Invoices"
                        subtitle={"Create Invoice"}
                    />

                    <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4">

                        {/* Conditionally render Import View or Form */}
                         <div ref={importContainerRef} className="">
                                

                                {/* Content - Grid layout when results are present */}
                                <div className={`grid grid-cols-3 gap-6`}>
                                    {/* Left side - Import UI */}
                                    <div className="lg:col-span-2 space-y-6">
                                        <div className="rounded-xl border bg-white p-6">
                                            <h2 className="mb-4 font-semibold text-slate-800">Invoice Details</h2>

                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                                <Input label="Invoice No" placeholder="(auto)" value={invoiceNumber} disabled />
                                                <div>
                                                    <CalendarUI label="Invoice Date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => { setInvoiceDate(date); setValidationErrors(prev => ({ ...prev, invoiceDate: '' })); }} />
                                                    {validationErrors.invoiceDate && <p className="text-xs text-red-500 mt-1">{validationErrors.invoiceDate}</p>}
                                                </div>
                                                <div>
                                                    <CalendarUI label="Due Date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => { setInvoiceDueDate(date); setValidationErrors(prev => ({ ...prev, invoiceDue: '' })); }} />
                                                    {validationErrors.invoiceDue && <p className="text-xs text-red-500 mt-1">{validationErrors.invoiceDue}</p>}
                                                </div>
                                            </div>

                                            
                                            {
                                                (jobId || visitId) ?
                                                (
                                                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                                                        <Input label="Client" value={clientName} />
                                                        <Input label="Property" value={propertyName} />
                                                    </div>
                                                )
                                                :
                                                (
                                                    <div className="space-y-6 w-full">
                                                        {/* Selectors */}
                                                        <div className="grid gap-4 md:grid-cols-2">
                                                            <div>
                                                                <InvoiceContactSelect
                                                                tenantId={tenantId}
                                                                value={selectedContact}
                                                                selectedProperty={selectedProperty}
                                                                onChange={(c: any) => {
                                                                    setSelectedContact(c);
                                                                    setContactId(c.id);
                                                                    setClientEmail(c.email);
                                                                    setValidationErrors(prev => ({ ...prev, client: '' }));
                                                                }}
                                                                />
                                                                {validationErrors.client && <p className="text-xs text-red-500 mt-1">{validationErrors.client}</p>}
                                                            </div>
                                                            <InvoicePropertySelect
                                                            tenantId={tenantId}
                                                            selectedContact={selectedContact}
                                                            value={selectedProperty}
                                                            onChange={(p) => setSelectedProperty(p)}
                                                            />
                                                        </div>

                                                        {/* Selected contact display */}
                                                        {/* <div className="border rounded-md p-4 bg-muted/40">
                                                            <h3 className="font-semibold mb-2">Selected contact</h3>
                                                            {selectedContact ? (
                                                            <div className="space-y-1 text-sm">
                                                                <div>
                                                                <span className="font-medium">{selectedContact.name}</span>
                                                                </div>
                                                                {selectedContact.email && (
                                                                <div className="text-muted-foreground">
                                                                    Email: {selectedContact.email}
                                                                </div>
                                                                )}
                                                                {selectedContact.phone && (
                                                                <div className="text-muted-foreground">
                                                                    Phone: {selectedContact.phone}
                                                                </div>
                                                                )}
                                                            </div>
                                                            ) : (
                                                            <p className="text-sm text-muted-foreground">
                                                                No contact selected.
                                                            </p>
                                                            )}
                                                        </div> */}

                                                        {/* Selected property display */}
                                                        {/* <div className="border rounded-md p-4 bg-muted/40">
                                                            <h3 className="font-semibold mb-2">Selected property</h3>
                                                            {loadingProperty && (
                                                            <p className="text-sm text-muted-foreground">
                                                                Loading property…
                                                            </p>
                                                            )}
                                                            {!loadingProperty && propertyDetails ? (
                                                            <div className="space-y-2 text-sm">
                                                                <div className="font-medium">
                                                                {propertyDetails.name}
                                                                </div>
                                                                <div className="text-muted-foreground">
                                                                {propertyDetails.address}
                                                                </div>
                                                                {propertyDetails.contacts[0]?.contact && (
                                                                <div className="text-muted-foreground text-xs">
                                                                    Primary contact:{' '}
                                                                    {propertyDetails.contacts[0].contact.name}{' '}
                                                                    {propertyDetails.contacts[0].contact.email &&
                                                                    `· ${propertyDetails.contacts[0].contact.email}`}
                                                                </div>
                                                                )}
                                                            </div>
                                                            ) : !loadingProperty ? (
                                                            <p className="text-sm text-muted-foreground">
                                                                No property selected.
                                                            </p>
                                                            ) : null}
                                                        </div> */}
                                                    </div>
                                                )
                                            }
                                            
                                            

                                            <p className="mt-1 text-xs text-slate-500">
                                                Billing contact: {clientEmail}
                                            </p>
                                            {
                                                (jobId || visitId) ?
                                                (
                                                    <div className="mt-4">
                                                        <Input
                                                        label="Job Reference"
                                                        value={jobReference}
                                                        />
                                                    </div>
                                                ) :
                                                (
                                                    <div className="mt-4">
                                                        <JobSelect
                                                            tenantId={tenantId}
                                                            selectedContact={selectedContact}
                                                            selectedProperty={selectedProperty}
                                                            value={selectedJob}
                                                            onChange={(visit) => {
                                                                setSelectedJob(visit);
                                                                if (visit) {
                                                                    setSelectedJobId(visit.id);
                                                                    setContactId(visit.contact?.id || '');
                                                                    setClientEmail(visit.contact?.email || null);
                                                                    setPropertyName(visit.property?.address || '');
                                                                }
                                                            }}
                                                            />
                                                    </div>
                                                )
                                            }
                                            
                                            
                                        </div>
                                        {/* Line Items */}
                                        <div className="rounded-xl border bg-white p-6">
                                            <div className="mb-4 flex items-center justify-between">
                                                <div>
                                                    <h2 className="font-semibold text-slate-800">Line items</h2>
                                                    {validationErrors.lineItems && <p className="text-xs text-red-500 mt-0.5">{validationErrors.lineItems}</p>}
                                                </div>
                                                <div className="flex gap-3 text-sm">
                                                <div className="flex flex-col items-end gap-1">
                                                <button className="font-medium rounded-md border px-3 py-2" onClick={addLineItemFromJobItem}>
                                                    Add from Job Items
                                                </button>
                                                {jobItemsError && <p className="text-xs text-red-500">{jobItemsError}</p>}
                                                </div>
                                                <button className="font-medium" onClick={addLineItem}>
                                                    + Add Line
                                                </button>
                                                </div>
                                            </div>

                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm">
                                                <thead className="border-b text-slate-500">
                                                    <tr>
                                                    <th className="py-2 text-left">#</th>
                                                    <th>Description</th>
                                                    <th>Qty</th>
                                                    <th>Unit Price</th>
                                                    <th>Tax %</th>
                                                    <th className="text-right">Line Total</th>
                                                    <th></th>
                                                    </tr>
                                                </thead>

                                                <tbody className="divide-y">
                                                    {
                                                        lineItems.map((lineItem, index) => {
                                                            const rowErrors = {
                                                                description: validationErrors[`lineItem_${index}_description`],
                                                                quantity: validationErrors[`lineItem_${index}_quantity`],
                                                                unitPrice: validationErrors[`lineItem_${index}_unitPrice`],
                                                                tax: validationErrors[`lineItem_${index}_tax`],
                                                            };
                                                            return (
                                                                <LineRow
                                                                    key={lineItem.id}
                                                                    index={index+1}
                                                                    description={lineItem.description}
                                                                    quantity={lineItem.quantity}
                                                                    unitPrice={lineItem.unitPrice}
                                                                    lineTotal={lineItem.lineTotal}
                                                                    tax={lineItem.tax}
                                                                    removeLineItem={removeLineItem}
                                                                    updateLineItemData={handleLineItemChange}
                                                                    errors={rowErrors}
                                                                    />
                                                            )
                                                        })
                                                    }
                                                </tbody>
                                                </table>
                                            </div>

                                            {/* Totals */}
                                            <div className="mt-6 flex justify-end">
                                                <div className="w-64 space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-slate-500">Subtotal</span>
                                                    <span>${invoiceSubTotal}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-slate-500">Tax</span>
                                                    <span>${invoiceTaxAmount}</span>
                                                </div>
                                                <div className="flex justify-between border-t pt-2 font-semibold">
                                                    <span>Total</span>
                                                    <span>${invoiceTotalAmount}</span>
                                                </div>
                                                </div>
                                            </div>
                                            </div>
                                    </div>

                                    {/* Right side - Results Sidebar */}
                                    <div className="space-y-6">
                                        <div className="rounded-xl border bg-white p-6">
                                            <div className="mb-3 flex items-center justify-between">
                                                <h3 className="font-semibold">Job Snapshot</h3>
                                                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                                                Completed
                                                </span>
                                            </div>

                                            <p className="font-medium">
                                                Replace split system in Unit 12
                                            </p>
                                            <p className="text-sm text-slate-500">J-10452</p>

                                            <div className="mt-3 text-sm text-slate-600 space-y-1">
                                                <p>
                                                <strong>Scheduled:</strong> 10 Dec 2025 10:00
                                                </p>
                                                <p>
                                                <strong>Team:</strong> Sam Turner, Alex Chen
                                                </p>
                                            </div>
                                        </div>
                                        <div className="rounded-xl border bg-white p-6">
                                            <h3 className="mb-4 font-semibold">Invoice Settings</h3>

                                            <Select label="Payment Terms" value="14" options={paymentTerms} />
                                            <Select label="Tax Mode" value="Exclusive" options={taxMode} />

                                            <div className="mt-4">
                                                <span className="text-xs text-slate-500">Service Type</span>
                                                <div className="mt-1 inline-block rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-medium text-orange-600">
                                                Inbuilt (SP)
                                                </div>
                                            </div>
                                        </div>

                                        
                                    </div>
                                    
                                </div>

                                {/* Footer */}
                                <div className="border-t border-gray-200 flex flex-col gap-3 pt-3">
                                {submitError && (
                                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{submitError}</p>
                                )}
                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => {
                                            handleCancel()
                                        }}
                                        className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <Button 
                                        variant="outline"
                                        onClick={() => {handleSubmit('draft')}}
                                        disabled={isSubmitting}
                                        // onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                                    >
                                        {isSubmitting ? 'Saving...' : 'Save as Draft'}
                                    </Button>
                                    <Button 
                                        variant="primary"
                                        onClick={() => {handleSubmit('sent')}}
                                        disabled={isSubmitting}
                                        // onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                                    >
                                        {isSubmitting ? 'Saving...' : 'Save & Send'}
                                    </Button>
                                </div>
                                </div>
                            </div>

                    </main>
                </div>
            </div>
        </>
    );
}

export default function AddInvoicePage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AddInvoiceContent />
        </Suspense>
    );
}