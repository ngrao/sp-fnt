/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { useQuoteForm, JobTypeProblem } from "../components/QuotesFormContext";

function ProblemCard({
  index,
  problem,
  errors,
  onUpdate,
  onUpdateFiles,
  onRemove,
}: {
  index: number;
  problem: JobTypeProblem;
  errors: { problemName?: string; problemDescription?: string; problemFiles?: string };
  onUpdate: (patch: Partial<JobTypeProblem>) => void;
  onUpdateFiles: (updater: (prev: File[]) => File[]) => void;
  onRemove?: () => void;
}) {
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = problem.files.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [problem.files]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list) return;

    const incoming = Array.from(list);
    onUpdateFiles((prev: File[]) => {
      const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
      const toAdd = incoming.filter((f) => !existingKeys.has(`${f.name}-${f.size}-${f.lastModified}`));
      return [...prev, ...toAdd];
    });

    e.target.value = "";
  };

  return (
    <div className="border rounded-md bg-white px-3 py-3 space-y-3 relative">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-gray-800">Problem {index + 1}</div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-red-600 border border-red-300 hover:bg-red-50 px-2 py-0.5 rounded text-xs"
          >
            Remove
          </button>
        )}
      </div>

      <label className="block text-sm text-gray-700">
        Problem name <span className="text-red-500">*</span>
        <input
          className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white"
          placeholder="Enter"
          value={problem.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
        />
        {errors.problemName ? <p className="mt-1 text-xs text-red-600">{errors.problemName}</p> : null}
      </label>

      <div className="text-sm text-gray-700">
        Upload Photo(s) <span className="text-red-500">*</span>
        <label className="mt-1 block border border-dashed border-gray-300 rounded-md py-6 px-3 text-center text-xs text-gray-500 cursor-pointer bg-gray-50">
          <input type="file" multiple className="hidden" onChange={handleFileChange} accept=".jpg,.jpeg,.png,.svg,.zip" />
          <div className="text-2xl mb-1">📷</div>
          <div>
            Drag your file(s) or <span className="text-blue-600 underline">browse</span>
          </div>
          <div className="mt-1 text-[11px] text-gray-400">Max 10 MB files are allowed</div>
          <div className="mt-1 text-[11px] text-gray-400">Only support .jpg, .png and .svg and zip files</div>
          {problem.files.length > 0 ? (
            <div className="mt-2 text-xs text-gray-700">{problem.files.length} file(s) selected</div>
          ) : null}
          {errors.problemFiles ? <p className="mt-1 text-xs text-red-600">{errors.problemFiles}</p> : null}
        </label>
        {previewUrls.length > 0 && (
          <div className="mt-2">
            <div className="text-sm font-medium mb-1">Photo(s):</div>
            <div className="flex gap-2 flex-wrap">
              {previewUrls.map((url, idx) => (
                <img key={idx} src={url} alt={`Problem photo ${idx + 1}`} className="w-24 h-24 object-cover rounded border" />
              ))}
            </div>
          </div>
        )}
      </div>

      <label className="block text-sm text-gray-700">
        Problem description <span className="text-red-500">*</span>
        <textarea
          className="mt-1 w-full border rounded px-3 py-2 text-sm bg-white resize-none"
          rows={4}
          placeholder="Enter"
          value={problem.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
        />
        {errors.problemDescription ? <p className="mt-1 text-xs text-red-600">{errors.problemDescription}</p> : null}
      </label>
    </div>
  );
}

export function ProblemsTab() {
  const {
    activeTab,
    problems,
    addProblem,
    removeProblem,
    updateProblem,
    updateProblemFiles,
    problemsErrors,
  } = useQuoteForm();

  if (activeTab !== "problems") return null;

  return (
    <div className="flex-1 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-gray-800">Problems ({problems.length})</div>
      </div>

      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
        {problems.map((problem, index) => (
          <ProblemCard
            key={index}
            index={index}
            problem={problem}
            errors={problemsErrors.perProblem?.[index] || {}}
            onUpdate={(patch) => updateProblem(index, patch)}
            onUpdateFiles={(updater) => updateProblemFiles(index, updater)}
            onRemove={problems.length > 1 ? () => removeProblem(index) : undefined}
          />
        ))}
      </div>

      <button type="button" onClick={addProblem} className="w-full bg-blue-600 text-white rounded py-2 text-sm">
        + Add Problem
      </button>
    </div>
  );
}
