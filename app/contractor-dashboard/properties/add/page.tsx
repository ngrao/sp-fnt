/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { useJsApiLoader } from "@react-google-maps/api";
import PropertyForm from "@/features/admin/components/PropertyForm";

const GOOGLE_MAPS_LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];

export const dynamic = "force-dynamic";

function AddPropertyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showImportView, setShowImportView] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Import results state - store last 5 imports
  const [importHistory, setImportHistory] = useState<
    Array<{
      filename: string;
      timestamp: string;
      success: number;
      skipped: number;
      failed: number;
      successItems: string[];
      skippedItems: string[];
      errors: string[];
    }>
  >([]);

  // State for collapsible sections - track by index
  const [expandedSkipped, setExpandedSkipped] = useState<Set<number>>(new Set());
  const [expandedSuccess, setExpandedSuccess] = useState<Set<number>>(new Set());
  const [expandedFailed, setExpandedFailed] = useState<Set<number>>(new Set());

  // Google Maps
  const { isLoaded: googleMapsLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  // Ref for import container to scroll to results
  const importContainerRef = useRef<HTMLDivElement>(null);

  // Check if mobile
  React.useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarCollapsed(true);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fetch import history when opening import view
  React.useEffect(() => {
    const fetchImportHistory = async () => {
      if (showImportView && tenantId) {
        try {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
          const response = await fetch(`${apiUrl}/properties/import-history?tenantId=${tenantId}&limit=5`);
          if (response.ok) {
            const history = await response.json();
            setImportHistory(
              history.map((h: any) => ({
                filename: h.filename,
                timestamp: new Date(h.createdAt).toLocaleString(),
                success: h.successCount,
                skipped: h.skippedCount,
                failed: h.failedCount,
                skippedItems: h.skippedItems,
                errors: h.errors,
              }))
            );
          }
        } catch (error) {
          console.error("Error fetching import history:", error);
        }
      }
    };

    fetchImportHistory();
  }, [showImportView, tenantId]);

  const handleCancel = () => {
    const queryParams = tenantId ? `?tenantId=${tenantId}` : "";
    router.push(`/contractor-dashboard${queryParams}`);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === "text/csv" || file.name.endsWith(".csv")) {
        setCsvFile(file);
      } else {
        alert("Please upload a CSV file");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === "text/csv" || file.name.endsWith(".csv")) {
        setCsvFile(file);
      } else {
        alert("Please upload a CSV file");
      }
    }
  };

  const parseCsvFile = (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const lines = text.split("\n").filter((line) => line.trim());

          if (lines.length < 2) {
            reject(new Error("CSV file is empty or invalid"));
            return;
          }

          // Parse header
          const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));

          // Parse rows
          const rows = [];
          for (let i = 1; i < lines.length; i++) {
            const values: string[] = [];
            let currentValue = "";
            let insideQuotes = false;

            for (let char of lines[i]) {
              if (char === '"') {
                insideQuotes = !insideQuotes;
              } else if (char === "," && !insideQuotes) {
                values.push(currentValue.trim());
                currentValue = "";
              } else {
                currentValue += char;
              }
            }
            values.push(currentValue.trim());

            // Create row object, filling missing columns with empty strings
            const row: any = {};
            headers.forEach((header, index) => {
              row[header] = values[index] || "";
            });
            rows.push(row);
          }

          resolve(rows);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(file);
    });
  };

  const handleImportCsv = async () => {
    if (!csvFile) return;

    setIsSubmitting(true);

    try {
      // Parse CSV file
      const rows = await parseCsvFile(csvFile);

      if (rows.length === 0) {
        alert("No data found in CSV file");
        setIsSubmitting(false);
        return;
      }

      // Fetch existing properties to check for duplicates
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      let existingProperties: any[] = [];

      try {
        const existingResponse = await fetch(`${apiUrl}/properties?tenantId=${tenantId}`);
        if (existingResponse.ok) {
          existingProperties = await existingResponse.json();
        }
      } catch (error) {
        console.warn("Could not fetch existing properties for duplicate check:", error);
      }

      // Create a set of existing addresses for quick lookup (normalized)
      const existingAddresses = new Set(existingProperties.map((p) => p.address?.toLowerCase().trim()));

      // Import each property
      let successCount = 0;
      let errorCount = 0;
      let skippedCount = 0;
      const errors: string[] = [];
      const skipped: string[] = [];
      const successItems: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const address = row["Address"] || "";
        const normalizedAddress = address.toLowerCase().trim();

        // Check for duplicate
        if (existingAddresses.has(normalizedAddress)) {
          skippedCount++;
          skipped.push(`Row ${i + 2}: ${address} (already exists)`);
          continue;
        }

        try {
          // Validate required fields
          const validationErrors: string[] = [];

          if (!address) {
            validationErrors.push("Address is required");
          }
          if (!row["Strata Plan"]) {
            validationErrors.push("Strata Plan is required");
          }
          if (!row["CC Invoices To"]) {
            validationErrors.push("Invoice To is required");
          } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row["CC Invoices To"])) {
            validationErrors.push("Invoice To must be a valid email");
          }

          // Validate contact fields
          if (!row["Contact Email"]) {
            validationErrors.push("Contact Email is required");
          } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row["Contact Email"])) {
            validationErrors.push("Contact Email must be a valid email");
          }
          if (!row["Contact First Name"]) {
            validationErrors.push("Contact First Name is required");
          }
          // if (!row["Contact Last Name"]) {
          //   validationErrors.push("Contact Last Name is required");
          // }
          // if (!row["Contact Role"]) {
          //   validationErrors.push("Contact Role is required");
          // }
          if (!row["Contact Phone"]) {
            validationErrors.push("Contact Phone is required");
          }
          if (!row["Unit Number"]) {
            validationErrors.push("Unit Number is required");
          }

          // If validation fails, add to errors and skip
          if (validationErrors.length > 0) {
            errorCount++;
            errors.push(`Row ${i + 2}: ${validationErrors.join(", ")}`);
            continue;
          }

          const propertyData = {
            address: address,
            postalAddress: row["Postal Address"] || "",
            sameAsAbove: false,
            invoiceTo: row["CC Invoices To"] || "",
            invoiceFreq: row["Invoice Frequency"] || "Monthly",
            propertyType: row["Property Type"] || "Strata Plan",
            sp: row["Strata Plan"] || "",
            tenantId: tenantId,
            persons: [
              {
                email: row["Contact Email"] || "",
                firstName: row["Contact First Name"] || "",
                lastName: row["Contact Last Name"] || "",
                role: row["Contact Role"] || "",
                contractFor: row["Service"] || "All",
                unitNumber: row["Unit Number"] || "",
                phoneNumber: row["Contact Phone"] || "",
                organisation: row["Organisation"] || "",
                inviteToSamePage: false,
              },
            ],
          };

          const response = await fetch(`${apiUrl}/properties`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(propertyData),
          });

          if (response.ok) {
            successCount++;
            successItems.push(`Row ${i + 2}: ${address}`);
            // Add to existing addresses set to prevent duplicates within the same CSV
            existingAddresses.add(normalizedAddress);
          } else {
            errorCount++;
            const errorData = await response.json();
            errors.push(`Row ${i + 2}: ${errorData.message || "Failed to create"}`);
          }
        } catch (error) {
          errorCount++;
          errors.push(`Row ${i + 2}: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }

      // Add to import history (keep last 5, most recent first)
      const newImport = {
        filename: csvFile?.name || "Unknown",
        timestamp: new Date().toLocaleString(),
        success: successCount,
        skipped: skippedCount,
        failed: errorCount,
        successItems: successItems,
        skippedItems: skipped,
        errors: errors,
      };
      setImportHistory((prev) => [newImport, ...prev].slice(0, 5));

      // Save to database
      try {
        await fetch(`${apiUrl}/properties/import-history`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            filename: csvFile?.name || "Unknown",
            importType: "property",
            successCount,
            skippedCount,
            failedCount: errorCount,
            skippedItems: skipped,
            errors: errors,
          }),
        });
      } catch (error) {
        console.error("Error saving import history:", error);
      }

      // Clear the CSV file input
      setCsvFile(null);

      // Scroll to top to show results
      setTimeout(() => {
        importContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (error) {
      console.error("Error importing CSV:", error);
      alert("Failed to import CSV file. Please check the file format and try again.");
    } finally {
      setIsSubmitting(false);
    }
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
          activeItem="property"
          tenantId={tenantId || undefined}
        />

        <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>
          <ContractorTopNavBar
            isMobile={isMobile}
            onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            sidebarCollapsed={sidebarCollapsed}
            title="Property"
            subtitle={showImportView ? "Import property" : "Create property with contact"}
          />

          <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-4">
            {/* Conditionally render Import View or Form */}
            {showImportView ? (
              // CSV Import View
              <div ref={importContainerRef} className="bg-white rounded-lg shadow">
                {/* Header */}
                <div className="border-b border-gray-200 p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-gray-900">Import Contacts</h2>
                    <button
                      onClick={() => {
                        setShowImportView(false);
                        setCsvFile(null);
                        setImportHistory([]);
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Content - Grid layout when results are present */}
                <div className={`p-6 ${importHistory.length > 0 ? "grid grid-cols-2 gap-6" : ""}`}>
                  {/* Left side - Import UI */}
                  <div className="space-y-6">
                    {/* Step 1 */}
                    <div className="bg-blue-500 text-white px-4 py-3 rounded-md">
                      <h3 className="font-semibold">Step 1</h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      You can download the same CSV document and edit it through any spreadsheet editor such as Excel or Google Sheets.
                    </p>
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      <a href="/SamePage-Contacts-Import.csv" download className="text-blue-500 hover:text-blue-600 font-medium">
                        SamePage-Contacts-Import.csv
                      </a>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-blue-500 text-white px-4 py-3 rounded-md">
                      <h3 className="font-semibold">Step 2</h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      Here's a guide to what needs to be in each column. It's very important that everything is 100% correct for the system
                      to work smoothly.
                    </p>

                    {/* Column Headings Table */}
                    <div className="border border-gray-200 rounded-md overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left font-semibold text-gray-700 border-b">Column Headings</th>
                            <th className="px-4 py-2 text-left font-semibold text-gray-700 border-b">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          <tr>
                            <td className="px-4 py-2 font-medium">Address</td>
                            <td className="px-4 py-2 text-gray-600">121 Example St, Sydney, NSW 2000</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Postal Address</td>
                            <td className="px-4 py-2 text-gray-600">PO Box 55, Sydney, NSW 2000</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Strata Plan</td>
                            <td className="px-4 py-2 text-gray-600">SP12345 (Number or Name)</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Invoice Frequency</td>
                            <td className="px-4 py-2 text-gray-600">Daily, Weekly, Fortnightly, or Monthly</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Invoice To</td>
                            <td className="px-4 py-2 text-gray-600">Email address for invoices (e.g., admin@example.com)</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Contact First Name</td>
                            <td className="px-4 py-2 text-gray-600">John</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Contact Last Name</td>
                            <td className="px-4 py-2 text-gray-600">Smith</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Contact Email</td>
                            <td className="px-4 py-2 text-gray-600">john.smith@example.com</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Contact Phone</td>
                            <td className="px-4 py-2 text-gray-600">0412345678</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Contact Role</td>
                            <td className="px-4 py-2 text-gray-600">Owner, Tenant, Manager, etc.</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Unit Number</td>
                            <td className="px-4 py-2 text-gray-600">101, 202, etc.</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Service</td>
                            <td className="px-4 py-2 text-gray-600">Air Conditioning, Electrical, Appliances, etc.</td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium">Organisation</td>
                            <td className="px-4 py-2 text-gray-600">ABC Strata Management (if applicable)</td>
                          </tr>
                          <tr className="bg-gray-50">
                            <td className="px-4 py-2 font-medium">Property Type</td>
                            <td className="px-4 py-2 text-gray-600">Strata Plan, Building, Community Title, Company, etc.</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-blue-500 text-white px-4 py-3 rounded-md">
                      <h3 className="font-semibold">Step 3</h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      Upload your CSV file (If you're not using our CSV from above, please use a comma as the delimiter for your CSV file.
                      It's probably the default option but please check.)
                    </p>

                    {/* File Upload Area */}
                    <div
                      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                        dragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                      {csvFile ? (
                        <div>
                          <p className="text-sm font-medium text-gray-900 mb-2">{csvFile.name}</p>
                          <button onClick={() => setCsvFile(null)} className="text-sm text-red-500 hover:text-red-600">
                            Remove file
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-600 mb-2">
                            Drag your file(s) or{" "}
                            <label className="text-blue-500 hover:text-blue-600 cursor-pointer font-medium">
                              browse
                              <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
                            </label>
                          </p>
                          <p className="text-xs text-gray-500">Max 10 MB files are allowed</p>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-gray-500">Only support .csv file</p>
                  </div>

                  {/* Right side - Results Sidebar */}
                  {importHistory.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 h-fit sticky top-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Import Results</h3>

                      {/* Import History - Last 5 imports */}
                      <div className="space-y-4">
                        {importHistory.map((result, index) => (
                          <div
                            key={index}
                            className={`bg-white rounded-lg p-4 border ${index === 0 ? "border-white shadow-sm" : "border-gray-200"}`}
                          >
                            {/* File Info */}
                            <div className="mb-3 pb-3 border-b border-gray-200">
                              <div className="flex items-center gap-2 mb-1">
                                <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  />
                                </svg>
                                <span className="text-xs font-medium text-gray-700 truncate">{result.filename}</span>
                                {index === 0 && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Latest</span>}
                              </div>
                              <div className="flex items-center gap-2 ml-6">
                                <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                  />
                                </svg>
                                <span className="text-xs text-gray-500">{result.timestamp}</span>
                              </div>
                            </div>

                            {/* Summary */}
                            <div className="space-y-2">
                              {result.success > 0 && (
                                <div>
                                  <button
                                    onClick={() => {
                                      const newExpanded = new Set(expandedSuccess);
                                      if (newExpanded.has(index)) {
                                        newExpanded.delete(index);
                                      } else {
                                        newExpanded.add(index);
                                      }
                                      setExpandedSuccess(newExpanded);
                                    }}
                                    className="w-full flex items-center justify-between p-2 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-colors"
                                  >
                                    <span className="text-xs font-medium text-green-700">Success</span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-bold text-green-700">{result.success}</span>
                                      <svg
                                        className={`w-3 h-3 text-green-700 transition-transform ${
                                          expandedSuccess.has(index) ? "rotate-180" : ""
                                        }`}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                      >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                      </svg>
                                    </div>
                                  </button>
                                  {/* Success Items Details - Collapsible */}
                                  {expandedSuccess.has(index) && result.successItems && result.successItems.length > 0 && (
                                    <div className="mt-2 bg-white rounded border border-green-200 max-h-40 overflow-y-auto">
                                      {result.successItems.map((item, itemIndex) => (
                                        <div
                                          key={itemIndex}
                                          className="px-2 py-1.5 text-xs text-gray-600 border-b border-gray-100 last:border-b-0"
                                        >
                                          {item}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                              {result.skipped > 0 && (
                                <div>
                                  <button
                                    onClick={() => {
                                      const newExpanded = new Set(expandedSkipped);
                                      if (newExpanded.has(index)) {
                                        newExpanded.delete(index);
                                      } else {
                                        newExpanded.add(index);
                                      }
                                      setExpandedSkipped(newExpanded);
                                    }}
                                    className="w-full flex items-center justify-between p-2 bg-yellow-50 border border-yellow-200 rounded hover:bg-yellow-100 transition-colors"
                                  >
                                    <span className="text-xs font-medium text-yellow-700">Skipped (Duplicates)</span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-bold text-yellow-700">{result.skipped}</span>
                                      <svg
                                        className={`w-3 h-3 text-yellow-700 transition-transform ${
                                          expandedSkipped.has(index) ? "rotate-180" : ""
                                        }`}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                      >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                      </svg>
                                    </div>
                                  </button>
                                  {/* Skipped Items Details - Collapsible */}
                                  {expandedSkipped.has(index) && result.skippedItems.length > 0 && (
                                    <div className="mt-2 bg-white rounded border border-yellow-200 max-h-40 overflow-y-auto">
                                      {result.skippedItems.map((item, itemIndex) => (
                                        <div
                                          key={itemIndex}
                                          className="px-2 py-1.5 text-xs text-gray-600 border-b border-gray-100 last:border-b-0"
                                        >
                                          {item}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                              {result.failed > 0 && (
                                <div>
                                  <button
                                    onClick={() => {
                                      const newExpanded = new Set(expandedFailed);
                                      if (newExpanded.has(index)) {
                                        newExpanded.delete(index);
                                      } else {
                                        newExpanded.add(index);
                                      }
                                      setExpandedFailed(newExpanded);
                                    }}
                                    className="w-full flex items-center justify-between p-2 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
                                  >
                                    <span className="text-xs font-medium text-red-700">Failed</span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-bold text-red-700">{result.failed}</span>
                                      <svg
                                        className={`w-3 h-3 text-red-700 transition-transform ${
                                          expandedFailed.has(index) ? "rotate-180" : ""
                                        }`}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                      >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                      </svg>
                                    </div>
                                  </button>
                                  {/* Error Details - Collapsible */}
                                  {expandedFailed.has(index) && result.errors.length > 0 && (
                                    <div className="mt-2 bg-white rounded border border-red-200 max-h-40 overflow-y-auto">
                                      {result.errors.map((error, errorIndex) => (
                                        <div
                                          key={errorIndex}
                                          className="px-2 py-1.5 text-xs text-red-600 border-b border-gray-100 last:border-b-0"
                                        >
                                          {error}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Action Buttons */}
                      {importHistory[0]?.success > 0 && (
                        <div className="mt-4">
                          <button
                            onClick={() => router.push(`/contractor-dashboard?tenantId=${tenantId}`)}
                            className="w-full px-4 py-2 bg-green-500 text-white text-sm rounded-md hover:bg-green-600 transition-colors"
                          >
                            View Properties
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 p-6 flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowImportView(false);
                      setCsvFile(null);
                      setImportHistory([]);
                    }}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleImportCsv}
                    disabled={!csvFile || isSubmitting}
                    style={{
                      backgroundColor: "#F97316",
                      color: "#ffffff",
                      padding: "8px 24px",
                      fontSize: "14px",
                      fontWeight: "500",
                      borderRadius: "6px",
                      border: "none",
                      cursor: !csvFile || isSubmitting ? "not-allowed" : "pointer",
                      transition: "background-color 0.2s",
                      opacity: !csvFile || isSubmitting ? 0.6 : 1,
                    }}
                    onMouseEnter={(e) => (!csvFile || isSubmitting ? null : (e.currentTarget.style.backgroundColor = "#EA580C"))}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#F97316")}
                  >
                    {isSubmitting ? "Importing..." : "Import"}
                  </button>
                </div>
              </div>
            ) : (
              // Property Form
              <PropertyForm
                tenantId={tenantId}
                googleMapsLoaded={googleMapsLoaded}
                onSuccess={() => router.push(`/contractor-dashboard?tenantId=${tenantId}&refresh=properties`)}
                onCancel={handleCancel}
                onShowImport={() => setShowImportView(true)}
              />
            )}
          </main>
        </div>
      </div>
    </>
  );
}

export default function AddPropertyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AddPropertyContent />
    </Suspense>
  );
}
