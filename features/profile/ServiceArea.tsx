'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, DrawingManager, Polygon, useJsApiLoader } from '@react-google-maps/api';
import { MapPin, Save, Trash2, Loader2, Check, PenLine } from 'lucide-react';

type LatLng = { lat: number; lng: number };

const LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyC9Tz80OpMttj8zcpMqb3lKv0InYMbALlk';
const MAP_CONTAINER_STYLE = { width: '100%', height: '420px', borderRadius: '12px' };
const DEFAULT_CENTER: LatLng = { lat: -33.8688, lng: 151.2093 }; // Sydney

const POLYGON_OPTIONS = {
  fillColor: '#3b82f6',
  fillOpacity: 0.2,
  strokeColor: '#2563eb',
  strokeWeight: 2,
  editable: true,
  draggable: true,
};

function MapContent({
  polygon,
  drawing,
  onPolygonComplete,
  onPolygonEdit,
}: {
  polygon: LatLng[] | null;
  drawing: boolean;
  onPolygonComplete: (path: LatLng[]) => void;
  onPolygonEdit: (path: LatLng[]) => void;
}) {
  const polygonRef = useRef<google.maps.Polygon | null>(null);

  const handlePolygonComplete = useCallback((poly: google.maps.Polygon) => {
    const path = poly.getPath().getArray().map(ll => ({ lat: ll.lat(), lng: ll.lng() }));
    onPolygonComplete(path);
    poly.setMap(null);
  }, [onPolygonComplete]);

  const handleLoad = useCallback((poly: google.maps.Polygon) => {
    polygonRef.current = poly;
  }, []);

  const handleEdit = useCallback(() => {
    if (!polygonRef.current) return;
    const path = polygonRef.current.getPath().getArray().map(ll => ({ lat: ll.lat(), lng: ll.lng() }));
    onPolygonEdit(path);
  }, [onPolygonEdit]);

  return (
    <>
      <DrawingManager
        drawingMode={drawing ? google.maps.drawing.OverlayType.POLYGON : null}
        options={{
          drawingControl: false,
          polygonOptions: POLYGON_OPTIONS,
        }}
        onPolygonComplete={handlePolygonComplete}
      />
      {polygon && (
        <Polygon
          paths={polygon}
          options={POLYGON_OPTIONS}
          onLoad={handleLoad}
          onMouseUp={handleEdit}
          onDragEnd={handleEdit}
        />
      )}
    </>
  );
}

export default function ServiceArea({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES,
  });

  const [polygon, setPolygon] = useState<LatLng[] | null>(null);
  const [mapCenter, setMapCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [drawing, setDrawing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/tenants/${tenantId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.serviceAreaJson) {
          const parsed: LatLng[] = JSON.parse(data.serviceAreaJson);
          setPolygon(parsed);
          if (parsed.length > 0) setMapCenter(parsed[0]);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  const handlePolygonComplete = useCallback((path: LatLng[]) => {
    setPolygon(path);
    setDrawing(false);
  }, []);

  const handlePolygonEdit = useCallback((path: LatLng[]) => {
    setPolygon(path);
  }, []);

  const handleSave = async () => {
    if (!tenantId || !polygon) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceAreaJson: JSON.stringify(polygon) }),
      });
      if (!res.ok) throw new Error();
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } catch {
      alert('Failed to save service area.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    setPolygon(null);
    setDrawing(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MapPin size={15} className="text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">Service Area</h2>
          {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
        </div>
        <div className="flex items-center gap-2">
          {polygon && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 size={13} /> Clear
            </button>
          )}
          <button
            onClick={() => setDrawing(d => !d)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors ${
              drawing
                ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600'
                : 'text-blue-500 border-blue-200 hover:bg-blue-50'
            }`}
          >
            <PenLine size={13} /> {drawing ? 'Drawing…' : polygon ? 'Redraw' : 'Draw Area'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !polygon}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving
              ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
              : savedOk
                ? <><Check size={13} /> Saved!</>
                : <><Save size={13} /> Save</>
            }
          </button>
        </div>
      </div>

      {/* Drawing hint */}
      {drawing && (
        <p className="text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 mb-3">
          Click on the map to place polygon points. Click the first point again to close the shape.
        </p>
      )}

      {/* Map */}
      {!isLoaded ? (
        <div className="flex items-center justify-center h-[420px] rounded-xl bg-gray-50 border border-gray-100">
          <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
        </div>
      ) : (
        <GoogleMap
          mapContainerStyle={MAP_CONTAINER_STYLE}
          center={mapCenter}
          zoom={polygon ? 11 : 10}
          options={{
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          }}
        >
          <MapContent
            polygon={polygon}
            drawing={drawing}
            onPolygonComplete={handlePolygonComplete}
            onPolygonEdit={handlePolygonEdit}
          />
        </GoogleMap>
      )}

      {!polygon && !drawing && !loading && (
        <p className="text-center text-xs text-gray-400 mt-3">
          No service area defined. Click <strong>Draw Area</strong> to mark your coverage zone.
        </p>
      )}
    </div>
  );
}
