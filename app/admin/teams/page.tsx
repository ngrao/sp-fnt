"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import { Plus } from "lucide-react";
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

interface Team {
  id: string;
  name: string;
  supervisorId: string | null;
  createdAt: string;
  updatedAt: string;
}

function TeamsPageContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [teams, setTeams] = useState<Team[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Edit state
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editName, setEditName] = useState("");

  // Delete state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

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

  const fetchTeams = async (pageArg?: number, pageSizeArg?: number) => {
    if (!tenantId) {
      setLoading(false);
      return;
    }
    const page = pageArg ?? currentPage;
    const size = pageSizeArg ?? rowsPerPage;
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ tenantId });
      params.set("page", String(page));
      params.set("pageSize", String(size));
      const res = await fetch(`${apiUrl}/teams?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch teams");
      const payload = await res.json();
      if (Array.isArray(payload)) {
        setTeams(payload);
        setTotalRows(payload.length);
      } else {
        setTeams(payload.data ?? []);
        setTotalRows(typeof payload.total === "number" ? payload.total : 0);
      }
    } catch (err) {
      console.error("Error fetching teams:", err);
      setError("Failed to load teams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [tenantId, currentPage, rowsPerPage]);

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      setSaveError("Team name is required");
      return;
    }
    if (!tenantId) {
      setSaveError("Tenant ID is missing");
      return;
    }

    try {
      setSaving(true);
      setSaveError(null);

      const res = await fetch(`${apiUrl}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, name: teamName.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to create team");
      }

      setTeamName("");
      setShowCreateForm(false);
      setCurrentPage(1);
      await fetchTeams(1, rowsPerPage);
    } catch (err) {
      console.error("Error creating team:", err);
      setSaveError(err instanceof Error ? err.message : "Failed to create team");
    } finally {
      setSaving(false);
    }
  };

  const handleEditTeam = async () => {
    if (!editingTeam || !editName.trim()) return;
    try {
      setSaving(true);
      const res = await fetch(`${apiUrl}/teams/${editingTeam.id}?tenantId=${tenantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) throw new Error("Failed to update team");
      setEditingTeam(null);
      setEditName("");
      await fetchTeams();
    } catch (err) {
      console.error("Error updating team:", err);
      alert(err instanceof Error ? err.message : "Failed to update team");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (teamId: string) => {
    setDeleting(teamId);
    try {
      const res = await fetch(`${apiUrl}/teams/${teamId}?tenantId=${tenantId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete team");

      setDeleteDialogOpen(false);
      setTeamToDelete(null);
      await fetchTeams();

      setShowDeleteSuccess(true);
      setTimeout(() => setShowDeleteSuccess(false), 1500);
    } catch (err) {
      console.error("Error deleting team:", err);
      alert(err instanceof Error ? err.message : "Failed to delete team");
      setDeleteDialogOpen(false);
      setTeamToDelete(null);
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<Team>[] = [
    {
      key: "name",
      title: "Team Name",
      sortable: true,
      render: (r) => (
        <span className="font-medium text-gray-900">{r.name}</span>
      ),
    },
    {
      key: "createdAt",
      title: "Created At",
      sortable: true,
      render: (r) =>
        new Date(r.createdAt).toLocaleDateString("en-AU", {
          day: "2-digit",
          month: "2-digit",
          year: "2-digit",
        }),
    },
    {
      key: "actions",
      title: "Actions",
      render: (r) => (
        <RowActions
          onView={() => {
            setEditingTeam(r);
            setEditName(r.name);
          }}
          onEdit={() => {
            setEditingTeam(r);
            setEditName(r.name);
          }}
          onDelete={() => {
            setTeamToDelete({ id: r.id, name: r.name });
            setDeleteDialogOpen(true);
          }}
        />
      ),
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="teams"
        tenantId={tenantId || undefined}
      />

      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed
            ? isMobile
              ? "ml-0"
              : "ml-16"
            : isMobile
            ? "ml-0"
            : "ml-64"
        }`}
      >
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          sidebarCollapsed={sidebarCollapsed}
          title="Administration"
          subtitle="Teams"
        />

        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
          {showDeleteSuccess && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
              <Badge className="bg-green-500 text-white text-base py-2 px-4 shadow-lg">
                Team deleted successfully!
              </Badge>
            </div>
          )}

          <div className="space-y-4 sm:space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4 md:p-6">
              {/* Add New Button */}
              <div className="flex justify-end mb-4">
                <button
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
                  onClick={() => {
                    setShowCreateForm(!showCreateForm);
                    setEditingTeam(null);
                    setSaveError(null);
                    setTeamName("");
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Add new team
                </button>
              </div>

              {/* Create Team Form */}
              {showCreateForm && (
                <div className="border rounded-lg p-6 mb-4">
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900">
                      Create new team
                    </h3>
                    <p className="text-sm text-gray-700 mt-1">
                      Enter the team name to create a new team.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                        Team Name
                      </label>
                      <input
                        type="text"
                        placeholder="Enter team name"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleCreateTeam();
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateForm(false);
                        setSaveError(null);
                        setTeamName("");
                      }}
                      disabled={saving}
                      className="px-6 py-2 text-sm font-medium text-white rounded-md transition-colors"
                      style={{ backgroundColor: "#828385" }}
                      onMouseEnter={(e) =>
                        !saving &&
                        (e.currentTarget.style.backgroundColor = "#6b7280")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#828385")
                      }
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateTeam}
                      disabled={saving}
                      className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      {saving ? "Saving..." : "Save team"}
                    </button>
                  </div>

                  {saveError && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                      {saveError}
                    </div>
                  )}
                </div>
              )}

              {/* Edit Team Form */}
              {editingTeam && (
                <div className="border rounded-lg p-6 mb-4 border-blue-200 bg-blue-50/30">
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900">
                      Edit team
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                        Team Name
                      </label>
                      <input
                        type="text"
                        placeholder="Enter team name"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleEditTeam();
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTeam(null);
                        setEditName("");
                      }}
                      disabled={saving}
                      className="px-6 py-2 text-sm font-medium text-white rounded-md transition-colors"
                      style={{ backgroundColor: "#828385" }}
                      onMouseEnter={(e) =>
                        !saving &&
                        (e.currentTarget.style.backgroundColor = "#6b7280")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#828385")
                      }
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleEditTeam}
                      disabled={saving || !editName.trim()}
                      className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      {saving ? "Saving..." : "Update team"}
                    </button>
                  </div>
                </div>
              )}

              {/* Teams DataTable */}
              <DataTable
                data={teams}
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
                showRowsPerPage
                showPaginationArrows
              />
            </div>
          </div>
        </main>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the team{" "}
              <span className="font-semibold">{teamToDelete?.name}</span> and all associated data.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (teamToDelete) {
                  handleDelete(teamToDelete.id);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function TeamsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          Loading...
        </div>
      }
    >
      <TeamsPageContent />
    </Suspense>
  );
}
