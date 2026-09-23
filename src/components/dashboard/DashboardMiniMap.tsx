'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MapPin, ChevronRight, Layers } from 'lucide-react';
import { getAssemblyCentroid } from '@/lib/household-sync';
import { getAssemblyBoundary } from '@/app/actions/households';

interface DashboardMiniMapProps {
    assemblyId: number;
    totalHouseholds: number;
    totalBooths: number;
}

export default function DashboardMiniMap({ assemblyId, totalHouseholds, totalBooths }: DashboardMiniMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<any>(null);
    const [mounted, setMounted] = useState(false);
    const [isDemo, setIsDemo] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted || typeof window === 'undefined' || !mapContainerRef.current) return;

        let isCancelled = false;

        const initMap = async () => {
            try {
                if (!document.getElementById('leaflet-css')) {
                    const link = document.createElement('link');
                    link.id = 'leaflet-css';
                    link.rel = 'stylesheet';
                    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
                    document.head.appendChild(link);
                }

                const L = (await import('leaflet')).default;
                if (isCancelled || !mapContainerRef.current) return;

                // Cleanup previous instance if any
                if (mapInstance.current) {
                    mapInstance.current.remove();
                    mapInstance.current = null;
                }

                const centroid = getAssemblyCentroid(assemblyId);

                const map = L.map(mapContainerRef.current, {
                    center: [centroid.lat, centroid.lng],
                    zoom: 11,
                    zoomControl: false,
                    attributionControl: false,
                    dragging: true,
                    scrollWheelZoom: false
                });

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 18
                }).addTo(map);

                const centerIcon = L.divIcon({
                    className: 'custom-map-center-pin',
                    html: `<div style="background:#2563EB;width:24px;height:24px;border-radius:50%;border:3px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:900;">📍</div>`,
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                });

                // Fetch official assembly boundary GeoJSON
                try {
                    const boundaryRes = await getAssemblyBoundary(assemblyId);
                    if (boundaryRes?.assembly?.isDemoAssembly || boundaryRes?.assembly?.number === 999) {
                        setIsDemo(true);
                        return;
                    }
                    const geoData = boundaryRes?.geoJson || (boundaryRes as any)?.geojson;

                    if (geoData && !isCancelled) {
                        const boundaryLayer = L.geoJSON(geoData, {
                            style: {
                                color: '#1D4ED8',
                                weight: 3,
                                dashArray: '6, 4',
                                fillColor: '#2563EB',
                                fillOpacity: 0.22
                            }
                        }).addTo(map);

                        if (boundaryLayer.getBounds().isValid()) {
                            const bounds = boundaryLayer.getBounds();
                            map.fitBounds(bounds, { padding: [15, 15] });
                            const center = bounds.getCenter();
                            L.marker(center, { icon: centerIcon }).addTo(map);
                            map.setMaxBounds(bounds.pad(0.15));
                            map.options.maxBoundsViscosity = 1.0;
                        }
                    } else {
                        // Fallback: place center pin at centroid
                        L.marker([centroid.lat, centroid.lng], { icon: centerIcon }).addTo(map);
                    }
                } catch (bErr) {
                    console.error("Error fetching mini map boundary:", bErr);
                    L.marker([centroid.lat, centroid.lng], { icon: centerIcon }).addTo(map);
                }

                mapInstance.current = map;

                // Ensure Leaflet recalculates dimensions accurately after CSS layout settles
                setTimeout(() => {
                    if (mapInstance.current) {
                        mapInstance.current.invalidateSize();
                    }
                }, 250);
            } catch (err) {
                console.error("Error initializing mini dashboard map:", err);
            }
        };

        initMap();

        const handleResize = () => {
            if (mapInstance.current) {
                mapInstance.current.invalidateSize();
            }
        };
        window.addEventListener('resize', handleResize);

        return () => {
            isCancelled = true;
            window.removeEventListener('resize', handleResize);
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, [mounted, assemblyId]);

    return (
        <div className="card" style={{ padding: '20px', position: 'relative', overflow: 'hidden', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                    <MapPin size={18} color="#2563EB" /> लाइव फील्ड नक्शा
                </h3>
                <span style={{ fontSize: '11px', fontWeight: '800', background: '#EFF6FF', color: '#2563EB', padding: '4px 10px', borderRadius: '12px' }}>
                    {totalBooths} बूथ
                </span>
            </div>

            {/* Map Canvas Container */}
            {isDemo ? (
                <div style={{
                    position: 'relative',
                    width: '100%',
                    height: '210px',
                    borderRadius: '14px',
                    border: '2px dashed #CBD5E1',
                    background: '#F8FAFC',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                    textAlign: 'center',
                    boxSizing: 'border-box'
                }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                        <MapPin size={22} color="#D97706" />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#0F172A', marginBottom: '4px' }}>
                        🗺️ डमी विधानसभा (ट्रायल)
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', maxWidth: '280px', lineHeight: 1.4 }}>
                        डेमो मोड में असली मैप उपलब्ध नहीं है। अधिकृत विधानसभा में यह सक्रिय रहेगा।
                    </div>
                </div>
            ) : (
                <div style={{ position: 'relative', width: '100%', height: '210px', borderRadius: '14px', overflow: 'hidden', border: '1px solid #E2E8F0', background: '#E2E8F0', minWidth: 0, maxWidth: '100%' }}>
                    <div ref={mapContainerRef} style={{ width: '100%', height: '100%', maxWidth: '100%' }} />
                    
                    {/* Floating Household Overlay */}
                    <div style={{ position: 'absolute', bottom: '8px', left: '8px', zIndex: 500, background: 'rgba(15, 23, 42, 0.85)', color: 'white', padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Layers size={13} color="#60A5FA" />
                        <span>{totalHouseholds.toLocaleString('hi-IN')} परिवार</span>
                    </div>
                </div>
            )}

            {/* Direct Full Map CTA */}
            <Link 
                href="/voters?tab=map" 
                style={{ 
                    marginTop: '12px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: '6px', 
                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', 
                    color: 'white', 
                    padding: '10px', 
                    borderRadius: '10px', 
                    fontWeight: '800', 
                    fontSize: '13px', 
                    textDecoration: 'none',
                    boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
                    width: '100%',
                    boxSizing: 'border-box'
                }}
            >
                लाइव फील्ड नक्शा खोलें <ChevronRight size={15} />
            </Link>
        </div>
    );
}
