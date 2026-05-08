"use client";
import React, { useState, Suspense, useRef, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { cardContainer } from "@/shared/lib/ui";
import Script from 'next/script';
import Input from "@/features/invoices/components/Input";
import Select from "@/features/invoices/components/Select";
import LineRow from "@/features/invoices/components/LineRow";
import InvoiceRow from "@/features/invoices/components/InvoiceRow";
import TotalRow from "@/features/invoices/components/TotalRow";
import InsightRow from "@/features/invoices/components/InsightRow";
import Button from "@/features/invoices/components/Button";
import { CalendarUI } from "@/features/invoices/components/Calendar";
import { Textarea } from "@/shared/ui";
import PaymentsTable from "@/features/invoices/components/PaymentsTable";
import moment from 'moment';

export const dynamic = 'force-dynamic';

interface LineItem {
    desc: string;
    qty: number;
    unitPrice: number;
    taxRate: number
}
interface InvoiceData {
    id: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    address: string;
    invoiceServicesItems : string;
    invoiceAmount: number;
    status: string;
    followupsDates: string;
    nextFollowupDate: string;
    currency: string;
    createdAt: string;
    updatedAt: string;
    contact: string;
    propertyName: string;
    jobId: string;
    dueDays: number;
    items: LineItem[]
}

function ViewInvoiceContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const params = useParams();
    const tenantId = searchParams.get('tenantId');
    const invoiceId = params.id;

    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [invoiceDetails, setInvoiceDetails] = useState<InvoiceData | null>(null);
    const [invoiceSubTotal, setInvoiceSubTotal] = useState<number>(0)
    const [invoiceTaxAmount, setInvoiceTaxAmount] = useState<number>(0)
    const [invoiceTotalAmount, setInvoiceTotalAmount] = useState<string>('0')
    const [paymentDate, setPaymentDate] = useState<string>('')
    const [paymentMethod, setPaymentMethod] = useState<string>('bank_transfer')
    const [showRecordPayment, setShowRecordPayment] = useState<boolean>(false)
    const [paymentAmount, setPaymentAmount] = useState<number>(0)
    const [paymentNotes, setPaymentNotes] = useState<string>('')
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSendSubmitting, setIsSendSubmitting] = useState(false);
    const [isRPSubmitting, setIsRPSubmitting] = useState(false);
    const importContainerRef = useRef<HTMLDivElement>(null);
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
    const [selectedTab, setSelectedTab] = useState<string>('Summary');
    const [invoiceNotes, setInvoiceNotes] = useState([]);
    const [amountPaid, setAmountPaid] = useState<number>(0);
    
    function formatDate(date: Date | undefined) {
        if (!date) {
            return ""
        }

        return date.toLocaleDateString("en-CA")
    }

    useEffect(() => {
        setPaymentDate(formatDate(new Date()))
    }, [])
    const handleSubmit = async (status: string) => {
        if (!tenantId) {
            alert('Tenant ID is required');
            return;
        }
        console.log("called submit ....")
        // Clear previous errors
        setValidationErrors({});
        const errors: { [key: string]: string } = {};

        // Validate property fields
        if (!paymentDate) {
            errors.paymentDate = 'Payment Date is required';
        }
        if (!paymentAmount) {
            errors.paymentAmount = 'Payment Amount required';
        }
        if (!paymentMethod) {
            errors.paymentMethod = 'Payment Method is required';
        } 
        // if (!propertyName) {
        //     errors.property = 'Property is required';
        // } 
        // if (!jobReference) {
        //     errors.jobReference = 'Job reference is required';
        // } 

        console.log(errors)
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return;
        }

        setIsSubmitting(true);
        console.log("step 3")
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

            // Submitting invoice data
            
            const payload =  {
                tenantId,
                invoiceId,
                amount: paymentAmount,
                receivedAt: paymentDate,
                method: paymentMethod,
                ref: paymentNotes
            }
            console.log("payload")
            console.log(payload)
            const response = await fetch(`${apiUrl}/invoices/createPayment`, {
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

            toggleRecordPayment()
            if(invoiceId) {
                fetchInvoiceNotes(invoiceId)
                fetchPaymentTotals(invoiceId)
            }
            
        } catch (error) {
            console.error('Error creating invoice:', error);
            alert('Failed to create invoice. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };
    const calculateTotal = (quantity: number, unitPrice: number, taxPercent: number)  => {
        const subtotal = quantity * unitPrice;
        const taxAmount = subtotal * (taxPercent / 100);
        const total = subtotal + taxAmount;
        console.log(quantity, unitPrice, taxPercent)
        return {
            subtotal,
            taxAmount,
            total
        };
    }

    const getTotal = async (item: LineItem) =>{
        const totals = calculateTotal(item.qty, item.unitPrice, item.taxRate)
        return totals.total
    }

    const calcTotals = async (items: LineItem[]) => {
        let subTotal = 0
        let taxAmount = 0
        let totalAmount = 0
        items.map((lineItemData) => {
            const lineItem = calculateTotal(lineItemData.qty, lineItemData.unitPrice, lineItemData.taxRate)
            subTotal += lineItem.subtotal
            taxAmount += lineItem.taxAmount
            totalAmount += lineItem.total
        })
        setInvoiceSubTotal(subTotal)
        setInvoiceTaxAmount(taxAmount)
        setInvoiceTotalAmount(totalAmount.toFixed(2))
    }
    
    const fetchInvoiceDetails = async (invoiceId: string | string[]) => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

        const payload =  {}
        const response = await fetch(`${apiUrl}/invoices/getInvoice/${invoiceId}`);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to get job');
        }

        const result = await response.json();
        console.log("result")
        console.log(result)
        if(result.id) {
            setInvoiceDetails(result)
            calcTotals(result.items)
        }
    }
    const fetchPaymentTotals = async (invoiceId: string | string[]) => {
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
            const response = await fetch(`${apiUrl}/invoices/getPayments?tenantId=${tenantId}&invoiceId=${invoiceId}`);
            if (!response.ok) return;
            const payments = await response.json();
            const paid = Array.isArray(payments)
                ? payments.reduce((sum: number, p: any) => sum + parseFloat(p.amount || '0'), 0)
                : 0;
            setAmountPaid(paid);
        } catch { /* silently fail */ }
    };

    const fetchInvoiceNotes = async (invoiceId: string | string[]) => {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

        const payload =  {}
        const response = await fetch(`${apiUrl}/invoices/getInvoiceNotes/${invoiceId}`);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to get job');
        }

        const result = await response.json();
        console.log("invoice notes result")
        console.log(result)
        if(result) {
            setInvoiceNotes(result)
        }
    }
    useEffect(() => {
        if(invoiceId) {
            fetchInvoiceDetails(invoiceId)
            fetchInvoiceNotes(invoiceId)
            fetchPaymentTotals(invoiceId)
        }
    }, [invoiceId])

    const sendInvoice = async () => {
        setIsSendSubmitting(true)
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const response = await fetch(`${apiUrl}/invoices/sendInvoice/${invoiceId}`);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to send invoice');
        }

        const result = await response.json();
        setIsSendSubmitting(false)
    }
    const sendInvoiceReminder = async () => {
        setIsRPSubmitting(true)
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const response = await fetch(`${apiUrl}/invoices/sendInvoiceReminder/${invoiceId}`);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to send invoice');
        }

        const result = await response.json();
        setIsRPSubmitting(false)
    }
    
    const toggleRecordPayment = async () => {
        setShowRecordPayment(!showRecordPayment)
    }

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
                        subtitle={"View Invoice"}
                    />

                    <main className="flex-1 overflow-y-auto p-3 sm:p-2 md:p-2 lg:p-2 space-y-4">

                         <div ref={importContainerRef} className="">
                                
                            <div className="min-h-screen bg-slate-50 p-2">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-sm text-slate-500">
                                        Invoices / SP-CMI-000143
                                        </p>
                                        <h1 className="text-2xl font-semibold">
                                        Invoice SP-CMI-000143
                                        </h1>

                                        <p className="mt-1 text-sm text-slate-600">
                                        Client: {invoiceDetails?.contact} · Property: {invoiceDetails?.propertyName}
                                        </p>

                                        <div className="mt-2 inline-flex items-center gap-2">
                                            {
                                                invoiceDetails?.dueDays && invoiceDetails?.dueDays > 0 ? 
                                                (
                                                    <div>
                                                        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-600">
                                                            Overdue
                                                        </span>
                                                        <span className="text-sm text-slate-500">
                                                            Due 20 Dec 2025 · 5 days overdue
                                                        </span>
                                                    </div>
                                                ) : null
                                            }
                                        
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <Button variant="outline" onClick={() => router.push(`/invoices${tenantId ? `?tenantId=${tenantId}` : ''}`)}>Back</Button>
                                        <Button variant="outline" onClick={() => router.push(`/invoices/${invoiceId}/edit${tenantId ? `?tenantId=${tenantId}` : ''}`)}>Edit</Button>
                                        <Button variant="primary" onClick={sendInvoice}>{isSendSubmitting ? 'Sending...' : 'Send'}</Button>
                                        <Button variant="outline" onClick={sendInvoiceReminder}>{isRPSubmitting ? 'Saving...' : 'Send Reminder'}</Button>
                                        <Button variant="dark" onClick={toggleRecordPayment}>Record Payment</Button>
                                    </div>
                                </div>
                                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                                    <div className="lg:col-span-2 rounded-xl border border-dashed bg-white p-6">
                                        <div className="mb-4 flex justify-between text-sm text-slate-500">
                                            <h3 className="font-semibold text-slate-800">Invoice Preview</h3>
                                            <span>Last updated 12 Dec 2025 15:32 by John Smith</span>
                                        </div>

                                        <div className="rounded-lg border p-6">
                                            {/* Header */}
                                            <div className="flex justify-between">
                                            <div>
                                                <h2 className="text-lg font-semibold">Samepage Contractor</h2>
                                                <p className="text-sm text-slate-500">
                                                Contractor business details here
                                                </p>
                                            </div>

                                            <div className="text-right text-sm">
                                                <p className="font-semibold">INVOICE</p>
                                                <p>No: {invoiceDetails?.invoiceNumber}</p>
                                                <p>Job: {invoiceDetails?.jobId}</p>
                                            </div>
                                            </div>

                                            {/* Bill To */}
                                            <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
                                            <div>
                                                <p className="font-medium">Bill To</p>
                                                <p>{invoiceDetails?.contact}</p>
                                                <p className="text-slate-500">{invoiceDetails?.address}</p>
                                            </div>

                                            <div>
                                                <p className="font-medium">Invoice Details</p>
                                                <p>Invoice Date: {invoiceDetails?.invoiceDate}</p>
                                                <p>Due Date: {invoiceDetails?.dueDate}</p>
                                            </div>
                                            </div>

                                            {/* Items */}
                                            <table className="mt-6 w-full text-sm">
                                            <thead className="border-b text-slate-500">
                                                <tr>
                                                <th className="text-left">#</th>
                                                <th className="text-left">Description</th>
                                                <th>Qty</th>
                                                <th>Unit</th>
                                                <th>Tax</th>
                                                <th className="text-right">Total</th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y">
                                                {invoiceDetails?.items.length ?
                                                (
                                                    invoiceDetails.items.map((itemData, i) => {
                                                        return (
                                                            <InvoiceRow
                                                                index={i}
                                                                desc={itemData.desc}
                                                                total={itemData.qty * itemData.unitPrice + (itemData.qty * itemData.unitPrice  * (itemData.taxRate / 100))}
                                                                unitPrice={itemData.unitPrice}
                                                                qty={itemData.qty}
                                                                tax={itemData.taxRate}
                                                                />
                                                        )
                                                    })
                                                )
                                                : null
                                                }
                                                
                                            </tbody>
                                            </table>

                                            {/* Totals */}
                                            <div className="mt-6 flex justify-end">
                                            <div className="w-64 space-y-2 text-sm">
                                                <TotalRow label="Subtotal" value={'$'+invoiceSubTotal} />
                                                <TotalRow label="Tax" value={'$'+invoiceTaxAmount} />
                                                <TotalRow label="Total" value={'$'+invoiceTotalAmount} bold />
                                            </div>
                                            </div>

                                            {/* Footer */}
                                            <p className="mt-6 text-xs text-slate-500">
                                            Payment terms, bank details, and any footer text from tenant settings appear here.
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="mt-4 flex justify-end gap-3">
                                            <Button variant="outline">Download PDF</Button>
                                            <Button variant="link">Open in Client Portal</Button>
                                        </div>
                                    </div>
                                    {/* right side content */}
                                    <div className="space-y-6">
                                        {!showRecordPayment ?
                                        <>
                                            <div className="rounded-xl border bg-white p-6">
                                                <h3 className="mb-4 font-semibold">Invoice Insights</h3>

                                                <div className="mb-4 flex gap-1">
                                                    {["Summary", "Payments", "Reminders", "History"].map(tab => (
                                                    <button
                                                        key={tab}
                                                        style={{
                                                            backgroundColor: selectedTab === tab ? '#F97316' : 'transparent',
                                                            color: selectedTab === tab ? 'white' : '#6b7280',
                                                        }}
                                                        className="flex-1 rounded-md border px-3 py-2 text-sm text-slate-600"
                                                        onClick={() => setSelectedTab(tab)}
                                                    >
                                                        {tab}
                                                    </button>
                                                    ))}
                                                </div>
                                                    {
                                                        selectedTab == 'Summary' ?
                                                        <div className="space-y-3 text-sm">
                                                            <InsightRow label="Total Amount" value={'$'+invoiceTotalAmount} />
                                                            <InsightRow label="Amount Paid" value={'$'+amountPaid.toFixed(2)} />
                                                            <InsightRow label="Outstanding" value={'$'+(Math.max(parseFloat(invoiceTotalAmount) - amountPaid, 0)).toFixed(2)} bold />
                                                            <InsightRow label="Due Date" value={invoiceDetails?.dueDate} />
                                                            {
                                                                invoiceDetails?.dueDays && invoiceDetails?.dueDays > 0 ?
                                                                <InsightRow label="Days Overdue" value={invoiceDetails?.dueDays} />
                                                                : null
                                                            }
                                                        </div> : null
                                                    }
                                                    {
                                                        selectedTab == 'Payments' ?
                                                        <div className="space-y-3 text-sm">
                                                            <PaymentsTable tenantId={tenantId || undefined} invoiceId={invoiceId || undefined} />
                                                        </div> : null
                                                    }
                                                    {
                                                        selectedTab == 'Reminders' ?
                                                        <div className="space-y-3 text-sm">
                                                            {
                                                                invoiceNotes.length ? 
                                                                    (
                                                                        <div>
                                                                            <h3 className="mb-2 font-semibold">All Reminders</h3>
                                                                            {
                                                                                invoiceNotes.map((invoiceNote: any) => {
                                                                                    return (
                                                                                        <span className="flex w-full text-sm text-slate-500">
                                                                                            {moment(invoiceNote.createdAt).format('DD MMM YYYY')}: {invoiceNote.note}
                                                                                        </span>
                                                                                    )
                                                                                })
                                                                            }
                                                                            
                                                                        </div>
                                                                    )
                                                                : null
                                                            }
                                                        </div> : null
                                                    }
                                                
                                            </div>
                                            <div className="rounded-xl border bg-white p-6">
                                                <h3 className="mb-2 font-semibold">Client & Property</h3>
                                                <p className="font-medium">{invoiceDetails?.contact}</p>
                                                <p className="text-sm text-slate-500">
                                                    {invoiceDetails?.propertyName}
                                                </p>
                                            </div>
                                            <div className="rounded-xl border bg-white p-6">
                                                <h3 className="mb-3 font-semibold">Notes</h3>

                                                <label className="text-xs text-slate-500">
                                                    Internal notes (not visible to client)
                                                </label>
                                                <textarea className="mt-1 w-full rounded-md border p-2 text-sm" />

                                                <label className="mt-4 block text-xs text-slate-500">
                                                    Public notes (shown on invoice)
                                                </label>
                                                <textarea className="mt-1 w-full rounded-md border p-2 text-sm" />

                                                <p className="mt-4 text-xs text-slate-400">
                                                    Payments / Reminders / History tables would display here in full implementation.
                                                </p>
                                            </div>
                                        </>:
                                        <>
                                            <div className="rounded-xl border bg-white p-6">
                                                <div className="grid grid-cols-1 gap-4">
                                                    <Input label="Payment Amount" placeholder=""  onChange={(e: any) => setPaymentAmount(e.target.value)}  />
                                                    {/* <Input label="Due Date" placeholder="dd/mm/yyyy" /> */}
                                                </div>
                                                <div className="mt-3">
                                                    <CalendarUI label="Payment Date" placeholder="dd/mm/yyyy" updateDateValue={(date: string) => {setPaymentDate(date); console.log(date)}} />
                                                </div>
                                                <div>
                                                    <Select
                                                        label="Payment Method"
                                                        value={paymentMethod}
                                                        onChange={(e: any) => setPaymentMethod(e.target.value)}
                                                        options={[
                                                        { label: 'Bank Transfer', value: 'Bank Transfer' },
                                                        { label: 'Credit Card', value: 'Credit Card' },
                                                        { label: 'Cash', value: 'Cash' }
                                                        ]}
                                                    />
                                                </div>
                                                <div className="grid grid-cols-1 gap-4">
                                                    <label className="text-xs text-slate-500">{'Reference/Notes'}</label>
                                                    <div className="mt-1 w-full text-sm">
                                                        <Textarea placeholder="Optional Notes" onChange={(e) => setPaymentNotes(e.target.value)} />
                                                    </div>
                                                    
                                                </div>
                                                <div className="mt-3 flex justify-end gap-3">
                                                    <Button 
                                                        variant="outline"
                                                        onClick={toggleRecordPayment}
                                                        // onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                                                    >
                                                        {'Cancel'}
                                                    </Button>
                                                    <Button 
                                                        variant="dark"
                                                        onClick={handleSubmit}
                                                        disabled={isSubmitting}
                                                        // onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#F97316'}
                                                    >
                                                        {isSubmitting ? 'Saving...' : 'Record Payment'}
                                                    </Button>
                                                </div>
                                            </div>
                                        </>
}
                                    </div>
                                </div>
                            </div>
                                

                               
                        </div>
                        
                    </main>
                </div>
            </div>
        </>
    );
}

export default function ViewInvoicePage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ViewInvoiceContent />
        </Suspense>
    );
}