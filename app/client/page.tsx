"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"
import { Button } from "@/shared/ui/button"
import { Badge } from "@/shared/ui/badge"
// import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar"
import { Calendar } from "@/shared/ui/calendar"
import { Separator } from "@/shared/ui/separator"
import { Eye, Upload } from "lucide-react"
import LeftSidebar from "@/shared/components/LeftSidebar"
import TopNavBar from "@/shared/components/TopNavBar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { Input, Textarea } from "@/shared/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs"
import { Star, HelpCircle } from "lucide-react"
import { CalendarUI } from "@/features/invoices/components/Calendar"
import { useSearchParams } from "next/navigation"
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar"

type Property = { id: string; name: string; address: string; tenantId?: string; tenantName?: string }
type PropertyContact = {
  role: string
  organisation?: string | null
  contact: { id: string; name: string; email?: string | null; phone?: string | null; type: string }
}
type Tenant = {
  id: string
  name: string
  companyName: string | null
  contactName: string | null
  contactEmail: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  postalCode: string | null
}
type Invoice = {
  id: string
  invoiceNumber: string | null
  address: string
  amount: number
  currency: string
  dueAt: string | null
  status: string
  contact: string
  createdAt: string
}
type ClientQuote = { id: string; jobType: string; status: string; total: number; currency: string; createdAt: string; pdfUrl: string | null }
type NotePhoto = { id: string; path: string; originalName: string }
type VisitNote = { id: string; noteType: string; text: string; sortOrder: number; photos: NotePhoto[] }
type Visit = {
  visitId: string
  jobId: string
  startsAt: string
  endsAt: string
  status: string
  thisVisitNotes: string | null
  everyVisitNotes: string | null
  jobDescription: string | null
  visitNotes: VisitNote[]
  jobPhotos: NotePhoto[]
}

function ClientPageContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [properties, setProperties] = useState<Property[]>([])
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("")
  const [photos, setPhotos] = useState<{ id: string; path: string; originalName: string }[]>([])
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0)
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [contacts, setContacts] = useState<PropertyContact[]>([])
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [visits, setVisits] = useState<Visit[]>([])
  const [activeVisit, setActiveVisit] = useState<string>("")
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [sowEntries, setSowEntries] = useState<{ id: string; service: string; scope: string; documentPath?: string; documentName?: string }[]>([])
  const [sowLoading, setSowLoading] = useState(false)
  const [clientQuotes, setClientQuotes] = useState<ClientQuote[]>([])
  const [inviteForm, setInviteForm] = useState({ type: '', firstName: '', email: '' })
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteSuccess, setInviteSuccess] = useState(false)
  const [inviteError, setInviteError] = useState('')

  const handleSendInvite = async () => {
    setInviteError('')
    setInviteSuccess(false)
    if (!inviteForm.type || !inviteForm.firstName.trim() || !inviteForm.email.trim()) {
      setInviteError('Please fill in all required fields.')
      return
    }
    setInviteLoading(true)
    try {
      const stored = localStorage.getItem('user') || localStorage.getItem('userData')
      const userId = stored ? JSON.parse(stored)?.id : ''
      const prop = properties.find(p => p.id === selectedPropertyId)
      const res = await fetch(`${API_BASE_URL}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invitedByUserId: userId,
          type: inviteForm.type,
          firstName: inviteForm.firstName.trim(),
          email: inviteForm.email.trim(),
          propertyId: selectedPropertyId || undefined,
          tenantId: prop?.tenantId || tenantId || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setInviteError(err?.message || 'Failed to send invitation.')
      } else {
        setInviteSuccess(true)
        setInviteForm({ type: '', firstName: '', email: '' })
      }
    } catch {
      setInviteError('Failed to send invitation.')
    } finally {
      setInviteLoading(false)
    }
  }

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const stored = localStorage.getItem('user') || localStorage.getItem('userData')
        if (!stored) return
        const user = JSON.parse(stored)
        const userId = user?.id
        if (!userId) return

        const res = await fetch(`${API_BASE_URL}/auth/contact-by-user/${userId}`)
        if (!res.ok) return
        const contact = await res.json()
        if (!contact?.properties?.length) return

        // Properties are now flattened across all tenants — deduplicate by id
        const seen = new Set<string>()
        const props: Property[] = contact.properties
          .map((pc: any) => {
            const p = pc.property
            if (!p) return null
            return {
              ...p,
              tenantName: p.tenant?.companyName || p.tenant?.name || undefined,
            }
          })
          .filter((p: any) => p && !seen.has(p.id) && seen.add(p.id))
        setProperties(props)
        if (props.length > 0) setSelectedPropertyId(props[0].id)
      } catch {
        // silently fail — page still renders without properties
      }
    }
    fetchProperties()
  }, [])

  const fetchPhotos = async (propertyId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/properties/${propertyId}`)
      if (!res.ok) return
      const data = await res.json()
      setPhotos(data.propertyPhotos || [])
      setSelectedPhotoIndex(0)
      setTenant(data.tenant || null)
      setContacts(data.contacts || [])
    } catch {
      setPhotos([])
      setSelectedPhotoIndex(0)
      setTenant(null)
      setContacts([])
    }
  }

  const fetchInvoices = async (propertyId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/invoices/by-property?propertyId=${propertyId}&limit=5`)
      if (!res.ok) return
      const data: Invoice[] = await res.json()
      setInvoices(data)
    } catch {
      setInvoices([])
    }
  }

  const fetchSow = async (propertyId: string) => {
    const prop = properties.find(p => p.id === propertyId)
    const tId = prop?.tenantId || tenantId
    if (!tId) { setSowEntries([]); return }
    setSowLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}/scope-of-works?tenantId=${tId}`)
      const data = res.ok ? await res.json() : []
      setSowEntries(
        (Array.isArray(data) ? data : []).map((e: any) => ({
          id: String(e.id),
          service: e.service || '',
          scope: e.scope || '',
          documentPath: e.documentPath || undefined,
          documentName: e.documentName || undefined,
        }))
      )
    } catch {
      setSowEntries([])
    } finally {
      setSowLoading(false)
    }
  }

  useEffect(() => {
    if (selectedPropertyId) {
      fetchPhotos(selectedPropertyId)
      fetchVisits(selectedPropertyId)
      fetchInvoices(selectedPropertyId)
      fetchSow(selectedPropertyId)
      fetchClientQuotes(selectedPropertyId)
    } else {
      setPhotos([])
      setTenant(null)
      setContacts([])
      setVisits([])
      setActiveVisit("")
      setInvoices([])
      setSowEntries([])
      setClientQuotes([])
    }
  }, [selectedPropertyId])

  const fetchClientQuotes = async (propertyId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/quotes/by-property?propertyId=${propertyId}&limit=5`)
      if (!res.ok) return
      const data: ClientQuote[] = await res.json()
      setClientQuotes(data)
    } catch {
      setClientQuotes([])
    }
  }

  const fetchVisits = async (propertyId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/jobs/property-visits?propertyId=${propertyId}&limit=3`)
      if (!res.ok) return
      const data: Visit[] = await res.json()
      setVisits(data)
      if (data.length > 0) setActiveVisit(data[0].visitId)
    } catch {
      setVisits([])
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length || !selectedPropertyId) return
    setUploading(true)
    try {
      const formData = new FormData()
      Array.from(files).forEach((f) => formData.append('photos', f))
      const res = await fetch(`${API_BASE_URL}/properties/${selectedPropertyId}/photos`, {
        method: 'POST',
        body: formData,
      })
      if (res.ok) await fetchPhotos(selectedPropertyId)
    } finally {
      setUploading(false)
      // reset so the same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f7f8fa]">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        isMobile={isMobile}
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : (isMobile ? "ml-0" : "ml-64")
        }`}
      >
        <ContractorTopNavBar
                    isMobile={isMobile}
                    onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
                    sidebarCollapsed={sidebarCollapsed}
                    title="Client"
                    subtitle="dashboard"
                  />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Address Header */}
        <Card>
          <CardContent className="p-4">
            {properties.length > 0 ? (
              <Select value={selectedPropertyId} onValueChange={setSelectedPropertyId}>
                <SelectTrigger className="text-lg font-medium border-none shadow-none p-0 h-auto focus:ring-0">
                  <SelectValue placeholder="Select a property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.address || p.name}{p.tenantName ? ` (${p.tenantName})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="text-lg font-medium text-muted-foreground">No properties found</span>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-6">

            {/* Gallery */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Gallery at a Glance</CardTitle>
                <div className="flex gap-3">
                  <Button variant="ghost" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    View all
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!selectedPropertyId || uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? 'Uploading...' : 'Upload photos'}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleUpload}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {photos.length > 0 ? (
                  <>
                    <div className="relative w-full h-[350px] rounded-xl overflow-hidden">
                      <Image
                        src={photos[selectedPhotoIndex].path}
                        alt={photos[selectedPhotoIndex].originalName}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    {photos.length > 1 && (
                      <div className="flex gap-4 overflow-x-auto">
                        {photos.map((photo, index) => (
                          <div
                            key={photo.id}
                            onClick={() => setSelectedPhotoIndex(index)}
                            className={`relative w-40 h-24 rounded-lg overflow-hidden shrink-0 cursor-pointer ring-2 transition-all ${
                              index === selectedPhotoIndex ? 'ring-primary' : 'ring-transparent hover:ring-muted-foreground'
                            }`}
                          >
                            <Image
                              src={photo.path}
                              alt={photo.originalName}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-48 rounded-xl bg-muted text-muted-foreground text-sm">
                    {selectedPropertyId ? 'No photos yet. Upload some!' : 'Select a property to view photos.'}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Special Notes */}
            <Card>
              <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle>Special Notes for Your Property</CardTitle>
              </CardHeader>

              <CardContent>
                {visits.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    {selectedPropertyId ? 'No upcoming visits scheduled.' : 'Select a property to view visit notes.'}
                  </p>
                ) : (
                  /* Outer tabs — one per upcoming visit */
                  <Tabs value={activeVisit} onValueChange={setActiveVisit}>
                    <TabsList className="flex flex-wrap h-auto gap-1 mb-4 bg-muted/40 p-1 rounded-lg">
                      {visits.map((v) => (
                        <TabsTrigger key={v.visitId} value={v.visitId} className="text-xs px-3 py-1.5">
                          {'Next Visit ' + new Date(v.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {visits.map((v) => {
                      const thisVisitNotes = v.visitNotes.filter(n => n.noteType === 'thisVisit')
                      const everyVisitNotes = v.visitNotes.filter(n => n.noteType === 'everyVisit')

                      return (
                        <TabsContent key={v.visitId} value={v.visitId}>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 divide-x divide-border text-sm">

                            {/* This Visit */}
                            <div className="space-y-3 pr-4">
                              <h4 className="font-semibold text-foreground">This Visit</h4>
                              {v.thisVisitNotes && (
                                <p className="text-muted-foreground whitespace-pre-wrap">{v.thisVisitNotes}</p>
                              )}
                              {thisVisitNotes.length === 0 && !v.thisVisitNotes ? (
                                <p className="text-muted-foreground">No notes for this visit.</p>
                              ) : (
                                thisVisitNotes.map((note) => (
                                  <div key={note.id} className="space-y-2">
                                    <p>{note.text}</p>
                                    {note.photos.length > 0 && (
                                      <div className="flex gap-2 flex-wrap">
                                        {note.photos.map((photo) => (
                                          <div key={photo.id} className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0">
                                            <Image src={photo.path} alt={photo.originalName} fill className="object-cover" unoptimized />
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>

                            {/* Every Visit */}
                            <div className="space-y-3 px-4">
                              <h4 className="font-semibold text-foreground">Every Visit</h4>
                              {v.everyVisitNotes && (
                                <p className="text-muted-foreground whitespace-pre-wrap">{v.everyVisitNotes}</p>
                              )}
                              {everyVisitNotes.length === 0 && !v.everyVisitNotes ? (
                                <p className="text-muted-foreground">No recurring notes.</p>
                              ) : (
                                everyVisitNotes.map((note) => (
                                  <div key={note.id} className="space-y-2">
                                    <p>{note.text}</p>
                                    {note.photos.length > 0 && (
                                      <div className="flex gap-2 flex-wrap">
                                        {note.photos.map((photo) => (
                                          <div key={photo.id} className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0">
                                            <Image src={photo.path} alt={photo.originalName} fill className="object-cover" unoptimized />
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>

                            {/* Job Notes */}
                            <div className="space-y-3 pl-4">
                              <h4 className="font-semibold text-foreground">Job Notes</h4>
                              {v.jobDescription ? (
                                <p className="whitespace-pre-wrap">{v.jobDescription}</p>
                              ) : (
                                <p className="text-muted-foreground">No job notes.</p>
                              )}
                              {v.jobPhotos.length > 0 && (
                                <div className="flex gap-2 flex-wrap">
                                  {v.jobPhotos.map((photo) => (
                                    <div key={photo.id} className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0">
                                      <Image src={photo.path} alt={photo.originalName} fill className="object-cover" unoptimized />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                          </div>
                        </TabsContent>
                      )
                    })}
                  </Tabs>
                )}
              </CardContent>
            </Card>

            {/* Scope of Works */}
            <Card>
              <CardHeader className="flex justify-between items-center">
                <CardTitle>Scope of Works</CardTitle>
                <Button variant="ghost" size="sm">
                  <Eye className="w-4 h-4 mr-2" />
                  View all
                </Button>
              </CardHeader>

              <CardContent className="space-y-3 text-sm">
                {sowLoading ? (
                  <p className="text-muted-foreground text-xs">Loading…</p>
                ) : sowEntries.length === 0 ? (
                  <p className="text-muted-foreground text-xs">No scope of works found.</p>
                ) : (
                  sowEntries.map((sow) => (
                    <div key={sow.id} className="rounded border border-gray-100 bg-gray-50 px-3 py-2 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="rounded-full w-6 h-6 p-0 flex items-center justify-center shrink-0">
                          ✓
                        </Badge>
                        <span className="font-medium">{sow.service}</span>
                      </div>
                      {sow.scope && (
                        <p className="text-xs text-muted-foreground pl-8 whitespace-pre-line">{sow.scope}</p>
                      )}
                      {sow.documentPath && (
                        <a
                          href={sow.documentPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 pl-8 text-xs text-blue-600 hover:underline"
                        >
                          📄 {sow.documentName || 'View document'}
                        </a>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Recent Invoices */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Recent Invoices</CardTitle>
                </CardHeader>

                <CardContent>
                  {invoices.length > 0 ? (
                    <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-muted-foreground border-b">
                        <tr>
                            <th className="text-left py-3">Invoice</th>
                            <th className="text-left py-3">Address</th>
                            <th className="text-left py-3">Amount</th>
                            <th className="text-left py-3">Due date</th>
                            <th className="text-right py-3">Status</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y">
                        {invoices.map((inv) => {
                          const statusColors: Record<string, string> = {
                            paid: 'bg-green-100 text-green-700',
                            overdue: 'bg-red-100 text-red-700',
                            sent: 'bg-blue-100 text-blue-700',
                            draft: 'bg-gray-100 text-gray-600',
                            cancelled: 'bg-gray-100 text-gray-500',
                          }
                          const colorClass = statusColors[inv.status] || 'bg-gray-100 text-gray-600'
                          return (
                            <tr key={inv.id} className="hover:bg-muted/40">
                              <td className="py-4 text-primary font-medium">
                                {inv.invoiceNumber || `#${inv.id.slice(0, 8).toUpperCase()}`}
                              </td>
                              <td>{inv.address || '—'}</td>
                              <td>
                                {inv.currency} {inv.amount.toFixed(2)}
                              </td>
                              <td>
                                {inv.dueAt
                                  ? new Date(inv.dueAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
                                  : '—'}
                              </td>
                              <td className="text-right">
                                <Badge className={`${colorClass} hover:${colorClass} capitalize`}>
                                  {inv.status}
                                </Badge>
                              </td>
                            </tr>
                          )
                        })}
                        </tbody>
                    </table>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {selectedPropertyId ? 'No invoices for this property.' : 'Select a property to view invoices.'}
                    </p>
                  )}
                </CardContent>
            </Card>
            {/* Feedback */}
            <Card>
                <CardHeader>
                    <CardTitle>Feedback</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">

                    <div className="grid md:grid-cols-2 gap-6">

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                        Client Feedback <span className="text-red-500">*</span>
                        </label>
                        <Textarea placeholder="Share your feedback..." />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                        Contractor Feedback <span className="text-red-500">*</span>
                        </label>
                        <Textarea placeholder="Contractor notes..." />
                    </div>

                    </div>

                    <div className="grid md:grid-cols-2 gap-6 items-end">

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                        Rate Service (1-5 stars) <span className="text-red-500">*</span>
                        </label>

                        <Select>
                        <SelectTrigger>
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1">1 Star</SelectItem>
                            <SelectItem value="2">2 Stars</SelectItem>
                            <SelectItem value="3">3 Stars</SelectItem>
                            <SelectItem value="4">4 Stars</SelectItem>
                            <SelectItem value="5">5 Stars</SelectItem>
                        </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                        <span className="font-medium">Rating: Excellent service</span>
                        {[1,2,3,4,5].map((i) => (
                        <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        ))}
                    </div>

                    </div>

                    <Button className="bg-blue-600 hover:bg-blue-700">
                    Post Feedback
                    </Button>

                </CardContent>
            </Card>
            {/* Quotes Review */}
            <Card>
                <CardHeader>
                    <CardTitle>Quotes review</CardTitle>
                </CardHeader>

                <CardContent className="text-sm">
                  {clientQuotes.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      {selectedPropertyId ? 'No quotes found for this property.' : 'Select a property to view quotes.'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {clientQuotes.map((q) => {
                        const statusColors: Record<string, string> = {
                          approved: 'bg-green-100 text-green-700',
                          draft: 'bg-gray-100 text-gray-600',
                          sent: 'bg-blue-100 text-blue-700',
                          declined: 'bg-red-100 text-red-700',
                        }
                        const colorClass = statusColors[q.status?.toLowerCase()] || 'bg-gray-100 text-gray-600'
                        return (
                          <div key={q.id} className="rounded border border-gray-100 bg-gray-50 px-3 py-2 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium truncate">{q.jobType || 'General'}</span>
                              <Badge className={`${colorClass} hover:${colorClass} capitalize shrink-0`}>
                                {q.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {new Date(q.createdAt).toLocaleString('en-AU', {
                                day: 'numeric', month: 'short', year: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </p>
                            <p className="text-xs font-medium">
                              {q.currency} {q.total.toFixed(2)}
                            </p>
                            {q.pdfUrl && (
                              <a
                                href={q.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                              >
                                📄 View PDF
                              </a>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">

            {/* Upcoming Service */}
            <Card>
              <CardHeader>
                <CardTitle>Upcoming service date</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {visits.length > 0 ? (
                  <>
                    <div className="text-lg font-semibold text-primary">
                      {new Date(visits[0].startsAt).toLocaleDateString('en-AU', {
                        day: 'numeric', month: 'long', year: 'numeric',
                      })}
                      {' | '}
                      {new Date(visits[0].startsAt).toLocaleTimeString('en-AU', {
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </div>

                    <Separator />

                    <div className="sp-datepicker">
                      <Calendar
                        mode="single"
                        defaultMonth={new Date(visits[0].startsAt)}
                        modifiers={{ visit: visits.map((v) => new Date(v.startsAt)) }}
                        modifiersClassNames={{ visit: 'bg-primary/20 !text-primary font-semibold rounded-md' }}
                      />
                    </div>

                    <div className="space-y-3 text-sm">
                      {visits.map((v) => (
                        <div key={v.visitId}>
                          <p className="font-medium">{v.jobDescription || 'Service visit'}</p>
                          <p className="text-muted-foreground">
                            {new Date(v.startsAt).toLocaleDateString('en-AU', {
                              day: 'numeric', month: 'long', year: 'numeric',
                            })}
                            {' '}
                            {new Date(v.startsAt).toLocaleTimeString('en-AU', {
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {selectedPropertyId
                        ? 'No upcoming service visits.'
                        : 'Select a property to view upcoming services.'}
                    </p>
                    <div className="sp-datepicker">
                      <Calendar mode="single" />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Contacts */}
            <Card>
              <CardHeader className="flex justify-between items-center">
                <CardTitle>Contacts</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {contacts.length > 0 ? (
                  contacts.map((pc, i) => (
                    <div key={pc.contact.id ?? i} className="flex items-start gap-3">
                      <div>
                        <p className="font-medium">{pc.contact.name}</p>
                        {pc.role && (
                          <p className="text-sm text-muted-foreground">{pc.role}</p>
                        )}
                        {pc.contact.email && (
                          <p className="text-sm text-primary">{pc.contact.email}</p>
                        )}
                        {pc.contact.phone && (
                          <p className="text-sm text-muted-foreground">{pc.contact.phone}</p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {selectedPropertyId ? 'No contacts for this property.' : 'Select a property to view contacts.'}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Servicing Company */}
            <Card>
              <CardHeader>
                <CardTitle>Who's Servicing Our Property</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {tenant ? (
                  <>
                    <p className="font-semibold text-green-600">
                      {tenant.companyName || tenant.name || '—'}
                    </p>

                    {(tenant.contactName || tenant.contactEmail) && (
                      <div>
                        <p className="font-medium">Contact</p>
                        {tenant.contactName && (
                          <p className="text-muted-foreground">{tenant.contactName}</p>
                        )}
                        {tenant.contactEmail && (
                          <p className="text-primary">{tenant.contactEmail}</p>
                        )}
                      </div>
                    )}

                    {tenant.phone && (
                      <div>
                        <p className="font-medium">Office phone</p>
                        <p className="text-primary">{tenant.phone}</p>
                      </div>
                    )}

                    {(tenant.address || tenant.city || tenant.state) && (
                      <div>
                        <p className="font-medium">Address</p>
                        <p className="text-muted-foreground">
                          {[tenant.address, tenant.city, tenant.state, tenant.postalCode]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-muted-foreground">
                    {selectedPropertyId ? 'No company details available.' : 'Select a property to view servicing details.'}
                  </p>
                )}
              </CardContent>
            </Card>
            {/* Invite Neighbours & Contractors */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Invite neighbours & contractors</CardTitle>
                    <HelpCircle className="w-4 h-4 text-muted-foreground cursor-pointer" />
                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Who are they? <span className="text-red-500">*</span>
                    </label>

                    <Select
                        value={inviteForm.type}
                        onValueChange={(val) => setInviteForm(prev => ({ ...prev, type: val }))}
                    >
                        <SelectTrigger>
                        <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                        <SelectItem value="neighbour">Neighbour</SelectItem>
                        <SelectItem value="contractor">Contractor</SelectItem>
                        <SelectItem value="tenant">Tenant</SelectItem>
                        </SelectContent>
                    </Select>
                    </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Their first name <span className="text-red-500">*</span>
                    </label>
                    <Input
                        placeholder="Enter"
                        value={inviteForm.firstName}
                        onChange={(e) => setInviteForm(prev => ({ ...prev, firstName: e.target.value }))}
                    />
                    </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Their email <span className="text-red-500">*</span>
                    </label>
                    <Input
                        placeholder="Enter"
                        type="email"
                        value={inviteForm.email}
                        onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                    </div>

                    {inviteError && (
                    <p className="text-sm text-red-500">{inviteError}</p>
                    )}
                    {inviteSuccess && (
                    <p className="text-sm text-green-600">Invitation sent successfully!</p>
                    )}

                    <Button
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={inviteLoading}
                    onClick={handleSendInvite}
                    >
                    {inviteLoading ? 'Sending...' : 'Invite'}
                    </Button>

                </CardContent>
            </Card>
            {/* Create Quick Links */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Create Quick Links</CardTitle>
                    <HelpCircle className="w-4 h-4 text-muted-foreground cursor-pointer" />
                </CardHeader>

                <CardContent className="space-y-4">

                    <p className="text-sm text-muted-foreground">
                    Create a one time quick to this page to email out.
                    </p>

                    <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    Create Quick Links
                    </Button>

                </CardContent>
            </Card>
          </div>
        </div>
      </div>
        </main>
      </div>
    </div>
  )
}

export default function ClientDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientPageContent />
    </Suspense>
  );
}