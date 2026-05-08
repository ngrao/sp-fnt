'use client';
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Upload, ImageIcon, Loader2 } from 'lucide-react';

interface Photo {
  id: string;
  path: string;
  originalName: string;
}

export default function CompanyPhotos({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPhotos = async () => {
    if (!tenantId) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/photos`);
      if (!res.ok) return;
      const data = await res.json();
      setPhotos(Array.isArray(data) ? data : []);
      setSelectedIndex(0);
    } catch {
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, [tenantId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length || !tenantId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach(f => formData.append('photos', f));
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/photos`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) await fetchPhotos();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ImageIcon size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Company Photos</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
        </div>
        <button
          disabled={uploading || !tenantId}
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {uploading
            ? <><Loader2 size={13} className="animate-spin" /> Uploading…</>
            : <><Upload size={13} /> Upload photos</>
          }
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      {/* Gallery */}
      {photos.length > 0 ? (
        <div className="space-y-4">
          {/* Main photo */}
          <div className="relative w-full h-[350px] rounded-xl overflow-hidden bg-gray-100">
            <Image
              src={photos[selectedIndex].path}
              alt={photos[selectedIndex].originalName}
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          {/* Thumbnails */}
          {photos.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  onClick={() => setSelectedIndex(index)}
                  className={`relative w-40 h-24 rounded-lg overflow-hidden shrink-0 cursor-pointer ring-2 transition-all ${
                    index === selectedIndex
                      ? 'ring-blue-500'
                      : 'ring-transparent hover:ring-gray-300'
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
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-48 rounded-xl bg-gray-50 border border-dashed border-gray-200 text-gray-400 gap-2">
          <ImageIcon size={32} className="text-gray-300" />
          <p className="text-sm">
            {loading ? 'Loading photos…' : 'No photos yet. Upload some!'}
          </p>
        </div>
      )}
    </div>
  );
}
