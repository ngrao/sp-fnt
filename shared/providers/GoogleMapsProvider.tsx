'use client';
import { useJsApiLoader } from '@react-google-maps/api';
import { ReactNode } from 'react';

const LIBRARIES: ('places' | 'drawing')[] = ['places', 'drawing'];

export default function GoogleMapsProvider({ children }: { children: ReactNode }) {
  useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: LIBRARIES,
  });
  return <>{children}</>;
}
