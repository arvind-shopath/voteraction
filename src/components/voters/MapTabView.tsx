'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getHouseholdMapPoints, getHouseholdDetails, getAssemblyBoundary, getAssemblyVillagePoints } from '@/app/actions/households';
import { getBoothMapSummary } from '@/app/actions/booth';
import { 
    MapPin, Home, Users, CheckCircle2, AlertCircle, 
    X, Loader2, Sparkles, Navigation, Layers, Shield, ChevronRight, ArrowLeft
} from 'lucide-react';

const ASSEMBLY_CENTROIDS: Record<number, [number, number]> = {
    14: [25.582, 83.578], // 375 गाजीपुर सदर
    16: [26.815, 80.950], // 175 लखनऊ कैंट
    17: [26.850, 80.940], // 174 लखनऊ मध्य
    18: [27.715, 80.900], // 148 लहरपुर
    19: [26.750, 80.870], // 170 सरोजनी नगर
    20: [26.870, 80.890], // 171 लखनऊ पश्चिम
    21: [26.438, 80.627], // 166 भगवंतनगर
    22: [26.920, 80.750], // 168 मलिहाबाद
    23: [26.974, 80.932], // 169 बक्शी का तालाब
    24: [26.890, 80.940], // 172 लखनऊ उत्तर
    25: [26.885, 80.990], // 173 लखनऊ पूर्व
    26: [26.680, 80.980], // 176 मोहनलालगंज
    29: [26.900, 80.200], // 162 बांगरमऊ
    31: [26.780, 80.680], // 164 मोहान
    164: [26.780, 80.680], // 164 मोहान
};

function getMapCenter(asmId?: number): [number, number] {
    if (asmId && ASSEMBLY_CENTROIDS[asmId]) return ASSEMBLY_CENTROIDS[asmId];
    return [26.870, 80.890]; // Default to Lucknow
}

interface MapTabViewProps {
    assemblyId: number;
    filters: any;
    isMobile: boolean;
    onTotalCountChange?: (count: number) => void;
    onOpenVoterDetails?: (voter: any) => void;
}

export default function MapTabView({
    assemblyId,
    filters,
    isMobile,
    onTotalCountChange,
    onOpenVoterDetails
}: MapTabViewProps) {
    const [points, setPoints] = useState<any[]>([]);
    const [villages, setVillages] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingVillages, setLoadingVillages] = useState(false);
    const [focusedVillage, setFocusedVillage] = useState<string | null>(null);
    const [selectedPoint, setSelectedPoint] = useState<any>(null);
    const [selectedHouseholdDetails, setSelectedHouseholdDetails] = useState<any>(null);
    const [selectedBoothDetails, setSelectedBoothDetails] = useState<any>(null);
    const [loadingBoothDetails, setLoadingBoothDetails] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [showBoundary, setShowBoundary] = useState(true);
    const [boundaryInfo, setBoundaryInfo] = useState<any>(null);
    const [zoomLevel, setZoomLevel] = useState(11);
    const [isMapReady, setIsMapReady] = useState(false);
    const [viewMode, setViewMode] = useState<'household' | 'voter'>('household');
    const [tileStyle, setTileStyle] = useState<'osm' | 'streets' | 'satellite'>('osm');

    const mapRef = useRef<any>(null);
    const leafletMapInstance = useRef<any>(null);
    const tileLayerRef = useRef<any>(null);
    const villageLayerGroup = useRef<any>(null);
    const markersLayerGroup = useRef<any>(null);
    const boundaryLayerGroup = useRef<any>(null);

    const isVillageFilterActive = Boolean(
        focusedVillage ||
        (filters.village && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव' && filters.village !== 'ALL')
    );

    const isBoothFilterActive = Boolean(filters.booth && filters.booth !== 'सभी बूथ' && filters.booth !== 'ALL');

    const hasSpecificFilter = Boolean(
        isVillageFilterActive ||
        isBoothFilterActive ||
        (filters.casteCategory && filters.casteCategory !== 'सभी वर्ग') ||
        (filters.familySize && filters.familySize !== 'सभी परिवार') ||
        (filters.contactStatus && filters.contactStatus !== 'सभी')
    );

    // 1. Fetch Villages for Assembly (Level 1)
    const fetchVillages = async () => {
        setLoadingVillages(true);
        try {
            const res = await getAssemblyVillagePoints(assemblyId);
            setVillages(res?.villages || []);
        } catch (e) {
            console.error("Error fetching villages:", e);
        } finally {
            setLoadingVillages(false);
        }
    };

    // 2. Fetch Household map points based on active village/booth/filters (Level 2)
    const fetchPoints = async () => {
        setLoading(true);
        try {
            const boothParam = filters.booth && filters.booth !== 'सभी बूथ' ? parseInt(filters.booth) : undefined;
            const effectiveVillage = focusedVillage || (filters.village && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव' ? filters.village : undefined);
            const casteCatParam = filters.casteCategory && filters.casteCategory !== 'सभी वर्ग' ? filters.casteCategory : undefined;
            const familySizeParam = filters.familySize && filters.familySize !== 'सभी परिवार' ? filters.familySize : undefined;
            const visitStatusParam = filters.contactStatus && filters.contactStatus !== 'सभी'
                ? (filters.contactStatus === 'संपर्क हो गया' ? 'Visited' : 'Pending')
                : undefined;

            const res: any = await getHouseholdMapPoints({
                boothNumber: boothParam,
                village: effectiveVillage,
                casteCategory: casteCatParam,
                familySize: familySizeParam,
                visitStatus: visitStatusParam,
                assemblyId
            });
            const pointList = Array.isArray(res) ? res : (res?.points || []);
            const total = res?.totalCount ?? pointList.length;
            setPoints(pointList);
            if (onTotalCountChange) {
                onTotalCountChange(total);
            }
        } catch (e) {
            console.error("Error fetching map points:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (assemblyId) {
            fetchVillages();
        }
    }, [assemblyId]);

    useEffect(() => {
        if (assemblyId) {
            fetchPoints();
        }
    }, [
        assemblyId, filters.booth, filters.village, focusedVillage, filters.casteCategory,
        filters.familySize, filters.contactStatus, filters.status
    ]);

    // Fetch Booth Summary when booth is selected
    useEffect(() => {
        const fetchBoothSummary = async () => {
            if (filters.booth && filters.booth !== 'सभी बूथ' && filters.booth !== 'ALL') {
                const bNum = parseInt(String(filters.booth).replace('बूथ ', '').replace('बूथ #', '').replace('#', ''));
                if (!isNaN(bNum) && assemblyId) {
                    setLoadingBoothDetails(true);
                    try {
                        const summary = await getBoothMapSummary(assemblyId, bNum);
                        setSelectedBoothDetails(summary);
                    } catch (e) {
                        console.error('Error fetching booth summary:', e);
                    } finally {
                        setLoadingBoothDetails(false);
                    }
                    return;
                }
            }
            setSelectedBoothDetails(null);
        };
        fetchBoothSummary();
    }, [filters.booth, assemblyId]);

    // Function to load and render official Assembly Boundary Polygon & Lock Map Limits
    const loadBoundary = async () => {
        if (!leafletMapInstance.current || !boundaryLayerGroup.current) return;
        const L = (await import('leaflet')).default;
        boundaryLayerGroup.current.clearLayers();

        try {
            const res = await getAssemblyBoundary(assemblyId);
            if (res.assembly) {
                setBoundaryInfo(res.assembly);
            }
            if (res.assembly?.isDemoAssembly || res.assembly?.number === 999) {
                setLoading(false);
                return;
            }
            if (res.success && res.geoJson) {

                // Outer glow layer (thick, low opacity) for visual depth
                const glowLayer = L.geoJSON(res.geoJson as any, {
                    style: {
                        color: '#1D4ED8',
                        weight: 10,
                        opacity: 0.15,
                        fill: false,
                        interactive: false
                    }
                });
                glowLayer.addTo(boundaryLayerGroup.current);

                // Main boundary line (solid, crisp)
                const boundaryLayer = L.geoJSON(res.geoJson as any, {
                    style: {
                        color: '#1D4ED8',
                        weight: 3,
                        opacity: 1,
                        dashArray: undefined,
                        fillColor: '#3B82F6',
                        fillOpacity: 0.07,
                        lineCap: 'round',
                        lineJoin: 'round'
                    }
                });

                const asmLabel = `${res.assembly?.number ? res.assembly.number + ' ' : ''}${res.assembly?.nameHindi || res.assembly?.name}`;
                const labelText = `📍 ${asmLabel} विधानसभा क्षेत्र`;
                boundaryLayer.bindTooltip(labelText, {
                    sticky: true,
                    direction: 'top',
                    className: 'boundary-tooltip',
                    opacity: 0.95
                });

                boundaryLayer.addTo(boundaryLayerGroup.current);

                // ✅ Fit + Lock map strictly to assembly boundary
                if (boundaryLayer.getBounds().isValid()) {
                    const bounds = boundaryLayer.getBounds();

                    // Fit map strictly to boundary
                    leafletMapInstance.current.fitBounds(bounds, { padding: [12, 12], animate: false });

                    // Lock: User CANNOT zoom out further than assembly boundary view
                    const fitZoom = leafletMapInstance.current.getZoom();
                    leafletMapInstance.current.setMinZoom(fitZoom);
                    setZoomLevel(fitZoom);

                    // Allow deep zoom inside up to street/building level
                    leafletMapInstance.current.setMaxZoom(20);

                    // Strict boundary lock: Rigid walls prevent panning outside the assembly boundary
                    leafletMapInstance.current.setMaxBounds(bounds.pad(0.04));
                    leafletMapInstance.current.options.maxBoundsViscosity = 1.0;
                }
            } else {
                console.warn('[Boundary] No boundary available for assembly:', assemblyId, res?.error);
            }
        } catch (err) {
            console.error('Failed to render boundary GeoJSON:', err);
        }
    };


    // 2. Initialize Leaflet Map with Localized Assembly Coordinates & Boundary Layer
    useEffect(() => {
        if (typeof window === 'undefined') return;

        let isMounted = true;

        const loadLeaflet = async () => {
            if (!document.getElementById('leaflet-css')) {
                const link = document.createElement('link');
                link.id = 'leaflet-css';
                link.rel = 'stylesheet';
                link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
                document.head.appendChild(link);
            }

            const L = (await import('leaflet')).default;

            if (mapRef.current && !leafletMapInstance.current && isMounted) {
                const defaultCenter = getMapCenter(assemblyId);
                const map = L.map(mapRef.current, {
                    center: defaultCenter,
                    zoom: 12.5,
                    minZoom: 10,
                    maxZoom: 20,
                    zoomControl: true,
                    preferCanvas: true // Ultra-fast hardware-accelerated Canvas rendering
                });

                // 🌟 OpenStreetMap Standard: 100% Free, Global, Zero API Key, Zero Watermark
                const defaultTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '© OpenStreetMap contributors'
                }).addTo(map);
                tileLayerRef.current = defaultTileLayer;

                map.on('zoomend', () => {
                    if (isMounted) setZoomLevel(map.getZoom());
                });

                boundaryLayerGroup.current = L.layerGroup().addTo(map);
                villageLayerGroup.current = L.layerGroup().addTo(map);
                markersLayerGroup.current = L.layerGroup().addTo(map);
                leafletMapInstance.current = map;
                setIsMapReady(true);
                setZoomLevel(map.getZoom());
            }
        };

        loadLeaflet();

        return () => {
            isMounted = false;
            if (leafletMapInstance.current) {
                leafletMapInstance.current.remove();
                leafletMapInstance.current = null;
            }
        };
    }, []);

    // Switch Base Map Tile Layer dynamically (100% Free OSM, Clean Esri Streets, Esri Satellite)
    useEffect(() => {
        if (!leafletMapInstance.current || !isMapReady) return;

        const updateTileLayer = async () => {
            const L = (await import('leaflet')).default;
            if (tileLayerRef.current) {
                leafletMapInstance.current.removeLayer(tileLayerRef.current);
            }

            let newLayer: any;
            if (tileStyle === 'streets') {
                newLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
                    maxZoom: 19,
                    attribution: '© Esri, HERE, Garmin, OpenStreetMap'
                });
            } else if (tileStyle === 'satellite') {
                newLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                    maxZoom: 19,
                    attribution: '© Esri World Imagery'
                });
            } else {
                newLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '© OpenStreetMap contributors'
                });
            }

            newLayer.addTo(leafletMapInstance.current);
            // Ensure tile layer stays behind boundary and markers
            newLayer.bringToBack();
            tileLayerRef.current = newLayer;
        };

        updateTileLayer();
    }, [tileStyle, isMapReady]);

    // Re-render boundary whenever map is ready, assembly changes, or toggle changes
    useEffect(() => {
        if (isMapReady) {
            loadBoundary();
        }
    }, [isMapReady, assemblyId, showBoundary]);

    // 3. Render 2-Level Map (Level 1: Village Markers vs Level 2: Household / Voter Pins)
    useEffect(() => {
        if (!leafletMapInstance.current || !villageLayerGroup.current || !markersLayerGroup.current) return;

        const renderMapLayers = async () => {
            const L = (await import('leaflet')).default;

            const isSpecificSelection = Boolean(
                focusedVillage ||
                (filters.village && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव' && filters.village !== 'ALL') ||
                (filters.booth && filters.booth !== 'सभी बूथ' && filters.booth !== 'ALL')
            );

            // Level 3: Pins (Households / Voters) - Only shown on deep zoom (>= 15) OR explicit booth/village selection
            const showPins = isSpecificSelection || zoomLevel >= 15.0;

            // Level 2: Area / Village / Ward centroids - Only shown when zoomed inside boundary (13 <= zoom < 15)
            const showAreas = !showPins && zoomLevel >= 13.0;

            if (showPins) {
                // 🏠 LEVEL 3: Accurate Household / Voter Pins (Street & Deep Zoom Level)
                villageLayerGroup.current.clearLayers();
                markersLayerGroup.current.clearLayers();

                if (points.length === 0) return;

                const bounds = L.latLngBounds([]);

                points.forEach(pt => {
                    if (!pt.lat || !pt.lng) return;

                    const isWorkerVerified = pt.statusSource === 'Worker_Verified';
                    const markerColor = pt.pinColor || (pt.effectiveStatus === 'Support' ? '#16A34A' : pt.effectiveStatus === 'Oppose' ? '#DC2626' : '#EAB308');

                    // Canvas CircleMarker for 60 FPS silky smooth rendering
                    const circleMarker = L.circleMarker([pt.lat, pt.lng], {
                        radius: viewMode === 'voter' ? 6 : 7.5,
                        fillColor: markerColor,
                        color: isWorkerVerified ? '#FFFFFF' : '#0F172A',
                        weight: isWorkerVerified ? 2.5 : 1.2,
                        opacity: 0.9,
                        fillOpacity: 0.85
                    });

                    const statusBg = pt.effectiveStatus === 'Support' ? '#DCFCE7' : pt.effectiveStatus === 'Oppose' ? '#FEE2E2' : '#FEF9C3';
                    const statusTextColor = pt.effectiveStatus === 'Support' ? '#166534' : pt.effectiveStatus === 'Oppose' ? '#991B1B' : '#854D0E';
                    const statusIcon = pt.effectiveStatus === 'Support' ? '🟢' : pt.effectiveStatus === 'Oppose' ? '🔴' : '🟡';

                    const tooltipContent = `
                        <div style="font-family: sans-serif; font-size: 12px; padding: 6px; min-width: 175px;">
                            <div style="font-weight: 800; color: #0F172A; font-size: 13px; margin-bottom: 2px;">
                                ${pt.village} (${pt.houseNumber && pt.houseNumber !== 'मकान' ? `मकान: ${pt.houseNumber}` : 'मकान'})
                            </div>
                            <div style="color: #475569; font-size: 11px; margin-bottom: 6px;">
                                👤 ${pt.headName} • 👥 ${pt.voterCount} मतदाता
                            </div>
                            <div style="display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 6px; font-weight: 800; font-size: 11px; background: ${statusBg}; color: ${statusTextColor}; margin-bottom: 4px;">
                                <span>${statusIcon}</span>
                                <span>${pt.statusLabel || (pt.effectiveStatus === 'Support' ? 'संभावित समर्थक' : pt.effectiveStatus === 'Oppose' ? 'संभावित विरोधी' : 'संभावित तटस्थ')}</span>
                            </div>
                            <div style="font-size: 10px; color: ${isWorkerVerified ? '#16A34A' : '#64748B'}; font-weight: 700; display: flex; align-items: center; justify-content: space-between;">
                                <span>📍 बूथ #${pt.boothNumber || ''}</span>
                                <span>${isWorkerVerified ? '✅ कार्यकर्ता सत्यापित' : '📊 संभावित (बूथ रुझान)'}</span>
                            </div>
                        </div>
                    `;

                    circleMarker.bindTooltip(tooltipContent, { direction: 'top', offset: [0, -6] });

                    circleMarker.on('click', () => {
                        handleSelectPoint(pt);
                    });

                    markersLayerGroup.current.addLayer(circleMarker);
                    bounds.extend([pt.lat, pt.lng]);
                });

                if (bounds.isValid() && isSpecificSelection) {
                    leafletMapInstance.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
                }

            } else if (showAreas) {
                // 🏘️ LEVEL 2: Area / Village / Ward Centers (Only when zoomed in inside boundary)
                markersLayerGroup.current.clearLayers();
                villageLayerGroup.current.clearLayers();

                const curBounds = leafletMapInstance.current.getBounds();
                const sortedVillages = [...villages].sort((a, b) => (b.voterCount || 0) - (a.voterCount || 0));

                sortedVillages.forEach((v, idx) => {
                    if (!v.lat || !v.lng) return;
                    // Render if visible in current view
                    if (curBounds && !curBounds.pad(0.15).contains([v.lat, v.lng])) return;

                    const statusBg = v.dominantSupport === 'Support' ? '#DCFCE7' : v.dominantSupport === 'Oppose' ? '#FEE2E2' : '#FEF9C3';
                    const statusTextColor = v.dominantSupport === 'Support' ? '#166534' : v.dominantSupport === 'Oppose' ? '#991B1B' : '#854D0E';
                    const statusIcon = v.dominantSupport === 'Support' ? '🟢' : v.dominantSupport === 'Oppose' ? '🔴' : '🟡';

                    const shortName = v.name && v.name.length > 18 ? v.name.slice(0, 17) + '…' : (v.name || 'वार्ड');

                    const villageHtml = `
                        <div style="
                            position: relative;
                            display: inline-flex;
                            align-items: center;
                            gap: 5px;
                            background: #FFFFFF;
                            border: 2px solid ${v.pinColor || '#2563EB'};
                            border-radius: 50px;
                            padding: 3px 10px;
                            box-shadow: 0 3px 10px rgba(0,0,0,0.18);
                            cursor: pointer;
                            white-space: nowrap;
                            font-family: sans-serif;
                            transform: translate(-50%, -50%);
                            transition: transform 0.15s ease;
                        ">
                            <span style="font-size: 13px;">🏘️</span>
                            <span style="font-size: 11px; font-weight: 900; color: #0F172A; max-width: 120px; overflow: hidden; text-overflow: ellipsis;">${shortName}</span>
                            <span style="
                                font-size: 9px;
                                font-weight: 800;
                                background: ${statusBg};
                                color: ${statusTextColor};
                                padding: 1px 6px;
                                border-radius: 10px;
                                display: inline-flex;
                                align-items: center;
                                gap: 2px;
                            ">
                                ${statusIcon} ${v.voterCount}
                            </span>
                        </div>
                    `;

                    const villageIcon = L.divIcon({
                        html: villageHtml,
                        className: 'custom-village-badge',
                        iconSize: [0, 0]
                    });

                    const vMarker = L.marker([v.lat, v.lng], { icon: villageIcon });

                    vMarker.bindTooltip(`
                        <div style="font-family: sans-serif; font-size: 12px; padding: 6px; min-width: 170px;">
                            <div style="font-weight: 900; color: #0F172A; font-size: 14px; margin-bottom: 2px;">
                                🏘️ ${v.name}
                            </div>
                            <div style="color: #475569; font-size: 11px; margin-bottom: 4px;">
                                👥 ${v.voterCount} कुल मतदाता • 🏠 ${v.householdCount} परिवार
                            </div>
                            <div style="font-size: 11px; color: #1E3A8A; font-weight: 700; margin-bottom: 4px;">
                                📍 ${v.booths}
                            </div>
                            <div style="display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 6px; font-weight: 800; font-size: 11px; background: ${statusBg}; color: ${statusTextColor};">
                                <span>${statusIcon}</span>
                                <span>${v.reason || (v.dominantSupport === 'Support' ? 'संभावित समर्थक' : v.dominantSupport === 'Oppose' ? 'संभावित विरोधी' : 'संभावित तटस्थ')}</span>
                            </div>
                            <div style="margin-top: 6px; font-size: 10px; color: #0D9488; font-weight: 800;">
                                👉 क्लिक करके अंदर के मकान और मतदाता देखें
                            </div>
                        </div>
                    `, { direction: 'top', offset: [0, -14] });

                    vMarker.on('click', () => {
                        leafletMapInstance.current.flyTo([v.lat, v.lng], 16.5, { animate: true, duration: 0.8 });
                        setFocusedVillage(v.name);
                    });

                    villageLayerGroup.current.addLayer(vMarker);
                });

            } else {
                // 🗺️ LEVEL 1: Clean Assembly Boundary Overview (ZERO pins, ZERO clutter)
                // Pristine boundary polygon only!
                villageLayerGroup.current.clearLayers();
                markersLayerGroup.current.clearLayers();
            }
        };

        renderMapLayers();
    }, [villages, points, zoomLevel, isVillageFilterActive, isBoothFilterActive, focusedVillage, viewMode]);

    const handleSelectPoint = async (pt: any) => {
        setSelectedPoint(pt);
        setLoadingDetails(true);
        try {
            const details = await getHouseholdDetails(pt.id);
            setSelectedHouseholdDetails(details);
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleBackToAllVillages = () => {
        setFocusedVillage(null);
        if (boundaryLayerGroup.current) {
            loadBoundary();
        }
    };

    const isDemo = Boolean(boundaryInfo?.isDemoAssembly || boundaryInfo?.number === 999);

    if (isDemo) {
        return (
            <div style={{
                width: '100%',
                minHeight: isMobile ? '400px' : '500px',
                borderRadius: '24px',
                background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2F6 100%)',
                border: '2px dashed #CBD5E1',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '36px 20px',
                textAlign: 'center',
                boxShadow: '0 4px 20px -2px rgba(0,0,0,0.04)'
            }}>
                <div style={{
                    width: '76px',
                    height: '76px',
                    borderRadius: '24px',
                    background: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '20px',
                    boxShadow: '0 6px 16px rgba(217, 119, 6, 0.15)'
                }}>
                    <MapPin size={40} color="#D97706" />
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A', marginBottom: '10px' }}>
                    🗺️ यह डमी विधानसभा है
                </h3>
                <p style={{ fontSize: '15px', color: '#64748B', maxWidth: '520px', lineHeight: 1.6, margin: '0 auto 16px', fontWeight: 600 }}>
                    यह केवल एप्प प्रदर्शन और ट्रायल (Demo Mode) के लिए बनाई गई डमी विधानसभा है, इसलिए यहाँ असली भौगोलिक मैप नहीं दिखाया जा सकता।
                </p>
                <div style={{
                    background: 'white',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '10px 20px',
                    fontSize: '13px',
                    color: '#475569',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                }}>
                    <span>🔒</span>
                    <span>असली सैटेलाइट एवं हाउसहोल्ड मैप केवल आपकी अधिकृत विधानसभा में सक्रिय रहेगा।</span>
                </div>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', position: 'relative' }}>
            {/* Map Container */}
            <div style={{
                position: 'relative',
                height: isMobile ? '500px' : '650px',
                borderRadius: '24px',
                overflow: 'hidden',
                border: '1px solid #E2E8F0',
                boxShadow: '0 4px 20px -2px rgba(0,0,0,0.06)'
            }}>
                <div ref={mapRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />

                {/* 🧭 Specific Village/Booth Selection Banner with Back Button */}
                {(focusedVillage || (filters.village && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव') || (filters.booth && filters.booth !== 'सभी बूथ')) && (
                    <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(15, 23, 42, 0.92)',
                        backdropFilter: 'blur(10px)',
                        color: 'white',
                        padding: '8px 18px',
                        borderRadius: '25px',
                        fontSize: '13px',
                        fontWeight: '800',
                        boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
                        zIndex: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        border: '1px solid rgba(255,255,255,0.2)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '15px' }}>🏘️</span>
                            <span>{focusedVillage || filters.village || `बूथ #${filters.booth}`}</span>
                            <span style={{ background: '#2563EB', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 800 }}>
                                {points.length} मकान
                            </span>
                        </div>
                        <button
                            onClick={handleBackToAllVillages}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: 'white',
                                color: '#0F172A',
                                border: 'none',
                                padding: '4px 10px',
                                borderRadius: '14px',
                                fontSize: '11px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                transition: 'all 0.15s'
                            }}
                        >
                            <ArrowLeft size={12} /> पूरी विधानसभा देखें
                        </button>
                    </div>
                )}

                {/* 💡 Stage Indicator Floating Pill (When no specific filter is active) */}
                {!focusedVillage && (!filters.village || filters.village === 'सभी गांव / वार्ड' || filters.village === 'सभी गांव') && (!filters.booth || filters.booth === 'सभी बूथ') && (
                    <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(15, 23, 42, 0.82)',
                        backdropFilter: 'blur(8px)',
                        color: 'white',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: 700,
                        boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                        zIndex: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        border: '1px solid rgba(255,255,255,0.18)',
                        pointerEvents: 'none'
                    }}>
                        {zoomLevel < 13.0 ? (
                            <>
                                <span>📍 विधानसभा बाउंड्री दृश्य</span>
                                <span style={{ color: '#94A3B8' }}>•</span>
                                <span style={{ color: '#93C5FD' }}>अंदर के वार्ड व घर देखने के लिए ज़ूम करें या बूथ चुनें</span>
                            </>
                        ) : zoomLevel < 15.0 ? (
                            <>
                                <span>🏘️ वार्ड स्तर दृश्य</span>
                                <span style={{ color: '#94A3B8' }}>•</span>
                                <span style={{ color: '#93C5FD' }}>घर और मतदाता देखने के लिए और पास ज़ूम करें या वार्ड पर क्लिक करें</span>
                            </>
                        ) : (
                            <>
                                <span>🏠 घर व मतदाता दृश्य</span>
                                <span style={{ color: '#94A3B8' }}>•</span>
                                <span style={{ color: '#86EFAC' }}>{points.length} मकान / मतदाता पिन सक्रिय</span>
                            </>
                        )}
                    </div>
                )}

                {/* Loading overlay */}
                {(loading || loadingVillages) && (
                    <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'white',
                        padding: '8px 16px',
                        borderRadius: '20px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '12px',
                        fontWeight: 800,
                        color: '#0D9488'
                    }}>
                        <Loader2 className="animate-spin" size={14} />
                        नक्शे पर डेटा लोड हो रहा है...
                    </div>
                )}

                {/* Map Legend Overlay */}
                <div style={{
                    position: 'absolute',
                    bottom: '16px',
                    left: '16px',
                    background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.96) 0%, rgba(250, 248, 245, 0.96) 100%)',
                    backdropFilter: 'blur(20px) saturate(180%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                    padding: '10px 14px',
                    borderRadius: '18px',
                    boxShadow: '0 12px 32px -4px rgba(70, 55, 40, 0.22), inset 0 2px 2px #FFFFFF',
                    zIndex: 500,
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    alignItems: isMobile ? 'flex-start' : 'center',
                    gap: isMobile ? '8px' : '14px',
                    fontSize: '11px',
                    fontWeight: 800,
                    border: '1.5px solid rgba(255, 255, 255, 0.95)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#16A34A', boxShadow: '0 0 0 2px rgba(22, 163, 74, 0.25)' }}></div>
                        <span style={{ color: '#166534' }}>🟢 समर्थक (जीत / पक्ष)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#DC2626', boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.25)' }}></div>
                        <span style={{ color: '#991B1B' }}>🔴 विरोधी (विपक्षी गढ़)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#EAB308', boxShadow: '0 0 0 2px rgba(234, 179, 8, 0.25)' }}></div>
                        <span style={{ color: '#854D0E' }}>🟡 तटस्थ / स्विंग</span>
                    </div>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                        padding: '3px',
                        borderRadius: '12px',
                        border: '1px solid rgba(207, 214, 196, 0.5)',
                        boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF'
                    }}>
                        <button
                            onClick={() => setViewMode('household')}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: viewMode === 'household' ? 'linear-gradient(145deg, #2563EB, #1D4ED8)' : 'transparent',
                                color: viewMode === 'household' ? 'white' : '#64748B',
                                border: 'none',
                                padding: '5px 12px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 900,
                                boxShadow: viewMode === 'household' ? '0 2px 6px rgba(37,99,235,0.3), inset 0 1px 1px #FFFFFF' : 'none',
                                transition: 'all 0.15s ease'
                            }}
                        >
                            <span>🏠 परिवार</span>
                        </button>
                        <button
                            onClick={() => setViewMode('voter')}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: viewMode === 'voter' ? 'linear-gradient(145deg, #2563EB, #1D4ED8)' : 'transparent',
                                color: viewMode === 'voter' ? 'white' : '#64748B',
                                border: 'none',
                                padding: '5px 12px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 900,
                                boxShadow: viewMode === 'voter' ? '0 2px 6px rgba(37,99,235,0.3), inset 0 1px 1px #FFFFFF' : 'none',
                                transition: 'all 0.15s ease'
                            }}
                        >
                            <span>👤 मतदाता</span>
                        </button>
                    </div>

                    {/* 🗺️ Base Map Style Switcher (100% Free & No API Key) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#F8FAFC', padding: '2px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                        <button
                            onClick={() => setTileStyle('osm')}
                            title="डिफ़ॉल्ट ओपनस्ट्रीटमैप (100% फ्री)"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                background: tileStyle === 'osm' ? '#0F766E' : 'transparent',
                                color: tileStyle === 'osm' ? 'white' : '#64748B',
                                border: 'none',
                                padding: '4px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 800
                            }}
                        >
                            <span>🗺️ OSM मैप</span>
                        </button>
                        <button
                            onClick={() => setTileStyle('streets')}
                            title="HD स्ट्रीट दृश्य (100% फ्री)"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                background: tileStyle === 'streets' ? '#0F766E' : 'transparent',
                                color: tileStyle === 'streets' ? 'white' : '#64748B',
                                border: 'none',
                                padding: '4px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 800
                            }}
                        >
                            <span>🏙️ HD स्ट्रीट</span>
                        </button>
                        <button
                            onClick={() => setTileStyle('satellite')}
                            title="सैटेलाइट दृश्य (100% फ्री)"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                background: tileStyle === 'satellite' ? '#0F766E' : 'transparent',
                                color: tileStyle === 'satellite' ? 'white' : '#64748B',
                                border: 'none',
                                padding: '4px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 800
                            }}
                        >
                            <span>🛰️ सैटेलाइट</span>
                        </button>
                    </div>

                    <button
                        onClick={() => setShowBoundary(prev => !prev)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: showBoundary ? '#EFF6FF' : '#F1F5F9',
                            border: showBoundary ? '1.5px solid #3B82F6' : '1px solid #CBD5E1',
                            color: showBoundary ? '#1D4ED8' : '#64748B',
                            padding: '3px 8px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontWeight: '800'
                        }}
                    >
                        <span style={{ display: 'inline-block', width: '12px', height: '3px', background: '#2563EB', borderRadius: '2px' }}></span>
                        <span>विधानसभा सीमा {showBoundary ? '✅' : '❌'}</span>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#64748B' }}>
                        <span>({focusedVillage || hasSpecificFilter ? `${points.length} पिन` : `${villages.length} गांव/वार्ड`})</span>
                    </div>
                </div>

                {/* 🏛️ Booth Details Floating Card */}
                {selectedBoothDetails && !selectedPoint && (
                    <div style={{
                        position: 'absolute',
                        top: isMobile ? 'auto' : '16px',
                        bottom: isMobile ? '0' : 'auto',
                        right: isMobile ? '0' : '16px',
                        left: isMobile ? '0' : 'auto',
                        width: isMobile ? '100%' : '360px',
                        background: 'white',
                        borderRadius: isMobile ? '24px 24px 0 0' : '20px',
                        padding: '20px',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.25)',
                        zIndex: 1000,
                        border: '1px solid #E2E8F0',
                        maxHeight: isMobile ? '65vh' : '85vh',
                        overflowY: 'auto'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                            <div>
                                <span style={{ fontSize: '11px', fontWeight: 900, background: '#EFF6FF', color: '#1D4ED8', padding: '3px 8px', borderRadius: '6px', border: '1px solid #BFDBFE' }}>
                                    🏛️ बूथ संख्या #{selectedBoothDetails.number}
                                </span>
                                <h4 style={{ fontSize: '15px', fontWeight: 950, color: '#0F172A', marginTop: '6px', margin: 0, lineHeight: 1.3 }}>
                                    {selectedBoothDetails.name}
                                </h4>
                                {selectedBoothDetails.village && (
                                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 700, marginTop: '2px' }}>
                                        🏘️ {selectedBoothDetails.village}
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => setSelectedBoothDetails(null)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '4px', cursor: 'pointer' }}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Total Voters & Mapped Households */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', background: '#F8FAFC', padding: '8px 12px', borderRadius: '10px', marginBottom: '12px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#475569' }}>
                                👥 कुल मतदाता: <span style={{ color: '#0F172A', fontWeight: 950 }}>{selectedBoothDetails.totalVoters}</span>
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#2563EB' }}>
                                🏠 {points.length} परिवार मैप पर
                            </div>
                        </div>

                        {/* 2022 Vidhan Sabha & 2024 Lok Sabha Comparison */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                            {/* 2022 VS */}
                            <div style={{ background: '#F8FAFC', padding: '8px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                                    2022 विधानसभा
                                </div>
                                {selectedBoothDetails.vs2022?.parties?.[0] ? (
                                    <>
                                        <div style={{ fontSize: '12px', fontWeight: 950, color: selectedBoothDetails.vs2022.parties[0].partyCode === 'BJP' ? '#EA580C' : '#DC2626', marginTop: '2px' }}>
                                            {selectedBoothDetails.vs2022.parties[0].partyCode} (+{selectedBoothDetails.vs2022.marginVotes || 0})
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 700 }}>
                                            वोट: {selectedBoothDetails.vs2022.parties[0].votes} ({selectedBoothDetails.vs2022.parties[0].percent}%)
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700, marginTop: '2px' }}>डेटा उपलब्ध नहीं</div>
                                )}
                            </div>

                            {/* 2024 LS */}
                            <div style={{ background: '#F8FAFC', padding: '8px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                                    2024 लोकसभा
                                </div>
                                {selectedBoothDetails.ls2024?.parties?.[0] ? (
                                    <>
                                        <div style={{ fontSize: '12px', fontWeight: 950, color: selectedBoothDetails.ls2024.parties[0].partyCode === 'BJP' ? '#EA580C' : '#DC2626', marginTop: '2px' }}>
                                            {selectedBoothDetails.ls2024.parties[0].partyCode} (+{selectedBoothDetails.ls2024.marginVotes || 0})
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 700 }}>
                                            वोट: {selectedBoothDetails.ls2024.parties[0].votes} ({selectedBoothDetails.ls2024.parties[0].percent}%)
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700, marginTop: '2px' }}>डेटा उपलब्ध नहीं</div>
                                )}
                            </div>
                        </div>

                        {/* Dominant Castes */}
                        {selectedBoothDetails.topCastes && selectedBoothDetails.topCastes.length > 0 && (
                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    शीर्ष जातियां (Dominant Castes)
                                </div>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {selectedBoothDetails.topCastes.map(([cName, cCount]: any) => (
                                        <span key={cName} style={{ fontSize: '11px', fontWeight: 800, background: '#F1F5F9', color: '#334155', padding: '2px 8px', borderRadius: '6px' }}>
                                            {cName}: {cCount}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Incharge / Workers */}
                        <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '10px' }}>
                            <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>
                                बूथ टीम व प्रभारी
                            </div>
                            {selectedBoothDetails.inchargeName ? (
                                <div style={{ fontSize: '12px', fontWeight: 800, color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    👤 {selectedBoothDetails.inchargeName} {selectedBoothDetails.inchargeMobile ? `(${selectedBoothDetails.inchargeMobile})` : ''}
                                </div>
                            ) : (
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>
                                    {selectedBoothDetails.workers?.length > 0 ? `👥 ${selectedBoothDetails.workers.length} कार्यकर्ता तैनात` : '⚠️ बूथ अध्यक्ष पद रिक्त'}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Point Details Floating Card */}
                {selectedPoint && (
                    <div style={{
                        position: 'absolute',
                        top: isMobile ? 'auto' : '16px',
                        bottom: isMobile ? '0' : 'auto',
                        right: isMobile ? '0' : '16px',
                        left: isMobile ? '0' : 'auto',
                        width: isMobile ? '100%' : '340px',
                        background: 'white',
                        borderRadius: isMobile ? '24px 24px 0 0' : '20px',
                        padding: '18px',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
                        zIndex: 1000,
                        border: '1px solid #E2E8F0',
                        maxHeight: isMobile ? '60vh' : '80vh',
                        overflowY: 'auto'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                            <div>
                                <span style={{ fontSize: '11px', fontWeight: 900, background: '#F0FDFA', color: '#0F766E', padding: '2px 8px', borderRadius: '6px' }}>
                                    {selectedPoint.householdCode || selectedPoint.code}
                                </span>
                                <h4 style={{ fontSize: '15px', fontWeight: 900, color: '#0F172A', marginTop: '4px', margin: 0 }}>
                                    {selectedPoint.houseNumber && selectedPoint.houseNumber !== 'मकान' ? `मकान नं. ${selectedPoint.houseNumber} • ` : ''}{selectedPoint.village}
                                </h4>
                            </div>
                            <button
                                onClick={() => setSelectedPoint(null)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '4px', cursor: 'pointer' }}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '8px' }}>
                            बूथ #{selectedPoint.boothNumber} • कुल {selectedPoint.voterCount} मतदाता
                        </div>

                        {/* 🎯 Support / Booth Result Status Card */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 12px',
                            borderRadius: '12px',
                            background: selectedPoint.effectiveStatus === 'Support' ? '#F0FDF4' : selectedPoint.effectiveStatus === 'Oppose' ? '#FEF2F2' : '#FEFCE8',
                            border: `1px solid ${selectedPoint.effectiveStatus === 'Support' ? '#BBF7D0' : selectedPoint.effectiveStatus === 'Oppose' ? '#FECACA' : '#FEF08A'}`,
                            marginBottom: '12px'
                        }}>
                            <span style={{ fontSize: '16px' }}>
                                {selectedPoint.effectiveStatus === 'Support' ? '🟢' : selectedPoint.effectiveStatus === 'Oppose' ? '🔴' : '🟡'}
                            </span>
                            <div>
                                <div style={{ fontSize: '12px', fontWeight: 800, color: selectedPoint.effectiveStatus === 'Support' ? '#166534' : selectedPoint.effectiveStatus === 'Oppose' ? '#991B1B' : '#854D0E' }}>
                                    {selectedPoint.statusLabel || (selectedPoint.effectiveStatus === 'Support' ? 'संभावित समर्थक' : selectedPoint.effectiveStatus === 'Oppose' ? 'संभावित विरोधी' : 'संभावित तटस्थ')}
                                </div>
                                <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 600 }}>
                                    {selectedPoint.statusSource === 'Worker_Verified' ? '✅ ग्राउंड कार्यकर्ता द्वारा सत्यापित' : '📊 संभावित (बूथ के पिछले परिणाम व रुझान)'}
                                </div>
                            </div>
                        </div>

                        {/* 🧭 Direct Google Maps Navigation Button */}
                        {(selectedPoint.latitude || selectedPoint.lat) && (selectedPoint.longitude || selectedPoint.lng) && (
                            <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPoint.latitude || selectedPoint.lat},${selectedPoint.longitude || selectedPoint.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                    color: 'white',
                                    padding: '10px 14px',
                                    borderRadius: '12px',
                                    textDecoration: 'none',
                                    fontSize: '13px',
                                    fontWeight: '900',
                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                                    marginBottom: '12px',
                                    cursor: 'pointer'
                                }}
                            >
                                <Navigation size={16} />
                                <span>गूगल मैप्स में नेविगेट करें</span>
                            </a>
                        )}

                        {loadingDetails ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#64748B', fontSize: '12px' }}>
                                <Loader2 className="animate-spin" size={20} style={{ margin: '0 auto 8px auto', color: '#0D9488' }} />
                                परिवार लोड हो रहा है...
                            </div>
                        ) : selectedHouseholdDetails ? (
                            <div>
                                <div 
                                    onClick={() => {
                                        if (selectedHouseholdDetails.headVoter && onOpenVoterDetails) {
                                            onOpenVoterDetails(selectedHouseholdDetails.headVoter);
                                        }
                                    }}
                                    style={{ 
                                        background: '#F8FAFC', 
                                        padding: '10px', 
                                        borderRadius: '12px', 
                                        marginBottom: '12px', 
                                        cursor: selectedHouseholdDetails.headVoter ? 'pointer' : 'default', 
                                        border: '1px solid #E2E8F0' 
                                    }}
                                >
                                    <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
                                        <span>मुखिया</span>
                                        {selectedHouseholdDetails.headVoter && <span style={{ color: '#0D9488', fontWeight: 800 }}>क्लिक करके विवरण देखें ↗</span>}
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                                        {selectedHouseholdDetails.headVoter?.name || 'अज्ञात'}
                                    </div>
                                </div>

                                <div style={{ fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px' }}>
                                    सदस्य सूची (विवरण देखने के लिए नाम पर क्लिक करें):
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                                    {selectedHouseholdDetails.voters?.map((v: any) => {
                                        let badge = { text: 'तटस्थ', bg: '#F1F5F9', color: '#64748B' };
                                        if (v.supportStatus === 'Support_Party') badge = { text: 'पार्टी समर्थक', bg: '#DCFCE7', color: '#16A34A' };
                                        else if (v.supportStatus === 'Support_Candidate') badge = { text: 'प्रत्याशी समर्थक', bg: '#DBEAFE', color: '#2563EB' };
                                        else if (v.supportStatus === 'Support') badge = { text: 'समर्थक', bg: '#DCFCE7', color: '#16A34A' };
                                        else if (v.supportStatus === 'Oppose_Party') badge = { text: 'पार्टी विरोधी', bg: '#FEE2E2', color: '#DC2626' };
                                        else if (v.supportStatus === 'Oppose_Candidate') badge = { text: 'प्रत्याशी विरोधी', bg: '#FFEDD5', color: '#EA580C' };
                                        else if (v.supportStatus === 'Oppose' || v.supportStatus === 'Against') badge = { text: 'विरोधी', bg: '#FEE2E2', color: '#DC2626' };

                                        return (
                                            <div 
                                                key={v.id} 
                                                onClick={() => onOpenVoterDetails && onOpenVoterDetails(v)}
                                                style={{ 
                                                    display: 'flex', 
                                                    justifyContent: 'space-between', 
                                                    alignItems: 'center', 
                                                    padding: '8px 10px', 
                                                    background: '#F8FAFC', 
                                                    borderRadius: '8px', 
                                                    fontSize: '12px',
                                                    cursor: 'pointer',
                                                    border: '1px solid #E2E8F0'
                                                }}
                                            >
                                                <span style={{ fontWeight: 700, color: '#0F172A' }}>{v.name}</span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <span style={{
                                                        fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px',
                                                        background: badge.bg,
                                                        color: badge.color
                                                    }}>
                                                        {badge.text}
                                                    </span>
                                                    <span style={{ color: '#0D9488', fontSize: '11px', fontWeight: 900 }}>↗</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}
                    </div>
                )}
            </div>
        </div>
    );
}

export { MapTabView };
