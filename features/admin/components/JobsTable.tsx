import React, { useState, useEffect, useMemo } from "react";
import { usePagination } from "@/shared/hooks/usePagination";
import TablePagination from "@/shared/components/TablePagination";
import { FaRegEye, FaEdit, FaRegTrashAlt, FaRegCalendarAlt, FaFileInvoiceDollar } from "react-icons/fa";
import { useUserStore } from "@/shared/store/useUserStore";
import { PermissionData, canEdit, canDelete, canCreate, canView } from "@/shared/lib/permissionUtils";
import { useRouter } from "next/navigation";
import DataTable, { ColumnDef } from "@/shared/components/DataTable";
import RowActions from "@/shared/components/RowActions";
import { Badge } from "@/shared/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import moment from "moment";

interface JobData {
  id: string;
  nextJobDate: string;
  jobAddress: string;
  propertyName: string;
  jobStatus: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  jobType: string;
  serviceType: string;
  jobNotes: string;
  createdAt: Date;
  updatedAt: Date;
  nextVisitDate: string;
  lastVisitDate: string;
  lastVisit: any;
}

interface JobsTableProps {
  tenantId?: string;
  userPermissions?: string[];
  onJobChange?: () => void;
}

export default function JobsTable({ tenantId: propTenantId, userPermissions = [], onJobChange }: JobsTableProps = {}) {
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobData[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<{ id: string; name: string } | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState<string | null>(null);
  const [invoiceAlert, setInvoiceAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const user = useUserStore((state) => state.user);
  // Use prop tenantId if provided, otherwise fall back to user store
  const tenantId = propTenantId || user?.tenantId;

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({
    key: null,
    dir: null,
  });
  const [filters, setFilters] = useState<Record<string, string[]>>({});

  const router = useRouter();

  // Fetch jobs from backend
  const fetchJobs = async () => {
    if (!tenantId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Use environment variable or default to localhost:3001
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const reqObj: any = {
        tenantId,
        skip: (currentPage - 1) * rowsPerPage,
        take: rowsPerPage,
        sortKey: sort.key ?? undefined,
        sortDir: sort.dir ?? undefined,
        filters: Object.fromEntries(
          Object.entries(filters)
            .filter(([, v]) => v?.length)
            .map(([k, v]) => [k, v]),
        ),
      }
      console.log("reqObj")
      console.log(reqObj)
      const response = await fetch(`${apiUrl}/jobs/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqObj),
      });
      // const response = await fetch(`${apiUrl}/jobs?tenantId=${tenantId}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.statusText}`);
      }

      const result = await response.json();
      // Handle both old format (array) and new format ({ data, total })
      if (Array.isArray(result)) {
        setJobs(result);
        setTotalRows(result.length);
      } else {
        setJobs(result.data || []);
        setTotalRows(result.total || 0);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchJobs();
  }, [tenantId]);

  useEffect(() => {
    fetchJobs();
  }, [currentPage, rowsPerPage, sort, filters]);

  // const pagination = usePagination({ data: jobs });

  const handleDelete = async (jobId: string) => {
    setDeleting(jobId);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const response = await fetch(`${apiUrl}/jobs/${jobId}?tenantId=${tenantId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete job: ${response.statusText}`);
      }

      setJobs(prev => prev.filter(j => j.id !== jobId));
      setDeleteDialogOpen(false);
      setJobToDelete(null);

      setShowDeleteSuccess(true);
      setTimeout(() => setShowDeleteSuccess(false), 1500);

      if (onJobChange) onJobChange();
    } catch (err) {
      console.error('Error deleting job:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete job');
      setDeleteDialogOpen(false);
      setJobToDelete(null);
    } finally {
      setDeleting(null);
    }
  };

  const handleActionClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionMenu(actionMenu === id ? null : id);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string }> = {
      'scheduled': { bg: 'bg-blue-100', text: 'text-blue-800' },
      'in-progress': { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      'completed': { bg: 'bg-green-100', text: 'text-green-800' },
      'cancelled': { bg: 'bg-red-100', text: 'text-red-800' },
    };
    const style = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
        {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
      </span>
    );
  };
  function columnValuesForProperty(data: JobData[], key: 'jobAddress' | 'jobStatus' | 'serviceType' | 'jobNotes') {
      const set = new Set<string>();
  
      for (const r of data) {
        if (key === 'jobAddress') set.add(r.jobAddress);
        if (key === 'jobStatus') set.add(r.jobStatus);
        if (key === 'serviceType' && r.serviceType) set.add(r.serviceType);
        if (key === 'jobNotes' && r.jobNotes) set.add(r.jobNotes);
      }
  
      return Array.from(set).sort();
    }
    
    const jobAddressOptions = useMemo(
      () =>
        columnValuesForProperty(jobs, 'jobAddress').map(v => ({
          label: v,
          value: v,
        })),
      [jobs]
    );

    const jobStatusOptions = useMemo(
      () =>
        columnValuesForProperty(jobs, 'jobStatus').map(v => ({
          label: v,
          value: v,
        })),
      [jobs]
    );

    const serviceTypeOptions = useMemo(
      () =>
        columnValuesForProperty(jobs, 'serviceType').map(v => ({
          label: v,
          value: v,
        })),
      [jobs]
    );

    const jobNotesOptions = useMemo(
      () =>
        columnValuesForProperty(jobs, 'jobNotes').map(v => ({
          label: v,
          value: v,
        })),
      [jobs]
    );
  
    const nextJobDateOptions = useMemo(() => {
      const map = new Map<string, string>();
  
      for (const r of jobs) {
        if (!r.nextJobDate) continue;
  
        const iso = r.nextJobDate.slice(0, 10); // YYYY-MM-DD
        const label = new Date(r.nextJobDate).toLocaleDateString();
  
        map.set(iso, label);
      }
  
      return Array.from(map.entries()).map(([value, label]) => ({
        value,  
        label, 
      }));
    }, [jobs]);

    const nextJobVisitOptions = useMemo(() => {
      const map = new Map<string, string>();
  
      for (const r of jobs) {
        if (!r.nextVisitDate) continue;
  
        const iso = r.nextVisitDate.slice(0, 10); // YYYY-MM-DD
        const label = new Date(r.nextVisitDate).toLocaleDateString();
  
        map.set(iso, label);
      }
  
      return Array.from(map.entries()).map(([value, label]) => ({
        value,  
        label, 
      }));
    }, [jobs]);

    const lastJobVisitOptions = useMemo(() => {
      const map = new Map<string, string>();
  
      for (const r of jobs) {
        if (!r.lastVisitDate) continue;
  
        const iso = r.lastVisitDate.slice(0, 10); // YYYY-MM-DD
        const label = new Date(r.lastVisitDate).toLocaleDateString();
  
        map.set(iso, label);
      }
  
      return Array.from(map.entries()).map(([value, label]) => ({
        value,  
        label, 
      }));
    }, [jobs]);
  
    const columns: ColumnDef<JobData>[] = [
      // {
      //   key: 'id',
      //   title: '',
      //   render: (r: JobData) => (
      //     <input
      //       type="checkbox"
      //       className="w-4 h-4"
      //     />
      //   )
      // },
      {
        key: 'images',
        title: 'Images',
        sortable: false,
        render: (r: JobData) => (
          <><img src="/samepage-property.jpg" alt="Property" className="w-8 h-8 rounded object-cover mx-auto" /></>
        )
      },      
      {
        key: 'lastVisitDate',
        title: 'Last Job Visit',
        sortable: true,
        filterable: true,
        filterType: 'multi',
        filterOptions: lastJobVisitOptions,
        render: (r: JobData) => (
          <>{r.lastVisitDate ? moment(r.lastVisitDate).local().format('DD/MM/YYYY hh:mm a') : '--'}</>
        )
      },
      {
        key: 'nextVisitDate',
        title: 'Next Job Visit',
        sortable: true,
        filterable: true,
        filterType: 'multi',
        filterOptions: nextJobVisitOptions,
        render: (r: JobData) => (
          <>{r.nextVisitDate ? moment(r.nextVisitDate).local().format('DD/MM/YYYY hh:mm a') : ''}</>
        )
      },
      {
        key: 'jobAddress',
        title: 'Job Address/Property Name',
        sortable: true,
        filterable: true,
        filterType: 'multi',
        filterOptions: jobAddressOptions,
        render: (r: JobData) => (
          <>
            <div className="font-medium">{r.propertyName}</div>
            <div className="text-xs text-gray-500">{r.jobAddress}</div>
          </>
        )
      },
      {
        key: 'jobStatus',
        title: 'Status',
        sortable: true,
        filterable: true,
        filterType: 'multi',
        filterOptions: jobStatusOptions
      },
      {
        key: 'serviceType',
        title: 'Services Type',
        sortable: true,
        filterable: true,
        filterType: 'multi',
        filterOptions: serviceTypeOptions
      },
      {
        key: 'invoice',
        title: 'Invoice',
        sortable: false,
        render: (r: JobData) => (
          r.lastVisit?.invoiceRaised
            ? <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">Done</span>
            : <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-500">Not Done</span>
        ),
      },
      // {
      //   key: 'jobNotes',
      //   title: 'Job Notes',
      //   filterOptions: jobNotesOptions
      // },
      {
        key: 'actions',
        title: 'Actions',
        // align: 'right',
        render: (r: JobData) => {
          let extraActions = []
          if(r.lastVisit?.status == 'completed') {
            extraActions.push({
                label: 'Invoice',
                title: 'Invoice',
                onClick: () => handleCreateInvoice(r.lastVisit.id, true),
                // optional custom icon:
                icon: <FaFileInvoiceDollar className="text-sm" />,
              })
          }
          return (<RowActions
            onEdit={
              canEdit(userPermissions, "job")
              ? () => {
                  setActionMenu(null);
                  router.push(`/calendar?tenantId=${tenantId}&jobId=${r.id}&mode=edit`);
                }
              : undefined
            }
            onDelete={
              canDelete(userPermissions, "job") ? () => {
                setActionMenu(null);
                setJobToDelete({ id: r.id, name: r.propertyName || r.jobAddress });
                setDeleteDialogOpen(true);
              }: undefined
            }
            onView={
              canView(userPermissions, "invoice") ? () => { 
                setActionMenu(null);
                router.push(`/calendar?tenantId=${tenantId}&jobId=${r.id}`);
              }: undefined
            }
            extraActions={extraActions}
          />)
          },
      },
    ];

  const handleCreateInvoice = async (id: string, isVisit = false) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    setInvoiceLoading(id);
    setInvoiceAlert(null);
    try {
      const settingsRes = await fetch(`${apiUrl}/tenants/${tenantId}/invoice-settings`);
      let settings = null;
      try {
        const text = await settingsRes.text();
        if (text) settings = JSON.parse(text);
      } catch { /* no settings saved yet */ }
      const invoiceType = settings?.invoiceType || 'inbuilt';

      if (invoiceType === 'inbuilt') {
        const param = isVisit ? `visitId=${id}` : `jobId=${id}`;
        router.push(`/invoices/add?${param}${tenantId ? `&tenantId=${tenantId}` : ''}`);
        return;
      }

      if (invoiceType === 'xero') {
        const visitId = isVisit ? id : null;
        if (!visitId) {
          setInvoiceAlert({ type: 'error', message: 'Xero invoicing requires a completed visit.' });
          return;
        }
        const res = await fetch(`${apiUrl}/integrations/xero/push-invoice-from-visit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantId, visitId }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || 'Failed to create Xero invoice');
        }
        setInvoiceAlert({ type: 'success', message: 'Invoice successfully created in Xero!' });
        setTimeout(() => setInvoiceAlert(null), 4000);
        return;
      }

      if (invoiceType === 'saasu') {
        const visitId = isVisit ? id : null;
        if (!visitId) {
          setInvoiceAlert({ type: 'error', message: 'Saasu invoicing requires a completed visit.' });
          return;
        }
        const res = await fetch(`${apiUrl}/integrations/saasu/push-invoice-from-visit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantId, visitId }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || 'Failed to create Saasu invoice');
        }
        setInvoiceAlert({ type: 'success', message: 'Invoice successfully created in Saasu!' });
        setTimeout(() => setInvoiceAlert(null), 4000);
        return;
      }

      setInvoiceAlert({ type: 'error', message: `Invoice type "${invoiceType}" is not yet supported from this view.` });
    } catch (err: any) {
      setInvoiceAlert({ type: 'error', message: err.message || 'Failed to create invoice.' });
    } finally {
      setInvoiceLoading(null);
    }
  };
  return (
    <>
      {showDeleteSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
          <Badge className="bg-green-500 text-white text-base py-2 px-4 shadow-lg">
            Job deleted successfully!
          </Badge>
        </div>
      )}
      {invoiceAlert && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
          <Badge className={`${invoiceAlert.type === 'success' ? 'bg-green-500' : 'bg-red-500'} text-white text-base py-2 px-4 shadow-lg`}>
            {invoiceAlert.message}
          </Badge>
        </div>
      )}

    <div className="p-4">
      <div className="overflow-x-auto">
        <DataTable
          data={jobs}
          columns={columns}
          loading={loading}
          page={currentPage}
          pageSize={rowsPerPage}
          total={totalRows}
          onPageChange={setCurrentPage}
          onPageSizeChange={(s: number) => {
            setRowsPerPage(s);
            setCurrentPage(1);
          }}
          onSortChange={setSort}
          onFilterChange={setFilters}
          showRowsPerPage
          showPaginationArrows
        />
        {/* <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-center py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider w-8">
                <input type="checkbox" />
              </th>
              <th className="text-center py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                Images
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Next Job Date
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job Address/Property
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job Status
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job/Service Type
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job Notes
              </th>
              <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">
                  Loading jobs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-red-500">
                  {error}
                </td>
              </tr>
            ) : pagination.paginatedData.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">
                  No jobs found
                </td>
              </tr>
            ) : (
              pagination.paginatedData.map((job: JobData) => (
                <tr key={job.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-2 text-center w-8">
                    <input type="checkbox" />
                  </td>
                  <td className="py-3 px-2 text-center w-16">
                    <img src="/samepage-property.jpg" alt="Job" className="w-7 h-7 rounded object-cover border border-gray-200 mx-auto" />
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-900">{formatDate(job.nextJobDate)}</td>
                  <td className="py-3 px-2 text-sm text-gray-900">
                    <div className="font-medium">{job.propertyName}</div>
                    <div className="text-xs text-gray-500">{job.jobAddress}</div>
                  </td>
                  <td className="py-3 px-2 text-left">
                    {getStatusBadge(job.jobStatus)}
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-900">
                    <div className="font-medium">{job.jobType}</div>
                    <div className="text-xs text-gray-500">{job.serviceType}</div>
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-700">{job.jobNotes}</td>
                  <td className="py-3 px-2 relative">
                    <button
                      className="text-gray-400 hover:text-gray-600 text-lg px-2"
                      onClick={(e) => handleActionClick(job.id, e)}
                    >
                      ⋮
                    </button>
                    {actionMenu === job.id && (
                      <div className="absolute right-0 top-8 z-20 bg-white border border-gray-200 rounded shadow-lg text-gray-700 w-40 text-xs">
                        <button
                          disabled={!canEdit(userPermissions, "Jobs")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 disabled:hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Handle edit action
                            console.log('Edit job:', job.id);
                            setActionMenu(null);
                          }}
                          title={!canEdit(userPermissions, "job") ? "No edit permission" : "Edit job"}
                        >
                          <FaEdit className="text-sm text-blue-600" />
                          Edit
                        </button>
                        <button
                          disabled={!canDelete(userPermissions, "job")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 disabled:hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2 text-red-600 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Handle delete action
                            console.log('Delete job:', job.id);
                            if (confirm('Are you sure you want to delete this job?')) {
                              // TODO: Call delete API
                              console.log('Job deleted:', job.id);
                            }
                            setActionMenu(null);
                          }}
                          title={!canDelete(userPermissions, "job") ? "No delete permission" : "Delete job"}
                        >
                          <FaRegTrashAlt className="text-sm" />
                          Delete
                        </button>
                        <button
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2 text-green-600"
                          onClick={() => {
                            // Handle schedule/calendar action
                            console.log('Schedule job:', job.id);
                            // TODO: Open calendar modal or navigate to calendar view
                            setActionMenu(null);
                          }}
                        >
                          <FaRegCalendarAlt className="text-sm" />
                          Schedule
                        </button>
                        <button
                          disabled={!canCreate(userPermissions, "invoice")}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2 text-green-600"
                          onClick={() => {
                            // Handle create invoice
                            console.log('Schedule job:', job.id);
                            setActionMenu(null);
                            gotoCreateInvoice(job.id)
                          }}
                        >
                          <FaFileInvoiceDollar className="text-sm" />
                          Invoice
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table> */}
      </div>

      {/* <TablePagination
        currentPage={pagination.currentPage}
        totalRows={pagination.totalRows}
        rowsPerPage={pagination.rowsPerPage}
        onPageChange={pagination.setCurrentPage}
        onRowsPerPageChange={pagination.setRowsPerPage}
      /> */}
    </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the job{' '}
              <span className="font-semibold">{jobToDelete?.name}</span> and all associated data.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (jobToDelete) {
                  handleDelete(jobToDelete.id);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
