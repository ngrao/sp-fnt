'use client';
import React, { useState, Suspense, useRef, useEffect } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import LeftSidebar from '@/shared/components/LeftSidebar';
import ContractorTopNavBar from '@/shared/components/ContractorTopNavBar';
import Input from '@/features/invoices/components/Input';
import Select from '@/features/invoices/components/Select';
import LineRow from '@/features/invoices/components/LineRow';
import { CalendarUI } from '@/features/invoices/components/Calendar';
import { ContactSelect } from '@/features/invoices/components/SelectContact';
import { JobSelect } from '@/features/invoices/components/JobSelect';
import { PropertySelect } from '@/features/invoices/components/PropertySelect';
import { Contact, JobVisitOption, Property } from '@/features/invoices/types';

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

interface ApiInvoiceItem {
  desc: string;
  qty: number;
  unitPrice: number;
  taxRate: number;
}

interface ApiInvoice {
  id: string;
  tenantId: string;
  jobId: string | null;
  quoteId: string | null;
  contactId: string;
  invoiceAmount: number;
  dueDate: string | null;
  invoiceDate?: string | null;
  status: string;
  contactName?: string;
  contactEmail?: string;
  propertyName?: string;
  propertyId?: string;
  items: ApiInvoiceItem[];
  invoiceNumber: string;
}

function EditInvoiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const tenantId = (searchParams.get('tenantId') as string) || '';
  const invoiceId = params.id as string;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const [submitError, setSubmitError] = useState('');

  const [clientName, setClientName] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string | null>('');
  const [propertyName, setPropertyName] = useState<string>('');
  const [jobReference, setJobReference] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>('');
  const [invoiceDueDate, setInvoiceDueDate] = useState<string>('');
  const [invoiceSubTotal, setInvoiceSubTotal] = useState<number>(0);
  const [invoiceTaxAmount, setInvoiceTaxAmount] = useState<number>(0);
  const [invoiceTotalAmount, setInvoiceTotalAmount] = useState<string>('0');
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [contactId, setContactId] = useState<string>('');
  const [quoteId, setQuoteId] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [status, setStatus] = useState<string>('draft');

  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [propertyDetails, setPropertyDetails] = useState<Property | null>(null);
  const [loadingProperty, setLoadingProperty] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobVisitOption | null>(null);

  const importContainerRef = useRef<HTMLDivElement>(null);

  const paymentTerms = [
    { label: '7 Days', value: '7' },
    { label: '14 Days', value: '14' },
    { label: '30 Days', value: '30' },
    { label: '60 Days', value: '60' },
    { label: '60+ Days', value: '60+' },
  ];
  const taxMode = [
    { label: 'Tax Inclusive', value: 'Inclusive' },
    { label: 'Tax Exclusive', value: 'Exclusive' },
  ];

  const [lineItems, setLineItems] = useState<LineItemFormData[]>([]);

  const calculateTotal = (quantity: number, unitPrice: number, taxPercent: number) => {
    const subtotal = quantity * unitPrice;
    const taxAmount = subtotal * (taxPercent / 100);
    const total = subtotal + taxAmount;
    return { subtotal, taxAmount, total };
  };

  const recalcTotalsFromItems = (items: LineItemFormData[]) => {
    let subTotal = 0;
    let taxAmount = 0;
    let totalAmount = 0;
    items.forEach((item) => {
      subTotal += item.subTotal;
      taxAmount += item.taxAmount;
      totalAmount += item.lineTotal;
    });
    setInvoiceSubTotal(subTotal);
    setInvoiceTaxAmount(taxAmount);
    setInvoiceTotalAmount(totalAmount.toFixed(2));
  };

  const handleLineItemChange = async (index: number, field: string, value: string | boolean) => {
    const updatedLineItems = [...lineItems];
    const idx = index - 1;
    updatedLineItems[idx] = {
      ...updatedLineItems[idx],
      [field]: value,
    };

    const quantity = parseFloat(String(updatedLineItems[idx].quantity)) || 0;
    const unitPrice = parseFloat(String(updatedLineItems[idx].unitPrice)) || 0;
    const tax = parseFloat(String(updatedLineItems[idx].tax));
    const totals = calculateTotal(quantity, unitPrice, isNaN(tax) ? 0 : tax);
    updatedLineItems[idx] = {
      ...updatedLineItems[idx],
      lineTotal: totals.total,
      subTotal: totals.subtotal,
      taxAmount: totals.taxAmount,
    };

    setLineItems(updatedLineItems);
    recalcTotalsFromItems(updatedLineItems);
  };

  const addLineItem = () => {
    setLineItems((prev) => {
      const next = [
        ...prev,
        {
          id: prev.length + 1,
          description: '',
          quantity: 0,
          unitPrice: 0,
          tax: 0,
          lineTotal: 0,
          subTotal: 0,
          taxAmount: 0,
          totalAmount: 0,
        },
      ];
      return next;
    });
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    const updatedItems = lineItems.filter((_, i) => i !== index - 1);
    setLineItems(updatedItems);
    recalcTotalsFromItems(updatedItems);
  };

  const fetchInvoice = async (id: string) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const resp = await fetch(`${apiUrl}/invoices/getInvoice/${id}`);
    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.message || 'Failed to load invoice');
    }
    const data: ApiInvoice = await resp.json();

    // Map API -> UI state
    setSelectedJobId(data.jobId || '');
    setQuoteId(data.quoteId || '');
    setContactId(data.contactId);
    setStatus(data.status || 'draft');
    setInvoiceTotalAmount(data.invoiceAmount.toFixed(2));
    setInvoiceDate(data.invoiceDate ? data.invoiceDate : '');
    setInvoiceDueDate(data.dueDate ? data.dueDate : '');
    setClientName(data.contactName || '');
    setClientEmail(data.contactEmail || '');
    setPropertyName(data.propertyName || '');
    setInvoiceNumber(data.invoiceNumber || '');

    const mappedItems: LineItemFormData[] = (data.items || []).map((item, idx) => {
      const totals = calculateTotal(item.qty, item.unitPrice, item.taxRate);
      return {
        id: idx + 1,
        description: item.desc,
        quantity: item.qty,
        unitPrice: item.unitPrice,
        tax: item.taxRate,
        lineTotal: totals.total,
        subTotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        totalAmount: totals.total,
      };
    });
    setLineItems(mappedItems);
    recalcTotalsFromItems(mappedItems);

    // Hydrate contact/property/job selects only when IDs are present
    if (data.contactId) {
      const contactResp = await fetch(`${apiUrl}/jobs/contacts/${data.contactId}?tenantId=${tenantId}`);
      if (contactResp.ok) setSelectedContact(await contactResp.json());
    }
    if (data.propertyId) {
      const propertyResp = await fetch(`${apiUrl}/properties/${data.propertyId}?tenantId=${tenantId}`);
      if (propertyResp.ok) setSelectedProperty(await propertyResp.json());
    }
    if (data.jobId) {
      const jobResp = await fetch(`${apiUrl}/jobs/getJob/${data.jobId}?tenantId=${tenantId}`);
      if (jobResp.ok) setSelectedJob(await jobResp.json());
    }
  };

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

  useEffect(() => {
    if (invoiceId) {
      fetchInvoice(invoiceId).catch((e) => console.error(e));
    }
  }, [invoiceId]);

  // Property change side-effect (same pattern as add page)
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
        const primaryPc = data.contacts[0];
        if (primaryPc?.contact) {
          setSelectedContact(primaryPc.contact);
          setContactId(primaryPc.contact.id);
          setClientEmail(primaryPc.contact.email);
          setClientName(primaryPc.contact.name || '');
        }
      })
      .catch(() => {})
      .finally(() => setLoadingProperty(false));
    setSelectedJob(null);
    setSelectedJobId('');
  }, [selectedProperty]);

  const handleSubmit = async (sendImmediately: boolean) => {
    if (!tenantId) {
      setSubmitError('Tenant ID is required');
      return;
    }

    setSubmitError('');
    setValidationErrors({});
    const errors: { [key: string]: string } = {};

    if (!invoiceDate) errors.invoiceDate = 'Invoice Date is required';
    if (!invoiceDueDate) errors.invoiceDue = 'Invoice Due required';
    if (!contactId) errors.client = 'Client is required';
    if (!lineItems.length) errors.lineItems = 'Line Items required';

    lineItems.forEach((lineItem, index) => {
      if (!lineItem.description) errors[`lineItem_${index}_description`] = 'Description is required';
      if (lineItem.tax === null || lineItem.tax === undefined || lineItem.tax === ('' as any)) errors[`lineItem_${index}_tax`] = 'Tax is required';
      if (!lineItem.quantity) errors[`lineItem_${index}_quantity`] = 'Quantity is required';
      if (!lineItem.unitPrice) errors[`lineItem_${index}_unitPrice`] = 'Unit Price is required';
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      const itemsPayload = lineItems.map((lineItem) => ({
        desc: lineItem.description,
        qty: parseFloat(String(lineItem.quantity)) || 0,
        taxRate: parseFloat(String(lineItem.tax)) || 0,
        unitPrice: parseFloat(String(lineItem.unitPrice)) || 0,
      }));

      const payload = {
        tenantId,
        jobId: selectedJobId || null,
        contactId,
        quoteId: quoteId || null,
        items: itemsPayload,
        status: sendImmediately ? 'sent' : status,
        dueAt: invoiceDueDate,
        total: Number(invoiceTotalAmount),
      };

      const response = await fetch(`${apiUrl}/invoices/${invoiceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update invoice');
      }

      router.push(`/invoices?tenantId=${tenantId}`);
    } catch (error) {
      console.error('Error updating invoice:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to update invoice. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [jobItemsError, setJobItemsError] = useState('');

  const loadJobItems = async () => {
    const visitId = selectedJob?.id || selectedJobId;
    if (!visitId) { setJobItemsError('Please select a job visit first.'); return; }
    setJobItemsError('');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const res = await fetch(`${apiUrl}/jobs/getJobItemsByVisitId?visitId=${visitId}&tenantId=${tenantId}`);
    if (!res.ok) return;
    const result = await res.json();
    if (result.length) {
      const newItems: LineItemFormData[] = result.map((item: any, idx: number) => {
        const qty = item.quantity || 0;
        const price = item.price || 0;
        const totals = calculateTotal(qty, price, 0);
        return { id: idx + 1, description: item.name || '', quantity: qty, unitPrice: price, tax: 0, lineTotal: totals.total, subTotal: totals.subtotal, taxAmount: totals.taxAmount, totalAmount: totals.total };
      });
      setLineItems(newItems);
      recalcTotalsFromItems(newItems);
    }
  };

  const handleCancel = () => {
    const queryParams = tenantId ? `?tenantId=${tenantId}` : '';
    router.push(`/invoices${queryParams}`);
  };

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

        <div
          className={`flex-1 flex flex-col transition-all duration-300 ${
            sidebarCollapsed ? (isMobile ? 'ml-0' : 'ml-16') : 'ml-64'
          }`}
        >
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Invoices"
            subtitle={'Edit Invoice'}
          />

          <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4">
            <div ref={importContainerRef} className="">
              <div className="grid grid-cols-3 gap-6">
                {/* Left side */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="rounded-xl border bg-white p-6">
                    <h2 className="mb-4 font-semibold text-slate-800">Invoice Details</h2>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <Input label="Invoice No" placeholder="(auto)" value={invoiceNumber} disabled />
                      {invoiceDate && 
                      <CalendarUI
                        label="Invoice Date"
                        placeholder="dd/mm/yyyy"
                        updateDateValue={(date: string) => setInvoiceDate(date)}
                        defaultValue={invoiceDate}
                      />}
                      {invoiceDueDate && <CalendarUI
                        label="Due Date"
                        placeholder="dd/mm/yyyy"
                        updateDateValue={(date: string) => setInvoiceDueDate(date)}
                        defaultValue={invoiceDueDate}
                      />}
                      
                    </div>

                    {/* <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Input label="Client" value={clientName} onChange={(e: any) => setClientName(e.target.value)} />
                      <Input
                        label="Property"
                        value={propertyName}
                        onChange={(e: any) => setPropertyName(e.target.value)}
                      />
                    </div> */}

                    {/* <p className="mt-1 text-xs text-slate-500">Billing contact: {clientEmail}</p> */}

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <ContactSelect
                        tenantId={tenantId}
                        value={selectedContact}
                        onChange={(c: any) => {
                          setSelectedContact(c);
                          setContactId(c.id);
                          setClientEmail(c.email);
                          setClientName(c.name || '');
                          setSelectedProperty(null);
                          setPropertyDetails(null);
                        }}
                      />
                      <PropertySelect
                        tenantId={tenantId}
                        selectedContact={selectedContact}
                        value={selectedProperty}
                        onChange={(p) => setSelectedProperty(p)}
                      />
                    </div>

                    <div className="mt-4">
                      <JobSelect
                        tenantId={tenantId}
                        selectedContact={selectedContact}
                        selectedProperty={selectedProperty}
                        value={selectedJob}
                        onChange={(job) => {
                          setSelectedJob(job);
                          if (job) setSelectedJobId(job.jobId);
                        }}
                      />
                    </div>
                  </div>

                  {/* Line items */}
                  <div className="rounded-xl border bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-semibold text-slate-800">Line items</h2>
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex gap-3 text-sm">
                          <button className="font-medium rounded-md border px-3 py-2" onClick={loadJobItems}>
                            Add from Job Items
                          </button>
                          <button className="font-medium" onClick={addLineItem}>
                            + Add Line
                          </button>
                        </div>
                        {jobItemsError && <p className="text-xs text-red-500">{jobItemsError}</p>}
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
                          {lineItems.map((lineItem) => (
                            <LineRow
                              key={lineItem.id}
                              index={lineItem.id}
                              description={lineItem.description}
                              quantity={lineItem.quantity}
                              unitPrice={lineItem.unitPrice}
                              lineTotal={lineItem.lineTotal}
                              tax={lineItem.tax}
                              removeLineItem={removeLineItem}
                              updateLineItemData={handleLineItemChange}
                            />
                          ))}
                          {lineItems.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-4 text-center text-xs text-slate-400">
                                No line items. Add one above.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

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

                {/* Right side */}
                <div className="space-y-6">
                  <div className="rounded-xl border bg-white p-6">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold">Invoice Status</h3>
                      <Select
                        label=""
                        value={status}
                        onChange={(value: string) => setStatus(value)}
                        options={[
                          { label: 'Draft', value: 'draft' },
                          { label: 'Sent', value: 'sent' },
                          { label: 'Paid', value: 'paid' },
                          { label: 'Overdue', value: 'overdue' },
                        ]}
                      />
                    </div>

                    <p className="text-sm text-slate-500">
                      Adjust the invoice status and other settings before saving.
                    </p>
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

              {/* Footer buttons */}
              <div className="border-t border-gray-200 mt-6 flex flex-col items-end gap-3">
                {submitError && (
                  <p className="w-full text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    {submitError}
                  </p>
                )}
                <div className="flex justify-end gap-3">
                <button
                  onClick={handleCancel}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSubmit(false)}
                  disabled={isSubmitting}
                  style={{
                    backgroundColor: '#F97316',
                    color: '#ffffff',
                    padding: '8px 24px',
                    fontSize: '14px',
                    fontWeight: '500',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.2s',
                    opacity: isSubmitting ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) =>
                    isSubmitting ? null : (e.currentTarget.style.backgroundColor = '#EA580C')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F97316')}
                >
                  {isSubmitting ? 'Saving…' : 'Save as Draft'}
                </button>
                <button
                  onClick={() => handleSubmit(true)}
                  disabled={isSubmitting}
                  style={{
                    backgroundColor: '#F97316',
                    color: '#ffffff',
                    padding: '8px 24px',
                    fontSize: '14px',
                    fontWeight: '500',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.2s',
                    opacity: isSubmitting ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) =>
                    isSubmitting ? null : (e.currentTarget.style.backgroundColor = '#EA580C')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F97316')}
                >
                  {isSubmitting ? 'Sending…' : 'Save & Send'}
                </button>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export default function EditInvoicePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EditInvoiceContent />
    </Suspense>
  );
}
