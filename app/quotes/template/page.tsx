'use client';
import React, { useState, useEffect, useRef, Suspense } from "react";
import LeftSidebar from "@/shared/components/LeftSidebar";
import ContractorTopNavBar from "@/shared/components/ContractorTopNavBar";
import moment from "moment";
import { useSearchParams } from "next/navigation";
import PDFTemplateBuilder, {
  PropertiesPanel,
  PALETTE_ITEMS,
  PLACEHOLDERS,
} from "@/features/quotes/components/pdftemplate";
import type { PDFTemplateBuilderHandle, TemplateComponent } from "@/features/quotes/components/pdftemplate";
import { FileText, Plus, Clock, Trash2, Save, Loader2, Check } from 'lucide-react';
import { EmailSubjectBuilder } from "@/features/quotes/components/EmailSubjectBuilder";
import type { EmailSubjectBuilderHandle } from "@/features/quotes/components/EmailSubjectBuilder";
import { EmailBodyBuilder } from "@/features/quotes/components/EmailBodyBuilder";
import type { EmailBodyBuilderHandle } from "@/features/quotes/components/EmailBodyBuilder";


interface TemplateCard {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface SharedSidebarProps {
  focusedSection: 'pdf' | 'subject' | 'body';
  selectedPdfComp: TemplateComponent | null;
  pdfPaletteTab: 'basic' | 'sections';
  setPdfPaletteTab: (tab: 'basic' | 'sections') => void;
  pdfBuilderRef: React.RefObject<PDFTemplateBuilderHandle | null>;
  subjectRef: React.RefObject<EmailSubjectBuilderHandle | null>;
  bodyRef: React.RefObject<EmailBodyBuilderHandle | null>;
  setSelectedPdfComp: (comp: TemplateComponent | null) => void;
}

function SharedSidebar({
  focusedSection,
  selectedPdfComp,
  pdfPaletteTab,
  setPdfPaletteTab,
  pdfBuilderRef,
  subjectRef,
  bodyRef,
  setSelectedPdfComp,
}: SharedSidebarProps) {
  if (focusedSection === 'pdf') {
    if (selectedPdfComp) {
      return (
        <PropertiesPanel
          comp={selectedPdfComp}
          onChange={props => pdfBuilderRef.current?.updateSelectedProps(props)}
          onClose={() => {
            pdfBuilderRef.current?.clearSelection();
            setSelectedPdfComp(null);
          }}
        />
      );
    }
    return (
      <>
        <div className="px-4 py-3 border-b border-gray-100 shrink-0">
          <p className="text-sm font-semibold text-gray-700">Components</p>
          <p className="text-xs text-gray-400 mt-0.5">Click to add to canvas</p>
        </div>
        <div className="flex border-b border-gray-100 shrink-0">
          {(['basic', 'sections'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setPdfPaletteTab(tab)}
              className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
                pdfPaletteTab === tab
                  ? 'text-white border-blue-500'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="p-3 overflow-y-auto flex-1 space-y-2">
          {PALETTE_ITEMS.find(g => g.tab === pdfPaletteTab)?.items.map(item => (
            <button
              key={item.paletteId}
              onClick={() => pdfBuilderRef.current?.addComponent(item.type)}
              className="w-full flex items-center gap-3 px-3 py-2.5 border border-gray-200 rounded-lg bg-white hover:bg-blue-500 hover:border-blue-500 cursor-pointer transition-all text-left"
            >
              <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  // Email subject / body — insert properties
  return (
    <>
      <div className="px-4 py-3 border-b border-gray-100 shrink-0">
        <p className="text-sm font-semibold text-gray-700">Insert Property</p>
        <p className="text-xs text-gray-400 mt-0.5">
          Click to insert into {focusedSection === 'subject' ? 'subject' : 'email body'}
        </p>
      </div>
      <div className="p-4 space-y-3 overflow-y-auto flex-1">
        {Object.entries(PLACEHOLDERS).map(([group, phs]) => (
          <div key={group}>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">{group}</div>
            <div className="flex flex-wrap gap-1">
              {phs.map((ph: string) => (
                <button
                  key={ph}
                  onClick={() => {
                    if (focusedSection === 'subject') subjectRef.current?.insertProperty(ph);
                    else bodyRef.current?.insertProperty(ph);
                  }}
                  className="text-[10px] font-mono bg-blue-50 hover:bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200 transition-colors"
                >
                  {ph}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function QuoteTemplateContent() {
  const searchParams = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [templates, setTemplates] = useState<TemplateCard[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // Shared sidebar state
  const [focusedSection, setFocusedSection] = useState<'pdf' | 'subject' | 'body'>('pdf');
  const [selectedPdfComp, setSelectedPdfComp] = useState<TemplateComponent | null>(null);
  const [pdfPaletteTab, setPdfPaletteTab] = useState<'basic' | 'sections'>('basic');

  const pdfBuilderRef = useRef<PDFTemplateBuilderHandle>(null);
  const subjectRef = useRef<EmailSubjectBuilderHandle>(null);
  const bodyRef = useRef<EmailBodyBuilderHandle>(null);

  const tenantId = searchParams.get("tenantId");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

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

  const fetchTemplates = async () => {
    if (!tenantId) return;
    try {
      setTemplatesLoading(true);
      const res = await fetch(`${apiUrl}/quote-templates?tenantId=${tenantId}`);
      if (!res.ok) throw new Error('Failed to fetch templates');
      const data = await res.json();
      setTemplates(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching templates:', err);
    } finally {
      setTemplatesLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [tenantId]);

  useEffect(() => {
    if (!selectedTemplateId) {
      setTemplateName('');
      setEmailSubject('');
      setEmailBody('');
      return;
    }
    const load = async () => {
      try {
        const res = await fetch(`${apiUrl}/quote-templates/${selectedTemplateId}`);
        if (!res.ok) return;
        const data = await res.json();
        setTemplateName(data.name ?? '');
        setEmailSubject(data.emailSubject ?? '');
        setEmailBody(data.emailBody ?? '');
      } catch (err) {
        console.error('Error loading template:', err);
      }
    };
    load();
  }, [selectedTemplateId]);

  const handleSaveAll = async () => {
    if (!templateName.trim()) { alert('Please enter a template name.'); return; }
    setSaving(true);
    setSavedOk(false);
    try {
      const components = pdfBuilderRef.current?.getComponents() ?? [];
      const html = pdfBuilderRef.current?.getHTML() ?? '';
      const body = {
        tenantId: tenantId ?? '',
        name: templateName.trim(),
        content: html,
        componentsJson: JSON.stringify(components),
        emailSubject,
        emailBody,
      };
      const url = selectedTemplateId
        ? `${apiUrl}/quote-templates/${selectedTemplateId}`
        : `${apiUrl}/quote-templates`;
      const method = selectedTemplateId ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      if (!selectedTemplateId) setSelectedTemplateId(data.id);
      fetchTemplates();
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } catch (err) {
      console.error('Error saving template:', err);
      alert('Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Delete this template?')) return;
    try {
      setDeletingId(id);
      const res = await fetch(`${apiUrl}/quote-templates/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      if (selectedTemplateId === id) setSelectedTemplateId(null);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error('Error deleting template:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const SaveButton = ({ className = '' }: { className?: string }) => (
    <button
      onClick={handleSaveAll}
      disabled={saving}
      className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
        savedOk ? 'bg-green-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'
      } disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {saving
        ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
        : savedOk
          ? <><Check className="w-4 h-4" /> Saved</>
          : <><Save className="w-4 h-4" /> {selectedTemplateId ? 'Update Template' : 'Save Template'}</>
      }
    </button>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        isMobile={isMobile}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeItem="quotes"
        colorScheme="blue"
        tenantId={tenantId || undefined}
      />

      <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${sidebarCollapsed ? (isMobile ? "ml-0" : "ml-16") : "ml-64"}`}>
        <ContractorTopNavBar
          isMobile={isMobile}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          title="Quote Templates"
          subtitle="Design and manage PDF templates"
        />

        {/* Main body: templates list | content | shared sidebar */}
        <div className="flex-1 flex min-h-0 overflow-hidden">

          {/* Left: Templates vertical list */}
          <div className="w-35 shrink-0 bg-white border-r border-gray-200 flex flex-col">
            <div className="px-3 py-3 border-b border-gray-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5">
                <FileText size={14} className="text-blue-600" />
                <span className="text-xs font-semibold text-gray-700">Templates</span>
                {templatesLoading && <span className="text-[10px] text-gray-400">…</span>}
              </div>
              <button
                onClick={() => setSelectedTemplateId(null)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  selectedTemplateId === null
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-600'
                }`}
                title="New template"
              >
                <Plus size={11} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2 space-y-1 px-2">
              {templates.length === 0 && !templatesLoading && (
                <p className="text-[11px] text-gray-400 text-center mt-6 leading-relaxed px-2">
                  No templates yet.<br />Click <strong>New</strong> to create one.
                </p>
              )}
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  title={tpl.name}
                  className={`w-full min-h-24 text-left rounded-lg px-3 py-2.5 transition-all group border cursor-pointer
                    bg-blue-50 border-blue-300 shadow-sm`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileText size={13} className="shrink-0 mt-0.5 text-white" />
                      <span className="text-xs text-white">{tpl.name}</span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteTemplate(e, tpl.id)}
                      disabled={deletingId === tpl.id}
                      className="shrink-0 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-red-100 text-gray-300 hover:text-red-500 transition-all"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1 text-white mt-1 pl-5">
                    <Clock size={9} />
                    <span className="text-[10px]">{moment(tpl.updatedAt).fromNow()}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Center: scrollable content — no individual sidebars */}
          <div className="flex-1 overflow-y-auto flex flex-col bg-gray-50 min-w-0">

            {/* ── Header: template name + save ── */}
            <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-3 shadow-sm shrink-0">
              <FileText className="w-5 h-5 text-blue-500 shrink-0" />
              <input
                type="text"
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                placeholder="Template name…"
                className="flex-1 min-w-0 text-sm font-medium text-gray-800 bg-transparent border-0 border-b border-transparent focus:border-blue-400 focus:outline-none placeholder-gray-400 pb-0.5 transition-colors"
              />
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                {pdfBuilderRef.current?.getComponents().length ?? 0} block{(pdfBuilderRef.current?.getComponents().length ?? 0) !== 1 ? 's' : ''}
              </span>
              <SaveButton />
            </div>

            {/* ── PDF Template Builder (no internal right panel) ── */}
            <div className="flex-1 w-full">
              <PDFTemplateBuilder
                ref={pdfBuilderRef}
                key={selectedTemplateId ?? 'new'}
                templateId={selectedTemplateId ?? undefined}
                hideRightPanel
                onSelectionChange={setSelectedPdfComp}
                onCanvasFocus={() => setFocusedSection('pdf')}
              />
            </div>

            {/* ── Email Settings ── */}
            <div className="bg-white border-t border-gray-200">
              <EmailSubjectBuilder
                ref={subjectRef}
                value={emailSubject}
                onChange={setEmailSubject}
                onFocus={() => setFocusedSection('subject')}
              />
              <EmailBodyBuilder
                ref={bodyRef}
                value={emailBody}
                onChange={setEmailBody}
                onFocus={() => setFocusedSection('body')}
              />
            </div>

          </div>

          {/* Right: Shared sidebar */}
          <div className="w-72 shrink-0 bg-white border-l border-gray-200 flex flex-col overflow-hidden">
            <SharedSidebar
              focusedSection={focusedSection}
              selectedPdfComp={selectedPdfComp}
              pdfPaletteTab={pdfPaletteTab}
              setPdfPaletteTab={setPdfPaletteTab}
              pdfBuilderRef={pdfBuilderRef}
              subjectRef={subjectRef}
              bodyRef={bodyRef}
              setSelectedPdfComp={setSelectedPdfComp}
            />
          </div>

        </div>
      </div>
    </div>
  );
}

export default function QuoteTemplatePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <QuoteTemplateContent />
    </Suspense>
  );
}
