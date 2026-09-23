import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';

export interface DataLogInput {
    assemblyId?: number;
    candidateName?: string;
    userId?: number;
    userName?: string;
    userRole?: string;
    userMobile?: string;
    action: string;
    changeType: 'VOTER_UPDATE' | 'SUPPORT_STATUS' | 'VILLAGE_RENAME' | 'EXPENSE_ADD' | 'EXPENSE_DELETE' | 'TASK_UPDATE' | 'ISSUE_REPORT' | 'HEAD_ASSIGN' | 'FAMILY_UPDATE' | 'USER_ACTION' | 'OTHER';
    tableName?: string;
    recordId?: string | number;
    details: string;
    oldValue?: any;
    newValue?: any;
    platform?: 'APP' | 'DESKTOP' | 'WEB';
    ipAddress?: string;
}

/**
 * Global Data Logger for Audit Trail
 */
export async function logDataChange(input: DataLogInput) {
    try {
        let {
            assemblyId,
            candidateName,
            userId,
            userName,
            userRole,
            userMobile,
            action,
            changeType,
            tableName,
            recordId,
            details,
            oldValue,
            newValue,
            platform = 'WEB',
            ipAddress
        } = input;

        // Auto-detect user session if not provided
        if (!userId || !userRole || !userName) {
            try {
                const session = await auth();
                const sessionUser = session?.user as any;
                if (sessionUser) {
                    if (!userId && sessionUser.id) userId = Number(sessionUser.id);
                    if (!userName) userName = sessionUser.name || sessionUser.username;
                    if (!userRole) userRole = sessionUser.workerType || sessionUser.role;
                    if (!userMobile) userMobile = sessionUser.mobile || sessionUser.phone;
                    if (!assemblyId && sessionUser.assemblyId) assemblyId = Number(sessionUser.assemblyId);
                }
            } catch (e) {}
        }

        // Auto-detect candidate name if assemblyId is known and candidateName is missing
        if (assemblyId && !candidateName) {
            try {
                const cand = await (prisma as any).user.findFirst({
                    where: { assemblyId: Number(assemblyId), role: 'CANDIDATE' },
                    select: { name: true }
                });
                if (cand?.name) candidateName = cand.name;
            } catch (e) {}
        }

        const oldValStr = oldValue !== undefined ? (typeof oldValue === 'string' ? oldValue : JSON.stringify(oldValue)) : null;
        const newValStr = newValue !== undefined ? (typeof newValue === 'string' ? newValue : JSON.stringify(newValue)) : null;

        await (prisma as any).systemLog.create({
            data: {
                action: action || 'DATA_CHANGE',
                changeType: changeType || 'OTHER',
                details: details || 'डेटा अपडेट किया गया',
                userId: userId ? Number(userId) : null,
                assemblyId: assemblyId ? Number(assemblyId) : null,
                candidateName: candidateName || null,
                userRole: userRole || 'USER',
                userName: userName || 'अज्ञात यूजर',
                userMobile: userMobile || null,
                tableName: tableName || null,
                recordId: recordId ? String(recordId) : null,
                oldValue: oldValStr,
                newValue: newValStr,
                platform: platform || 'WEB',
                ipAddress: ipAddress || null
            }
        });
    } catch (err) {
        console.error('Failed to write data log:', err);
    }
}
