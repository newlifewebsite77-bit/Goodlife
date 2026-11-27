import React, { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Star } from 'lucide-react';
import type { BusinessSettings } from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

interface ClinicMarkerProps {
  position: { lat: number; lng: number };
  businessName: string;
  address: string;
  openingHours: string;
}

const ClinicMarker: React.FC<ClinicMarkerProps> = ({
  position,
  businessName,
  address,
  openingHours,
}) => {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={businessName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin
          background="#102C54"
          borderColor="#20B8CF"
          glyphColor="#FFFFFF"
          scale={1.15}
        />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#1B293B]">
            <p className="font-display font-bold text-sm text-[#102C54] mb-1">
              {businessName}
            </p>
            <p className="text-xs text-[#4A5568] leading-snug mb-1.5">{address}</p>
            <p className="text-[11px] text-[#718096]">{openingHours}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface ClinicMapProps {
  settings: BusinessSettings;
  compact?: boolean;
}

export const ClinicMap: React.FC<ClinicMapProps> = ({ settings, compact = false }) => {
  const center = {
    lat: Number.isFinite(settings.mapLat) ? settings.mapLat : 12.9716,
    lng: Number.isFinite(settings.mapLng) ? settings.mapLng : 77.5946,
  };

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}`;
  const viewMapsUrl =
    settings.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${center.lat},${center.lng}`;
  const profileUrl = settings.googleBusinessProfileUrl || viewMapsUrl;
  const reviewUrl = settings.googleReviewUrl || viewMapsUrl;

  return (
    <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
      <div className={`w-full relative ${compact ? 'h-[320px]' : 'h-[380px]'} bg-[#EBF2FA]`}>
        {MAPS_API_KEY ? (
          <APIProvider
            apiKey={MAPS_API_KEY}
            libraries={['marker']}
            language="en"
            region="IN"
          >
            <GoogleMap
              key={`${center.lat},${center.lng}`}
              mapId="DEMO_MAP_ID"
              defaultCenter={center}
              defaultZoom={15}
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <ClinicMarker
                position={center}
                businessName={settings.businessName}
                address={settings.address}
                openingHours={settings.openingHours}
              />
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center">
            <MapPin className="w-10 h-10 text-[#1677D2] mb-3" />
            <p className="font-display font-semibold text-[#102C54] mb-1">
              Interactive Google Map Ready
            </p>
            <p className="text-sm text-[#718096] max-w-md mb-4">
              {settings.address}
            </p>
            <a
              href={viewMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#102C54] text-white text-sm font-medium rounded-lg hover:bg-[#0A1D3A] transition-colors"
            >
              Open Sample Location on Google Maps
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>

      <div className="p-6 border-t border-[#E2EAF4]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#718096]">
              Sample Demo Location · Editable in Admin Settings
            </p>
            <p className="text-sm font-medium text-[#1B293B]">{settings.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              Get Directions
            </a>
            <a
              href={viewMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg transition-colors whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              View on Google Maps
            </a>
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102C54] bg-white hover:bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Google Business Profile
            </a>
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102C54] bg-white hover:bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg transition-colors whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5 text-amber-500" />
              Write a Google Review
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
