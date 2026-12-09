'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';

const prisma = prismaClient as any;

async function resolveAssemblyId(assemblyIdRaw?: any): Promise<number> {
    const session = await auth();
    const user_s = session?.user as any;

    if (assemblyIdRaw !== undefined && assemblyIdRaw !== null && assemblyIdRaw !== '') {
        const parsed = parseInt(assemblyIdRaw.toString(), 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
    }

    if (user_s?.assemblyId) {
        return parseInt(user_s.assemblyId.toString(), 10);
    }

    const firstAsm = await prisma.assembly.findFirst({
        where: { totalVoters: { gt: 0 } },
        select: { id: true }
    });
    return firstAsm ? firstAsm.id : 25;
}

function cleanStationName(rawName: string, fallbackBoothNum: number = 1): string {
    if (!rawName) return `पोलिंग स्टेशन #${fallbackBoothNum}`;
    let cleaned = rawName.replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
    cleaned = cleaned.replace(/\s*(?:रूम|कक्ष|कमरा|क\.?\s*सं\.?|भाग)\s*(?:नं\.?|संख्या|सं0|न॑)?[\s\-\:\.\d]+$/i, '').trim();
    return cleaned || `पोलिंग स्टेशन #${fallbackBoothNum}`;
}

// High-performance in-memory cache for polling stations and booth maps
const stationsCache = new Map<number, { data: any[]; summary: any; expiresAt: number }>();
const boothToStationCache = new Map<number, { boothMap: Map<number, { targetStationName: string; siblingBooths: number[] }>; expiresAt: number }>();

export async function clearTransportCache(assemblyId?: number) {
    if (assemblyId) {
        stationsCache.delete(assemblyId);
        boothToStationCache.delete(assemblyId);
    } else {
        stationsCache.clear();
        boothToStationCache.clear();
    }
}

export async function getPollingStationsList(assemblyIdRaw?: any) {
    try {
        const assemblyId = await resolveAssemblyId(assemblyIdRaw);

        // Check in-memory cache (20s TTL for real-time responsiveness)
        const cached = stationsCache.get(assemblyId);
        if (cached && Date.now() < cached.expiresAt) {
            return { success: true, data: cached.data, summary: cached.summary };
        }

        // 1. Fetch all booths of assembly
        const booths = await prisma.booth.findMany({
            where: { assemblyId },
            select: { id: true, number: true, name: true, nameHi: true, totalVoters: true },
            orderBy: { number: 'asc' }
        });

        // 2. Fetch all transports of assembly
        const allTransports = await prisma.boothTransport.findMany({
            where: { assemblyId },
            orderBy: { id: 'desc' }
        });

        // 3. Cluster booths by Polling Station Name
        const stationMap = new Map<string, {
            stationName: string;
            boothNumbers: number[];
            totalVoters: number;
            transports: any[];
        }>();

        const boothMap = new Map<number, { targetStationName: string; siblingBooths: number[] }>();

        for (const b of booths) {
            const stName = cleanStationName(b.nameHi || b.name || '', b.number);
            if (!stationMap.has(stName)) {
                stationMap.set(stName, {
                    stationName: stName,
                    boothNumbers: [],
                    totalVoters: 0,
                    transports: []
                });
            }
            const st = stationMap.get(stName)!;
            st.boothNumbers.push(b.number);
            st.totalVoters += (Number(b.totalVoters) || 0);
        }

        // Populate boothMap for instant booth->station lookups
        for (const st of stationMap.values()) {
            for (const bn of st.boothNumbers) {
                boothMap.set(bn, {
                    targetStationName: st.stationName,
                    siblingBooths: st.boothNumbers
                });
            }
        }
        boothToStationCache.set(assemblyId, { boothMap, expiresAt: Date.now() + 10 * 60 * 1000 });

        // 4. Attach transports to polling stations
        for (const t of allTransports) {
            let matched = false;
            if (t.pollingStationName && stationMap.has(t.pollingStationName)) {
                stationMap.get(t.pollingStationName)!.transports.push(t);
                matched = true;
            } else if (t.boothNumber) {
                for (const st of stationMap.values()) {
                    if (st.boothNumbers.includes(t.boothNumber)) {
                        st.transports.push(t);
                        matched = true;
                        break;
                    }
                }
            }

            if (!matched && t.pollingStationName) {
                const norm = t.pollingStationName.trim().toLowerCase();
                for (const [sKey, st] of stationMap.entries()) {
                    if (sKey.toLowerCase().includes(norm) || norm.includes(sKey.toLowerCase())) {
                        st.transports.push(t);
                        matched = true;
                        break;
                    }
                }
            }
        }

        let totalVehicles = 0;
        let totalCapacity = 0;
        let coveredStations = 0;
        const byType: Record<string, number> = {};

        const result = Array.from(stationMap.values()).map(st => {
            const hasV = st.transports.length > 0;
            if (hasV) coveredStations++;

            for (const t of st.transports) {
                totalVehicles++;
                totalCapacity += (t.capacity || 4);
                const type = t.vehicleType || 'अन्य';
                byType[type] = (byType[type] || 0) + 1;
            }

            return {
                stationName: st.stationName,
                boothNumbers: st.boothNumbers,
                boothCount: st.boothNumbers.length,
                boothsDisplay: st.boothNumbers.length > 1
                    ? `बूथ #${st.boothNumbers[0]} - #${st.boothNumbers[st.boothNumbers.length - 1]} (${st.boothNumbers.length} बूथ)`
                    : `बूथ #${st.boothNumbers[0]}`,
                totalVoters: st.totalVoters,
                transports: st.transports,
                hasTransport: hasV,
                driverNames: st.transports.map((t: any) => t.driverName).join(', ')
            };
        });

        const summary = {
            totalVehicles,
            totalStations: stationMap.size,
            coveredStations,
            unassignedStations: Math.max(0, stationMap.size - coveredStations),
            totalCapacity,
            byType
        };

        // Save to cache (20s TTL)
        stationsCache.set(assemblyId, { data: result, summary, expiresAt: Date.now() + 20000 });

        return { success: true, data: result, summary };
    } catch (e: any) {
        console.error('Error getting polling stations list:', e);
        return { success: false, error: e.message || 'त्रुटि हुई', data: [], summary: null };
    }
}

export async function getBoothTransports(assemblyIdRaw?: any, boothNumber?: number, pollingStationName?: string) {
    try {
        const assemblyId = await resolveAssemblyId(assemblyIdRaw);

        let targetStationName = pollingStationName;
        let siblingBoothNumbers: number[] = boothNumber ? [Number(boothNumber)] : [];

        if (boothNumber) {
            // Check in-memory boothToStationCache first (0ms)
            const cachedBoothMap = boothToStationCache.get(assemblyId);
            if (cachedBoothMap && Date.now() < cachedBoothMap.expiresAt && cachedBoothMap.boothMap.has(Number(boothNumber))) {
                const info = cachedBoothMap.boothMap.get(Number(boothNumber))!;
                targetStationName = info.targetStationName;
                siblingBoothNumbers = info.siblingBooths;
            } else {
                const currentBooth = await prisma.booth.findFirst({
                    where: { assemblyId, number: Number(boothNumber) },
                    select: { name: true, nameHi: true }
                });
                if (currentBooth) {
                    targetStationName = cleanStationName(currentBooth.nameHi || currentBooth.name || '', Number(boothNumber));
                    const allAssemblyBooths = await prisma.booth.findMany({
                        where: { assemblyId },
                        select: { number: true, name: true, nameHi: true }
                    });
                    siblingBoothNumbers = allAssemblyBooths
                        .filter((b: any) => cleanStationName(b.nameHi || b.name || '', b.number) === targetStationName)
                        .map((b: any) => b.number);
                }
            }
        }

        const where: any = { assemblyId };

        if (targetStationName) {
            const orConditions: any[] = [
                { pollingStationName: targetStationName },
                { pollingStationName: { contains: targetStationName } },
            ];
            if (siblingBoothNumbers.length > 0) {
                orConditions.push({ boothNumber: { in: siblingBoothNumbers } });
                for (const bn of siblingBoothNumbers) {
                    orConditions.push({ boothNumbers: { contains: String(bn) } });
                }
            }
            where.OR = orConditions;
        } else if (boothNumber) {
            where.OR = [
                { boothNumber: Number(boothNumber) },
                { boothNumbers: { contains: String(boothNumber) } }
            ];
        }

        const transports = await prisma.boothTransport.findMany({
            where,
            orderBy: { id: 'desc' }
        });

        // Deduplicate transports by id
        const uniqueMap = new Map<number, any>();
        for (const t of transports) {
            if (!uniqueMap.has(t.id)) {
                uniqueMap.set(t.id, t);
            }
        }

        // Fetch real transport incharge for this assembly (never return dummy 0000000007)
        let transportIncharge: { name: string; mobile: string } | null = null;
        try {
            const inchargeWorker = await prisma.worker.findFirst({
                where: {
                    assemblyId,
                    type: 'TRANSPORT_INCHARGE',
                    deletedAt: null,
                    mobile: { not: null }
                },
                select: { name: true, mobile: true }
            });
            if (inchargeWorker?.mobile && inchargeWorker.mobile !== '0000000007' && inchargeWorker.mobile.trim().length >= 10) {
                transportIncharge = {
                    name: inchargeWorker.name || 'ट्रांसपोर्ट इंचार्ज',
                    mobile: inchargeWorker.mobile
                };
            }
        } catch {}

        return { success: true, data: Array.from(uniqueMap.values()), transportIncharge };
    } catch (e: any) {
        console.error('Error fetching booth transports:', e);
        return { success: false, error: e.message || 'त्रुटि हुई', data: [], transportIncharge: null };
    }
}

export async function getTransportSummary(assemblyIdRaw?: any) {
    try {
        const res = await getPollingStationsList(assemblyIdRaw);
        if (res.success && res.summary) {
            return { success: true, summary: res.summary };
        }
        return {
            success: false,
            summary: { totalVehicles: 0, totalStations: 0, coveredStations: 0, unassignedStations: 0, totalCapacity: 0, byType: {} }
        };
    } catch (e: any) {
        return {
            success: false,
            error: e.message,
            summary: { totalVehicles: 0, totalStations: 0, coveredStations: 0, unassignedStations: 0, totalCapacity: 0, byType: {} }
        };
    }
}

export async function assignPollingStationTransport(data: {
    id?: number;
    assemblyId?: number;
    pollingStationName: string;
    boothNumbers?: number[] | string;
    vehicleType: string;
    vehicleNumber?: string;
    driverName: string;
    driverMobile: string;
    capacity?: number;
    notes?: string;
    status?: string;
}) {
    try {
        const assemblyId = await resolveAssemblyId(data.assemblyId);

        if (!data.pollingStationName?.trim()) throw new Error('पोलिंग स्टेशन का नाम अनिवार्य है');
        if (!data.driverName?.trim()) throw new Error('ड्राइवर का नाम अनिवार्य है');
        if (!data.driverMobile?.trim()) throw new Error('मोबाइल नंबर अनिवार्य है');
        if (!data.vehicleType?.trim()) throw new Error('वाहन का प्रकार अनिवार्य है');

        const cleanMobile = data.driverMobile.replace(/[^0-9]/g, '').slice(-10);

        let boothNumbersStr = '';
        let primaryBoothNum: number | null = null;

        if (Array.isArray(data.boothNumbers)) {
            boothNumbersStr = data.boothNumbers.join(', ');
            primaryBoothNum = data.boothNumbers[0] || null;
        } else if (typeof data.boothNumbers === 'string' && data.boothNumbers.trim()) {
            boothNumbersStr = data.boothNumbers.trim();
            const firstNum = parseInt(boothNumbersStr.split(/[\s,]+/)[0], 10);
            if (!isNaN(firstNum)) primaryBoothNum = firstNum;
        }

        let result;
        if (data.id) {
            result = await prisma.boothTransport.update({
                where: { id: data.id },
                data: {
                    pollingStationName: data.pollingStationName.trim(),
                    boothNumbers: boothNumbersStr || null,
                    boothNumber: primaryBoothNum,
                    vehicleType: data.vehicleType.trim(),
                    vehicleNumber: data.vehicleNumber?.trim() || null,
                    driverName: data.driverName.trim(),
                    driverMobile: cleanMobile,
                    capacity: Number(data.capacity) || 4,
                    status: data.status || 'ACTIVE',
                    notes: data.notes?.trim() || null,
                    updatedAt: new Date()
                }
            });
        } else {
            result = await prisma.boothTransport.create({
                data: {
                    assemblyId,
                    pollingStationName: data.pollingStationName.trim(),
                    boothNumbers: boothNumbersStr || null,
                    boothNumber: primaryBoothNum,
                    vehicleType: data.vehicleType.trim(),
                    vehicleNumber: data.vehicleNumber?.trim() || null,
                    driverName: data.driverName.trim(),
                    driverMobile: cleanMobile,
                    capacity: Number(data.capacity) || 4,
                    status: data.status || 'ACTIVE',
                    notes: data.notes?.trim() || null
                }
            });
        }

        stationsCache.delete(assemblyId);
        revalidatePath('/transport');
        revalidatePath('/dashboard');
        revalidatePath('/booths');
        revalidatePath('/poll-day');
        return { success: true, data: result };
    } catch (e: any) {
        console.error('Error assigning polling station transport:', e);
        return { success: false, error: e.message || 'वाहन सुरक्षित करने में समस्या आई' };
    }
}

export async function deleteBoothTransport(id: number) {
    try {
        const item = await prisma.boothTransport.findUnique({
            where: { id },
            select: { assemblyId: true }
        });
        if (item?.assemblyId) stationsCache.delete(item.assemblyId);

        await prisma.boothTransport.delete({
            where: { id }
        });
        revalidatePath('/transport');
        revalidatePath('/dashboard');
        revalidatePath('/booths');
        revalidatePath('/poll-day');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message || 'हटाने में समस्या आई' };
    }
}
