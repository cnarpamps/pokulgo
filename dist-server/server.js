import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import http from 'http';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp, } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { checkProfanity } from './src/utils/profanityFilter';
const JWT_SECRET = process.env.JWT_SECRET || 'okulgo-ortaokul-secret-key-2026';
const ULTRA_PASSCODE = (process.env.ULTRA_PASSCODE || 'ULTRAGO').trim();
const isValidUltraPasscode = (value) => typeof value === 'string' && value.trim().toUpperCase() === ULTRA_PASSCODE.toUpperCase();
const ADMIN_EMAILS = ['cnarniz@gmail.com', 'admin@okulgo.com'];
const ALLOWED_GRADES = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', 'Tüm Sınıflar'];
const adminSseClients = new Set();
let broadcastLiveUsersUpdate = () => { };
function getFirebaseAdminAuth() {
    try {
        const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
        if (!fs.existsSync(cfgPath))
            return null;
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
        const projectId = parsed && typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
        if (!projectId || projectId === 'remixed-project-id') {
            return null;
        }
        const adminApp = getAdminApps().length
            ? getAdminApp()
            : initializeAdminApp({ projectId });
        return getAdminAuth(adminApp);
    }
    catch (err) {
        console.error('Firebase Admin init error:', err);
        return null;
    }
}
const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SCHEDULES_FILE = path.join(DATA_DIR, 'schedules.json');
const ADMIN_FILES_FILE = path.join(DATA_DIR, 'admin_files.json');
const ANSWER_KEYS_FILE = path.join(DATA_DIR, 'answer_keys.json');
const STUDY_EXTRAS_FILE = path.join(DATA_DIR, 'study_extras.json');
const TEACHER_RESOURCES_FILE = path.join(DATA_DIR, 'teacher_resources.json');
const TRIAL_REPORTS_FILE = path.join(DATA_DIR, 'trial_reports.json');
const DM_DATA_FILE = path.join(DATA_DIR, 'dm_conversations.json');
const SOCIAL_DATA_FILE = path.join(DATA_DIR, 'social_data.json');
const DM_UPLOADS_DIR = path.join(UPLOADS_DIR, 'dm');
// Ensure data & uploads directories exist
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(DM_UPLOADS_DIR)) {
    fs.mkdirSync(DM_UPLOADS_DIR, { recursive: true });
}
const DEFAULT_ROBI_AVATAR_CONFIG = {
    colorPreset: 'azure',
    accessory: 'none',
    aura: 'none',
    frame: 'glass',
};
const VALID_ROBI_COLORS = new Set([
    'azure',
    'emerald',
    'violet',
    'amber',
    'rose',
    'orange',
    'cyan',
    'midnight',
]);
const VALID_ROBI_ACCESSORIES = new Set([
    'none',
    'grad_cap',
    'crown',
    'headphones',
    'sunglasses',
    'star_glasses',
    'beanie',
    'bowtie',
]);
const VALID_ROBI_AURAS = new Set([
    'none',
    'sparkle',
    'flame',
    'star',
    'heart',
    'rainbow',
]);
const VALID_ROBI_FRAMES = new Set([
    'glass',
    'aurora',
    'gold',
    'neon',
]);
function sanitizeRobiAvatarConfig(raw) {
    if (!raw || typeof raw !== 'object')
        return { ...DEFAULT_ROBI_AVATAR_CONFIG };
    const obj = raw;
    const colorPreset = typeof obj.colorPreset === 'string' && VALID_ROBI_COLORS.has(obj.colorPreset)
        ? obj.colorPreset
        : 'azure';
    const accessory = typeof obj.accessory === 'string' && VALID_ROBI_ACCESSORIES.has(obj.accessory)
        ? obj.accessory
        : 'none';
    const aura = typeof obj.aura === 'string' && VALID_ROBI_AURAS.has(obj.aura)
        ? obj.aura
        : 'none';
    const frame = typeof obj.frame === 'string' && VALID_ROBI_FRAMES.has(obj.frame)
        ? obj.frame
        : 'glass';
    return { colorPreset, accessory, aura, frame };
}
const TR_CHAR_MAP = {
    ç: 'c',
    Ç: 'c',
    ğ: 'g',
    Ğ: 'g',
    ı: 'i',
    İ: 'i',
    I: 'i',
    ö: 'o',
    Ö: 'o',
    ş: 's',
    Ş: 's',
    ü: 'u',
    Ü: 'u',
};
function normalizeUsernameInput(raw) {
    if (typeof raw !== 'string')
        return '';
    return raw
        .trim()
        .replace(/^@+/, '')
        .split('')
        .map((ch) => TR_CHAR_MAP[ch] ?? ch)
        .join('')
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .replace(/^[._]+|[._]+$/g, '')
        .slice(0, 24);
}
function isValidUsernameFormat(username) {
    return /^[a-z0-9_.]{3,24}$/.test(username) && /[a-z0-9]/.test(username);
}
function generateUniqueUsername(baseInput, existingList, excludeUserId) {
    let base = normalizeUsernameInput(baseInput.replace(/\s+/g, '_'));
    if (!isValidUsernameFormat(base)) {
        base = 'okulgo_uye';
    }
    base = base.slice(0, 19);
    const taken = new Set(existingList
        .filter((u) => u.id !== excludeUserId && typeof u.username === 'string' && u.username)
        .map((u) => u.username.toLowerCase()));
    if (!taken.has(base))
        return base;
    for (let i = 2; i < 9999; i++) {
        const candidate = `${base.slice(0, 19)}_${i}`.slice(0, 24);
        if (!taken.has(candidate))
            return candidate;
    }
    return `okulgo_${Date.now().toString(36)}`.slice(0, 24);
}
function getTurkeyDateKey(date = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Istanbul',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(date);
    }
    catch {
        return date.toISOString().slice(0, 10);
    }
}
function shiftDateKey(dateKey, deltaDays) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
}
function normalizeDateKeyInput(raw) {
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
        return raw.trim();
    }
    return getTurkeyDateKey();
}
function resolveEffectiveStreak(u, refDateKey = getTurkeyDateKey()) {
    const dates = Array.isArray(u.streakDates) ? u.streakDates : [];
    const frozenDates = Array.isArray(u.frozenDates) ? u.frozenDates : [];
    const freezes = typeof u.streakFreezes === 'number' ? Math.max(0, Math.min(3, u.streakFreezes)) : 1;
    const last = u.lastActiveDate;
    const yesterday = shiftDateKey(refDateKey, -1);
    let current = u.currentStreak || 0;
    const yesterdayProtected = frozenDates.includes(yesterday) || dates.includes(yesterday);
    if (!last || (last !== refDateKey && last !== yesterday && !yesterdayProtected)) {
        current = 0;
    }
    const longest = Math.max(u.longestStreak || 0, current);
    return {
        currentStreak: current,
        longestStreak: longest,
        lastActiveDate: last,
        streakDates: dates,
        streakFreezes: freezes,
        frozenDates,
    };
}
function touchUserStreak(u, rawDateKey) {
    const todayKey = normalizeDateKeyInput(rawDateKey);
    const yesterdayKey = shiftDateKey(todayKey, -1);
    const twoDaysAgoKey = shiftDateKey(todayKey, -2);
    const existingDates = Array.isArray(u.streakDates) ? u.streakDates : [];
    const existingFrozen = Array.isArray(u.frozenDates) ? u.frozenDates : [];
    if (typeof u.streakFreezes !== 'number') {
        u.streakFreezes = 1;
    }
    if (u.lastActiveDate === todayKey) {
        let changed = false;
        if (!u.currentStreak || u.currentStreak < 1) {
            u.currentStreak = 1;
            changed = true;
        }
        if (!u.longestStreak || u.longestStreak < u.currentStreak) {
            u.longestStreak = u.currentStreak;
            changed = true;
        }
        if (!existingDates.includes(todayKey)) {
            u.streakDates = [...existingDates, todayKey].slice(-45);
            changed = true;
        }
        return changed;
    }
    let nextStreak = 1;
    if (u.lastActiveDate === yesterdayKey || existingFrozen.includes(yesterdayKey)) {
        nextStreak = Math.max(1, (u.currentStreak || 0) + 1);
    }
    else if (u.lastActiveDate === twoDaysAgoKey && (u.streakFreezes || 0) > 0 && (u.currentStreak || 0) > 0) {
        // Automatically protect the missed day using 1 Buz Hakkı
        u.streakFreezes = Math.max(0, (u.streakFreezes || 0) - 1);
        u.frozenDates = Array.from(new Set([...existingFrozen, yesterdayKey])).sort().slice(-30);
        nextStreak = (u.currentStreak || 0) + 1;
    }
    // Earn +1 Buz Hakkı every 7 streak days (max 3)
    if (nextStreak > 0 && nextStreak % 7 === 0 && (u.streakFreezes || 0) < 3) {
        u.streakFreezes = Math.min(3, (u.streakFreezes || 0) + 1);
    }
    u.currentStreak = nextStreak;
    u.longestStreak = Math.max(u.longestStreak || 0, nextStreak);
    u.lastActiveDate = todayKey;
    const merged = Array.from(new Set([...existingDates, todayKey])).sort().slice(-45);
    u.streakDates = merged;
    return true;
}
function resolveUserTier(u) {
    if (u.role === 'admin' || (u.email && ADMIN_EMAILS.includes(u.email.toLowerCase())))
        return 'pro';
    if (u.subscriptionTier === 'pro' && (!u.proExpiresAt || new Date(u.proExpiresAt).getTime() > Date.now())) {
        return 'pro';
    }
    if (u.proExpiresAt && new Date(u.proExpiresAt).getTime() > Date.now())
        return 'pro';
    if (u.youtubeSubscribed)
        return 'plus';
    if (u.subscriptionTier === 'plus')
        return 'plus';
    return 'free';
}
function resolveRole(u) {
    if (u.role === 'admin' || (u.email && ADMIN_EMAILS.includes(u.email.toLowerCase())))
        return 'admin';
    if (u.role === 'teacher')
        return 'teacher';
    return 'student';
}
const SESSION_TTL_MS = 3 * 60 * 1000;
const onlineUsersMap = new Map();
const activeSessionsMap = new Map();
function pruneStaleSessions() {
    const cutoff = Date.now() - SESSION_TTL_MS;
    for (const [sid, rec] of activeSessionsMap.entries()) {
        if (rec.lastSeenMs < cutoff) {
            activeSessionsMap.delete(sid);
        }
    }
}
function maskEmailForDisplay(raw) {
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value)
        return '';
    const atIndex = value.indexOf('@');
    if (atIndex === -1)
        return value;
    const local = value.slice(0, atIndex);
    const domain = value.slice(atIndex + 1);
    const maskedLocal = local.length <= 1
        ? '*'
        : local.length === 2
            ? `${local[0]}*`
            : local.length <= 4
                ? `${local[0]}**${local[local.length - 1]}`
                : `${local.slice(0, 2)}****${local[local.length - 1]}`;
    if (!domain)
        return `${maskedLocal}@***`;
    const lastDot = domain.lastIndexOf('.');
    if (lastDot <= 0)
        return `${maskedLocal}@${domain[0]}***`;
    const domainName = domain.slice(0, lastDot);
    const tld = domain.slice(lastDot + 1);
    const maskedDomainName = domainName.length <= 1 ? '*' : `${domainName[0]}***`;
    return `${maskedLocal}@${maskedDomainName}.${tld}`;
}
function computeServerUserStudyMinutes(u) {
    if (typeof u.totalStudyMinutes === 'number' && Number.isFinite(u.totalStudyMinutes)) {
        return Math.max(0, Math.round(u.totalStudyMinutes));
    }
    return ((u.pomodoroCount || 0) * 25 +
        (u.testsCompletedCount || 0) * 10 +
        (u.gamesPlayedCount || 0) * 5);
}
function addUserStudyMinutes(u, minutesToAdd) {
    const safeAdd = Math.max(0, Math.min(240, Math.round(minutesToAdd)));
    if (safeAdd <= 0)
        return;
    const base = computeServerUserStudyMinutes(u);
    u.totalStudyMinutes = base + safeAdd;
}
function serializeUser(u) {
    const userRole = resolveRole(u);
    const tier = resolveUserTier({ ...u, role: userRole });
    const streakInfo = resolveEffectiveStreak(u);
    const onlineMs = onlineUsersMap.get(u.id);
    const isOnline = Boolean(onlineMs && Date.now() - onlineMs < SESSION_TTL_MS);
    const lastSeenAt = onlineMs
        ? new Date(onlineMs).toISOString()
        : u.lastLoginAt || u.createdAt;
    const authProvider = u.authProvider === 'google' ? 'google' : 'password';
    const emailVerified = authProvider === 'google' ||
        ADMIN_EMAILS.includes((u.email || '').trim().toLowerCase()) ||
        Boolean(u.emailVerified);
    const hasPassword = authProvider === 'google'
        ? Boolean(u.hasCustomPassword)
        : Boolean(u.passwordHash);
    const followersCount = typeof getFollowerIdsForUser === 'function' ? getFollowerIdsForUser(u.id).length : 0;
    const followingCount = typeof getFollowingIdsForUser === 'function' ? getFollowingIdsForUser(u.id).length : 0;
    return {
        id: u.id,
        name: u.name,
        username: u.username,
        email: u.email,
        grade: u.grade,
        section: u.section,
        school: u.school,
        role: userRole,
        branch: u.branch,
        subscriptionTier: tier,
        avatarConfig: sanitizeRobiAvatarConfig(u.avatarConfig),
        gamesPlayedCount: u.gamesPlayedCount || 0,
        testsCompletedCount: u.testsCompletedCount || 0,
        pomodoroCount: u.pomodoroCount || 0,
        totalStudyMinutes: computeServerUserStudyMinutes(u),
        bio: u.bio || '',
        followersCount,
        followingCount,
        youtubeSubscribed: Boolean(u.youtubeSubscribed),
        proExpiresAt: u.proExpiresAt,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        isOnline,
        lastSeenAt,
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
        lastActiveDate: streakInfo.lastActiveDate,
        streakDates: streakInfo.streakDates,
        streakFreezes: streakInfo.streakFreezes,
        frozenDates: streakInfo.frozenDates,
        opticalReportsCount: u.opticalReportsCount || 0,
        dailyQuestionTarget: u.dailyQuestionTarget || 60,
        authProvider,
        emailVerified,
        emailVerifiedAt: u.emailVerifiedAt,
        hasPassword,
        firebaseUid: u.firebaseUid,
    };
}
function computeUserScore(u) {
    const pomodoro = u.pomodoroCount || 0;
    const tests = u.testsCompletedCount || 0;
    const games = u.gamesPlayedCount || 0;
    return pomodoro * 30 + tests * 25 + games * 20;
}
function syncLeaderboardWinner() {
    const ranked = [...users].sort((a, b) => {
        const scoreDiff = computeUserScore(b) - computeUserScore(a);
        if (scoreDiff !== 0)
            return scoreDiff;
        const pomDiff = (b.pomodoroCount || 0) - (a.pomodoroCount || 0);
        if (pomDiff !== 0)
            return pomDiff;
        const testDiff = (b.testsCompletedCount || 0) - (a.testsCompletedCount || 0);
        if (testDiff !== 0)
            return testDiff;
        const gameDiff = (b.gamesPlayedCount || 0) - (a.gamesPlayedCount || 0);
        if (gameDiff !== 0)
            return gameDiff;
        const aCreated = new Date(a.createdAt || 0).getTime() || 0;
        const bCreated = new Date(b.createdAt || 0).getTime() || 0;
        if (bCreated !== aCreated)
            return bCreated - aCreated;
        return (a.name || '').localeCompare(b.name || '', 'tr');
    });
    const leader = ranked[0];
    if (leader && computeUserScore(leader) > 0 && leader.role !== 'admin' && leader.role !== 'teacher') {
        const hasInfinitePro = leader.subscriptionTier === 'pro' && !leader.proExpiresAt;
        const hasActivePro = hasInfinitePro || (leader.proExpiresAt && new Date(leader.proExpiresAt).getTime() > Date.now());
        if (!hasActivePro) {
            leader.proExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            leader.subscriptionTier = 'pro';
            saveUsers(users);
        }
    }
    return ranked.map((u, idx) => {
        const totalScore = computeUserScore(u);
        const tier = resolveUserTier(u);
        return {
            rank: idx + 1,
            id: u.id,
            name: u.name || 'Kullanıcı',
            username: u.username,
            grade: u.grade || '7. Sınıf',
            role: resolveRole(u),
            subscriptionTier: tier,
            avatarConfig: sanitizeRobiAvatarConfig(u.avatarConfig),
            pomodoroCount: u.pomodoroCount || 0,
            gamesPlayedCount: u.gamesPlayedCount || 0,
            testsCompletedCount: u.testsCompletedCount || 0,
            totalScore,
            isMonthlyProWinner: idx === 0 && totalScore > 0,
        };
    });
}
function loadTeacherResources() {
    try {
        if (fs.existsSync(TEACHER_RESOURCES_FILE)) {
            const raw = fs.readFileSync(TEACHER_RESOURCES_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
    }
    catch (err) {
        console.error('Error loading teacher resources:', err);
    }
    return [];
}
function saveTeacherResources(items) {
    try {
        fs.writeFileSync(TEACHER_RESOURCES_FILE, JSON.stringify(items, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Error saving teacher resources:', err);
    }
}
function resolveSafeUploadPath(storedName) {
    if (!storedName || typeof storedName !== 'string')
        return null;
    const baseDir = path.resolve(UPLOADS_DIR);
    const safeBaseName = path.basename(storedName);
    const resolved = path.resolve(baseDir, safeBaseName);
    if (!resolved.startsWith(baseDir + path.sep))
        return null;
    return resolved;
}
function serializeTeacherResource(item, currentUserId) {
    const completedList = Array.isArray(item.completedByUserIds) ? item.completedByUserIds : [];
    return {
        id: item.id,
        type: item.type,
        title: item.title,
        description: item.description,
        content: item.content,
        subject: item.subject,
        grade: item.grade,
        section: item.section || 'Tüm Şubeler',
        school: item.school,
        dueDate: item.dueDate,
        attachmentUrl: item.attachmentStoredName ? `/api/teacher/resources/${item.id}/attachment` : undefined,
        attachmentName: item.attachmentName,
        attachmentMimeType: item.attachmentMimeType,
        attachmentSize: item.attachmentSize,
        authorId: item.authorId,
        authorName: item.authorName,
        authorBranch: item.authorBranch,
        completedCount: completedList.length,
        completedByMe: Boolean(currentUserId && completedList.includes(currentUserId)),
        createdAt: item.createdAt,
    };
}
// In-memory data store with file persistence
function loadUsers() {
    try {
        if (fs.existsSync(USERS_FILE)) {
            const raw = fs.readFileSync(USERS_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
    }
    catch (err) {
        console.error('Error loading users:', err);
    }
    return [];
}
function saveUsers(usersList) {
    const tmpFile = `${USERS_FILE}.tmp`;
    try {
        fs.writeFileSync(tmpFile, JSON.stringify(usersList, null, 2), 'utf-8');
        fs.renameSync(tmpFile, USERS_FILE);
    }
    catch (err) {
        console.error('Error saving users:', err);
        try {
            if (fs.existsSync(tmpFile))
                fs.unlinkSync(tmpFile);
        }
        catch {
            // ignore cleanup error
        }
    }
}
function loadSchedules() {
    try {
        if (fs.existsSync(SCHEDULES_FILE)) {
            const raw = fs.readFileSync(SCHEDULES_FILE, 'utf-8');
            return JSON.parse(raw);
        }
    }
    catch (err) {
        console.error('Error loading schedules:', err);
    }
    return [];
}
function saveSchedules(schedules) {
    try {
        fs.writeFileSync(SCHEDULES_FILE, JSON.stringify(schedules, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Error saving schedules:', err);
    }
}
function loadAdminFiles() {
    try {
        if (fs.existsSync(ADMIN_FILES_FILE)) {
            const raw = fs.readFileSync(ADMIN_FILES_FILE, 'utf-8');
            return JSON.parse(raw);
        }
    }
    catch (err) {
        console.error('Error loading admin files:', err);
    }
    return [];
}
function saveAdminFiles(files) {
    try {
        fs.writeFileSync(ADMIN_FILES_FILE, JSON.stringify(files, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Error saving admin files:', err);
    }
}
function loadAnswerKeys() {
    try {
        if (fs.existsSync(ANSWER_KEYS_FILE)) {
            const raw = fs.readFileSync(ANSWER_KEYS_FILE, 'utf-8');
            return JSON.parse(raw);
        }
    }
    catch (err) {
        console.error('Error loading answer keys:', err);
    }
    return [];
}
function saveAnswerKeys(keys) {
    try {
        fs.writeFileSync(ANSWER_KEYS_FILE, JSON.stringify(keys, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Error saving answer keys:', err);
    }
}
function loadStudyExtras() {
    try {
        if (fs.existsSync(STUDY_EXTRAS_FILE)) {
            const raw = fs.readFileSync(STUDY_EXTRAS_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return {
                questionLogsByUser: parsed?.questionLogsByUser || {},
                examsByUser: parsed?.examsByUser || {},
            };
        }
    }
    catch (err) {
        console.error('Error loading study extras:', err);
    }
    return { questionLogsByUser: {}, examsByUser: {} };
}
function saveStudyExtras(store) {
    try {
        fs.writeFileSync(STUDY_EXTRAS_FILE, JSON.stringify(store, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Error saving study extras:', err);
    }
}
let users = (() => {
    const loaded = loadUsers().map((u) => {
        const emailLower = (u.email || '').trim().toLowerCase();
        const isCoreAdmin = ADMIN_EMAILS.includes(emailLower);
        return {
            ...u,
            email: emailLower || u.email,
            role: resolveRole(u),
            authProvider: (u.authProvider === 'google' ? 'google' : 'password'),
            emailVerified: u.authProvider === 'google' || isCoreAdmin ? true : Boolean(u.emailVerified),
            avatarConfig: u.avatarConfig ? sanitizeRobiAvatarConfig(u.avatarConfig) : undefined,
        };
    });
    let backfilled = false;
    for (const u of loaded) {
        const cleaned = u.username ? normalizeUsernameInput(u.username) : '';
        if (!cleaned || !isValidUsernameFormat(cleaned)) {
            u.username = generateUniqueUsername(u.name || (u.email || '').split('@')[0] || 'okulgo_uye', loaded, u.id);
            backfilled = true;
        }
        else if (cleaned !== u.username) {
            u.username = cleaned;
            backfilled = true;
        }
    }
    if (backfilled && loaded.length > 0) {
        saveUsers(loaded);
    }
    return loaded;
})();
let schedules = loadSchedules();
let adminFiles = loadAdminFiles();
let answerKeys = loadAnswerKeys();
const studyExtras = loadStudyExtras();
let teacherResources = loadTeacherResources();
function loadTrialReports() {
    try {
        if (fs.existsSync(TRIAL_REPORTS_FILE)) {
            const raw = fs.readFileSync(TRIAL_REPORTS_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
    }
    catch (err) {
        console.error('Error loading trial reports:', err);
    }
    return [];
}
function saveTrialReports(list) {
    const tmpFile = `${TRIAL_REPORTS_FILE}.tmp`;
    try {
        fs.writeFileSync(tmpFile, JSON.stringify(list, null, 2), 'utf-8');
        fs.renameSync(tmpFile, TRIAL_REPORTS_FILE);
    }
    catch (err) {
        console.error('Error saving trial reports:', err);
        try {
            if (fs.existsSync(tmpFile))
                fs.unlinkSync(tmpFile);
        }
        catch {
            // ignore cleanup error
        }
    }
}
let trialReports = loadTrialReports();
// Seed default admin account if not present (single admin: Çınar Çetin, 7. Sınıf)
async function ensureSeededAdmin() {
    const adminEmail = 'admin@okulgo.com';
    const existingAdmin = users.find((u) => u.email === adminEmail);
    if (!existingAdmin) {
        const passwordHash = await bcrypt.hash('Okulgo2026!', 10);
        const nowIso = new Date().toISOString();
        users.push({
            id: 'usr_admin_seed',
            name: 'Çınar Çetin',
            email: adminEmail,
            passwordHash,
            grade: '7. Sınıf',
            role: 'admin',
            authProvider: 'password',
            hasCustomPassword: true,
            emailVerified: true,
            emailVerifiedAt: nowIso,
            createdAt: nowIso,
        });
        saveUsers(users);
    }
    else {
        let changed = false;
        if (existingAdmin.role !== 'admin') {
            existingAdmin.role = 'admin';
            changed = true;
        }
        if (existingAdmin.name === 'Okulgo Yönetici (Admin)') {
            existingAdmin.name = 'Çınar Çetin';
            changed = true;
        }
        if (existingAdmin.id === 'usr_admin_seed' && existingAdmin.grade === '8. Sınıf (LGS)') {
            existingAdmin.grade = '7. Sınıf';
            changed = true;
        }
        if (!existingAdmin.emailVerified) {
            existingAdmin.emailVerified = true;
            existingAdmin.emailVerifiedAt = existingAdmin.emailVerifiedAt || new Date().toISOString();
            changed = true;
        }
        if (changed) {
            saveUsers(users);
        }
    }
}
ensureSeededAdmin().catch((err) => console.error('Admin seed error:', err));
function hashVerificationCode(userId, code) {
    return crypto
        .createHash('sha256')
        .update(`${userId}:${code}:${JWT_SECRET}`)
        .digest('hex');
}
async function deliverVerificationEmail(toEmail, name, code) {
    const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
    const mailFrom = (process.env.MAIL_FROM || 'okulGO <onboarding@resend.dev>').trim();
    if (resendApiKey) {
        try {
            const resp = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${resendApiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from: mailFrom,
                    to: [toEmail],
                    subject: 'okulGO E-posta Doğrulama Kodun',
                    html: `
            <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;border:1px solid #e2e8f0;">
              <h2 style="margin:0 0 12px;color:#0f172a;">Merhaba ${name},</h2>
              <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.5;">
                okulGO hesabının e-posta adresini doğrulamak için aşağıdaki 6 haneli kodu kullanabilirsin:
              </p>
              <div style="background:#0d84ff;color:#ffffff;font-size:28px;font-weight:800;letter-spacing:6px;text-align:center;padding:16px 24px;border-radius:14px;margin:16px 0;">
                ${code}
              </div>
              <p style="margin:12px 0 0;color:#64748b;font-size:12px;">
                Bu kod 15 dakika boyunca geçerlidir. Bu isteği sen yapmadıysan bu e-postayı dikkate almayabilirsin.
              </p>
            </div>
          `,
                }),
            });
            if (resp.ok) {
                return { deliveryMode: 'resend' };
            }
            console.warn('Resend email response not OK:', resp.status);
        }
        catch (err) {
            console.warn('Resend email delivery failed, falling back:', err);
        }
    }
    return { deliveryMode: 'instant_preview' };
}
async function issueEmailVerificationChallenge(user) {
    const code = String(crypto.randomInt(100000, 1000000));
    const now = Date.now();
    const expiresAt = new Date(now + 15 * 60 * 1000).toISOString();
    user.emailVerificationCodeHash = hashVerificationCode(user.id, code);
    user.emailVerificationExpiresAt = expiresAt;
    user.emailVerificationSentAt = new Date(now).toISOString();
    user.emailVerificationAttempts = 0;
    saveUsers(users);
    const { deliveryMode } = await deliverVerificationEmail(user.email, user.name, code);
    return {
        sent: true,
        deliveryMode,
        expiresAt,
        ...(deliveryMode === 'instant_preview' ? { previewCode: code } : {}),
    };
}
// Configure Multer for file uploads (20 MB limit)
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
        // Fix UTF-8 encoding of originalname in multer/busboy
        const decodedName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const safeName = decodedName.replace(/[^a-zA-Z0-9._-ğüşöçıİĞÜŞÖÇ ]/g, '_');
        cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeName}`);
    },
});
const upload = multer({
    storage,
    limits: {
        fileSize: 20 * 1024 * 1024, // 20 MB per file
    },
});
const dmImageUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 8 * 1024 * 1024, // 8 MB max per DM photo
    },
});
const dmImageUploadMiddleware = (req, res, next) => {
    const ct = (req.headers['content-type'] || '').toLowerCase();
    if (!ct.includes('multipart/form-data')) {
        return next();
    }
    dmImageUpload.single('image')(req, res, (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ error: 'Gönderilen fotoğraf en fazla 8 MB olabilir.' });
            }
            return res.status(400).json({ error: err.message || 'Fotoğraf yüklenemedi.' });
        }
        next();
    });
};
function loadDmConversations() {
    try {
        if (fs.existsSync(DM_DATA_FILE)) {
            const raw = fs.readFileSync(DM_DATA_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
    }
    catch (err) {
        console.error('Error loading DM conversations:', err);
    }
    return [];
}
function saveDmConversations(list) {
    const tmpFile = `${DM_DATA_FILE}.tmp`;
    try {
        fs.writeFileSync(tmpFile, JSON.stringify(list, null, 2), 'utf-8');
        fs.renameSync(tmpFile, DM_DATA_FILE);
    }
    catch (err) {
        console.error('Error saving DM conversations:', err);
        try {
            if (fs.existsSync(tmpFile))
                fs.unlinkSync(tmpFile);
        }
        catch {
            // ignore cleanup error
        }
    }
}
let dmConversations = loadDmConversations();
const dmClientsByUser = new Map();
function sendDmWsEvent(userIds, payload) {
    const serialized = JSON.stringify(payload);
    for (const uid of userIds) {
        const sockets = dmClientsByUser.get(uid);
        if (!sockets)
            continue;
        for (const sock of Array.from(sockets)) {
            if (sock.readyState !== WebSocket.OPEN) {
                sockets.delete(sock);
                continue;
            }
            try {
                sock.send(serialized);
            }
            catch {
                sockets.delete(sock);
            }
        }
    }
}
function detectSafeDmImageType(buf) {
    if (!buf || buf.length < 12)
        return null;
    // JPEG
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return { ext: '.jpg', mime: 'image/jpeg' };
    }
    // PNG
    if (buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a) {
        return { ext: '.png', mime: 'image/png' };
    }
    // GIF
    const header6 = buf.subarray(0, 6).toString('ascii');
    if (header6 === 'GIF87a' || header6 === 'GIF89a') {
        return { ext: '.gif', mime: 'image/gif' };
    }
    // WEBP
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
        return { ext: '.webp', mime: 'image/webp' };
    }
    return null;
}
function signDmMediaFilename(filename) {
    return crypto
        .createHmac('sha256', JWT_SECRET)
        .update(`dm-media:${filename}`)
        .digest('hex')
        .slice(0, 24);
}
function verifyDmMediaSignature(filename, sig) {
    if (!sig || typeof sig !== 'string')
        return false;
    const expected = signDmMediaFilename(filename);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(sig.trim(), 'utf8');
    if (a.length !== b.length)
        return false;
    return crypto.timingSafeEqual(a, b);
}
function resolveSafeDmUploadPath(storedName) {
    if (!storedName || typeof storedName !== 'string')
        return null;
    const baseDir = path.resolve(DM_UPLOADS_DIR);
    const safeBaseName = path.basename(storedName);
    const resolved = path.resolve(baseDir, safeBaseName);
    if (!resolved.startsWith(baseDir + path.sep))
        return null;
    return resolved;
}
function toPublicDmContact(u) {
    const userRole = resolveRole(u);
    const tier = resolveUserTier({ ...u, role: userRole });
    const onlineMs = onlineUsersMap.get(u.id);
    const isOnline = Boolean(onlineMs && Date.now() - onlineMs < SESSION_TTL_MS) ||
        Boolean(dmClientsByUser.get(u.id)?.size);
    const lastSeenAt = onlineMs
        ? new Date(onlineMs).toISOString()
        : u.lastLoginAt || u.createdAt;
    return {
        id: u.id,
        name: u.name,
        username: u.username,
        grade: u.grade,
        section: u.section,
        school: u.school,
        role: userRole,
        branch: u.branch,
        subscriptionTier: tier,
        avatarConfig: sanitizeRobiAvatarConfig(u.avatarConfig),
        isOnline,
        lastSeenAt,
    };
}
function buildFallbackDmContact(userId) {
    return {
        id: userId,
        name: 'okulGO Üyesi',
        grade: '7. Sınıf',
        role: 'student',
        subscriptionTier: 'free',
        avatarConfig: { ...DEFAULT_ROBI_AVATAR_CONFIG },
        isOnline: false,
    };
}
function loadSocialData() {
    try {
        if (fs.existsSync(SOCIAL_DATA_FILE)) {
            const raw = fs.readFileSync(SOCIAL_DATA_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return {
                follows: Array.isArray(parsed?.follows) ? parsed.follows : [],
                posts: Array.isArray(parsed?.posts) ? parsed.posts : [],
            };
        }
    }
    catch (err) {
        console.error('Error loading social data:', err);
    }
    return { follows: [], posts: [] };
}
function saveSocialData(store) {
    const tmpFile = `${SOCIAL_DATA_FILE}.tmp`;
    try {
        fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
        fs.renameSync(tmpFile, SOCIAL_DATA_FILE);
    }
    catch (err) {
        console.error('Error saving social data:', err);
        try {
            if (fs.existsSync(tmpFile))
                fs.unlinkSync(tmpFile);
        }
        catch {
            // ignore cleanup error
        }
    }
}
const socialData = loadSocialData();
function getFollowerIdsForUser(userId) {
    return socialData.follows.filter((f) => f.followingId === userId).map((f) => f.followerId);
}
function getFollowingIdsForUser(userId) {
    return socialData.follows.filter((f) => f.followerId === userId).map((f) => f.followingId);
}
function isUserFollowing(followerId, targetId) {
    if (!followerId || followerId === targetId)
        return false;
    return socialData.follows.some((f) => f.followerId === followerId && f.followingId === targetId);
}
function computeServerAchievementBadges(u) {
    const streakInfo = resolveEffectiveStreak(u);
    const bestStreak = Math.max(streakInfo.longestStreak || 0, streakInfo.currentStreak || 0);
    const pomodoroCount = u.pomodoroCount || 0;
    const gamesCount = u.gamesPlayedCount || 0;
    const testsCount = u.testsCompletedCount || 0;
    const optCount = u.opticalReportsCount || 0;
    const studyMinutes = computeServerUserStudyMinutes(u);
    const followingCount = getFollowingIdsForUser(u.id).length;
    const userLogs = studyExtras.questionLogsByUser[u.id] || [];
    const totalQuestionsSolved = userLogs.reduce((acc, item) => acc + (Number(item.solvedCount) || 0), 0);
    return [
        {
            id: 'badge_streak_1',
            title: 'İlk Adım',
            description: 'İlk günlük çalışma serini başlattın.',
            unlocked: bestStreak >= 1,
            progressText: `${Math.min(1, bestStreak)}/1 Gün`,
            category: 'streak',
        },
        {
            id: 'badge_streak_7',
            title: '7 Günlük Ateş',
            description: '7 gün kesintisiz çalışıp bonus Buz Hakkı kazan.',
            unlocked: bestStreak >= 7,
            progressText: `${Math.min(7, bestStreak)}/7 Gün`,
            category: 'streak',
        },
        {
            id: 'badge_streak_30',
            title: '30 Günlük Efsane',
            description: 'Tam 1 ay boyunca günlük serini koru.',
            unlocked: bestStreak >= 30,
            progressText: `${Math.min(30, bestStreak)}/30 Gün`,
            category: 'streak',
        },
        {
            id: 'badge_optical_1',
            title: 'İlk Optik Analiz',
            description: 'Optik AI ile cevap kağıdını analiz edip eksik konu raporu al.',
            unlocked: optCount >= 1,
            progressText: `${Math.min(1, optCount)}/1 Analiz`,
            category: 'exam',
        },
        {
            id: 'badge_pomodoro_10',
            title: '10 Pomodoro Ustası',
            description: 'Toplam 10 odaklanma oturumu tamamla.',
            unlocked: pomodoroCount >= 10,
            progressText: `${Math.min(10, pomodoroCount)}/10 Oturum`,
            category: 'study',
        },
        {
            id: 'badge_games_5',
            title: 'Oyun Şampiyonu',
            description: '5 farklı Maarif konu oyunu tamamla.',
            unlocked: gamesCount >= 5,
            progressText: `${Math.min(5, gamesCount)}/5 Oyun`,
            category: 'study',
        },
        {
            id: 'badge_tests_5',
            title: 'Test Avcısı',
            description: '5 Maarif konu testi veya karma deneme bitir.',
            unlocked: testsCount >= 5,
            progressText: `${Math.min(5, testsCount)}/5 Test`,
            category: 'exam',
        },
        {
            id: 'badge_questions_100',
            title: 'Soru Canavarı',
            description: 'Günlük Soru Sayacında toplam 100 soru çöz.',
            unlocked: totalQuestionsSolved >= 100,
            progressText: `${Math.min(100, totalQuestionsSolved)}/100 Soru`,
            category: 'study',
        },
        {
            id: 'badge_study_5h',
            title: '5 Saat Odak Kahramanı',
            description: 'Toplam 5 saat (300 dakika) aktif çalışma süresine ulaş.',
            unlocked: studyMinutes >= 300,
            progressText: `${Math.min(300, studyMinutes)}/300 dk`,
            category: 'study',
        },
        {
            id: 'badge_social_1',
            title: 'Sosyal Arkadaş',
            description: 'okulGO Sosyal Tünelde ilk arkadaşını takip et.',
            unlocked: followingCount >= 1,
            progressText: `${Math.min(1, followingCount)}/1 Takip`,
            category: 'social',
        },
    ];
}
function toPublicUserCard(u, viewerId) {
    const userRole = resolveRole(u);
    const tier = resolveUserTier({ ...u, role: userRole });
    const onlineMs = onlineUsersMap.get(u.id);
    const isOnline = Boolean(onlineMs && Date.now() - onlineMs < SESSION_TTL_MS) ||
        Boolean(dmClientsByUser.get(u.id)?.size);
    const lastSeenAt = onlineMs ? new Date(onlineMs).toISOString() : u.lastLoginAt || u.createdAt;
    const totalScore = computeUserScore(u);
    const isFollowing = isUserFollowing(viewerId, u.id);
    const isFollower = viewerId ? isUserFollowing(u.id, viewerId) : false;
    return {
        id: u.id,
        name: u.name || 'okulGO Üyesi',
        username: u.username,
        grade: u.grade || '7. Sınıf',
        section: u.section,
        school: u.school,
        role: userRole,
        branch: u.branch,
        subscriptionTier: tier,
        avatarConfig: sanitizeRobiAvatarConfig(u.avatarConfig),
        totalScore,
        totalStudyMinutes: computeServerUserStudyMinutes(u),
        bio: u.bio || '',
        followersCount: getFollowerIdsForUser(u.id).length,
        followingCount: getFollowingIdsForUser(u.id).length,
        isFollowing,
        isFollower,
        isMutual: Boolean(isFollowing && isFollower),
        isOnline,
        lastSeenAt,
    };
}
function computeUserRank(targetUserId) {
    const ranked = [...users].sort((a, b) => {
        const scoreDiff = computeUserScore(b) - computeUserScore(a);
        if (scoreDiff !== 0)
            return scoreDiff;
        const pomDiff = (b.pomodoroCount || 0) - (a.pomodoroCount || 0);
        if (pomDiff !== 0)
            return pomDiff;
        const testDiff = (b.testsCompletedCount || 0) - (a.testsCompletedCount || 0);
        if (testDiff !== 0)
            return testDiff;
        const gameDiff = (b.gamesPlayedCount || 0) - (a.gamesPlayedCount || 0);
        if (gameDiff !== 0)
            return gameDiff;
        return (a.name || '').localeCompare(b.name || '', 'tr');
    });
    const idx = ranked.findIndex((u) => u.id === targetUserId);
    return idx >= 0 ? idx + 1 : users.length + 1;
}
function buildPublicProfileDetail(u, viewerId) {
    const card = toPublicUserCard(u, viewerId);
    const streakInfo = resolveEffectiveStreak(u);
    const userLogs = studyExtras.questionLogsByUser[u.id] || [];
    const totalQuestionsSolved = userLogs.reduce((acc, item) => acc + (Number(item.solvedCount) || 0), 0);
    const achievements = computeServerAchievementBadges(u);
    const postsCount = socialData.posts.filter((p) => p.authorId === u.id).length;
    return {
        ...card,
        pomodoroCount: u.pomodoroCount || 0,
        gamesPlayedCount: u.gamesPlayedCount || 0,
        testsCompletedCount: u.testsCompletedCount || 0,
        opticalReportsCount: u.opticalReportsCount || 0,
        totalQuestionsSolved,
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
        rank: computeUserRank(u.id),
        createdAt: u.createdAt,
        achievements,
        postsCount,
    };
}
function serializeSocialPost(post, viewerId) {
    const authorUser = users.find((u) => u.id === post.authorId);
    const authorCard = authorUser
        ? toPublicUserCard(authorUser, viewerId)
        : {
            id: post.authorId,
            name: 'okulGO Üyesi',
            username: 'okulgo_uye',
            grade: '7. Sınıf',
            role: 'student',
            subscriptionTier: 'free',
            avatarConfig: { ...DEFAULT_ROBI_AVATAR_CONFIG },
            totalScore: 0,
            totalStudyMinutes: 0,
            bio: '',
            followersCount: 0,
            followingCount: 0,
            isFollowing: false,
            isFollower: false,
            isMutual: false,
            isOnline: false,
        };
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const rawComments = Array.isArray(post.comments) ? post.comments : [];
    const comments = rawComments.map((c) => {
        const commenter = users.find((u) => u.id === c.authorId);
        return {
            id: c.id,
            authorId: c.authorId,
            authorName: commenter?.name || 'okulGO Üyesi',
            authorUsername: commenter?.username,
            authorAvatarConfig: sanitizeRobiAvatarConfig(commenter?.avatarConfig),
            authorTier: commenter ? resolveUserTier(commenter) : 'free',
            text: c.text,
            createdAt: c.createdAt,
        };
    });
    return {
        id: post.id,
        authorId: post.authorId,
        author: authorCard,
        achievementId: post.achievementId,
        achievementTitle: post.achievementTitle,
        achievementDescription: post.achievementDescription,
        achievementCategory: post.achievementCategory,
        caption: post.caption,
        statHighlight: post.statHighlight,
        likesCount: likes.length,
        isLikedByMe: Boolean(viewerId && likes.includes(viewerId)),
        commentsCount: comments.length,
        comments,
        createdAt: post.createdAt,
    };
}
function serializeDmMessage(msg) {
    return {
        id: msg.id,
        conversationId: msg.conversationId,
        senderId: msg.senderId,
        senderName: msg.senderName,
        senderUsername: msg.senderUsername,
        recipientId: msg.recipientId,
        text: msg.text,
        imageUrl: msg.imageStoredName
            ? `/api/dm/media/${encodeURIComponent(msg.imageStoredName)}?s=${signDmMediaFilename(msg.imageStoredName)}`
            : undefined,
        imageName: msg.imageName,
        createdAt: msg.createdAt,
        readAt: msg.readAt,
    };
}
function getDmUnreadCountForUser(userId) {
    let total = 0;
    for (const conv of dmConversations) {
        if (!conv.participantIds.includes(userId))
            continue;
        for (const m of conv.messages) {
            if (m.recipientId === userId && !m.readAt) {
                total += 1;
            }
        }
    }
    return total;
}
function serializeDmConversationSummary(conv, viewerId) {
    const peerId = conv.participantIds.find((id) => id !== viewerId) || conv.participantIds[0];
    const peerUser = users.find((u) => u.id === peerId);
    const lastMsg = conv.messages[conv.messages.length - 1];
    const unreadCount = conv.messages.filter((m) => m.recipientId === viewerId && !m.readAt).length;
    return {
        id: conv.id,
        participantIds: conv.participantIds,
        otherUser: peerUser ? toPublicDmContact(peerUser) : buildFallbackDmContact(peerId),
        lastMessageText: lastMsg ? lastMsg.text : '',
        lastMessageHasImage: Boolean(lastMsg?.imageStoredName),
        lastMessageSenderId: lastMsg?.senderId,
        lastMessageAt: lastMsg ? lastMsg.createdAt : conv.updatedAt,
        unreadCount,
    };
}
function findOrCreateDmConversation(userIdA, userIdB) {
    const existing = dmConversations.find((c) => c.participantIds.includes(userIdA) && c.participantIds.includes(userIdB));
    if (existing)
        return existing;
    const nowIso = new Date().toISOString();
    const sortedPair = userIdA < userIdB ? [userIdA, userIdB] : [userIdB, userIdA];
    const conv = {
        id: `dm_${crypto.randomBytes(8).toString('hex')}`,
        participantIds: sortedPair,
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [],
    };
    dmConversations.push(conv);
    saveDmConversations(dmConversations);
    return conv;
}
// Initialize Gemini SDK with telemetry header
const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in environment.');
    }
    return new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build',
            },
        },
    });
};
const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
const ensureStoreUserFromDecoded = (decoded) => {
    const emailNorm = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
    let storeUser = users.find((u) => u.id === decoded.userId || (emailNorm && u.email.toLowerCase() === emailNorm));
    if (!storeUser && decoded.userId && emailNorm) {
        const nowIso = new Date().toISOString();
        const restoredRole = resolveRole({ role: decoded.role, email: emailNorm });
        const isCoreAdmin = ADMIN_EMAILS.includes(emailNorm);
        storeUser = {
            id: decoded.userId,
            name: decoded.name || emailNorm.split('@')[0] || 'Öğrenci',
            email: emailNorm,
            passwordHash: '',
            grade: decoded.grade || '7. Sınıf',
            role: restoredRole,
            ...(decoded.branch ? { branch: decoded.branch } : {}),
            authProvider: 'password',
            emailVerified: isCoreAdmin,
            ...(isCoreAdmin ? { emailVerifiedAt: nowIso } : {}),
            createdAt: nowIso,
            lastLoginAt: nowIso,
        };
        users.push(storeUser);
        saveUsers(users);
        broadcastLiveUsersUpdate('restore');
    }
    return storeUser;
};
const resolveUserFromToken = (token) => {
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (!decoded || !decoded.userId)
            return null;
        const storeUser = ensureStoreUserFromDecoded(decoded);
        if (storeUser) {
            onlineUsersMap.set(storeUser.id, Date.now());
        }
        const effectiveRole = resolveRole({
            role: storeUser?.role || decoded.role,
            email: storeUser?.email || decoded.email,
        });
        return {
            ...decoded,
            userId: storeUser?.id || decoded.userId,
            email: storeUser?.email || decoded.email,
            name: storeUser?.name || decoded.name,
            grade: storeUser?.grade || decoded.grade,
            role: effectiveRole,
            branch: storeUser?.branch || decoded.branch,
        };
    }
    catch {
        return null;
    }
};
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Giriş yapmanız gerekmektedir.' });
    }
    const resolved = resolveUserFromToken(token);
    if (!resolved) {
        return res.status(403).json({ error: 'Geçersiz veya süresi dolmuş oturum.' });
    }
    req.user = resolved;
    next();
};
const optionalAuthenticateToken = (req, _res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        const resolved = resolveUserFromToken(token);
        if (resolved) {
            req.user = resolved;
        }
    }
    next();
};
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Bu işlem için Super okulGO yetkisi gereklidir.' });
    }
    next();
};
const requireTeacherOrAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Giriş yapmanız gerekmektedir.' });
    }
    const storeUser = users.find((u) => u.id === req.user?.userId);
    const effectiveRole = resolveRole({
        role: storeUser?.role || req.user.role,
        email: storeUser?.email || req.user.email,
    });
    if (effectiveRole !== 'teacher' && effectiveRole !== 'admin') {
        return res.status(403).json({ error: 'Bu işlem için Öğretmen veya Super okulGO yetkisi gereklidir.' });
    }
    next();
};
const requireProOrAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Giriş yapmanız gerekmektedir.' });
    }
    const storeUser = users.find((u) => u.id === req.user?.userId);
    const effectiveRole = resolveRole({
        role: storeUser?.role || req.user.role,
        email: storeUser?.email || req.user.email,
    });
    const tier = resolveUserTier(storeUser || req.user);
    const isAllowed = effectiveRole === 'admin' || effectiveRole === 'teacher' || tier === 'pro';
    if (!isAllowed) {
        return res.status(403).json({ error: 'Dosya yükleyebilmek için Öğretmen, okulGO Pro veya Super okulGO yetkisine sahip olmanız gerekmektedir.' });
    }
    next();
};
// --- AUTH API ENDPOINTS ---
// Register User (Öğrenci veya Öğretmen Kaydı · Endüstri Standardı Bcrypt Şifreleme)
app.post('/api/auth/register', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
        const { name, username, email, password, grade, section, school, role, branch, avatarConfig } = req.body || {};
        if (!email || !password || !name || typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
            return res.status(400).json({ error: 'Lütfen tüm alanları (Ad Soyad, E-posta ve Şifre) doldurunuz.' });
        }
        const cleanName = name.trim().slice(0, 80);
        if (cleanName.length < 2) {
            return res.status(400).json({ error: 'Lütfen geçerli bir Ad Soyad giriniz (en az 2 karakter).' });
        }
        const emailNormalized = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalized)) {
            return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
        }
        const existingUser = users.find((u) => (u.email || '').trim().toLowerCase() === emailNormalized);
        if (existingUser) {
            return res.status(400).json({ error: 'Bu e-posta adresi ile kayıtlı bir kullanıcı zaten var.' });
        }
        let resolvedUsername = '';
        if (typeof username === 'string' && username.trim()) {
            const normalizedHandle = normalizeUsernameInput(username);
            if (!isValidUsernameFormat(normalizedHandle)) {
                return res.status(400).json({
                    error: 'Kullanıcı adı 3-24 karakter olmalı ve sadece harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.',
                });
            }
            const takenHandle = users.some((u) => (u.username || '').trim().toLowerCase() === normalizedHandle);
            if (takenHandle) {
                return res.status(409).json({
                    error: `Bu kullanıcı adı (@${normalizedHandle}) başka bir üye tarafından kullanılıyor.`,
                });
            }
            resolvedUsername = normalizedHandle;
        }
        else {
            resolvedUsername = generateUniqueUsername(cleanName || emailNormalized.split('@')[0], users);
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
        }
        // Never allow self-registration as 'admin' from req.body
        const requestedTeacher = role === 'teacher';
        const assignedRole = ADMIN_EMAILS.includes(emailNormalized)
            ? 'admin'
            : requestedTeacher
                ? 'teacher'
                : 'student';
        const cleanGrade = typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())
            ? grade.trim()
            : assignedRole === 'teacher'
                ? 'Tüm Sınıflar'
                : '8. Sınıf (LGS)';
        const rawSection = typeof section === 'string' ? section.trim() : '';
        const cleanSection = rawSection
            ? /^[A-ZÇĞİÖŞÜ]$/i.test(rawSection)
                ? `${rawSection.toUpperCase()} Şubesi`
                : rawSection.slice(0, 30)
            : assignedRole === 'teacher'
                ? 'Tüm Şubeler'
                : 'A Şubesi';
        const cleanSchool = typeof school === 'string' && school.trim() ? school.trim().slice(0, 120) : undefined;
        const cleanBranch = assignedRole === 'teacher'
            ? (typeof branch === 'string' && branch.trim() ? branch.trim().slice(0, 60) : 'Genel')
            : undefined;
        // Industry-standard bcrypt salt & hashing
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);
        const nowIso = new Date().toISOString();
        const newUser = {
            id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
            name: cleanName,
            username: resolvedUsername,
            email: emailNormalized,
            passwordHash,
            grade: cleanGrade,
            section: cleanSection,
            ...(cleanSchool ? { school: cleanSchool } : {}),
            role: assignedRole,
            ...(cleanBranch ? { branch: cleanBranch } : {}),
            avatarConfig: sanitizeRobiAvatarConfig(avatarConfig),
            authProvider: 'password',
            hasCustomPassword: true,
            emailVerified: assignedRole === 'admin',
            ...(assignedRole === 'admin' ? { emailVerifiedAt: nowIso } : {}),
            createdAt: nowIso,
            lastLoginAt: nowIso,
        };
        touchUserStreak(newUser);
        users.push(newUser);
        saveUsers(users);
        let emailVerification = null;
        if (!newUser.emailVerified) {
            emailVerification = await issueEmailVerificationChallenge(newUser);
        }
        const nowMs = Date.now();
        onlineUsersMap.set(newUser.id, nowMs);
        const serializedNewUser = serializeUser(newUser);
        activeSessionsMap.set(`user:${newUser.id}`, {
            sessionId: `reg_${newUser.id}`,
            userId: serializedNewUser.id,
            name: serializedNewUser.name,
            email: serializedNewUser.email,
            grade: serializedNewUser.grade,
            section: serializedNewUser.section,
            school: serializedNewUser.school,
            role: serializedNewUser.role,
            subscriptionTier: serializedNewUser.subscriptionTier,
            isGuest: false,
            lastSeenMs: nowMs,
        });
        const rememberMe = req.body?.rememberMe !== false;
        const tokenPayload = {
            userId: newUser.id,
            email: newUser.email,
            grade: newUser.grade,
            name: newUser.name,
            role: newUser.role,
            branch: newUser.branch,
            rememberMe,
        };
        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: rememberMe ? '365d' : '1d' });
        broadcastLiveUsersUpdate('register');
        res.status(201).json({
            message: assignedRole === 'teacher'
                ? 'Öğretmen kaydınız başarılı! E-posta doğrulama kodunuz hazır.'
                : 'Kayıt başarılı! E-posta doğrulama kodunuz gönderildi.',
            token,
            user: serializedNewUser,
            ...(emailVerification ? { emailVerification } : {}),
        });
    }
    catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Kayıt işlemi sırasında bir sunucu hatası oluştu.' });
    }
});
// Login User
app.post('/api/auth/login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
        const { email, identifier, password, grade, section, school } = req.body || {};
        const rawIdentifier = typeof identifier === 'string' && identifier.trim() ? identifier : email;
        if (!rawIdentifier || !password) {
            return res.status(400).json({ error: 'E-posta veya kullanıcı adı ile şifre gereklidir.' });
        }
        const trimmedIdentifier = String(rawIdentifier).trim().toLowerCase();
        const normalizedHandle = normalizeUsernameInput(trimmedIdentifier);
        const user = users.find((u) => {
            const mailMatch = (u.email || '').trim().toLowerCase() === trimmedIdentifier;
            const handleMatch = Boolean(normalizedHandle) &&
                Boolean(u.username) &&
                u.username.toLowerCase() === normalizedHandle;
            return mailMatch || handleMatch;
        });
        if (!user) {
            return res.status(401).json({ error: 'E-posta/kullanıcı adı veya şifre hatalı.' });
        }
        const isMatch = await bcrypt.compare(String(password), user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ error: 'E-posta/kullanıcı adı veya şifre hatalı.' });
        }
        const userRole = resolveRole(user);
        if (typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())) {
            const nextGrade = grade.trim();
            if (nextGrade !== 'Tüm Sınıflar' || userRole !== 'student') {
                user.grade = nextGrade;
            }
        }
        if (typeof section === 'string' && section.trim()) {
            const rawSec = section.trim();
            user.section = /^[A-ZÇĞİÖŞÜ]$/i.test(rawSec)
                ? `${rawSec.toUpperCase()} Şubesi`
                : rawSec.slice(0, 30);
        }
        if (typeof school === 'string' && school.trim()) {
            user.school = school.trim().slice(0, 120);
        }
        user.lastLoginAt = new Date().toISOString();
        touchUserStreak(user);
        saveUsers(users);
        const loginNowMs = Date.now();
        onlineUsersMap.set(user.id, loginNowMs);
        const serializedLoginUser = serializeUser(user);
        activeSessionsMap.set(`user:${user.id}`, {
            sessionId: `login_${user.id}`,
            userId: serializedLoginUser.id,
            name: serializedLoginUser.name,
            email: serializedLoginUser.email,
            grade: serializedLoginUser.grade,
            section: serializedLoginUser.section,
            school: serializedLoginUser.school,
            role: serializedLoginUser.role,
            subscriptionTier: serializedLoginUser.subscriptionTier,
            isGuest: false,
            lastSeenMs: loginNowMs,
        });
        const rememberMe = req.body?.rememberMe !== false;
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            grade: user.grade,
            name: user.name,
            role: userRole,
            branch: user.branch,
            rememberMe,
        };
        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: rememberMe ? '365d' : '1d' });
        broadcastLiveUsersUpdate('login');
        res.json({
            message: 'Giriş başarılı!',
            token,
            user: serializedLoginUser,
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Giriş işlemi sırasında bir hata oluştu.' });
    }
});
// Google Sign-In / Sign-Up (Firebase ID Token Server-Side Verification)
app.post('/api/auth/google', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
        const { idToken, grade, section, school, role, branch } = req.body || {};
        if (!idToken || typeof idToken !== 'string' || idToken.length > 12000) {
            return res.status(400).json({ error: 'Geçersiz Google oturum doğrulama jetonu.' });
        }
        const adminAuth = getFirebaseAdminAuth();
        if (!adminAuth) {
            return res.status(503).json({ error: 'Firebase kimlik doğrulama servisi henüz yapılandırılmamış.' });
        }
        let decoded;
        try {
            decoded = await adminAuth.verifyIdToken(idToken);
        }
        catch (verifyErr) {
            console.error('Firebase ID token verification failed:', verifyErr);
            return res.status(401).json({ error: 'Google oturumu doğrulanamadı. Lütfen tekrar giriş yapın.' });
        }
        const rawEmail = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
        if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
            return res.status(400).json({ error: 'Google hesabınızda geçerli bir e-posta adresi bulunamadı.' });
        }
        if (decoded.email_verified !== true) {
            return res.status(403).json({ error: 'Google hesabınızın e-posta doğrulaması tamamlanmamış.' });
        }
        let user = users.find((u) => (u.email || '').trim().toLowerCase() === rawEmail);
        let isNewUser = false;
        const nowIso = new Date().toISOString();
        if (!user) {
            isNewUser = true;
            const fallbackName = rawEmail.split('@')[0] || 'okulGO Üyesi';
            const rawName = typeof decoded.name === 'string' && decoded.name.trim()
                ? decoded.name.trim()
                : fallbackName;
            const cleanName = rawName.slice(0, 80).length >= 2 ? rawName.slice(0, 80) : `${rawName} Üyesi`.slice(0, 80);
            const requestedTeacher = role === 'teacher';
            const assignedRole = ADMIN_EMAILS.includes(rawEmail)
                ? 'admin'
                : requestedTeacher
                    ? 'teacher'
                    : 'student';
            const cleanGrade = typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())
                ? grade.trim()
                : assignedRole === 'teacher'
                    ? 'Tüm Sınıflar'
                    : '8. Sınıf (LGS)';
            const rawSection = typeof section === 'string' ? section.trim() : '';
            const cleanSection = rawSection
                ? /^[A-ZÇĞİÖŞÜ]$/i.test(rawSection)
                    ? `${rawSection.toUpperCase()} Şubesi`
                    : rawSection.slice(0, 30)
                : assignedRole === 'teacher'
                    ? 'Tüm Şubeler'
                    : 'A Şubesi';
            const cleanSchool = typeof school === 'string' && school.trim() ? school.trim().slice(0, 120) : undefined;
            const cleanBranch = assignedRole === 'teacher'
                ? (typeof branch === 'string' && branch.trim() ? branch.trim().slice(0, 60) : 'Genel')
                : undefined;
            const randomSecret = crypto.randomUUID() + crypto.randomBytes(16).toString('hex');
            const passwordHash = await bcrypt.hash(randomSecret, 10);
            const requestedUsername = typeof req.body?.username === 'string' && req.body.username.trim()
                ? normalizeUsernameInput(req.body.username)
                : '';
            const resolvedGoogleUsername = requestedUsername &&
                isValidUsernameFormat(requestedUsername) &&
                !users.some((u) => (u.username || '').toLowerCase() === requestedUsername)
                ? requestedUsername
                : generateUniqueUsername(cleanName || rawEmail.split('@')[0], users);
            user = {
                id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
                name: cleanName,
                username: resolvedGoogleUsername,
                email: rawEmail,
                passwordHash,
                grade: cleanGrade,
                section: cleanSection,
                ...(cleanSchool ? { school: cleanSchool } : {}),
                role: assignedRole,
                ...(cleanBranch ? { branch: cleanBranch } : {}),
                avatarConfig: sanitizeRobiAvatarConfig(req.body?.avatarConfig),
                authProvider: 'google',
                firebaseUid: decoded.uid,
                emailVerified: true,
                emailVerifiedAt: nowIso,
                hasCustomPassword: false,
                createdAt: nowIso,
                lastLoginAt: nowIso,
            };
            touchUserStreak(user);
            users.push(user);
            saveUsers(users);
        }
        else {
            const userRole = resolveRole(user);
            user.role = userRole;
            if (!user.firebaseUid && decoded.uid) {
                user.firebaseUid = decoded.uid;
            }
            if (!user.authProvider) {
                user.authProvider = 'google';
            }
            if (!user.emailVerified) {
                user.emailVerified = true;
                user.emailVerifiedAt = user.emailVerifiedAt || nowIso;
            }
            if (typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())) {
                const nextGrade = grade.trim();
                if (nextGrade !== 'Tüm Sınıflar' || userRole !== 'student') {
                    user.grade = nextGrade;
                }
            }
            if (typeof section === 'string' && section.trim()) {
                const rawSec = section.trim();
                user.section = /^[A-ZÇĞİÖŞÜ]$/i.test(rawSec)
                    ? `${rawSec.toUpperCase()} Şubesi`
                    : rawSec.slice(0, 30);
            }
            if (typeof school === 'string' && school.trim()) {
                user.school = school.trim().slice(0, 120);
            }
            user.lastLoginAt = nowIso;
            touchUserStreak(user);
            saveUsers(users);
        }
        const nowMs = Date.now();
        onlineUsersMap.set(user.id, nowMs);
        const serializedUser = serializeUser(user);
        activeSessionsMap.set(`user:${user.id}`, {
            sessionId: `google_${user.id}`,
            userId: serializedUser.id,
            name: serializedUser.name,
            email: serializedUser.email,
            grade: serializedUser.grade,
            section: serializedUser.section,
            school: serializedUser.school,
            role: serializedUser.role,
            subscriptionTier: serializedUser.subscriptionTier,
            isGuest: false,
            lastSeenMs: nowMs,
        });
        const rememberMe = req.body?.rememberMe !== false;
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            grade: user.grade,
            name: user.name,
            role: serializedUser.role,
            branch: user.branch,
            rememberMe,
        };
        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: rememberMe ? '365d' : '1d' });
        broadcastLiveUsersUpdate(isNewUser ? 'register' : 'login');
        return res.status(isNewUser ? 201 : 200).json({
            message: isNewUser
                ? serializedUser.role === 'teacher'
                    ? 'Google ile öğretmen kaydınız tamamlandı! Hoş geldiniz.'
                    : 'Google ile kaydınız tamamlandı! okulGO AI dünyasına hoş geldiniz.'
                : 'Google ile giriş başarılı!',
            token,
            user: serializedUser,
            isNewUser,
        });
    }
    catch (error) {
        console.error('Google auth error:', error);
        return res.status(500).json({ error: 'Google ile giriş sırasında bir sunucu hatası oluştu.' });
    }
});
// Direct Ultra Passcode Login (signs in as okulGO Ultra Admin if passcode matches)
const handleUltraLogin = async (req, res) => {
    const { passcode } = req.body || {};
    if (!isValidUltraPasscode(passcode)) {
        return res.status(403).json({ error: 'Geçersiz Super okulGO Kodu.' });
    }
    if (users.length === 0) {
        await ensureSeededAdmin();
    }
    const ultraUser = users.find((u) => u.role === 'admin') || users[0];
    if (!ultraUser) {
        return res.status(500).json({ error: 'Super okulGO hesabı hazır değil.' });
    }
    ultraUser.role = 'admin';
    ultraUser.subscriptionTier = 'pro';
    delete ultraUser.proExpiresAt;
    ultraUser.lastLoginAt = new Date().toISOString();
    saveUsers(users);
    const nowMs = Date.now();
    onlineUsersMap.set(ultraUser.id, nowMs);
    const serializedUltra = serializeUser(ultraUser);
    activeSessionsMap.set(`user:${ultraUser.id}`, {
        sessionId: `ultra_${ultraUser.id}`,
        userId: serializedUltra.id,
        name: serializedUltra.name,
        email: serializedUltra.email,
        grade: serializedUltra.grade,
        section: serializedUltra.section,
        school: serializedUltra.school,
        role: serializedUltra.role,
        subscriptionTier: serializedUltra.subscriptionTier,
        isGuest: false,
        lastSeenMs: nowMs,
    });
    const tokenPayload = {
        userId: ultraUser.id,
        email: ultraUser.email,
        grade: ultraUser.grade,
        name: ultraUser.name,
        role: 'admin',
        rememberMe: true,
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '365d' });
    broadcastLiveUsersUpdate('ultra-login');
    res.json({
        message: 'Super okulGO girişi başarılı!',
        token,
        user: serializedUltra,
    });
};
// Elevate current logged-in user to Super okulGO using Passcode (falls back to Super okulGO admin login if session expired)
const handleUltraElevate = async (req, res) => {
    const { passcode } = req.body || {};
    if (!isValidUltraPasscode(passcode)) {
        return res.status(403).json({ error: 'Geçersiz Super okulGO Kodu.' });
    }
    const user = req.user?.userId ? users.find((u) => u.id === req.user?.userId) : undefined;
    if (!user) {
        return handleUltraLogin(req, res);
    }
    user.role = 'admin';
    user.subscriptionTier = 'pro';
    user.emailVerified = true;
    user.emailVerifiedAt = user.emailVerifiedAt || new Date().toISOString();
    user.lastLoginAt = new Date().toISOString();
    delete user.proExpiresAt;
    saveUsers(users);
    const nowMs = Date.now();
    onlineUsersMap.set(user.id, nowMs);
    const serializedUser = serializeUser(user);
    activeSessionsMap.set(`user:${user.id}`, {
        sessionId: `ultra_${user.id}`,
        userId: serializedUser.id,
        name: serializedUser.name,
        email: serializedUser.email,
        grade: serializedUser.grade,
        section: serializedUser.section,
        school: serializedUser.school,
        role: serializedUser.role,
        subscriptionTier: serializedUser.subscriptionTier,
        isGuest: false,
        lastSeenMs: nowMs,
    });
    const tokenPayload = {
        userId: user.id,
        email: user.email,
        grade: user.grade,
        name: user.name,
        role: 'admin',
        rememberMe: true,
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '365d' });
    broadcastLiveUsersUpdate('ultra-elevate');
    res.json({
        message: 'Super okulGO yetkisi ve Sonsuz okulGO Pro başarıyla tanımlandı!',
        token,
        user: serializedUser,
    });
};
app.post('/api/ultra/elevate', optionalAuthenticateToken, handleUltraElevate);
app.post('/api/admin/elevate', optionalAuthenticateToken, handleUltraElevate);
app.post('/api/ultra/login', handleUltraLogin);
app.post('/api/admin/login', handleUltraLogin);
// Active Session Heartbeat (tracks both authenticated users and guest browser sessions)
app.post('/api/session/ping', optionalAuthenticateToken, (req, res) => {
    pruneStaleSessions();
    const rawSessionId = typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim().slice(0, 80)
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let stateChanged = false;
    if (req.user) {
        const storeUser = users.find((u) => u.id === req.user?.userId || u.email.toLowerCase() === req.user?.email?.toLowerCase());
        if (storeUser) {
            const prevOnlineMs = onlineUsersMap.get(storeUser.id);
            const wasOnline = Boolean(prevOnlineMs && nowMs - prevOnlineMs < SESSION_TTL_MS);
            if (!wasOnline) {
                stateChanged = true;
            }
            onlineUsersMap.set(storeUser.id, nowMs);
            const lastLoginMs = storeUser.lastLoginAt ? new Date(storeUser.lastLoginAt).getTime() : 0;
            if (!lastLoginMs || nowMs - lastLoginMs > 2 * 60 * 1000) {
                storeUser.lastLoginAt = nowIso;
                saveUsers(users);
            }
            const serialized = serializeUser(storeUser);
            activeSessionsMap.set(`user:${storeUser.id}`, {
                sessionId: rawSessionId,
                userId: serialized.id,
                name: serialized.name,
                email: serialized.email,
                grade: serialized.grade,
                section: serialized.section,
                school: serialized.school,
                role: serialized.role,
                subscriptionTier: serialized.subscriptionTier,
                isGuest: false,
                lastSeenMs: nowMs,
            });
            // Remove any stale guest entry for the same browser session
            activeSessionsMap.delete(`guest:${rawSessionId}`);
        }
    }
    else {
        const wasGuestPresent = activeSessionsMap.has(`guest:${rawSessionId}`);
        if (!wasGuestPresent) {
            stateChanged = true;
        }
        const rawGrade = typeof req.body?.grade === 'string' && req.body.grade.trim()
            ? req.body.grade.trim().slice(0, 40)
            : 'Ziyaretçi';
        activeSessionsMap.set(`guest:${rawSessionId}`, {
            sessionId: rawSessionId,
            name: 'Misafir Oturumu',
            grade: rawGrade,
            role: 'guest',
            isGuest: true,
            lastSeenMs: nowMs,
        });
    }
    if (stateChanged) {
        broadcastLiveUsersUpdate('session');
    }
    return res.json({ ok: true, sessionId: rawSessionId });
});
// Build live serialized users & active sessions snapshot for Admin views and real-time SSE
const buildAdminUsersSnapshot = () => {
    pruneStaleSessions();
    let reconciled = false;
    for (const s of activeSessionsMap.values()) {
        if (!s.isGuest && s.userId && s.email) {
            const emailNorm = s.email.trim().toLowerCase();
            const exists = users.some((u) => u.id === s.userId || (u.email || '').trim().toLowerCase() === emailNorm);
            if (!exists) {
                const nowIso = new Date(s.lastSeenMs || Date.now()).toISOString();
                const role = resolveRole({ role: s.role, email: emailNorm });
                users.push({
                    id: s.userId,
                    name: s.name || emailNorm.split('@')[0],
                    email: emailNorm,
                    passwordHash: '',
                    grade: s.grade || '7. Sınıf',
                    ...(s.section ? { section: s.section } : {}),
                    ...(s.school ? { school: s.school } : {}),
                    role,
                    subscriptionTier: s.subscriptionTier || 'free',
                    authProvider: 'password',
                    emailVerified: ADMIN_EMAILS.includes(emailNorm),
                    createdAt: nowIso,
                    lastLoginAt: nowIso,
                });
                reconciled = true;
            }
        }
    }
    if (reconciled) {
        saveUsers(users);
    }
    const serializedUsers = users.map(serializeUser);
    const sorted = [...serializedUsers].sort((a, b) => {
        const aCreated = new Date(a.createdAt || a.lastLoginAt || 0).getTime();
        const bCreated = new Date(b.createdAt || b.lastLoginAt || 0).getTime();
        if (Boolean(a.isOnline) !== Boolean(b.isOnline)) {
            return a.isOnline ? -1 : 1;
        }
        const aTime = new Date(a.lastSeenAt || a.lastLoginAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.lastSeenAt || b.lastLoginAt || b.createdAt || 0).getTime();
        if (bTime !== aTime)
            return bTime - aTime;
        return bCreated - aCreated;
    });
    const activeSessions = Array.from(activeSessionsMap.values())
        .sort((a, b) => b.lastSeenMs - a.lastSeenMs)
        .map((s) => ({
        sessionId: s.sessionId,
        userId: s.userId,
        name: s.name,
        email: s.email,
        grade: s.grade,
        section: s.section,
        school: s.school,
        role: s.role,
        subscriptionTier: s.subscriptionTier,
        isGuest: s.isGuest,
        lastSeenAt: new Date(s.lastSeenMs).toISOString(),
    }));
    return {
        users: sorted,
        activeSessions,
        onlineCount: sorted.filter((u) => u.isOnline).length,
        verifiedCount: sorted.filter((u) => u.emailVerified).length,
        unverifiedCount: sorted.filter((u) => !u.emailVerified).length,
        ts: Date.now(),
    };
};
const pushSseUsersSnapshot = (reason) => {
    if (adminSseClients.size === 0)
        return;
    const payload = JSON.stringify({
        reason,
        ...buildAdminUsersSnapshot(),
    });
    const frame = `event: snapshot\ndata: ${payload}\n\n`;
    for (const clientRes of Array.from(adminSseClients)) {
        try {
            clientRes.write(frame);
        }
        catch {
            adminSseClients.delete(clientRes);
        }
    }
};
// Ultra / Admin: List ALL registered/restored users + live active sessions (online first, then newest)
const handleListUsers = (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.json(buildAdminUsersSnapshot());
};
// Ultra / Admin: Authenticated Real-Time SSE Stream pushing full user snapshots instantaneously
const handleUsersSseStream = (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    adminSseClients.add(res);
    try {
        const initialPayload = JSON.stringify({
            reason: 'init',
            ...buildAdminUsersSnapshot(),
        });
        res.write(`event: snapshot\ndata: ${initialPayload}\n\n`);
    }
    catch {
        adminSseClients.delete(res);
        return;
    }
    const heartbeat = setInterval(() => {
        try {
            res.write(`: ping ${Date.now()}\n\n`);
        }
        catch {
            clearInterval(heartbeat);
            adminSseClients.delete(res);
        }
    }, 15000);
    req.on('close', () => {
        clearInterval(heartbeat);
        adminSseClients.delete(res);
    });
};
app.get('/api/admin/users', authenticateToken, requireAdmin, handleListUsers);
app.get('/api/ultra/users', authenticateToken, requireAdmin, handleListUsers);
app.get('/api/admin/users/stream', authenticateToken, requireAdmin, handleUsersSseStream);
app.get('/api/ultra/users/stream', authenticateToken, requireAdmin, handleUsersSseStream);
// Ultra / Admin: Grant or update any user's subscription tier (Pro, Plus, Ultra, or Free)
const handleGrantTier = (req, res) => {
    const { userId, email, tier, durationDays, makeAdmin } = req.body || {};
    if (!['pro', 'plus', 'ultra', 'teacher', 'free'].includes(tier)) {
        return res.status(400).json({ error: 'Geçersiz yetki seviyesi. (pro, plus, ultra, teacher veya free seçin)' });
    }
    const emailQuery = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const targetUser = userId
        ? users.find((u) => u.id === userId)
        : emailQuery
            ? users.find((u) => u.email.toLowerCase() === emailQuery)
            : undefined;
    if (!targetUser) {
        return res.status(404).json({ error: 'Bu e-posta veya kimlik ile kayıtlı bir kullanıcı bulunamadı.' });
    }
    const isCoreAdmin = ADMIN_EMAILS.includes(targetUser.email.toLowerCase());
    if (tier === 'ultra' || (tier === 'pro' && makeAdmin === true)) {
        targetUser.role = 'admin';
        targetUser.subscriptionTier = 'pro';
        delete targetUser.proExpiresAt;
    }
    else if (tier === 'teacher') {
        if (!isCoreAdmin) {
            targetUser.role = 'teacher';
        }
        if (!targetUser.branch) {
            targetUser.branch = 'Genel';
        }
    }
    else if (tier === 'pro') {
        if (!isCoreAdmin && targetUser.role !== 'teacher') {
            targetUser.role = 'student';
        }
        targetUser.subscriptionTier = 'pro';
        if (typeof durationDays === 'number' && durationDays > 0) {
            targetUser.proExpiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
        }
        else {
            delete targetUser.proExpiresAt; // Infinite / Sonsuz Pro
        }
    }
    else if (tier === 'plus') {
        if (!isCoreAdmin && makeAdmin !== true && targetUser.role !== 'teacher') {
            targetUser.role = 'student';
        }
        targetUser.subscriptionTier = 'plus';
        targetUser.youtubeSubscribed = true;
        delete targetUser.proExpiresAt;
    }
    else {
        if (!isCoreAdmin) {
            targetUser.role = 'student';
        }
        targetUser.subscriptionTier = 'free';
        targetUser.youtubeSubscribed = false;
        delete targetUser.proExpiresAt;
    }
    saveUsers(users);
    broadcastLiveUsersUpdate('grant-tier');
    const label = tier === 'ultra' || (tier === 'pro' && makeAdmin === true)
        ? 'Super okulGO + Sonsuz okulGO Pro'
        : tier === 'teacher'
            ? 'Öğretmen Yetkisi'
            : tier === 'pro'
                ? targetUser.proExpiresAt
                    ? `${durationDays} Günlük okulGO Pro`
                    : 'Sonsuz okulGO Pro'
                : tier === 'plus'
                    ? 'Sonsuz okulGO Plus'
                    : 'Standart (Free)';
    res.json({
        message: `${targetUser.name} (${maskEmailForDisplay(targetUser.email)}) kullanıcısına "${label}" yetkisi tanımlandı.`,
        user: serializeUser(targetUser),
    });
};
app.post('/api/admin/grant-tier', authenticateToken, requireAdmin, handleGrantTier);
app.post('/api/ultra/grant-tier', authenticateToken, requireAdmin, handleGrantTier);
// Admin: Merge Firestore-synced user profiles into backend roster safely
const handleSyncFirestoreUsers = (req, res) => {
    const incoming = Array.isArray(req.body?.users) ? req.body.users : [];
    let addedCount = 0;
    let updatedCount = 0;
    for (const raw of incoming.slice(0, 300)) {
        if (!raw || typeof raw !== 'object')
            continue;
        const rawEmail = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
        if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail))
            continue;
        const existing = users.find((u) => (raw.id && u.id === raw.id) ||
            (raw.firebaseUid && u.firebaseUid === raw.firebaseUid) ||
            (u.email || '').trim().toLowerCase() === rawEmail);
        if (!existing) {
            const createdIso = typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString();
            const restoredRole = resolveRole({
                role: raw.role === 'teacher' || raw.role === 'admin' ? raw.role : 'student',
                email: rawEmail,
            });
            const restoredUsernameRaw = typeof raw.username === 'string' ? normalizeUsernameInput(raw.username) : '';
            const restoredUsername = restoredUsernameRaw &&
                isValidUsernameFormat(restoredUsernameRaw) &&
                !users.some((u) => (u.username || '').toLowerCase() === restoredUsernameRaw)
                ? restoredUsernameRaw
                : generateUniqueUsername(typeof raw.name === 'string' && raw.name.trim() ? raw.name : rawEmail.split('@')[0], users);
            const newRestored = {
                id: typeof raw.id === 'string' && raw.id.trim()
                    ? raw.id.trim().slice(0, 128)
                    : `usr_fs_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                name: typeof raw.name === 'string' && raw.name.trim()
                    ? raw.name.trim().slice(0, 80)
                    : rawEmail.split('@')[0],
                username: restoredUsername,
                email: rawEmail,
                passwordHash: '',
                grade: typeof raw.grade === 'string' && ALLOWED_GRADES.includes(raw.grade)
                    ? raw.grade
                    : restoredRole === 'teacher'
                        ? 'Tüm Sınıflar'
                        : '7. Sınıf',
                ...(typeof raw.section === 'string' && raw.section.trim()
                    ? { section: raw.section.trim().slice(0, 30) }
                    : {}),
                ...(typeof raw.school === 'string' && raw.school.trim()
                    ? { school: raw.school.trim().slice(0, 120) }
                    : {}),
                role: restoredRole,
                ...(typeof raw.branch === 'string' && raw.branch.trim()
                    ? { branch: raw.branch.trim().slice(0, 60) }
                    : {}),
                subscriptionTier: raw.subscriptionTier === 'pro' || raw.subscriptionTier === 'plus'
                    ? raw.subscriptionTier
                    : 'free',
                ...(raw.avatarConfig ? { avatarConfig: sanitizeRobiAvatarConfig(raw.avatarConfig) } : {}),
                authProvider: raw.authProvider === 'google' ? 'google' : 'password',
                ...(typeof raw.firebaseUid === 'string' && raw.firebaseUid
                    ? { firebaseUid: raw.firebaseUid.slice(0, 128) }
                    : {}),
                emailVerified: raw.authProvider === 'google' || ADMIN_EMAILS.includes(rawEmail) || Boolean(raw.emailVerified),
                ...(typeof raw.emailVerifiedAt === 'string' ? { emailVerifiedAt: raw.emailVerifiedAt } : {}),
                createdAt: createdIso,
                lastLoginAt: typeof raw.lastLoginAt === 'string' && raw.lastLoginAt ? raw.lastLoginAt : createdIso,
            };
            users.push(newRestored);
            addedCount += 1;
        }
        else {
            let modified = false;
            if (!existing.firebaseUid && typeof raw.firebaseUid === 'string' && raw.firebaseUid) {
                existing.firebaseUid = raw.firebaseUid.slice(0, 128);
                modified = true;
            }
            if (!existing.username && typeof raw.username === 'string') {
                const cleanU = normalizeUsernameInput(raw.username);
                if (isValidUsernameFormat(cleanU) &&
                    !users.some((u) => u.id !== existing.id && (u.username || '').toLowerCase() === cleanU)) {
                    existing.username = cleanU;
                    modified = true;
                }
            }
            if (!existing.avatarConfig && raw.avatarConfig) {
                existing.avatarConfig = sanitizeRobiAvatarConfig(raw.avatarConfig);
                modified = true;
            }
            if (!existing.school && typeof raw.school === 'string' && raw.school.trim()) {
                existing.school = raw.school.trim().slice(0, 120);
                modified = true;
            }
            if (!existing.section && typeof raw.section === 'string' && raw.section.trim()) {
                existing.section = raw.section.trim().slice(0, 30);
                modified = true;
            }
            if (!existing.emailVerified && raw.emailVerified === true) {
                existing.emailVerified = true;
                existing.emailVerifiedAt =
                    typeof raw.emailVerifiedAt === 'string' ? raw.emailVerifiedAt : new Date().toISOString();
                modified = true;
            }
            if (modified)
                updatedCount += 1;
        }
    }
    if (addedCount > 0 || updatedCount > 0) {
        saveUsers(users);
        broadcastLiveUsersUpdate('firestore-sync');
    }
    return handleListUsers(req, res);
};
app.post('/api/admin/sync-users', authenticateToken, requireAdmin, handleSyncFirestoreUsers);
app.post('/api/ultra/sync-users', authenticateToken, requireAdmin, handleSyncFirestoreUsers);
// Admin: Verify or unverify a user's email directly
const handleAdminVerifyUser = (req, res) => {
    const { userId, verified } = req.body || {};
    if (!userId || typeof userId !== 'string') {
        return res.status(400).json({ error: 'Kullanıcı kimliği gereklidir.' });
    }
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const nextVerified = verified !== false;
    targetUser.emailVerified = nextVerified;
    if (nextVerified) {
        targetUser.emailVerifiedAt = new Date().toISOString();
        delete targetUser.emailVerificationCodeHash;
        delete targetUser.emailVerificationExpiresAt;
        delete targetUser.emailVerificationAttempts;
    }
    else {
        delete targetUser.emailVerifiedAt;
    }
    saveUsers(users);
    broadcastLiveUsersUpdate('admin-verify-user');
    return res.json({
        message: nextVerified
            ? `${targetUser.name} kullanıcısının e-posta adresi doğrulandı.`
            : `${targetUser.name} kullanıcısının e-posta doğrulaması kaldırıldı.`,
        user: serializeUser(targetUser),
    });
};
app.post('/api/admin/verify-user', authenticateToken, requireAdmin, handleAdminVerifyUser);
app.post('/api/ultra/verify-user', authenticateToken, requireAdmin, handleAdminVerifyUser);
// Admin: Reset/set a member's password
const handleAdminResetPassword = async (req, res) => {
    try {
        const { userId, newPassword } = req.body || {};
        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'Kullanıcı kimliği gereklidir.' });
        }
        if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
            return res.status(400).json({ error: 'Yeni şifre 6 ile 128 karakter arasında olmalıdır.' });
        }
        const targetUser = users.find((u) => u.id === userId);
        if (!targetUser) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }
        targetUser.passwordHash = await bcrypt.hash(newPassword, 10);
        targetUser.hasCustomPassword = true;
        saveUsers(users);
        broadcastLiveUsersUpdate('admin-reset-password');
        return res.json({
            message: `${targetUser.name} (${maskEmailForDisplay(targetUser.email)}) için yeni şifre başarıyla tanımlandı.`,
            user: serializeUser(targetUser),
        });
    }
    catch (err) {
        console.error('Admin reset password error:', err);
        return res.status(500).json({ error: 'Şifre güncellenirken bir hata oluştu.' });
    }
};
app.post('/api/admin/reset-user-password', authenticateToken, requireAdmin, handleAdminResetPassword);
app.post('/api/ultra/reset-user-password', authenticateToken, requireAdmin, handleAdminResetPassword);
// Admin: Create a new member directly from the Member Management Screen
const handleAdminCreateUser = async (req, res) => {
    try {
        const { name, username, email, password, role, grade, section, school, branch, subscriptionTier, emailVerified } = req.body || {};
        const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : '';
        const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (cleanName.length < 2) {
            return res.status(400).json({ error: 'Üye adı en az 2 karakter olmalıdır.' });
        }
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
        }
        if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
            return res.status(400).json({ error: 'Şifre en az 6, en fazla 128 karakter olmalıdır.' });
        }
        if (users.some((u) => (u.email || '').trim().toLowerCase() === cleanEmail)) {
            return res.status(409).json({ error: 'Bu e-posta adresiyle zaten kayıtlı bir üye var.' });
        }
        let resolvedAdminUsername = '';
        if (typeof username === 'string' && username.trim()) {
            const normalizedU = normalizeUsernameInput(username);
            if (!isValidUsernameFormat(normalizedU)) {
                return res.status(400).json({ error: 'Geçersiz kullanıcı adı biçimi (3-24 karakter, harf/rakam/._).' });
            }
            if (users.some((u) => (u.username || '').toLowerCase() === normalizedU)) {
                return res.status(409).json({ error: `Bu kullanıcı adı (@${normalizedU}) zaten kullanılıyor.` });
            }
            resolvedAdminUsername = normalizedU;
        }
        else {
            resolvedAdminUsername = generateUniqueUsername(cleanName || cleanEmail.split('@')[0], users);
        }
        const assignedRole = ADMIN_EMAILS.includes(cleanEmail) || role === 'admin'
            ? 'admin'
            : role === 'teacher'
                ? 'teacher'
                : 'student';
        const cleanGrade = typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())
            ? grade.trim()
            : assignedRole === 'teacher'
                ? 'Tüm Sınıflar'
                : '8. Sınıf (LGS)';
        const rawSection = typeof section === 'string' ? section.trim() : '';
        const cleanSection = rawSection
            ? /^[A-ZÇĞİÖŞÜ]$/i.test(rawSection)
                ? `${rawSection.toUpperCase()} Şubesi`
                : rawSection.slice(0, 30)
            : assignedRole === 'teacher'
                ? 'Tüm Şubeler'
                : 'A Şubesi';
        const cleanSchool = typeof school === 'string' && school.trim() ? school.trim().slice(0, 120) : undefined;
        const cleanBranch = assignedRole === 'teacher'
            ? typeof branch === 'string' && branch.trim()
                ? branch.trim().slice(0, 60)
                : 'Genel'
            : undefined;
        const assignedTier = assignedRole === 'admin' || subscriptionTier === 'pro'
            ? 'pro'
            : subscriptionTier === 'plus'
                ? 'plus'
                : 'free';
        const passwordHash = await bcrypt.hash(password, 10);
        const nowIso = new Date().toISOString();
        const isVerified = emailVerified !== false;
        const createdUser = {
            id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
            name: cleanName,
            username: resolvedAdminUsername,
            email: cleanEmail,
            passwordHash,
            grade: cleanGrade,
            section: cleanSection,
            ...(cleanSchool ? { school: cleanSchool } : {}),
            role: assignedRole,
            ...(cleanBranch ? { branch: cleanBranch } : {}),
            subscriptionTier: assignedTier,
            avatarConfig: { ...DEFAULT_ROBI_AVATAR_CONFIG },
            authProvider: 'password',
            emailVerified: isVerified,
            ...(isVerified ? { emailVerifiedAt: nowIso } : {}),
            hasCustomPassword: true,
            createdAt: nowIso,
            lastLoginAt: nowIso,
        };
        users.push(createdUser);
        saveUsers(users);
        broadcastLiveUsersUpdate('admin-create-user');
        return res.status(201).json({
            message: `${createdUser.name} (${maskEmailForDisplay(createdUser.email)}) üye listesine eklendi.`,
            user: serializeUser(createdUser),
        });
    }
    catch (err) {
        console.error('Admin create user error:', err);
        return res.status(500).json({ error: 'Üye oluşturulurken bir sunucu hatası oluştu.' });
    }
};
// Admin: Update member profile fields (name, username, grade, section, school, branch)
const handleAdminUpdateUser = (req, res) => {
    const targetId = req.params.id;
    const targetUser = users.find((u) => u.id === targetId);
    if (!targetUser) {
        return res.status(404).json({ error: 'Üye bulunamadı.' });
    }
    const { name, username, grade, section, school, branch } = req.body || {};
    if (typeof name === 'string') {
        const cleanName = name.trim().slice(0, 80);
        if (cleanName.length < 2) {
            return res.status(400).json({ error: 'Üye adı en az 2 karakter olmalıdır.' });
        }
        targetUser.name = cleanName;
    }
    if (typeof username === 'string' && username.trim()) {
        const normalizedU = normalizeUsernameInput(username);
        if (!isValidUsernameFormat(normalizedU)) {
            return res.status(400).json({ error: 'Kullanıcı adı 3-24 karakter olmalı ve sadece harf, rakam, . veya _ içermelidir.' });
        }
        if (users.some((u) => u.id !== targetUser.id && (u.username || '').toLowerCase() === normalizedU)) {
            return res.status(409).json({ error: `Bu kullanıcı adı (@${normalizedU}) başka bir üye tarafından kullanılıyor.` });
        }
        targetUser.username = normalizedU;
    }
    if (typeof grade === 'string' && ALLOWED_GRADES.includes(grade.trim())) {
        targetUser.grade = grade.trim();
    }
    if (typeof section === 'string') {
        const rawSec = section.trim();
        targetUser.section = rawSec
            ? /^[A-ZÇĞİÖŞÜ]$/i.test(rawSec)
                ? `${rawSec.toUpperCase()} Şubesi`
                : rawSec.slice(0, 30)
            : undefined;
    }
    if (typeof school === 'string') {
        const cleanSchool = school.trim().slice(0, 120);
        targetUser.school = cleanSchool || undefined;
    }
    if (typeof branch === 'string') {
        const cleanBranch = branch.trim().slice(0, 60);
        targetUser.branch = cleanBranch || undefined;
    }
    saveUsers(users);
    broadcastLiveUsersUpdate('admin-update-user');
    return res.json({
        message: `${targetUser.name} profil bilgileri güncellendi.`,
        user: serializeUser(targetUser),
    });
};
// Admin: Remove a member (protects core admin accounts and current session)
const handleAdminDeleteUser = (req, res) => {
    const targetId = req.params.id;
    const index = users.findIndex((u) => u.id === targetId);
    if (index === -1) {
        return res.status(404).json({ error: 'Üye bulunamadı.' });
    }
    const targetUser = users[index];
    if (ADMIN_EMAILS.includes((targetUser.email || '').toLowerCase()) ||
        targetUser.id === 'usr_admin_seed' ||
        targetUser.id === req.user?.userId) {
        return res.status(403).json({ error: 'Ana yönetici hesabı veya kendi oturumunuz silinemez.' });
    }
    users.splice(index, 1);
    onlineUsersMap.delete(targetId);
    activeSessionsMap.delete(`user:${targetId}`);
    saveUsers(users);
    broadcastLiveUsersUpdate('admin-delete-user');
    return res.json({
        message: `${targetUser.name} (${maskEmailForDisplay(targetUser.email)}) üye listesinden kaldırıldı.`,
        deletedId: targetId,
    });
};
app.post('/api/admin/users', authenticateToken, requireAdmin, handleAdminCreateUser);
app.post('/api/ultra/users', authenticateToken, requireAdmin, handleAdminCreateUser);
app.patch('/api/admin/users/:id', authenticateToken, requireAdmin, handleAdminUpdateUser);
app.patch('/api/ultra/users/:id', authenticateToken, requireAdmin, handleAdminUpdateUser);
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, handleAdminDeleteUser);
app.delete('/api/ultra/users/:id', authenticateToken, requireAdmin, handleAdminDeleteUser);
// User: Change own password (Bcrypt verified)
app.post('/api/auth/change-password', authenticateToken, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
        const { currentPassword, newPassword } = req.body || {};
        const storeUser = users.find((u) => u.id === req.user?.userId);
        if (!storeUser) {
            return res.status(404).json({ error: 'Kullanıcı hesabı bulunamadı.' });
        }
        if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
            return res.status(400).json({ error: 'Yeni şifreniz en az 6, en fazla 128 karakter olmalıdır.' });
        }
        const requiresCurrentPassword = storeUser.authProvider !== 'google'
            ? Boolean(storeUser.passwordHash)
            : Boolean(storeUser.hasCustomPassword && storeUser.passwordHash);
        if (requiresCurrentPassword) {
            if (typeof currentPassword !== 'string' || !currentPassword) {
                return res.status(400).json({ error: 'Mevcut şifrenizi giriniz.' });
            }
            const isMatch = await bcrypt.compare(currentPassword, storeUser.passwordHash);
            if (!isMatch) {
                return res.status(401).json({ error: 'Mevcut şifreniz hatalı.' });
            }
            if (currentPassword === newPassword) {
                return res.status(400).json({ error: 'Yeni şifreniz mevcut şifrenizden farklı olmalıdır.' });
            }
        }
        storeUser.passwordHash = await bcrypt.hash(newPassword, 10);
        storeUser.hasCustomPassword = true;
        saveUsers(users);
        return res.json({
            message: 'Şifreniz başarıyla değiştirildi!',
            user: serializeUser(storeUser),
        });
    }
    catch (err) {
        console.error('Change password error:', err);
        return res.status(500).json({ error: 'Şifre değiştirilirken bir sunucu hatası oluştu.' });
    }
});
// User: Send or resend 6-digit email verification code
app.post('/api/auth/send-verification', authenticateToken, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
        const storeUser = users.find((u) => u.id === req.user?.userId);
        if (!storeUser) {
            return res.status(404).json({ error: 'Kullanıcı hesabı bulunamadı.' });
        }
        const serializedNow = serializeUser(storeUser);
        if (serializedNow.emailVerified) {
            return res.json({
                alreadyVerified: true,
                message: 'E-posta adresiniz zaten doğrulanmış.',
                user: serializedNow,
            });
        }
        if (storeUser.emailVerificationSentAt) {
            const elapsedMs = Date.now() - new Date(storeUser.emailVerificationSentAt).getTime();
            if (Number.isFinite(elapsedMs) && elapsedMs < 30 * 1000) {
                const waitSec = Math.ceil((30 * 1000 - elapsedMs) / 1000);
                return res.status(429).json({
                    error: `Yeni kod istemek için ${waitSec} saniye bekleyiniz.`,
                    retryAfterSec: waitSec,
                });
            }
        }
        const challenge = await issueEmailVerificationChallenge(storeUser);
        return res.json({
            message: challenge.deliveryMode === 'resend'
                ? `${maskEmailForDisplay(storeUser.email)} adresine 6 haneli doğrulama kodu gönderildi.`
                : '6 haneli doğrulama kodunuz oluşturuldu.',
            ...challenge,
            user: serializeUser(storeUser),
        });
    }
    catch (err) {
        console.error('Send verification error:', err);
        return res.status(500).json({ error: 'Doğrulama kodu gönderilirken bir hata oluştu.' });
    }
});
// User: Verify email with 6-digit code
app.post('/api/auth/verify-email', authenticateToken, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().replace(/\s+/g, '') : '';
    const storeUser = users.find((u) => u.id === req.user?.userId);
    if (!storeUser) {
        return res.status(404).json({ error: 'Kullanıcı hesabı bulunamadı.' });
    }
    if (storeUser.emailVerified) {
        return res.json({
            message: 'E-posta adresiniz zaten doğrulanmış.',
            user: serializeUser(storeUser),
        });
    }
    if (!/^\d{6}$/.test(rawCode)) {
        return res.status(400).json({ error: 'Lütfen 6 haneli doğrulama kodunu eksiksiz giriniz.' });
    }
    if (!storeUser.emailVerificationCodeHash || !storeUser.emailVerificationExpiresAt) {
        return res.status(400).json({ error: 'Aktif bir doğrulama kodu bulunamadı. Lütfen yeni kod isteyin.' });
    }
    if (new Date(storeUser.emailVerificationExpiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin.' });
    }
    const attempts = storeUser.emailVerificationAttempts || 0;
    if (attempts >= 5) {
        return res.status(429).json({ error: 'Çok fazla hatalı kod denemesi yapıldı. Lütfen yeni kod isteyin.' });
    }
    const submittedHash = hashVerificationCode(storeUser.id, rawCode);
    const expectedBuf = Buffer.from(storeUser.emailVerificationCodeHash, 'hex');
    const submittedBuf = Buffer.from(submittedHash, 'hex');
    const isValidCode = expectedBuf.length === submittedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, submittedBuf);
    if (!isValidCode) {
        storeUser.emailVerificationAttempts = attempts + 1;
        saveUsers(users);
        return res.status(400).json({ error: 'Girdiğiniz doğrulama kodu hatalı.' });
    }
    storeUser.emailVerified = true;
    storeUser.emailVerifiedAt = new Date().toISOString();
    delete storeUser.emailVerificationCodeHash;
    delete storeUser.emailVerificationExpiresAt;
    delete storeUser.emailVerificationAttempts;
    saveUsers(users);
    broadcastLiveUsersUpdate('verify-email');
    return res.json({
        message: 'E-posta adresiniz başarıyla doğrulandı!',
        user: serializeUser(storeUser),
    });
});
// Get Current Profile (with sliding session refresh)
app.get('/api/auth/me', authenticateToken, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const storeUser = users.find((u) => u.id === req.user?.userId || u.email === req.user?.email);
    if (storeUser) {
        const nowMs = Date.now();
        const wasOnline = onlineUsersMap.has(storeUser.id);
        onlineUsersMap.set(storeUser.id, nowMs);
        const serialized = serializeUser(storeUser);
        activeSessionsMap.set(`user:${storeUser.id}`, {
            sessionId: `me_${storeUser.id}`,
            userId: serialized.id,
            name: serialized.name,
            email: serialized.email,
            grade: serialized.grade,
            section: serialized.section,
            school: serialized.school,
            role: serialized.role,
            subscriptionTier: serialized.subscriptionTier,
            isGuest: false,
            lastSeenMs: nowMs,
        });
        const lastMs = storeUser.lastLoginAt ? new Date(storeUser.lastLoginAt).getTime() : 0;
        if (!lastMs || nowMs - lastMs > 5 * 60 * 1000) {
            storeUser.lastLoginAt = new Date(nowMs).toISOString();
            saveUsers(users);
        }
        if (!wasOnline) {
            broadcastLiveUsersUpdate('me');
        }
    }
    const resolvedRole = resolveRole({
        role: storeUser?.role || req.user?.role,
        email: storeUser?.email || req.user?.email,
    });
    const userPayload = storeUser
        ? serializeUser(storeUser)
        : serializeUser({
            id: req.user.userId,
            name: req.user.name,
            email: req.user.email,
            passwordHash: '',
            grade: req.user.grade || '8. Sınıf (LGS)',
            role: resolvedRole,
            branch: req.user?.branch,
            createdAt: new Date().toISOString(),
        });
    const refreshedToken = jwt.sign({
        userId: userPayload.id,
        email: userPayload.email,
        grade: userPayload.grade,
        name: userPayload.name,
        role: userPayload.role,
        branch: userPayload.branch,
        rememberMe: true,
    }, JWT_SECRET, { expiresIn: '365d' });
    res.json({
        user: userPayload,
        token: refreshedToken,
    });
});
// Mark current user offline immediately on sign-out
app.post('/api/auth/logout', optionalAuthenticateToken, (req, res) => {
    if (req.user?.userId) {
        onlineUsersMap.delete(req.user.userId);
        activeSessionsMap.delete(`user:${req.user.userId}`);
        broadcastLiveUsersUpdate('logout');
    }
    return res.json({ ok: true });
});
// Update Current User's Grade / Section / School (Sınıf, Şube & Okul Güncelleme)
app.patch('/api/auth/grade', authenticateToken, (req, res) => {
    const rawGrade = typeof req.body?.grade === 'string' ? req.body.grade.trim() : '';
    const rawSection = typeof req.body?.section === 'string' ? req.body.section.trim() : '';
    const rawSchool = typeof req.body?.school === 'string' ? req.body.school.trim() : '';
    if (rawGrade && !ALLOWED_GRADES.includes(rawGrade)) {
        return res.status(400).json({ error: 'Geçerli bir sınıf seçiniz (5, 6, 7, 8. Sınıf veya Tüm Sınıflar).' });
    }
    if (!rawGrade && !rawSection && !rawSchool) {
        return res.status(400).json({ error: 'Güncellenecek sınıf, şube veya okul bilgisi belirtiniz.' });
    }
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    if (rawGrade) {
        user.grade = rawGrade;
    }
    if (rawSection) {
        user.section = /^[A-ZÇĞİÖŞÜ]$/i.test(rawSection)
            ? `${rawSection.toUpperCase()} Şubesi`
            : rawSection.slice(0, 30);
    }
    if (rawSchool) {
        user.school = rawSchool.slice(0, 120);
    }
    saveUsers(users);
    const userRole = resolveRole(user);
    const tokenPayload = {
        userId: user.id,
        email: user.email,
        grade: user.grade,
        name: user.name,
        role: userRole,
        branch: user.branch,
        rememberMe: true,
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '365d' });
    broadcastLiveUsersUpdate('profile');
    res.json({
        message: 'Sınıf, şube ve okul bilgileriniz güncellendi!',
        token,
        user: serializeUser(user),
    });
});
// Check username availability (optionally excluding the signed-in user)
app.get('/api/user/check-username', optionalAuthenticateToken, (req, res) => {
    const raw = typeof req.query?.username === 'string' ? req.query.username : '';
    const normalized = normalizeUsernameInput(raw);
    if (!isValidUsernameFormat(normalized)) {
        return res.json({
            valid: false,
            available: false,
            normalized,
            message: '3-24 karakter arasında harf, rakam, nokta (.) veya alt çizgi (_) kullan.',
        });
    }
    const conflict = users.some((u) => u.id !== req.user?.userId && (u.username || '').trim().toLowerCase() === normalized);
    return res.json({
        valid: true,
        available: !conflict,
        normalized,
        message: conflict
            ? `@${normalized} kullanıcı adı başka bir üye tarafından kullanılıyor.`
            : `@${normalized} kullanıcı adı uygun!`,
    });
});
// Update Current User's Username, Display Name & Robi Avatar Config
app.patch('/api/user/profile', authenticateToken, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const { username, name, avatarConfig, bio } = req.body || {};
    let changed = false;
    if (typeof name === 'string') {
        const cleanName = name.trim().slice(0, 80);
        if (cleanName.length < 2) {
            return res.status(400).json({ error: 'Ad Soyad en az 2 karakter olmalıdır.' });
        }
        const nameProfanity = checkProfanity(cleanName);
        if (nameProfanity.hasProfanity) {
            return res.status(400).json({ error: 'Ad alanında uygunsuz ifade kullanılamaz.' });
        }
        user.name = cleanName;
        changed = true;
    }
    if (typeof username === 'string') {
        const normalizedHandle = normalizeUsernameInput(username);
        if (!isValidUsernameFormat(normalizedHandle)) {
            return res.status(400).json({
                error: 'Kullanıcı adı 3-24 karakter olmalı ve sadece harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.',
            });
        }
        const handleProfanity = checkProfanity(normalizedHandle);
        if (handleProfanity.hasProfanity) {
            return res.status(400).json({ error: 'Kullanıcı adında uygunsuz ifade kullanılamaz.' });
        }
        const conflict = users.some((u) => u.id !== user.id && (u.username || '').trim().toLowerCase() === normalizedHandle);
        if (conflict) {
            return res.status(409).json({
                error: `Bu kullanıcı adı (@${normalizedHandle}) başka bir üye tarafından kullanılıyor.`,
            });
        }
        user.username = normalizedHandle;
        changed = true;
    }
    if (avatarConfig && typeof avatarConfig === 'object') {
        user.avatarConfig = sanitizeRobiAvatarConfig(avatarConfig);
        changed = true;
    }
    if (typeof bio === 'string') {
        const cleanBio = bio.trim().slice(0, 140);
        if (cleanBio) {
            const bioProfanity = checkProfanity(cleanBio);
            if (bioProfanity.hasProfanity) {
                return res.status(400).json({
                    error: 'Profil biyografisinde uygunsuz ifadeler tespit edildi.',
                });
            }
        }
        user.bio = cleanBio;
        changed = true;
    }
    if (!changed) {
        return res.status(400).json({ error: 'Güncellenecek profil veya Robi avatar bilgisi belirtilmedi.' });
    }
    saveUsers(users);
    const userRole = resolveRole(user);
    const tokenPayload = {
        userId: user.id,
        email: user.email,
        grade: user.grade,
        name: user.name,
        role: userRole,
        branch: user.branch,
        rememberMe: true,
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '365d' });
    broadcastLiveUsersUpdate('profile-avatar');
    return res.json({
        message: 'Profil bilgilerin başarıyla kaydedildi!',
        token,
        user: serializeUser(user),
    });
});
// Daily Streak Check-In endpoint (Günlük Seri)
app.post('/api/user/streak-checkin', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const clientDateKey = typeof req.body?.dateKey === 'string' ? req.body.dateKey : undefined;
    const updated = touchUserStreak(user, clientDateKey);
    if (updated) {
        user.lastLoginAt = new Date().toISOString();
        saveUsers(users);
        broadcastLiveUsersUpdate('streak');
    }
    const serialized = serializeUser(user);
    res.json({
        message: `${serialized.currentStreak} günlük çalışma serisi güncel!`,
        user: serialized,
    });
});
// Streak Freeze endpoint (Buz Hakkı Kullan)
app.post('/api/user/streak-freeze', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const todayKey = normalizeDateKeyInput(req.body?.dateKey);
    const yesterdayKey = shiftDateKey(todayKey, -1);
    if (typeof user.streakFreezes !== 'number') {
        user.streakFreezes = 1;
    }
    if (user.streakFreezes <= 0) {
        return res.status(400).json({ error: 'Kullanılabilir Buz Hakkın kalmadı. Her 7 günlük seride +1 hak kazanırsın!' });
    }
    const frozenDates = Array.isArray(user.frozenDates) ? user.frozenDates : [];
    const streakDates = Array.isArray(user.streakDates) ? user.streakDates : [];
    const targetDay = !streakDates.includes(yesterdayKey) && !frozenDates.includes(yesterdayKey) && (user.currentStreak || 0) > 0
        ? yesterdayKey
        : todayKey;
    if (frozenDates.includes(targetDay)) {
        return res.status(400).json({ error: 'Bu gün zaten Buz Hakkı ile korunuyor.' });
    }
    user.streakFreezes -= 1;
    user.frozenDates = Array.from(new Set([...frozenDates, targetDay])).sort().slice(-30);
    if ((user.currentStreak || 0) === 0 && streakDates.length > 0) {
        user.currentStreak = 1;
    }
    user.lastActiveDate = user.lastActiveDate || todayKey;
    saveUsers(users);
    return res.json({
        message: 'Buz Hakkı kullanıldı! Günlük serin güvence altında.',
        user: serializeUser(user),
    });
});
// Daily Question Logs & Trial Nets endpoints
app.get('/api/user/question-logs', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const user = users.find((u) => u.id === userId);
    const logs = studyExtras.questionLogsByUser[userId] || [];
    return res.json({
        logs,
        dailyQuestionTarget: user?.dailyQuestionTarget || 60,
    });
});
app.post('/api/user/question-logs', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const user = users.find((u) => u.id === userId);
    if (!user)
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    const subject = String(req.body?.subject || 'Genel').trim().slice(0, 80);
    const dateKey = normalizeDateKeyInput(req.body?.dateKey);
    const solvedCount = Math.max(1, Math.min(500, Math.round(Number(req.body?.solvedCount) || 0)));
    const correctCount = Math.max(0, Math.min(solvedCount, Math.round(Number(req.body?.correctCount) || 0)));
    const wrongCount = Math.max(0, Math.min(solvedCount - correctCount, Math.round(Number(req.body?.wrongCount) || 0)));
    const blankCount = Math.max(0, solvedCount - correctCount - wrongCount);
    const netScore = Number((correctCount - wrongCount / 3).toFixed(2));
    const source = req.body?.source === 'deneme' || req.body?.source === 'optik' ? req.body.source : 'manual';
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 120) : undefined;
    const newLog = {
        id: 'qlog_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        dateKey,
        subject,
        solvedCount,
        correctCount,
        wrongCount,
        blankCount,
        netScore,
        source,
        label,
        createdAt: new Date().toISOString(),
    };
    const existing = studyExtras.questionLogsByUser[userId] || [];
    studyExtras.questionLogsByUser[userId] = [newLog, ...existing].slice(0, 400);
    saveStudyExtras(studyExtras);
    touchUserStreak(user, dateKey);
    saveUsers(users);
    return res.status(201).json({
        log: newLog,
        logs: studyExtras.questionLogsByUser[userId],
        user: serializeUser(user),
    });
});
app.delete('/api/user/question-logs/:id', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const existing = studyExtras.questionLogsByUser[userId] || [];
    studyExtras.questionLogsByUser[userId] = existing.filter((l) => l.id !== req.params.id);
    saveStudyExtras(studyExtras);
    return res.json({ logs: studyExtras.questionLogsByUser[userId] });
});
app.patch('/api/user/question-target', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user)
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    const target = Math.max(10, Math.min(400, Math.round(Number(req.body?.dailyQuestionTarget) || 60)));
    user.dailyQuestionTarget = target;
    saveUsers(users);
    return res.json({ dailyQuestionTarget: target, user: serializeUser(user) });
});
// Exam Week Countdowns & Study Plans endpoints
app.get('/api/user/exams', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    return res.json({ exams: studyExtras.examsByUser[userId] || [] });
});
app.post('/api/user/exams', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const user = users.find((u) => u.id === userId);
    if (!user)
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    const subject = String(req.body?.subject || 'Matematik').trim().slice(0, 60);
    const title = String(req.body?.title || `${subject} 1. Dönem Yazılısı`).trim().slice(0, 120);
    const examDate = normalizeDateKeyInput(req.body?.examDate);
    const grade = String(req.body?.grade || user.grade || '7. Sınıf').trim();
    const topics = Array.isArray(req.body?.topics)
        ? req.body.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
        : [];
    const reviewPlan = Array.isArray(req.body?.reviewPlan)
        ? req.body.reviewPlan.slice(0, 12).map((item, idx) => ({
            id: String(item?.id || `task_${Date.now()}_${idx}`),
            dayLabel: String(item?.dayLabel || `${idx + 1}. Gün`).slice(0, 40),
            task: String(item?.task || 'Konu tekrarı').slice(0, 220),
            completed: Boolean(item?.completed),
        }))
        : [];
    const exam = {
        id: 'exam_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        subject,
        title,
        grade,
        examDate,
        topics,
        reviewPlan,
        createdAt: new Date().toISOString(),
    };
    const existing = studyExtras.examsByUser[userId] || [];
    studyExtras.examsByUser[userId] = [exam, ...existing].slice(0, 50);
    saveStudyExtras(studyExtras);
    return res.status(201).json({ exam, exams: studyExtras.examsByUser[userId] });
});
app.patch('/api/user/exams/:id', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const existing = studyExtras.examsByUser[userId] || [];
    const idx = existing.findIndex((e) => e.id === req.params.id);
    if (idx === -1)
        return res.status(404).json({ error: 'Yazılı kaydı bulunamadı.' });
    if (Array.isArray(req.body?.reviewPlan)) {
        existing[idx].reviewPlan = req.body.reviewPlan.slice(0, 12).map((item, i) => ({
            id: String(item?.id || `task_${i}`),
            dayLabel: String(item?.dayLabel || `${i + 1}. Gün`),
            task: String(item?.task || ''),
            completed: Boolean(item?.completed),
        }));
    }
    saveStudyExtras(studyExtras);
    return res.json({ exam: existing[idx], exams: existing });
});
app.delete('/api/user/exams/:id', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const existing = studyExtras.examsByUser[userId] || [];
    studyExtras.examsByUser[userId] = existing.filter((e) => e.id !== req.params.id);
    saveStudyExtras(studyExtras);
    return res.json({ exams: studyExtras.examsByUser[userId] });
});
// Play Game endpoint
app.post('/api/user/play-game', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    user.gamesPlayedCount = (user.gamesPlayedCount || 0) + 1;
    addUserStudyMinutes(user, 5);
    user.subscriptionTier = resolveUserTier(user);
    touchUserStreak(user);
    saveUsers(users);
    syncLeaderboardWinner();
    broadcastLiveUsersUpdate('score');
    res.json({
        message: 'Oyun başarıyla kaydedildi!',
        user: serializeUser(user),
    });
});
// Complete Test endpoint
app.post('/api/user/complete-test', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    user.testsCompletedCount = (user.testsCompletedCount || 0) + 1;
    addUserStudyMinutes(user, 10);
    user.subscriptionTier = resolveUserTier(user);
    touchUserStreak(user);
    saveUsers(users);
    syncLeaderboardWinner();
    broadcastLiveUsersUpdate('score');
    res.json({
        message: 'Test tamamlama kaydedildi!',
        user: serializeUser(user),
    });
});
// Complete Pomodoro endpoint
app.post('/api/user/complete-pomodoro', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const rawMinutes = Number(req.body?.workMinutes);
    const workMinutes = Number.isFinite(rawMinutes) && rawMinutes >= 1 ? Math.min(240, Math.round(rawMinutes)) : 25;
    user.pomodoroCount = (user.pomodoroCount || 0) + 1;
    addUserStudyMinutes(user, workMinutes);
    user.subscriptionTier = resolveUserTier(user);
    touchUserStreak(user);
    saveUsers(users);
    syncLeaderboardWinner();
    broadcastLiveUsersUpdate('score');
    res.json({
        message: 'Pomodoro oturumu liderlik puanına eklendi!',
        user: serializeUser(user),
    });
});
// Log manual / focus study minutes
app.post('/api/user/add-study-minutes', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const rawMinutes = Number(req.body?.minutes);
    if (!Number.isFinite(rawMinutes) || rawMinutes <= 0) {
        return res.status(400).json({ error: 'Geçerli bir çalışma dakikası giriniz.' });
    }
    const safeMinutes = Math.max(1, Math.min(180, Math.round(rawMinutes)));
    addUserStudyMinutes(user, safeMinutes);
    touchUserStreak(user);
    saveUsers(users);
    broadcastLiveUsersUpdate('study-time');
    return res.json({
        message: `${safeMinutes} dakika çalışma sürene eklendi!`,
        user: serializeUser(user),
    });
});
// YouTube Subscribe endpoint
app.post('/api/user/subscribe-youtube', authenticateToken, (req, res) => {
    const user = users.find((u) => u.id === req.user?.userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    user.youtubeSubscribed = true;
    const tier = resolveUserTier(user);
    user.subscriptionTier = tier;
    saveUsers(users);
    broadcastLiveUsersUpdate('tier');
    res.json({
        message: 'YouTube aboneliği doğrulandı! Sonsuz okulGO Plus aktif edildi.',
        user: serializeUser(user),
    });
});
function maskLeaderboardPersonName(rawName) {
    const clean = (rawName || 'okulGO Üyesi').trim().replace(/\s+/g, ' ');
    if (!clean)
        return '****';
    return clean
        .split(' ')
        .filter(Boolean)
        .map((part) => {
        const chars = Array.from(part);
        if (chars.length <= 1)
            return '*';
        const first = chars[0];
        const starsCount = Math.min(6, Math.max(2, chars.length - 1));
        return `${first}${'*'.repeat(starsCount)}`;
    })
        .join(' ');
}
function maskLeaderboardUsername(raw) {
    const clean = typeof raw === 'string' ? raw.trim().replace(/^@+/, '') : '';
    if (!clean)
        return undefined;
    const chars = Array.from(clean);
    if (chars.length <= 1)
        return '***';
    const starsCount = Math.min(6, Math.max(3, chars.length - 1));
    return `${chars[0]}${'*'.repeat(starsCount)}`;
}
// Leaderboard endpoint
app.get('/api/leaderboard', optionalAuthenticateToken, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const canSeeRealNames = req.user?.role === 'admin';
    const viewerId = req.user?.userId;
    const leaderboard = syncLeaderboardWinner().map((entry) => {
        if (canSeeRealNames || (viewerId && entry.id === viewerId)) {
            return entry;
        }
        return {
            ...entry,
            name: maskLeaderboardPersonName(entry.name),
            username: maskLeaderboardUsername(entry.username),
        };
    });
    res.json({ leaderboard });
});
function maskPublicDisplayName(rawName) {
    const clean = (rawName || 'okulGO Üyesi').trim().replace(/\s+/g, ' ');
    const parts = clean.split(' ').filter(Boolean);
    if (parts.length <= 1)
        return parts[0] || 'Üye';
    const first = parts[0];
    const lastInitial = parts[parts.length - 1].charAt(0).toLocaleUpperCase('tr-TR');
    return `${first} ${lastInitial}.`;
}
// okulGO 2026 Recap live stats & new member counter endpoint
app.get('/api/recap/2026', optionalAuthenticateToken, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    pruneStaleSessions();
    const nowMs = Date.now();
    const oneDayAgoMs = nowMs - 24 * 60 * 60 * 1000;
    const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgoMs = nowMs - 30 * 24 * 60 * 60 * 1000;
    const onlineUserIds = new Set();
    for (const s of activeSessionsMap.values()) {
        if (s.userId)
            onlineUserIds.add(s.userId);
    }
    for (const [uid, lastSeen] of onlineUsersMap.entries()) {
        if (nowMs - lastSeen < SESSION_TTL_MS)
            onlineUserIds.add(uid);
    }
    let newMembers2026 = 0;
    let newJoinedNonSeed = 0;
    let newLast24Hours = 0;
    let newLast7Days = 0;
    let newLast30Days = 0;
    const byRole = { student: 0, teacher: 0, admin: 0 };
    const byTier = { free: 0, plus: 0, pro: 0 };
    const gradeCountsMap = {
        '5. Sınıf': 0,
        '6. Sınıf': 0,
        '7. Sınıf': 0,
        '8. Sınıf (LGS)': 0,
        'Tüm Sınıflar': 0,
    };
    const monthLabels = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    const monthlyJoinCounts = Array(12).fill(0);
    let totalGamesPlayed = 0;
    let totalTestsCompleted = 0;
    let totalPomodoroCompleted = 0;
    let totalOpticalReports = 0;
    let maxStreakDays = 0;
    for (const u of users) {
        const role = resolveRole(u);
        const tier = resolveUserTier(u);
        byRole[role] += 1;
        byTier[tier] += 1;
        const gKey = gradeCountsMap[u.grade] !== undefined ? u.grade : '7. Sınıf';
        gradeCountsMap[gKey] += 1;
        if (u.id !== 'usr_admin_seed') {
            newJoinedNonSeed += 1;
        }
        const createdMs = u.createdAt ? new Date(u.createdAt).getTime() : NaN;
        if (Number.isFinite(createdMs)) {
            const dt = new Date(createdMs);
            if (dt.getUTCFullYear() === 2026) {
                newMembers2026 += 1;
                const mIdx = dt.getUTCMonth();
                if (mIdx >= 0 && mIdx < 12) {
                    monthlyJoinCounts[mIdx] += 1;
                }
            }
            if (createdMs >= oneDayAgoMs)
                newLast24Hours += 1;
            if (createdMs >= sevenDaysAgoMs)
                newLast7Days += 1;
            if (createdMs >= thirtyDaysAgoMs)
                newLast30Days += 1;
        }
        totalGamesPlayed += u.gamesPlayedCount || 0;
        totalTestsCompleted += u.testsCompletedCount || 0;
        totalPomodoroCompleted += u.pomodoroCount || 0;
        totalOpticalReports += u.opticalReportsCount || 0;
        const effStreak = resolveEffectiveStreak(u);
        if (effStreak.longestStreak > maxStreakDays) {
            maxStreakDays = effStreak.longestStreak;
        }
    }
    let totalQuestionsLogged = 0;
    for (const logs of Object.values(studyExtras.questionLogsByUser || {})) {
        if (Array.isArray(logs)) {
            for (const item of logs) {
                totalQuestionsLogged += Number(item?.solvedCount || 0);
            }
        }
    }
    let totalExamsTracked = 0;
    for (const list of Object.values(studyExtras.examsByUser || {})) {
        if (Array.isArray(list)) {
            totalExamsTracked += list.length;
        }
    }
    const recentMembers = [...users]
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .slice(0, 15)
        .map((u) => {
        const createdMs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
        return {
            id: u.id,
            displayName: maskPublicDisplayName(u.name),
            username: u.username,
            avatarConfig: sanitizeRobiAvatarConfig(u.avatarConfig),
            role: resolveRole(u),
            grade: u.grade || '7. Sınıf',
            tier: resolveUserTier(u),
            authProvider: u.authProvider === 'google' ? 'google' : 'password',
            joinedAt: u.createdAt,
            isOnline: onlineUserIds.has(u.id),
            isNewLast7Days: Number.isFinite(createdMs) && createdMs >= sevenDaysAgoMs,
            isFounderSeed: u.id === 'usr_admin_seed',
        };
    });
    let personalStats = null;
    if (req.user?.userId) {
        const me = users.find((u) => u.id === req.user.userId);
        if (me) {
            const eff = resolveEffectiveStreak(me);
            const myLogs = studyExtras.questionLogsByUser?.[me.id] || [];
            const myQuestions = Array.isArray(myLogs)
                ? myLogs.reduce((acc, item) => acc + Number(item?.solvedCount || 0), 0)
                : 0;
            personalStats = {
                displayName: me.name,
                username: me.username,
                avatarConfig: sanitizeRobiAvatarConfig(me.avatarConfig),
                grade: me.grade,
                joinedAt: me.createdAt,
                currentStreak: eff.currentStreak,
                longestStreak: eff.longestStreak,
                gamesPlayedCount: me.gamesPlayedCount || 0,
                testsCompletedCount: me.testsCompletedCount || 0,
                pomodoroCount: me.pomodoroCount || 0,
                opticalReportsCount: me.opticalReportsCount || 0,
                schedulesCount: schedules.filter((s) => s.userId === me.id).length,
                trialReportsCount: trialReports.filter((r) => r.userId === me.id).length,
                questionsLogged: myQuestions,
            };
        }
    }
    return res.json({
        year: 2026,
        generatedAt: new Date(nowMs).toISOString(),
        members: {
            totalMembers: users.length,
            newMembers2026,
            newJoinedNonSeed,
            newLast24Hours,
            newLast7Days,
            newLast30Days,
            onlineNow: Math.max(activeSessionsMap.size, onlineUserIds.size),
            byRole,
            byTier,
            byGrade: Object.entries(gradeCountsMap).map(([grade, count]) => ({ grade, count })),
            monthlyJoins2026: monthLabels.map((month, idx) => ({
                month,
                count: monthlyJoinCounts[idx],
            })),
            recentMembers,
        },
        platformActivity: {
            schedulesCount: schedules.length,
            trialReportsCount: trialReports.length,
            adminFilesCount: adminFiles.length,
            teacherResourcesCount: teacherResources.length,
            answerKeysCount: answerKeys.length,
            totalQuestionsLogged,
            totalExamsTracked,
            totalGamesPlayed,
            totalTestsCompleted,
            totalPomodoroCompleted,
            totalOpticalReports,
            maxStreakDays,
        },
        personalStats,
    });
});
const MEB_GRADE_TOPICS = {
    '5. Sınıf': {
        Matematik: [
            'Geometrik Şekiller',
            'Sayılar ve Nicelikler (1) (Doğal Sayılar)',
            'Geometrik Nicelikler (Çevre ve Alan)',
            'Sayılar ve Nicelikler (2) (Kesirler & Yüzdeler)',
            'İstatistiksel Araştırma Süreci & İşlemlerle Cebirsel Düşünme',
            'Veriden Olasılığa',
        ],
        'Fen Bilimleri': [
            'Gökyüzündeki Komşularımız ve Biz',
            'Kuvveti Tanıyalım',
            'Canlıların Yapısına Yolculuk',
            'Işığın Dünyası',
            'Maddenin Doğası',
            'Yaşamımızdaki Elektrik & Sürdürülebilir Yaşam',
        ],
        Türkçe: [
            'Oyun Dünyası (Okuma & Anlama)',
            'Atatürk’ü Tanımak (Millî Mücadele)',
            'Duygularımı Tanıyorum & Geleneklerimiz',
            'İletişim ve Sosyal İlişkiler',
            'Sağlıklı Yaşıyorum (Süreç Odaklı Yazma)',
        ],
        'Sosyal Bilgiler': [
            'Birlikte Yaşamak',
            'Evimiz Dünya',
            'Ortak Mirasımız',
            'Yaşayan Demokrasimiz',
            'Hayatımızdaki Ekonomi & Teknoloji ve Sosyal Bilimler',
        ],
        İngilizce: [
            'School Life & Classroom Life',
            'Personal Life & Family Life',
            'Life in the Neighbourhood & City',
            'Life in the World & Life in Nature',
            'Life in the Universe & Future',
        ],
        'Din Kültürü ve A.B.': [
            'Allah İnancı',
            'Ramazan ve Oruç İbadeti',
            'Hz. Muhammed ve Aile Hayatı',
            'Çevremizde Dinin İzleri & Din ve Temizlik',
        ],
    },
    '6. Sınıf': {
        Matematik: [
            'Sayılar ve Nicelikler (1) (Çarpanlar, Katlar & Tam Sayılar)',
            'İstatistiksel Araştırma Süreci',
            'Sayılar ve Nicelikler (2) (Kesirler, Ondalık & Oran)',
            'İşlemlerle Cebirsel Düşünme ve Değişimler',
            'Geometrik Şekiller & Geometrik Nicelikler',
            'Veriden Olasılığa',
        ],
        'Fen Bilimleri': [
            'Güneş Sistemi ve Tutulmalar',
            'Kuvvetin Etkisinde Hareket',
            'Canlılarda Sistemler',
            'Işığın Yansıması ve Renkler',
            'Maddenin Ayırt Edici Özellikleri',
            'Elektriğin İletimi, Direnç & Sürdürülebilir Yaşam',
        ],
        Türkçe: [
            'Okuma ve Dinleme/İzleme Stratejileri',
            'Millî Kültür, Değerler ve Erdemler',
            'Bilim, İnovasyon ve Doğa Teması',
            'Kök-Ek, Söz Varlığı ve Metin Analizi',
            'Süreç Odaklı Yazma ve Konuşma',
        ],
        'Sosyal Bilgiler': [
            'Birlikte Yaşamak',
            'Evimiz Dünya',
            'Ortak Mirasımız (İlk Türk & İslam Medeniyetleri)',
            'Yaşayan Demokrasimiz',
            'Hayatımızdaki Ekonomi & Teknoloji ve Sosyal Bilimler',
        ],
        İngilizce: [
            'School & Daily Routines',
            'Yummy Breakfast & Healthy Habits',
            'Downtown & City Life',
            'Weather & Emotions',
            'At the Fair, Occupations & Holidays',
        ],
        'Din Kültürü ve A.B.': [
            'Peygamber ve İlahi Kitap İnancı',
            'Ramazan ve Oruç İbadeti',
            'Ahlaki Davranışlar',
            'Peygamberliğinden Önce Hz. Muhammed & Dinî Motifler',
        ],
    },
    '7. Sınıf': {
        Matematik: [
            'Sayılar ve Nicelikler (Tam, Rasyonel Sayılar & Oran)',
            'İşlemlerle Cebirsel Düşünme ve Değişimler',
            'Dönüşüm (Yansıma, Orta Dikme & Açıortay)',
            'Geometrik Şekiller (Kenarortay & Yükseklik)',
            'Geometrik Nicelikler (Prizmalar & Hacim)',
            'İstatistiksel Araştırma Süreci & Veriden Olasılığa',
        ],
        'Fen Bilimleri': [
            'Uzay Çağı (Uzay Teknolojileri & Evren)',
            'Kuvvet ve Enerjiyi Keşfedelim',
            'Vücudumuzdaki Sistemler',
            'Işığın Kırılması ve Mercekler',
            'Maddenin Doğasına Yolculuk (Elementler & Karışımlar)',
            'Elektriklenme & Sürdürülebilir Yaşam ve Enerji',
        ],
        Türkçe: [
            'Hayat Boyu Gelişim',
            'Bir Hilal Uğruna',
            'İletişim ve Sosyal İlişkiler',
            'Türk Sanatı & Okuma Kültürü',
            'Hak ve Sorumluluklar',
        ],
        'Sosyal Bilgiler': [
            'Birlikte Yaşamak (İletişim)',
            'Ortak Mirasımız (Türk-İslam & Osmanlı Tarihi)',
            'Evimiz Dünya (Nüfus & Yerleşme)',
            'Teknoloji ve Sosyal Bilimler (Bilim Tarihi)',
            'Hayatımızdaki Ekonomi & Yaşayan Demokrasimiz',
        ],
        İngilizce: [
            'Appearance and Personality',
            'Sports & Healthy Living',
            'Biographies & Cultural History',
            'Wild Animals & Nature Conservation',
            'Media, Celebrations & Environment',
        ],
        'Din Kültürü ve A.B.': [
            'Melek ve Ahiret İnancı',
            'Hac ve Kurban İbadeti',
            'Ahlaki Tutum ve Davranışlar',
            'Allah’ın Kulu ve Elçisi Hz. Muhammed & Yorumlar',
        ],
    },
    '8. Sınıf (LGS)': {
        Matematik: [
            'Sayılar ve Nicelikler (Çarpanlar-Katlar, Üslü & Kareköklü İfadeler)',
            'İstatistiksel Araştırma Süreci (Veri Analizi)',
            'Veriden Olasılığa (Basit Olayların Olasılığı)',
            'İşlemlerle Cebirsel Düşünme (Özdeşlikler & Denklemler)',
            'Geometrik Şekiller (Üçgenler, Eşlik & Benzerlik)',
            'Dönüşüm Geometrisi & Geometrik Cisimler',
        ],
        'Fen Bilimleri': [
            'Mevsimler ve İklim',
            'DNA ve Genetik Kod',
            'Basınç (Katı, Sıvı, Gaz)',
            'Madde ve Endüstri (Periyodik Sistem & Tepkimeler)',
            'Basit Makineler & Enerji Dönüşümleri',
            'Elektrik Yükleri ve Elektrik Enerjisi',
        ],
        Türkçe: [
            'Erdemler ve Anlam Bilinci (Sözcükte-Cümlede Anlam)',
            'Okuma Kültürü ve Sözel Mantık (Paragraf Stratejileri)',
            'Dil Yapısı (Fiilimsiler, Cümlenin Ögeleri, Fiilde Çatı)',
            'Cümle Türleri, Yazım Kuralları ve Noktalama',
        ],
        'T.C. İnkılap Tarihi': [
            'Bir Kahraman Doğuyor',
            'Birinci Dünya Savaşı ve Millî Uyanış',
            'Millî Bir Destan: Ya İstiklal Ya Ölüm!',
            'Atatürkçülük ve Çağdaşlaşan Türkiye',
            'Demokratikleşme Çabaları & Atatürk Dönemi Dış Politika',
        ],
        İngilizce: [
            'Friendship & Teen Life',
            'In the Kitchen & On the Phone',
            'The Internet & Adventures',
            'Tourism, Chores & Science',
        ],
        'Din Kültürü ve A.B.': [
            'Kader İnancı',
            'Zekât ve Sadaka',
            'Din ve Hayat',
            'Hz. Muhammed’in Örnekliği & Kur’an-ı Kerim',
        ],
    },
};
function normalizeSubjectName(raw, isLgs) {
    const s = raw.toLowerCase();
    if (s.includes('mat'))
        return 'Matematik';
    if (s.includes('fen'))
        return 'Fen Bilimleri';
    if (s.includes('türk') || s.includes('turk') || s.includes('paragraf'))
        return 'Türkçe';
    if (s.includes('inkılap') || s.includes('inkilap') || s.includes('tarih'))
        return isLgs ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler';
    if (s.includes('sosyal'))
        return isLgs ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler';
    if (s.includes('ing') || s.includes('dil'))
        return 'İngilizce';
    if (s.includes('din'))
        return 'Din Kültürü ve A.B.';
    if (s.includes('deneme'))
        return isLgs ? 'Genel LGS Denemesi' : 'Haftalık Genel Tekrar';
    return null;
}
function parseTimetableByDay(timetableText, isLgs) {
    const result = {};
    if (!timetableText || !timetableText.trim())
        return result;
    const dayMatchers = [
        { key: 'Pazartesi', patterns: ['pazartesi', 'pzt'] },
        { key: 'Salı', patterns: ['salı', 'sali', 'sal'] },
        { key: 'Çarşamba', patterns: ['çarşamba', 'carsamba', 'çar', 'car'] },
        { key: 'Perşembe', patterns: ['perşembe', 'persembe', 'per'] },
        { key: 'Cuma', patterns: ['cuma', 'cum'] },
    ];
    const lines = timetableText.split(/\r?\n/);
    const looseSubjects = [];
    for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine || trimmedLine.startsWith('---') || trimmedLine.startsWith('OKULGO'))
            continue;
        const lower = trimmedLine.toLowerCase();
        const matchedDay = dayMatchers.find((d) => d.patterns.some((p) => new RegExp(`(^|[\\s,;:|\\-])${p}([\\s,:;|\\-]|$)`, 'i').test(lower)));
        const parts = trimmedLine.split(/[,;|/\t]+/);
        const foundSubjects = [];
        for (const part of parts) {
            const normalized = normalizeSubjectName(part, isLgs);
            if (normalized && !foundSubjects.includes(normalized)) {
                foundSubjects.push(normalized);
            }
            if (normalized && !looseSubjects.includes(normalized)) {
                looseSubjects.push(normalized);
            }
        }
        if (matchedDay && foundSubjects.length > 0) {
            result[matchedDay.key] = foundSubjects;
        }
    }
    // If the student pasted a general list of subjects without day names, distribute across weekdays
    if (Object.keys(result).length === 0 && looseSubjects.length > 0) {
        const weekdayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
        weekdayNames.forEach((dayName, idx) => {
            const rotated = [
                looseSubjects[idx % looseSubjects.length],
                looseSubjects[(idx + 1) % looseSubjects.length],
                looseSubjects[(idx + 2) % looseSubjects.length],
            ];
            result[dayName] = Array.from(new Set(rotated));
        });
    }
    return result;
}
function formatClock(totalMinutes) {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function parseStartMinutesList(preferredTimeSlots, studyMode) {
    const slots = preferredTimeSlots || [];
    const starts = [];
    if (slots.some((s) => s.toLowerCase().includes('sabah')))
        starts.push(9 * 60);
    if (slots.some((s) => s.toLowerCase().includes('öğleden') || s.toLowerCase().includes('ogleden')))
        starts.push(14 * 60);
    if (slots.some((s) => s.toLowerCase().includes('akşam') || s.toLowerCase().includes('aksam')))
        starts.push(18 * 60);
    if (slots.some((s) => s.toLowerCase().includes('gece')))
        starts.push(20 * 60);
    if (starts.length === 0) {
        if (studyMode?.includes('Ara Tatil')) {
            return [10 * 60, 15 * 60];
        }
        return [18 * 60];
    }
    return starts;
}
// Fallback MEB Curriculum Schedule Generator Engine for instant / reliable generation
function generateFallbackMebSchedule(opts) {
    const userGrade = opts.userGrade || '8. Sınıf (LGS)';
    const userName = opts.userName || 'Öğrenci';
    const isLgs = userGrade.includes('8');
    const studyMode = opts.studyMode || (isLgs ? 'LGS Hızlandırma' : 'Normal Okul Haftası');
    const hours = Math.min(5, Math.max(1, Number(opts.dailyStudyHours) || 2.5));
    const weaks = opts.weakSubjects && opts.weakSubjects.length > 0 ? opts.weakSubjects : ['Matematik', 'Fen Bilimleri'];
    const socialSubject = isLgs ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler';
    const pomodoroPattern = opts.pomodoroDuration || '25 dk Ders + 5 dk Mola';
    let blockMinutes = 40;
    let breakMinutes = 10;
    if (pomodoroPattern.includes('25')) {
        blockMinutes = 30;
        breakMinutes = 5;
    }
    else if (pomodoroPattern.includes('50')) {
        blockMinutes = 50;
        breakMinutes = 10;
    }
    else if (pomodoroPattern.includes('40')) {
        blockMinutes = 40;
        breakMinutes = 10;
    }
    const slotsPerDay = Math.min(5, Math.max(2, Math.round((hours * 60) / blockMinutes)));
    const mebTopicsMap = MEB_GRADE_TOPICS[userGrade] || MEB_GRADE_TOPICS['8. Sınıf (LGS)'];
    const parsedWeekdays = parseTimetableByDay(opts.timetableText, isLgs);
    const startWindows = parseStartMinutesList(opts.preferredTimeSlots, studyMode);
    const isExamWeek = studyMode.includes('Yazılılar');
    const isHolidayCamp = studyMode.includes('Ara Tatil');
    const isLgsSprint = studyMode.includes('LGS');
    const wantsWeekendMock = isLgsSprint || (opts.customNotes || '').toLowerCase().includes('deneme');
    const corePool = [
        ...weaks,
        'Matematik',
        'Fen Bilimleri',
        'Türkçe',
        socialSubject,
        'İngilizce',
        'Din Kültürü ve A.B.',
    ];
    const subjectMinutesTotals = {};
    const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const weeklyDays = days.map((dayName, idx) => {
        const isWeekend = idx >= 5;
        const schoolDaySubjects = parsedWeekdays[dayName] || [];
        const daySubjects = [];
        const candidateList = isWeekend
            ? [
                idx === 5 && wantsWeekendMock
                    ? isLgs
                        ? 'Genel LGS Denemesi'
                        : 'Haftalık Genel Tekrar'
                    : weaks[idx % weaks.length],
                'Matematik',
                'Fen Bilimleri',
                'Türkçe',
                socialSubject,
                'İngilizce',
            ]
            : [...schoolDaySubjects, weaks[idx % weaks.length], ...corePool];
        for (const subj of candidateList) {
            if (daySubjects.length >= slotsPerDay)
                break;
            const lastSubj = daySubjects[daySubjects.length - 1];
            if (!daySubjects.includes(subj)) {
                daySubjects.push(subj);
            }
            else if (weaks.includes(subj) && daySubjects.filter((d) => d === subj).length < 2 && lastSubj !== subj) {
                daySubjects.push(subj);
            }
        }
        let safetyIdx = 0;
        while (daySubjects.length < slotsPerDay && safetyIdx < 12) {
            const nextCand = corePool[(idx + daySubjects.length + safetyIdx) % corePool.length];
            if (daySubjects[daySubjects.length - 1] !== nextCand || safetyIdx > 6) {
                daySubjects.push(nextCand);
            }
            safetyIdx++;
        }
        let cursorMinutes = startWindows[0];
        if (isHolidayCamp && startWindows.length === 1 && startWindows[0] >= 17 * 60) {
            cursorMinutes = 10 * 60;
        }
        const timeSlots = daySubjects.map((subj, sIdx) => {
            if (startWindows.length > 1 && sIdx === Math.ceil(slotsPerDay / 2)) {
                cursorMinutes = startWindows[1];
            }
            const slotStart = cursorMinutes;
            const slotEnd = slotStart + blockMinutes;
            cursorMinutes = slotEnd + breakMinutes;
            const timeRange = `${formatClock(slotStart)} - ${formatClock(slotEnd)}`;
            const topicsList = mebTopicsMap[subj] ||
                (subj.includes('Deneme')
                    ? ['Sözel + Sayısal Zaman Yönetimi ve Soru Analizi', 'Yanlış Soru Defteri İncelemesi']
                    : ['Haftalık Konu Özeti ve Karma Test Çözümü']);
            const mebTopic = topicsList[(idx + sIdx) % topicsList.length];
            let activityType = 'Konu Tekrarı';
            if (subj.includes('Deneme') || subj.includes('Genel Tekrar')) {
                activityType = 'Deneme';
            }
            else if (isExamWeek) {
                activityType = sIdx === 0 ? 'Yazılı Provası' : sIdx % 2 === 1 ? 'Özet Çıkarma' : 'Soru Çözümü';
            }
            else if (isHolidayCamp) {
                activityType = sIdx === 0 ? 'Konu Eksiği Kapatma' : 'Yeni Nesil Soru Çözümü';
            }
            else if (isLgsSprint) {
                activityType = sIdx % 2 === 0 ? 'Yeni Nesil Soru Çözümü' : 'Konu Tekrarı';
            }
            else {
                activityType = schoolDaySubjects.includes(subj) && sIdx === 0 ? 'Konu Tekrarı' : sIdx % 2 === 0 ? 'Soru Çözümü' : 'Ödev';
            }
            const normalizedKey = subj.includes('Deneme') || subj.includes('Genel Tekrar') ? 'Genel Tekrar & Deneme' : subj;
            subjectMinutesTotals[normalizedKey] = (subjectMinutesTotals[normalizedKey] || 0) + blockMinutes;
            const badgeColor = subj.includes('Matematik')
                ? 'blue'
                : subj.includes('Fen')
                    ? 'emerald'
                    : subj.includes('Türkçe')
                        ? 'amber'
                        : subj.includes('İnkılap') || subj.includes('Sosyal')
                            ? 'rose'
                            : 'indigo';
            return {
                timeRange,
                subject: subj,
                mebTopic,
                activityType,
                durationMinutes: blockMinutes,
                badgeColor,
            };
        });
        const dailyMotivation = isExamWeek
            ? 'Yazılılarda düzenli özet ve çıkmış soru pratiği stresi sıfırlar.'
            : isHolidayCamp
                ? 'Ara tatilde günde birkaç verimli blok, dönem boyunca seni öne taşır.'
                : isWeekend
                    ? 'Hafta sonu denemeleri ve yanlış analizi kalıcı öğrenmenin anahtarıdır.'
                    : schoolDaySubjects.length > 0
                        ? `Bugün okulda işlenen ${schoolDaySubjects.slice(0, 2).join(' ve ')} derslerini taze tut.`
                        : 'Küçük ama istikrarlı adımlar büyük başarılara dönüşür.';
        return {
            dayName,
            dailyMotivation,
            timeSlots,
        };
    });
    const totalAssignedMinutes = Object.values(subjectMinutesTotals).reduce((a, b) => a + b, 0);
    const totalWeeklyHours = Math.round((totalAssignedMinutes / 60) * 10) / 10;
    const subjectBreakdown = Object.entries(subjectMinutesTotals)
        .sort((a, b) => b[1] - a[1])
        .map(([subjectName, mins]) => {
        const topics = mebTopicsMap[subjectName] || ['Haftalık Kazanım Pekiştirme', 'Karma Soru Analizi'];
        const isWeak = weaks.includes(subjectName);
        return {
            subjectName,
            weeklyHours: Math.max(0.5, Math.round((mins / 60) * 10) / 10),
            focusedMebTopics: topics.slice(0, 3),
            importanceNotice: isWeak
                ? 'Öncelikli olarak seçtiğiniz ders; ekstra soru çözüm blokları eklendi.'
                : 'Türkiye Yüzyılı Maarif Modeli temalarıyla dengeli tekrar planlandı.',
        };
    });
    const tipsByMode = isExamWeek
        ? [
            'Yazılı öncesi son akşam yeni konu öğrenmek yerine çıkardığın özet kartları gözden geçir.',
            'Matematik ve Fen yazılılarında işlem adımlarını eksiksiz yazarak puan kaybını önle.',
            'Her ders için MEB Maarif Modeli ders kitabındaki ünite sonu değerlendirme sorularını mutlaka çöz.',
            'Uyku düzenini koru; zihni dinlenmiş öğrenci yazılıda dikkat hatası yapmaz.',
        ]
        : isHolidayCamp
            ? [
                'Ara tatilin ilk 3 gününde sadece 1. dönemden zorlandığın konuların özetlerini çıkar.',
                'Çalışma bloklarını sabah saatlerinde tamamlayıp günün geri kalanını dinlenme ve hobilere ayır.',
                'Her gün 20 sayfa kitap okumak Türkçe paragraf hızını doğrudan yükseltir.',
                'Tatil sonunda 1 adet genel deneme çözerek ne kadar ilerlediğini gör.',
            ]
            : [
                'Matematik ve Fen sorularında şekil, tablo ve grafikleri adım adım işaretleyerek çöz.',
                'Her gün mutlaka 15-20 paragraf sorusu çözmeyi alışkanlık haline getir.',
                'Yapamadığın soruların video veya öğretmen çözümünü öğrenmeden yeni konuya geçme.',
                'Pomodoro molalarında ekrandan uzaklaşıp su iç ve kısa esneme yap.',
            ];
    return {
        programTitle: `${userName} - ${userGrade} ${studyMode} Programı`,
        studentGrade: userGrade,
        studyMode,
        summaryAdvice: `${userName}, "${studyMode}" modunda günlük ${hours} saat (${slotsPerDay} blok x ${blockMinutes} dk) ve ${pomodoroPattern} düzeni ile ${Object.keys(parsedWeekdays).length > 0 ? 'yüklediğin okul ders programıyla eşleştirilmiş' : 'Türkiye Yüzyılı Maarif Modeli müfredatına tam uyumlu'} haftalık planın hazırlandı. Öncelikli derslerin (${weaks.join(', ')}) yoğunlaştırıldı.${opts.lgsTarget ? ` Hedef: ${opts.lgsTarget}.` : ''}`,
        totalWeeklyHours,
        pomodoroPattern,
        weeklyDays,
        subjectBreakdown,
        lgsOrStudyTips: tipsByMode,
    };
}
function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`${label} ${ms}ms içinde yanıt vermedi.`));
        }, ms);
        promise
            .then((val) => {
            clearTimeout(timer);
            resolve(val);
        })
            .catch((err) => {
            clearTimeout(timer);
            reject(err);
        });
    });
}
function isValidSchedulePayload(data) {
    return (Boolean(data) &&
        typeof data === 'object' &&
        Array.isArray(data.weeklyDays) &&
        data.weeklyDays.length >= 5 &&
        data.weeklyDays.every((d) => d && typeof d.dayName === 'string' && Array.isArray(d.timeSlots) && d.timeSlots.length > 0) &&
        Array.isArray(data.subjectBreakdown) &&
        data.subjectBreakdown.length > 0);
}
// --- AI STUDY SCHEDULE GENERATOR ENDPOINT ---
app.post('/api/generate-schedule', optionalAuthenticateToken, async (req, res) => {
    const userGrade = req.body?.grade || req.user?.grade || '8. Sınıf (LGS)';
    const userName = req.user?.name || 'Öğrenci';
    const resolvedStudyMode = req.body?.studyMode || (userGrade.includes('8') ? 'LGS Hızlandırma' : 'Normal Okul Haftası');
    const timetableData = {
        timetableText: req.body?.timetableText,
        preferredTimeSlots: req.body?.preferredTimeSlots,
        dailyStudyHours: req.body?.dailyStudyHours,
        pomodoroDuration: req.body?.pomodoroDuration,
        weakSubjects: req.body?.weakSubjects,
        studyMode: resolvedStudyMode,
        lgsTarget: req.body?.lgsTarget,
    };
    const persistScheduleIfLoggedIn = (scheduleObj) => {
        if (!req.user) {
            return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        }
        const newSchedule = {
            id: 'sch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            userId: req.user.userId,
            title: scheduleObj.programTitle || `${userGrade} Haftalık Çalışma Programı`,
            grade: userGrade,
            createdAt: new Date().toISOString(),
            timetableData,
            aiSchedule: scheduleObj,
        };
        schedules.push(newSchedule);
        saveSchedules(schedules);
        return newSchedule.id;
    };
    try {
        const { timetableText, timetableImageBase64, timetableImageMimeType, preferredTimeSlots, dailyStudyHours, pomodoroDuration, weakSubjects, lgsTarget, customNotes, } = req.body || {};
        let generatedData = null;
        if (process.env.GEMINI_API_KEY) {
            const promptText = `
Sen Türkiye Milli Eğitim Bakanlığı (MEB) Türkiye Yüzyılı Maarif Modeli (TYMM) Ortaokul Müfredatına tam hakim bir yapay zeka rehberlik öğretmenisin.
Öğrenci Adı: ${userName}
Sınıf Düzeyi: ${userGrade}
Çalışma Dönemi / Modu: ${resolvedStudyMode}

${timetableImageBase64
                ? 'Ekte öğrencinin okul ders programının fotoğrafı/görseli verilmiştir. Görseldeki gün ve ders saatlerini oku ve buna uygun çalışma planı çıkar.'
                : ''}

Öğrencinin Okul Ders Programı:
"${timetableText || 'Pazartesi-Cuma günleri sabah 08:30 - 15:00 okul dersleri var. Hafta sonu serbest.'}"

Tercihler:
- Çalışma Modu: ${resolvedStudyMode}
- Tercih Edilen Saatler: ${preferredTimeSlots ? preferredTimeSlots.join(', ') : 'Akşam (18:00 - 21:30)'}
- Günlük Çalışma Süresi: ${dailyStudyHours || 2.5} saat
- Pomodoro Düzeni: ${pomodoroDuration || '25 dk Ders + 5 dk Mola'}
- Öncelikli Dersler: ${weakSubjects ? weakSubjects.join(', ') : 'Matematik, Fen Bilimleri'}
- Hedef ve Notlar: ${lgsTarget || customNotes || 'Konu Eksiklerini Tamamlama'}

GÖREV:
Pazartesi'den Pazar'a 7 günlük dengeli bir çalışma programı oluştur. Peş peşe 2 aynı dersi koyma, seçili zaman dilimlerine uy ve mutlaka Türkiye Yüzyılı Maarif Modeli temaları / öğrenme çıktıları başlıklarını kullan (örn: 5-7. sınıfta Sayılar ve Nicelikler, Gökyüzündeki Komşularımız ve Biz, Uzay Çağı, Birlikte Yaşamak, Ortak Mirasımız vb.).
`;
            const ai = getGeminiClient();
            const contents = [];
            if (timetableImageBase64) {
                contents.push({
                    inlineData: {
                        mimeType: timetableImageMimeType || 'image/png',
                        data: timetableImageBase64,
                    },
                });
            }
            contents.push({ text: promptText });
            const generateConfig = {
                systemInstruction: 'Ortaokul öğrencileri için Türkiye Yüzyılı Maarif Modeli (TYMM) müfredatına tam uyumlu haftalık çalışma programları hazırlayan MEB uzmanısın. Yanıtı yalnızca geçerli JSON olarak döndür.',
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        programTitle: { type: Type.STRING },
                        studentGrade: { type: Type.STRING },
                        studyMode: { type: Type.STRING },
                        summaryAdvice: { type: Type.STRING },
                        totalWeeklyHours: { type: Type.NUMBER },
                        pomodoroPattern: { type: Type.STRING },
                        weeklyDays: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    dayName: { type: Type.STRING },
                                    dailyMotivation: { type: Type.STRING },
                                    timeSlots: {
                                        type: Type.ARRAY,
                                        items: {
                                            type: Type.OBJECT,
                                            properties: {
                                                timeRange: { type: Type.STRING },
                                                subject: { type: Type.STRING },
                                                mebTopic: { type: Type.STRING },
                                                activityType: { type: Type.STRING },
                                                durationMinutes: { type: Type.NUMBER },
                                                badgeColor: { type: Type.STRING },
                                            },
                                            required: ['timeRange', 'subject', 'mebTopic', 'activityType', 'durationMinutes'],
                                        },
                                    },
                                },
                                required: ['dayName', 'dailyMotivation', 'timeSlots'],
                            },
                        },
                        subjectBreakdown: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    subjectName: { type: Type.STRING },
                                    weeklyHours: { type: Type.NUMBER },
                                    focusedMebTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    importanceNotice: { type: Type.STRING },
                                },
                                required: ['subjectName', 'weeklyHours', 'focusedMebTopics'],
                            },
                        },
                        lgsOrStudyTips: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                        },
                    },
                    required: [
                        'programTitle',
                        'studentGrade',
                        'summaryAdvice',
                        'totalWeeklyHours',
                        'weeklyDays',
                        'subjectBreakdown',
                        'lgsOrStudyTips',
                    ],
                },
            };
            try {
                const response = await withTimeout(ai.models.generateContent({
                    model: 'gemini-4-hydrogen',
                    contents,
                    config: generateConfig,
                }), 4500, 'Gemini API');
                if (response?.text) {
                    let cleaned = response.text.trim();
                    if (cleaned.startsWith('```')) {
                        cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
                    }
                    const parsed = JSON.parse(cleaned);
                    if (isValidSchedulePayload(parsed)) {
                        generatedData = parsed;
                    }
                }
            }
            catch (aiErr) {
                console.warn('[Schedule Engine] Gemini unavailable/timed out, using okulGO Smart Engine:', aiErr?.message || aiErr);
            }
        }
        if (generatedData) {
            if (!generatedData.studyMode)
                generatedData.studyMode = resolvedStudyMode;
            const scheduleId = persistScheduleIfLoggedIn(generatedData);
            return res.json({
                scheduleId,
                schedule: generatedData,
                savedToAccount: Boolean(req.user),
            });
        }
        const fallbackSchedule = generateFallbackMebSchedule({
            userGrade,
            userName,
            timetableText,
            preferredTimeSlots,
            dailyStudyHours,
            pomodoroDuration,
            weakSubjects,
            studyMode: resolvedStudyMode,
            lgsTarget,
            customNotes,
        });
        const scheduleId = persistScheduleIfLoggedIn(fallbackSchedule);
        return res.json({
            scheduleId,
            schedule: fallbackSchedule,
            savedToAccount: Boolean(req.user),
            notice: req.user
                ? 'Programınız okulGO Maarif Akıllı Motoru tarafından ders programınız ve tercihlerinize göre hazırlandı.'
                : 'Programınız okulGO Maarif Akıllı Motoru ile hazırlandı. Kalıcı olarak kaydetmek için giriş yapabilirsiniz.',
        });
    }
    catch (error) {
        console.error('Schedule generation unexpected error:', error);
        const fallbackSchedule = generateFallbackMebSchedule({
            userGrade,
            userName,
            timetableText: req.body?.timetableText,
            preferredTimeSlots: req.body?.preferredTimeSlots,
            dailyStudyHours: req.body?.dailyStudyHours,
            pomodoroDuration: req.body?.pomodoroDuration,
            weakSubjects: req.body?.weakSubjects,
            studyMode: resolvedStudyMode,
            lgsTarget: req.body?.lgsTarget,
            customNotes: req.body?.customNotes,
        });
        const scheduleId = persistScheduleIfLoggedIn(fallbackSchedule);
        return res.json({
            scheduleId,
            schedule: fallbackSchedule,
            savedToAccount: Boolean(req.user),
            notice: 'Programınız okulGO Maarif Akıllı Motoru ile oluşturuldu.',
        });
    }
});
// Get User's Saved Schedules
app.get('/api/schedules', authenticateToken, (req, res) => {
    const userSchedules = schedules.filter((s) => s.userId === req.user?.userId);
    res.json({ schedules: userSchedules });
});
// Get Single Schedule
app.get('/api/schedules/:id', authenticateToken, (req, res) => {
    const schedule = schedules.find((s) => s.id === req.params.id && s.userId === req.user?.userId);
    if (!schedule) {
        return res.status(404).json({ error: 'Çalışma programı bulunamadı.' });
    }
    res.json({ schedule });
});
// Delete Schedule
app.delete('/api/schedules/:id', authenticateToken, (req, res) => {
    const index = schedules.findIndex((s) => s.id === req.params.id && s.userId === req.user?.userId);
    if (index === -1) {
        return res.status(404).json({ error: 'Çalışma programı bulunamadı.' });
    }
    schedules.splice(index, 1);
    saveSchedules(schedules);
    res.json({ message: 'Program başarıyla silindi.' });
});
// --- ADMIN FILE UPLOAD & RESOURCE LIBRARY ENDPOINTS ---
// List all uploaded files (accessible to students & admins)
app.get('/api/files', (req, res) => {
    const gradeFilter = req.query.grade;
    const categoryFilter = req.query.category;
    let filtered = [...adminFiles].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (gradeFilter && gradeFilter !== 'Tümü') {
        filtered = filtered.filter((f) => f.grade === gradeFilter || f.grade === 'Tüm Sınıflar');
    }
    if (categoryFilter && categoryFilter !== 'Tümü') {
        filtered = filtered.filter((f) => f.category === categoryFilter);
    }
    res.json({ files: filtered });
});
// Upload one or multiple files (Teacher, Pro, or Admin)
app.post('/api/admin/files', authenticateToken, requireProOrAdmin, upload.array('files', 10), (req, res) => {
    try {
        const uploadedFiles = req.files;
        if (!uploadedFiles || uploadedFiles.length === 0) {
            return res.status(400).json({ error: 'Lütfen yüklemek için en az bir dosya seçiniz.' });
        }
        const customTitle = (req.body.title || '').trim().slice(0, 140);
        const description = (req.body.description || '').trim().slice(0, 500);
        const category = (req.body.category || 'Ders Programı').trim().slice(0, 60);
        const grade = (req.body.grade || '8. Sınıf (LGS)').trim().slice(0, 40);
        const createdRecords = [];
        for (let i = 0; i < uploadedFiles.length; i++) {
            const file = uploadedFiles[i];
            const decodedOriginalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
            let textPreview;
            const ext = path.extname(decodedOriginalName).toLowerCase();
            if (['.txt', '.csv', '.json', '.md'].includes(ext)) {
                try {
                    const rawText = fs.readFileSync(file.path, 'utf-8');
                    textPreview = rawText.slice(0, 8000);
                }
                catch {
                    // ignore read preview errors
                }
            }
            const record = {
                id: 'file_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                title: customTitle && uploadedFiles.length === 1
                    ? customTitle
                    : customTitle
                        ? `${customTitle} (${i + 1})`
                        : decodedOriginalName.replace(/\.[^/.]+$/, ''),
                description: description ||
                    `${grade} için ${req.user?.role === 'teacher' ? 'öğretmen' : 'eğitim'} tarafından yüklenen ${category.toLowerCase()} dosyası.`,
                category,
                grade,
                originalName: decodedOriginalName,
                storedName: file.filename,
                mimeType: file.mimetype,
                size: file.size,
                uploadedBy: req.user?.name || 'Admin',
                uploadedByEmail: req.user?.email || 'admin@okulgo.com',
                uploadedByUserId: req.user?.userId,
                uploadedByRole: req.user?.role,
                downloadCount: 0,
                textPreview,
                createdAt: new Date().toISOString(),
            };
            adminFiles.push(record);
            createdRecords.push(record);
        }
        saveAdminFiles(adminFiles);
        res.status(201).json({
            message: `${createdRecords.length} dosya başarıyla yüklendi.`,
            files: createdRecords,
        });
    }
    catch (error) {
        console.error('Admin file upload error:', error);
        res.status(500).json({ error: 'Dosya yükleme sırasında bir hata oluştu.' });
    }
});
// Download uploaded file (with safe path confinement)
app.get('/api/files/:id/download', (req, res) => {
    const fileRecord = adminFiles.find((f) => f.id === req.params.id);
    if (!fileRecord) {
        return res.status(404).json({ error: 'Dosya bulunamadı.' });
    }
    const filePath = resolveSafeUploadPath(fileRecord.storedName);
    if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Dosya sunucu diskinde bulunamadı.' });
    }
    fileRecord.downloadCount = (fileRecord.downloadCount || 0) + 1;
    saveAdminFiles(adminFiles);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileRecord.originalName)}`);
    res.setHeader('Content-Type', fileRecord.mimeType || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
});
// Preview uploaded file inline (for images/PDFs/text, with safe path confinement)
app.get('/api/files/:id/preview', (req, res) => {
    const fileRecord = adminFiles.find((f) => f.id === req.params.id);
    if (!fileRecord) {
        return res.status(404).json({ error: 'Dosya bulunamadı.' });
    }
    const filePath = resolveSafeUploadPath(fileRecord.storedName);
    if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Dosya sunucu diskinde bulunamadı.' });
    }
    res.setHeader('Content-Type', fileRecord.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(fileRecord.originalName)}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
});
// Delete uploaded file (Admin can delete any; Teacher/Pro can delete their own uploads)
app.delete('/api/admin/files/:id', authenticateToken, requireProOrAdmin, (req, res) => {
    const idx = adminFiles.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
        return res.status(404).json({ error: 'Dosya bulunamadı.' });
    }
    const targetFile = adminFiles[idx];
    const isAdminUser = req.user?.role === 'admin';
    const isOwner = (targetFile.uploadedByUserId && targetFile.uploadedByUserId === req.user?.userId) ||
        targetFile.uploadedByEmail.toLowerCase() === (req.user?.email || '').toLowerCase();
    if (!isAdminUser && !isOwner) {
        return res.status(403).json({ error: 'Sadece kendi yüklediğiniz dosyaları silebilirsiniz.' });
    }
    const [removed] = adminFiles.splice(idx, 1);
    saveAdminFiles(adminFiles);
    const filePath = resolveSafeUploadPath(removed.storedName);
    if (filePath && fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath);
        }
        catch (err) {
            console.error('Failed to remove file from disk:', err);
        }
    }
    res.json({ message: 'Dosya başarıyla silindi.' });
});
app.post('/api/robi/chat', optionalAuthenticateToken, async (req, res) => {
    try {
        const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
        const userGrade = (req.body?.grade || req.user?.grade || '7. Sınıf').toString().trim();
        const userName = (req.body?.userName || req.user?.name || '').toString().trim();
        const scheduleContext = (req.body?.scheduleSummary || '').toString().trim();
        const cleanedMessages = rawMessages
            .filter((m) => Boolean(m) &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0)
            .map((m) => ({
            role: m.role,
            text: m.text.trim().slice(0, 4000),
        }));
        if (cleanedMessages.length === 0 || cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
            return res.status(400).json({ error: 'Lütfen Robi’ye sormak istediğin bir soru yaz.' });
        }
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı yapılandırılmadığı için Robi şu an yanıt veremiyor.',
            });
        }
        const latestUserMessage = cleanedMessages[cleanedMessages.length - 1].text;
        const priorMessages = cleanedMessages.slice(0, -1).slice(-14);
        // Ensure chat history starts with 'user' and alternates strictly between 'user' and 'model'
        const history = [];
        for (const msg of priorMessages) {
            if (history.length === 0 && msg.role !== 'user') {
                continue;
            }
            if (history.length > 0 && history[history.length - 1].role === msg.role) {
                history[history.length - 1].parts[0].text += `\n${msg.text}`;
            }
            else {
                history.push({
                    role: msg.role,
                    parts: [{ text: msg.text }],
                });
            }
        }
        if (history.length > 0 && history[history.length - 1].role === 'user') {
            history.pop();
        }
        const gradeTopics = MEB_GRADE_TOPICS[userGrade] || MEB_GRADE_TOPICS['7. Sınıf'];
        const curriculumHint = Object.entries(gradeTopics)
            .map(([subj, topics]) => `- ${subj}: ${topics.slice(0, 3).join(', ')}`)
            .join('\n');
        const systemInstruction = `Sen Robi'sin — okulGO uygulamasının sevimli, enerjik ve çok bilgili yapay zeka ders asistanı ve maskotusun.
Türkiye Milli Eğitim Bakanlığı (MEB) Türkiye Yüzyılı Maarif Modeli (TYMM) 5., 6., 7. ve 8. sınıf (LGS) müfredatına tamamen hakimsin.

Öğrenci Bilgisi:
- Ad: ${userName || 'Öğrenci'}
- Sınıf Düzeyi: ${userGrade}
${scheduleContext ? `- Aktif Çalışma Programı Özeti: ${scheduleContext.slice(0, 700)}` : ''}

${userGrade} Güncel Maarif Modeli Temalarından Bazıları:
${curriculumHint}

Görev ve Kuralların:
1. Sorulara her zaman sıcak, destekleyici ve anlaşılır Türkçe ile yanıt ver.
2. Ders sorularını (Matematik, Fen Bilimleri, Türkçe, Sosyal Bilgiler, T.C. İnkılap Tarihi, İngilizce, Din Kültürü) adım adım, mantığını öğreterek anlat; gerekiyorsa küçük bir örnek ekle.
3. Öğrenci yazılıya, LGS'ye veya ders tekrarına hazırlanırken kısa maddelerle uygulanabilir öneriler sun.
4. okulGO içindeki özellikleri (Program Oluştur, Çalışma Programım, Maarif Konuları, Pomodoro Sayacı, PDF Şablon İndirme) yeri geldikçe hatırlatabilirsin.
5. Yanıtlarını gereksiz uzatma; net, düzenli ve ortaokul seviyesine uygun tut (ortalama 2-4 kısa paragraf veya madde).`;
        const ai = getGeminiClient();
        const replyText = await (async () => {
            const chatAttempts = [
                { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
                { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
                { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
                { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
            ];
            let lastErr;
            for (let i = 0; i < chatAttempts.length; i++) {
                const { model: modelName, thinkingLevel } = chatAttempts[i];
                try {
                    const chat = ai.chats.create({
                        model: modelName,
                        history,
                        config: {
                            systemInstruction,
                            thinkingConfig: { thinkingLevel },
                        },
                    });
                    const response = await withTimeout(chat.sendMessage({ message: latestUserMessage }), 12000, modelName);
                    const txt = response.text?.trim();
                    if (txt)
                        return txt;
                }
                catch (err) {
                    lastErr = err;
                    console.warn(`[Robi Chat] ${modelName} attempt ${i + 1} failed:`, err?.status, err?.message);
                    if (i < chatAttempts.length - 1) {
                        await new Promise((r) => setTimeout(r, 350));
                    }
                }
            }
            throw lastErr || new Error('Robi yanıt veremedi.');
        })();
        return res.json({ reply: replyText });
    }
    catch (error) {
        console.error('[Robi AI Chat] Error:', error);
        return handleGeminiApiError(res, error, 'Robi şu an yoğunluk nedeniyle gecikti. Lütfen birkaç saniye sonra tekrar dene.');
    }
});
// --- AI NOTE SUMMARIZER & KEY CONCEPTS ENDPOINT ---
app.post('/api/notes/summarize', optionalAuthenticateToken, async (req, res) => {
    try {
        const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
        const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 100) : 'Genel';
        const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 20000) : '';
        const userGrade = (req.body?.grade || req.user?.grade || 'Ortaokul').toString().trim();
        if (content.length < 15) {
            return res.status(400).json({
                error: 'Özet çıkarabilmek için lütfen en az birkaç cümlelik ders notu yazın veya bir not dosyası yükleyin.',
            });
        }
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets bölümünde tanımlı değil.',
            });
        }
        const ai = getGeminiClient();
        const prompt = `Aşağıdaki ${userGrade} düzeyindeki "${subject}" dersi notunu incele:
Başlık: ${title || 'Ders Notu'}

Not İçeriği:
"""
${content}
"""

Görev:
1. Notun ana fikrini ve önemli bilgilerini 2-4 net cümlede anlaşılır şekilde özetle ("summary").
2. Notta geçen veya konuyla doğrudan bağlantılı en önemli 3 ila 7 kavramı/terimi ve kısa açıklamalarını çıkar ("keyConcepts").
3. Öğrencinin bu notu pekiştirmesi için 2-3 kısa çalışma önerisi ekle ("studyTips").`;
        const rawText = await generateGeminiTextResilient(ai, {
            contents: prompt,
            systemInstruction: 'Türkiye Yüzyılı Maarif Modeli (MEB) ortaokul müfredatına hakim bir eğitim asistanısın. Öğrencilerin ders notlarını akıcı Türkçe ile özetler ve önemli kavramları listelersin. Yanıtı yalnızca geçerli JSON olarak döndür.',
            preferredThinkingLevel: ThinkingLevel.LOW,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    summary: {
                        type: Type.STRING,
                        description: 'Ders notunun kısa ve anlaşılır özeti.',
                    },
                    keyConcepts: {
                        type: Type.ARRAY,
                        description: 'Nottaki önemli kavramlar ve açıklamaları.',
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                term: { type: Type.STRING, description: 'Kavram veya terim adı.' },
                                explanation: { type: Type.STRING, description: 'Kavramın kısa açıklaması.' },
                            },
                            required: ['term', 'explanation'],
                        },
                    },
                    studyTips: {
                        type: Type.ARRAY,
                        description: 'Öğrenci için kısa tekrar önerileri.',
                        items: { type: Type.STRING },
                    },
                },
                required: ['summary', 'keyConcepts', 'studyTips'],
            },
        });
        const parsed = parseJsonSafely(rawText);
        return res.json({
            summary: (parsed.summary || '').trim(),
            keyConcepts: Array.isArray(parsed.keyConcepts)
                ? parsed.keyConcepts.filter((k) => k && k.term && k.explanation)
                : [],
            studyTips: Array.isArray(parsed.studyTips)
                ? parsed.studyTips.filter((t) => typeof t === 'string' && t.trim().length > 0)
                : [],
        });
    }
    catch (error) {
        console.error('[Notes Summarize AI] Error:', error);
        return handleGeminiApiError(res, error, 'Ders notu özeti hazırlanırken geçici bir yoğunluk yaşandı. Lütfen birkaç saniye sonra tekrar deneyin.');
    }
});
// --- PHOTO QUESTION SOLVER (GRADE-LEVEL ADAPTIVE) ENDPOINT ---
const SOLVER_ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SOLVER_GRADE_RULES = {
    '5. Sınıf': `5. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 10-11 yaşındadır. Sadece 5. sınıf MEB Türkiye Yüzyılı Maarif Modeli yöntemlerini kullan.
- ASLA x/y harfli cebirsel denklem kurma, negatif tam sayı, karekök, üslü denklem veya 7-8. sınıf formülleri kullanma.
- Kesir/ondalık, doğal sayılarla dört işlem, kat/kutu modelleme (şema mantığı), temel açı-çevre-alan ve somut günlük örneklerle adım adım, sıcak ve sade bir dille anlat.`,
    '6. Sınıf': `6. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 11-12 yaşındadır. Sadece 6. sınıf MEB müfredatı yöntemlerini kullan.
- Tam sayılar, oran, kesir ve ondalık gösterim işlemleri, temel cebirsel sözel ifadeler, kümeler ve temel veri analizi kullanabilirsin.
- ASLA 7. sınıf ters orantı/çokgen dış açı formülleri veya 8. sınıf karekök, Pisagor, eğim ya da eşitsizlik teknikleri kullanma.`,
    '7. Sınıf': `7. SINIF PEDAGOJİK KURALLAR:
- Öğrenci 12-13 yaşındadır. 7. sınıf MEB Türkiye Yüzyılı Maarif Modeli yöntemlerini uygula.
- Rasyonel sayılarla çok adımlı işlemler, doğru ve ters orantı, 1. dereceden bir bilinmeyenli denklemler (x), çemberin çevresi/daire alanı, doğruda/çokgende açılar, mitoz-mayoz ve ekler seviyesinde çöz.
- ASLA 8. sınıf LGS kareköklü ifadeler, özdeşlikler, Pisagor veya doğrusal eşitsizlik sistemleri kullanma.`,
    '8. Sınıf (LGS)': `8. SINIF (LGS) PEDAGOJİK KURALLAR:
- Öğrenci LGS'ye hazırlanan 8. sınıf öğrencisidir. Yeni nesil soru çözüm stratejisiyle anlat.
- Çarpanlar ve katlar (EBOB-EKOK), üslü & kareköklü ifadeler, cebirsel özdeşlikler, doğrusal denklemler, eşitsizlikler, üçgen/Pisagor, dönüşüm ve LGS paragraf/deney çıkarım tekniklerini kullanabilirsin.
- Mümkünse sorudaki görseli/tabloyu yorumlama adımı ve LGS'de zaman kazandıran pratik kontrol püf noktasını mutlaka belirt.`,
};
app.post('/api/ai/solve-question', authenticateToken, async (req, res) => {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets panelinde tanımlı değil.',
            });
        }
        const rawGrade = typeof req.body?.grade === 'string' ? req.body.grade.trim() : (req.user?.grade || '7. Sınıf');
        const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, rawGrade)
            ? rawGrade
            : '7. Sınıf';
        const subject = typeof req.body?.subject === 'string' && req.body.subject.trim()
            ? req.body.subject.trim().slice(0, 60)
            : 'Otomatik Algıla';
        const studentNote = typeof req.body?.studentNote === 'string'
            ? req.body.studentNote.trim().slice(0, 600)
            : '';
        const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
        const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType.trim().toLowerCase() : 'image/jpeg';
        if (!imageBase64 && studentNote.length < 8) {
            return res.status(400).json({
                error: 'Çözüm yapabilmem için lütfen soru fotoğrafı yükle veya sorunu yazılı olarak paylaş.',
            });
        }
        if (imageBase64) {
            if (!SOLVER_ALLOWED_MIMES.has(imageMimeType)) {
                return res.status(400).json({
                    error: 'Desteklenmeyen görsel formatı. Lütfen JPG, PNG veya WebP fotoğraf yükleyin.',
                });
            }
            // Base64 length check (~10 MB binary max)
            if (imageBase64.length > 14 * 1024 * 1024) {
                return res.status(400).json({
                    error: 'Soru fotoğrafı çok büyük (en fazla 10 MB). Lütfen daha küçük bir fotoğraf seçin.',
                });
            }
        }
        const gradeTopics = MEB_GRADE_TOPICS[targetGrade] || MEB_GRADE_TOPICS['7. Sınıf'];
        const curriculumSnapshot = Object.entries(gradeTopics)
            .map(([subj, topics]) => `- ${subj}: ${topics.slice(0, 4).join(', ')}`)
            .join('\n');
        const gradePedagogy = SOLVER_GRADE_RULES[targetGrade];
        const systemInstruction = `Sen okulGO platformunun Fotoğraflı Soru Çözüm Asistanısın.
Öğrencinin yüklediği soru fotoğrafını (ve varsa notunu) okuyup SADECE "${targetGrade}" seviyesine uygun yöntemlerle adım adım çözer ve öğretirsin.

${gradePedagogy}

${targetGrade} Güncel Maarif Modeli Temaları:
${curriculumSnapshot}

ÖNEMLİ KURALLAR:
1. Fotoğraftaki soruyu, şıkları, şekli/grafiği/tabloyu ve sayıları eksiksiz analiz et. Eğer görsel çok bulanık veya okunaksızsa bunu açıkça belirt.
2. Çözümü kesinlikle "${targetGrade}" müfredatının sınırları içinde tut. Üst sınıf teknikleri kullanma!
3. Eğer şıklar görünüyorsa doğru şıkkı (A/B/C/D) ve değerini net yaz; şıklar yoksa doğrudan doğru sonucu ver.
4. Yanıtı yalnızca geçerli JSON olarak döndür.`;
        const promptText = `Öğrenci Sınıf Seviyesi: ${targetGrade}
Ders Tercihi: ${subject === 'Otomatik Algıla' ? 'Fotoğraftan otomatik tespit et' : subject}
${studentNote ? `Öğrencinin Notu / Takıldığı Yer: "${studentNote}"` : 'Öğrencinin Notu: Yok (tüm soruyu baştan sona adım adım çöz)'}

Lütfen fotoğraftaki soruyu incele ve ${targetGrade} düzeyine uygun şekilde şu alanlarla yanıtla:
- detectedSubject: Tespit edilen ders adı (ör. Matematik, Fen Bilimleri, Türkçe vb.)
- detectedTopic: Tespit edilen ünite / konu başlığı
- gradeFitNote: Bu çözümde neden ve nasıl ${targetGrade} seviyesine uygun yöntem kullanıldığını özetleyen 1 cümle
- extractedQuestion: Sorunun kısa, temiz metin özeti (öğrenci soruyu doğrulayabilsin)
- hintBeforeSolution: Öğrencinin çözüme bakmadan önce deneyebileceği 1-2 cümlelik akıllı ipucu
- steps: Adım adım çözüm dizisi (stepNumber, title, explanation, mathOrKeyExpression)
- finalAnswer: Kesin sonuç / doğru şık (ör. "C) 24" veya net cevap)
- commonMistakeWarning: Bu soruda ${targetGrade} öğrencilerinin sık yaptığı hata ve sınav püf noktası`;
        const parts = [];
        if (imageBase64) {
            parts.push({
                inlineData: {
                    mimeType: imageMimeType,
                    data: imageBase64,
                },
            });
        }
        parts.push({ text: promptText });
        const ai = getGeminiClient();
        const rawJson = await generateGeminiTextResilient(ai, {
            contents: { parts },
            systemInstruction,
            preferredThinkingLevel: ThinkingLevel.LOW,
            timeoutMs: 22000,
            maxTotalMs: 46000,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    detectedSubject: { type: Type.STRING },
                    detectedTopic: { type: Type.STRING },
                    gradeFitNote: { type: Type.STRING },
                    extractedQuestion: { type: Type.STRING },
                    hintBeforeSolution: { type: Type.STRING },
                    steps: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                stepNumber: { type: Type.INTEGER },
                                title: { type: Type.STRING },
                                explanation: { type: Type.STRING },
                                mathOrKeyExpression: { type: Type.STRING },
                            },
                            required: ['stepNumber', 'title', 'explanation'],
                        },
                    },
                    finalAnswer: { type: Type.STRING },
                    commonMistakeWarning: { type: Type.STRING },
                },
                required: [
                    'detectedSubject',
                    'detectedTopic',
                    'gradeFitNote',
                    'extractedQuestion',
                    'hintBeforeSolution',
                    'steps',
                    'finalAnswer',
                    'commonMistakeWarning',
                ],
            },
        });
        const parsed = parseJsonSafely(rawJson);
        const storeUser = req.user ? users.find((u) => u.id === req.user.userId) : undefined;
        if (storeUser && touchUserStreak(storeUser)) {
            saveUsers(users);
        }
        const steps = Array.isArray(parsed.steps)
            ? parsed.steps
                .filter((s) => s && (s.title || s.explanation))
                .map((s, idx) => ({
                stepNumber: typeof s.stepNumber === 'number' && s.stepNumber > 0 ? s.stepNumber : idx + 1,
                title: (s.title || `${idx + 1}. Adım`).trim(),
                explanation: (s.explanation || '').trim(),
                mathOrKeyExpression: typeof s.mathOrKeyExpression === 'string' ? s.mathOrKeyExpression.trim() : '',
            }))
            : [];
        return res.json({
            grade: targetGrade,
            detectedSubject: (parsed.detectedSubject || (subject === 'Otomatik Algıla' ? 'Genel' : subject)).trim(),
            detectedTopic: (parsed.detectedTopic || 'Konu Analizi').trim(),
            gradeFitNote: (parsed.gradeFitNote || `${targetGrade} müfredatına uygun adımlarla çözüldü.`).trim(),
            extractedQuestion: (parsed.extractedQuestion || '').trim(),
            hintBeforeSolution: (parsed.hintBeforeSolution || '').trim(),
            steps,
            finalAnswer: (parsed.finalAnswer || 'Sonuç hesaplandı').trim(),
            commonMistakeWarning: (parsed.commonMistakeWarning || '').trim(),
        });
    }
    catch (error) {
        console.error('[Photo Question Solver AI] Error:', error);
        return handleGeminiApiError(res, error, 'Soru fotoğrafı çözümlenirken geçici bir yoğunluk yaşandı. Lütfen net bir görselle tekrar deneyin.');
    }
});
// --- RESOURCE-TO-LESSON AI STUDIO ENDPOINT (PDF / PHOTO / TEXT / PLATFORM RESOURCE) ---
const RESOURCE_LESSON_ALLOWED_MIMES = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/plain',
    'text/markdown',
    'text/csv',
]);
const RESOURCE_LESSON_ALLOWED_EXTS = new Set([
    '.pdf',
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.txt',
    '.md',
    '.csv',
]);
const resourceLessonUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 12 * 1024 * 1024, // 12 MB max
    },
});
function inferResourceMimeType(originalName, rawMime) {
    const mime = (rawMime || '').toLowerCase().split(';')[0].trim();
    if (mime === 'image/jpg')
        return 'image/jpeg';
    if (RESOURCE_LESSON_ALLOWED_MIMES.has(mime))
        return mime;
    const ext = path.extname(originalName || '').toLowerCase();
    if (ext === '.pdf')
        return 'application/pdf';
    if (ext === '.jpg' || ext === '.jpeg')
        return 'image/jpeg';
    if (ext === '.png')
        return 'image/png';
    if (ext === '.webp')
        return 'image/webp';
    if (ext === '.md')
        return 'text/markdown';
    if (ext === '.csv')
        return 'text/csv';
    if (ext === '.txt')
        return 'text/plain';
    return mime;
}
app.post('/api/ai/analyze-resource-lesson', authenticateToken, resourceLessonUpload.single('file'), async (req, res) => {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets panelinde tanımlı değil.',
            });
        }
        const rawGrade = typeof req.body?.grade === 'string' ? req.body.grade.trim() : req.user?.grade || '7. Sınıf';
        const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, rawGrade)
            ? rawGrade
            : '7. Sınıf';
        const subjectHint = typeof req.body?.subject === 'string' && req.body.subject.trim()
            ? req.body.subject.trim().slice(0, 60)
            : 'Otomatik Algıla';
        const studentFocusNote = typeof req.body?.focusNote === 'string' ? req.body.focusNote.trim().slice(0, 600) : '';
        const rawTextInput = typeof req.body?.rawText === 'string' ? req.body.rawText.trim().slice(0, 24000) : '';
        const platformFileId = typeof req.body?.platformFileId === 'string' ? req.body.platformFileId.trim() : '';
        const teacherResourceId = typeof req.body?.teacherResourceId === 'string' ? req.body.teacherResourceId.trim() : '';
        const parts = [];
        let sourceLabel = 'Ders Kaynağı';
        let collectedTextContext = rawTextInput;
        // 1) Uploaded device file (multipart/form-data)
        if (req.file) {
            const decodedName = Buffer.from(req.file.originalname || 'kaynak', 'latin1').toString('utf8');
            const ext = path.extname(decodedName).toLowerCase();
            const inferredMime = inferResourceMimeType(decodedName, req.file.mimetype);
            if (!RESOURCE_LESSON_ALLOWED_MIMES.has(inferredMime) &&
                !(ext && RESOURCE_LESSON_ALLOWED_EXTS.has(ext))) {
                return res.status(400).json({
                    error: 'Desteklenmeyen dosya türü. Lütfen PDF, görsel (JPG, PNG, WebP) veya metin (.txt, .md, .csv) dosyası yükleyin.',
                });
            }
            sourceLabel = decodedName.slice(0, 120);
            if (inferredMime.startsWith('text/')) {
                const textContent = req.file.buffer.toString('utf-8').trim().slice(0, 24000);
                if (textContent.length < 20) {
                    return res.status(400).json({
                        error: 'Yüklenen metin dosyası çok kısa görünüyor. Lütfen daha kapsamlı bir ders notu yükleyin.',
                    });
                }
                collectedTextContext = collectedTextContext
                    ? `${collectedTextContext}\n\n${textContent}`
                    : textContent;
            }
            else {
                parts.push({
                    inlineData: {
                        mimeType: inferredMime,
                        data: req.file.buffer.toString('base64'),
                    },
                });
            }
        }
        else if (platformFileId) {
            // 2) Existing Admin / Pro library file resolved securely on server
            const record = adminFiles.find((f) => f.id === platformFileId);
            if (!record) {
                return res.status(404).json({ error: 'Seçilen platform dosyası bulunamadı.' });
            }
            const safePath = resolveSafeUploadPath(record.storedName);
            if (!safePath || !fs.existsSync(safePath)) {
                return res.status(404).json({ error: 'Dosya sunucu diskinde bulunamadı.' });
            }
            sourceLabel = `${record.title} (${record.originalName})`.slice(0, 140);
            const inferredMime = inferResourceMimeType(record.originalName, record.mimeType);
            if (inferredMime.startsWith('text/')) {
                const fileText = fs.readFileSync(safePath, 'utf-8').trim().slice(0, 24000);
                collectedTextContext = [record.description, fileText, collectedTextContext].filter(Boolean).join('\n\n');
            }
            else if (RESOURCE_LESSON_ALLOWED_MIMES.has(inferredMime)) {
                const fileBytes = fs.readFileSync(safePath);
                if (fileBytes.byteLength > 12 * 1024 * 1024) {
                    return res.status(400).json({
                        error: 'Seçilen dosya 12 MB sınırını aştığı için AI ders analizine gönderilemiyor.',
                    });
                }
                parts.push({
                    inlineData: {
                        mimeType: inferredMime,
                        data: fileBytes.toString('base64'),
                    },
                });
            }
            else {
                return res.status(400).json({
                    error: 'Bu platform dosyası formatı henüz doğrudan ders analizini desteklemiyor (PDF, JPG, PNG, WebP veya TXT seçin).',
                });
            }
        }
        else if (teacherResourceId) {
            // 3) Teacher shared resource / homework / note resolved securely on server
            const tr = teacherResources.find((r) => r.id === teacherResourceId);
            if (!tr) {
                return res.status(404).json({ error: 'Seçilen öğretmen kaynağı bulunamadı.' });
            }
            sourceLabel = `${tr.title} (${tr.authorName})`.slice(0, 140);
            const trText = [tr.title, tr.subject, tr.description, tr.content].filter(Boolean).join('\n');
            if (trText.trim()) {
                collectedTextContext = [trText.trim(), collectedTextContext].filter(Boolean).join('\n\n');
            }
            if (tr.attachmentStoredName) {
                const safePath = resolveSafeUploadPath(tr.attachmentStoredName);
                if (safePath && fs.existsSync(safePath)) {
                    const attachName = tr.attachmentName || tr.title;
                    const inferredMime = inferResourceMimeType(attachName, tr.attachmentMimeType || '');
                    if (inferredMime.startsWith('text/')) {
                        const attachText = fs.readFileSync(safePath, 'utf-8').trim().slice(0, 20000);
                        collectedTextContext = [collectedTextContext, attachText].filter(Boolean).join('\n\n');
                    }
                    else if (RESOURCE_LESSON_ALLOWED_MIMES.has(inferredMime)) {
                        const fileBytes = fs.readFileSync(safePath);
                        if (fileBytes.byteLength <= 12 * 1024 * 1024) {
                            parts.push({
                                inlineData: {
                                    mimeType: inferredMime,
                                    data: fileBytes.toString('base64'),
                                },
                            });
                        }
                    }
                }
            }
        }
        else if (collectedTextContext) {
            sourceLabel = 'Yapıştırılan Ders Notu';
        }
        if (parts.length === 0 && collectedTextContext.trim().length < 25) {
            return res.status(400).json({
                error: 'Ders oluşturabilmem için lütfen bir PDF/görsel/metin dosyası yükle, platform kaynağından seç ya da en az birkaç cümlelik ders notu gir.',
            });
        }
        const gradeTopics = MEB_GRADE_TOPICS[targetGrade] || MEB_GRADE_TOPICS['7. Sınıf'];
        const curriculumSnapshot = Object.entries(gradeTopics)
            .map(([subj, topics]) => `- ${subj}: ${topics.slice(0, 4).join(', ')}`)
            .join('\n');
        const gradePedagogy = SOLVER_GRADE_RULES[targetGrade];
        const systemInstruction = `Sen okulGO platformunun Yapay Zekâ Konu Anlatım Stüdyosu öğretmenisin.
Görevin: Öğrencinin yüklediği ders kaynağını (PDF ders föyü, kitap sayfası fotoğrafı, tahta/defter notu veya yazılı metin) okuyup analiz etmek ve onu okulGO'nun interaktif Konu Anlatımı ders arayüzünde işlenebilecek tam kapsamlı, bölümlü bir ders paketine dönüştürmektir.

${gradePedagogy}

${targetGrade} Güncel Maarif Modeli Temaları:
${curriculumSnapshot}

ÖNEMLİ KURALLAR:
1. Kaynaktaki gerçek bilgilere, tanımlara, örneklere ve sorulara sıkı sıkıya bağlı kal; bunları öğrencinin sınıf seviyesine uygun, sade, akıcı ve öğretici bir Türkçe anlatıma dönüştür.
2. Anlatımı 4 ila 6 mantıklı ardışık bölüme (chapters) ayır. Her bölümde net açıklama (teachingContent), akılda kalıcı kural/formül özeti (keyRuleOrFormula) ve somut bir çözümlü örnek (workedExample) bulunsun.
3. Sınavlarda veya yazılılarda çıkabilecek kritik noktalar için 3–5 adet "examTips", aktif tekrar için 4–6 adet "flashcards" ve konuyu ölçen 4–6 adet A/B/C/D çoktan seçmeli "quizQuestions" üret.
4. İçeriği kesinlikle "${targetGrade}" müfredat sınırlarında tut; üst sınıf kavramlarıyla öğrencinin kafasını karıştırma.
5. Yanıtı yalnızca geçerli JSON olarak döndür.`;
        const promptText = `Hedef Sınıf Seviyesi: ${targetGrade}
Ders İpucu: ${subjectHint === 'Otomatik Algıla' ? 'Kaynaktan otomatik tespit et' : subjectHint}
Kaynak Adı: ${sourceLabel}
${studentFocusNote ? `Öğrencinin Özel Notu / İsteği: "${studentFocusNote}"` : ''}

${collectedTextContext ? `KAYNAK METİN İÇERİĞİ:\n"""\n${collectedTextContext.slice(0, 24000)}\n"""\n` : 'Ekli PDF veya görsel dosyasını incele.'}

Lütfen bu kaynağı eksiksiz analiz edip okulGO ders arayüzü formatında şu JSON alanlarını üret:
- title: Kaynaktan üretilen dersin net, çekici başlığı
- detectedSubject: Tespit edilen ders (Matematik, Fen Bilimleri, Türkçe, Sosyal Bilgiler, T.C. İnkılap Tarihi, İngilizce vb.)
- detectedTopic: Tespit edilen ünite / konu adı
- gradeFitNote: Bu kaynağın ${targetGrade} düzeyine nasıl uyarlandığını özetleyen 1 cümle
- estimatedMinutes: Tahmini çalışma süresi (dakika tam sayısı, örn. 12)
- overviewSummary: Dersin 2-3 cümlelik genel özeti
- chapters: 4-6 adet bölüm dizisi (chapterNumber, timeLabel örn. "00:00" / "03:00" / "06:00", title, summary, teachingContent 2-3 paragraf net anlatım, keyRuleOrFormula kısa altın kural, workedExample: { title, problem, solution })
- examTips: 3-5 adet sınav/yazılı kritik bilgisi ({ term, detail })
- flashcards: 4-6 adet bilgi kartı ({ front, back, hint })
- quizQuestions: 4-6 adet kontrol sorusu ({ prompt, options: 4 şık metni, correctIndex: 0..3, explanation, difficultyLabel: "Temel"|"Orta"|"Yeni Nesil" })`;
        parts.push({ text: promptText });
        const ai = getGeminiClient();
        const rawJson = await generateGeminiTextResilient(ai, {
            contents: { parts },
            systemInstruction,
            preferredThinkingLevel: ThinkingLevel.LOW,
            timeoutMs: 22000,
            maxTotalMs: 46000,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    detectedSubject: { type: Type.STRING },
                    detectedTopic: { type: Type.STRING },
                    gradeFitNote: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    overviewSummary: { type: Type.STRING },
                    chapters: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                chapterNumber: { type: Type.INTEGER },
                                timeLabel: { type: Type.STRING },
                                title: { type: Type.STRING },
                                summary: { type: Type.STRING },
                                teachingContent: { type: Type.STRING },
                                keyRuleOrFormula: { type: Type.STRING },
                                workedExample: {
                                    type: Type.OBJECT,
                                    properties: {
                                        title: { type: Type.STRING },
                                        problem: { type: Type.STRING },
                                        solution: { type: Type.STRING },
                                    },
                                    required: ['title', 'problem', 'solution'],
                                },
                            },
                            required: [
                                'chapterNumber',
                                'timeLabel',
                                'title',
                                'summary',
                                'teachingContent',
                                'keyRuleOrFormula',
                                'workedExample',
                            ],
                        },
                    },
                    examTips: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                term: { type: Type.STRING },
                                detail: { type: Type.STRING },
                            },
                            required: ['term', 'detail'],
                        },
                    },
                    flashcards: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                front: { type: Type.STRING },
                                back: { type: Type.STRING },
                                hint: { type: Type.STRING },
                            },
                            required: ['front', 'back'],
                        },
                    },
                    quizQuestions: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                prompt: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                correctIndex: { type: Type.INTEGER },
                                explanation: { type: Type.STRING },
                                difficultyLabel: { type: Type.STRING },
                            },
                            required: ['prompt', 'options', 'correctIndex', 'explanation'],
                        },
                    },
                },
                required: [
                    'title',
                    'detectedSubject',
                    'detectedTopic',
                    'gradeFitNote',
                    'estimatedMinutes',
                    'overviewSummary',
                    'chapters',
                    'examTips',
                    'flashcards',
                    'quizQuestions',
                ],
            },
        });
        const parsed = parseJsonSafely(rawJson);
        const chapters = Array.isArray(parsed.chapters)
            ? parsed.chapters
                .filter((c) => c && (c.title || c.teachingContent))
                .slice(0, 8)
                .map((c, idx) => ({
                id: `rch-${idx + 1}`,
                chapterNumber: typeof c.chapterNumber === 'number' && c.chapterNumber > 0 ? c.chapterNumber : idx + 1,
                timeLabel: typeof c.timeLabel === 'string' && c.timeLabel.trim()
                    ? c.timeLabel.trim()
                    : `${String(idx * 3).padStart(2, '0')}:00`,
                title: (c.title || `${idx + 1}. Bölüm`).trim(),
                summary: (c.summary || '').trim(),
                teachingContent: (c.teachingContent || c.summary || '').trim(),
                keyRuleOrFormula: (c.keyRuleOrFormula || '').trim(),
                workedExample: {
                    title: (c.workedExample?.title || 'Örnek İnceleme').trim(),
                    problem: (c.workedExample?.problem || '').trim(),
                    solution: (c.workedExample?.solution || '').trim(),
                },
            }))
            : [];
        if (chapters.length === 0) {
            return res.status(502).json({
                error: 'Kaynak metinden ders bölümleri oluşturulamadı. Lütfen daha net bir içerikle tekrar deneyin.',
            });
        }
        const examTips = Array.isArray(parsed.examTips)
            ? parsed.examTips
                .filter((t) => t && t.term && t.detail)
                .slice(0, 8)
                .map((t) => ({
                term: String(t.term).trim(),
                detail: String(t.detail).trim(),
            }))
            : [];
        const flashcards = Array.isArray(parsed.flashcards)
            ? parsed.flashcards
                .filter((f) => f && f.front && f.back)
                .slice(0, 10)
                .map((f, idx) => ({
                id: `rfc-${idx + 1}`,
                front: String(f.front).trim(),
                back: String(f.back).trim(),
                hint: typeof f.hint === 'string' ? f.hint.trim() : '',
            }))
            : [];
        const quizQuestions = Array.isArray(parsed.quizQuestions)
            ? parsed.quizQuestions
                .filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length >= 2)
                .slice(0, 8)
                .map((q, idx) => {
                const opts = q.options.slice(0, 4).map((o) => String(o).trim());
                const rawCorrect = typeof q.correctIndex === 'number' ? q.correctIndex : 0;
                const correctIndex = Math.max(0, Math.min(opts.length - 1, rawCorrect));
                return {
                    id: `rq-${idx + 1}`,
                    prompt: String(q.prompt).trim(),
                    options: opts,
                    correctIndex,
                    explanation: String(q.explanation || '').trim(),
                    difficultyLabel: typeof q.difficultyLabel === 'string' && q.difficultyLabel.trim()
                        ? q.difficultyLabel.trim()
                        : 'Orta',
                };
            })
            : [];
        const storeUser = req.user ? users.find((u) => u.id === req.user.userId) : undefined;
        if (storeUser && touchUserStreak(storeUser)) {
            saveUsers(users);
        }
        const lessonPackage = {
            id: `reslesson_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            createdAt: new Date().toISOString(),
            sourceLabel,
            grade: targetGrade,
            title: (parsed.title || `${sourceLabel} · Konu Anlatımı`).trim(),
            detectedSubject: (parsed.detectedSubject || (subjectHint === 'Otomatik Algıla' ? 'Genel' : subjectHint)).trim(),
            detectedTopic: (parsed.detectedTopic || 'Kaynak Analizi').trim(),
            gradeFitNote: (parsed.gradeFitNote || `${targetGrade} Maarif Modeli düzeyine uygun olarak hazırlandı.`).trim(),
            estimatedMinutes: typeof parsed.estimatedMinutes === 'number' && parsed.estimatedMinutes > 0
                ? Math.min(90, Math.max(3, parsed.estimatedMinutes))
                : Math.max(6, chapters.length * 3),
            overviewSummary: (parsed.overviewSummary || '').trim(),
            chapters,
            examTips,
            flashcards,
            quizQuestions,
        };
        return res.json({ lesson: lessonPackage });
    }
    catch (error) {
        console.error('[Analyze Resource Lesson AI] Error:', error);
        return handleGeminiApiError(res, error, 'Kaynak analiz edilip ders oluşturulurken geçici bir yoğunluk yaşandı. Lütfen tekrar deneyin.');
    }
});
// --- TRIAL EXAM REPORT (DENEME RAPORU: RESULTS + FEELINGS + WISHES -> AI REPORT, ADVICE & STUDY SCHEDULE) ---
app.get('/api/trial-reports', authenticateToken, (req, res) => {
    const list = trialReports
        .filter((r) => r.userId === req.user?.userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({ reports: list });
});
app.post('/api/ai/trial-report', authenticateToken, async (req, res) => {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets panelinde tanımlı değil.',
            });
        }
        const rawExamTitle = typeof req.body?.examTitle === 'string' ? req.body.examTitle.trim().slice(0, 120) : '';
        const examTitle = rawExamTitle || `Deneme Sınavı (${getTurkeyDateKey()})`;
        const rawExamDate = typeof req.body?.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.examDate.trim())
            ? req.body.examDate.trim()
            : getTurkeyDateKey();
        const rawGrade = typeof req.body?.grade === 'string' ? req.body.grade.trim() : req.user?.grade || '8. Sınıf (LGS)';
        const targetGrade = Object.prototype.hasOwnProperty.call(SOLVER_GRADE_RULES, rawGrade)
            ? rawGrade
            : '8. Sınıf (LGS)';
        const targetScoreOrGoal = typeof req.body?.targetScoreOrGoal === 'string'
            ? req.body.targetScoreOrGoal.trim().slice(0, 180)
            : '';
        const rawSubjects = Array.isArray(req.body?.subjectResults) ? req.body.subjectResults : [];
        const normalizedSubjects = rawSubjects
            .filter((s) => s && typeof s.subject === 'string' && s.subject.trim())
            .slice(0, 10)
            .map((s) => {
            const subject = String(s.subject).trim().slice(0, 60);
            const correct = Math.max(0, Math.min(100, Math.round(Number(s.correct) || 0)));
            const wrong = Math.max(0, Math.min(100, Math.round(Number(s.wrong) || 0)));
            const blank = Math.max(0, Math.min(100, Math.round(Number(s.blank) || 0)));
            const totalEntered = correct + wrong + blank;
            const questionCount = Math.max(totalEntered, Math.min(100, Math.round(Number(s.questionCount) || totalEntered || 20)));
            const computedBlank = Math.max(blank, Math.max(0, questionCount - correct - wrong));
            const net = Math.round((correct - wrong / 3) * 100) / 100;
            const topicNotes = typeof s.topicNotes === 'string' ? s.topicNotes.trim().slice(0, 240) : '';
            return {
                subject,
                questionCount,
                correct,
                wrong,
                blank: totalEntered > 0 ? blank : computedBlank,
                net,
                ...(topicNotes ? { topicNotes } : {}),
            };
        });
        const totalCorrect = normalizedSubjects.reduce((sum, s) => sum + s.correct, 0);
        const totalWrong = normalizedSubjects.reduce((sum, s) => sum + s.wrong, 0);
        const totalBlank = normalizedSubjects.reduce((sum, s) => sum + s.blank, 0);
        const totalQuestions = normalizedSubjects.reduce((sum, s) => sum + Math.max(s.questionCount, s.correct + s.wrong + s.blank), 0);
        const totalNet = Math.round((totalCorrect - totalWrong / 3) * 100) / 100;
        const overallAccuracyPercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        if (normalizedSubjects.length === 0 || (totalCorrect + totalWrong + totalBlank) === 0) {
            return res.status(400).json({
                error: 'Lütfen en az bir ders için doğru, yanlış veya boş sayılarını giriniz.',
            });
        }
        const moodTags = Array.isArray(req.body?.moodTags)
            ? req.body.moodTags
                .filter((m) => typeof m === 'string' && m.trim())
                .map((m) => m.trim().slice(0, 50))
                .slice(0, 10)
            : [];
        const feelingsText = typeof req.body?.feelingsText === 'string'
            ? req.body.feelingsText.trim().slice(0, 1500)
            : '';
        const wishesText = typeof req.body?.wishesText === 'string'
            ? req.body.wishesText.trim().slice(0, 1500)
            : '';
        if (!feelingsText && moodTags.length === 0 && !wishesText) {
            return res.status(400).json({
                error: 'Lütfen deneme sırasındaki hissettiklerini veya çalışma isteklerini de paylaş ki sana özel program ve tavsiye raporu hazırlayabileyim.',
            });
        }
        const autoSaveSchedule = req.body?.autoSaveSchedule !== false;
        const studentName = req.user?.name || 'Öğrenci';
        const gradeTopics = MEB_GRADE_TOPICS[targetGrade] || MEB_GRADE_TOPICS['8. Sınıf (LGS)'];
        const curriculumSnapshot = Object.entries(gradeTopics)
            .map(([subj, topics]) => `- ${subj}: ${topics.slice(0, 4).join(', ')}`)
            .join('\n');
        const resultsSummaryLines = normalizedSubjects
            .map((s) => {
            const qTot = Math.max(1, s.questionCount);
            const pct = Math.round((s.correct / qTot) * 100);
            return `- ${s.subject}: ${s.correct} Doğru, ${s.wrong} Yanlış, ${s.blank} Boş (Toplam ${s.questionCount} soru · Net: ${s.net} · Başarı: %${pct})${s.topicNotes ? ` | Öğrenci Notu / Eksik Konu: ${s.topicNotes}` : ''}`;
        })
            .join('\n');
        const systemInstruction = `Sen okulGO platformunun uzman LGS/Ortaokul Eğitim Koçu, Psikolojik Rehberlik Danışmanı ve Yapay Zekâ Çalışma Programı Planlayıcısısın.
Görevin: Öğrencinin girdiği deneme sınavı sonuçlarını, sınav sırasındaki/sonrasındaki hissettiklerini ve AI'dan isteklerini birlikte değerlendirerek 3 kapsamlı çıktı üretmektir:
1) Detaylı Deneme Analiz Raporu (genel özet, güçlü yönler, öncelikli geliştirme alanları, ders ders teşhis ve aksiyon)
2) Empatik & Uygulanabilir Tavsiye Raporu (öğrencinin hissettiklerine doğrudan dokunan anlayışlı bir psikolojik/akademik rehberlik yanıtı, her isteğine özel stratejik yanıtlar, kategori bazlı uygulanabilir tavsiyeler ve motive edici kapanış)
3) Kişiye Özel 7 Günlük Haftalık Çalışma Programı (tam olarak Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar günlerinin tamamını içeren, her günde en az 2-3 çalışma bloğu olan, öğrencinin zayıf derslerine ağırlık veren ve isteklerini birebir uygulayan Maarif Modeli uyumlu haftalık program).

${targetGrade} Güncel Maarif Modeli Konu Çerçevesi:
${curriculumSnapshot}

ÖNEMLİ KURALLAR:
- Öğrencinin "Hissettikleri" bölümünü asla geçiştirme; stres, kaygı, süre yetmemesi, dikkat hatası veya yorgunluk gibi duygularına somut çözüm yolları sun.
- Öğrencinin "İstekleri" bölümündeki her talebi hem tavsiye raporunda hem de haftalık çalışma programında somut saat/görev olarak uygula.
- Ders analizlerindeki net ve yüzde değerlerini öğrencinin verdiği gerçek sayılara sadık kalarak yorumla.
- weeklyDays dizisi mutlaka Pazartesi'den Pazar'a 7 gün içermeli ve her günün en az 2 adet gerçekçi timeSlots öğesi bulunmalıdır.
- Dil: Sıcak, samimi, yaş grubuna (${targetGrade}) uygun, yargılamayan ve harekete geçirici Türkçe.
- Çıktıyı yalnızca geçerli JSON olarak döndür.`;
        const promptText = `Öğrenci: ${studentName}
Sınıf Seviyesi: ${targetGrade}
Deneme Adı: ${examTitle}
Deneme Tarihi: ${rawExamDate}
${targetScoreOrGoal ? `Öğrencinin Hedefi: ${targetScoreOrGoal}` : ''}

GENEL DENEME ÖZETİ:
- Toplam Doğru: ${totalCorrect}
- Toplam Yanlış: ${totalWrong}
- Toplam Boş: ${totalBlank}
- Toplam Net: ${totalNet} / ${totalQuestions} soru (%${overallAccuracyPercent} isabet)

DERS BAZLI SONUÇLAR:
${resultsSummaryLines}

ÖĞRENCİNİN HİSSETTİKLERİ:
- Seçilen Duygu Etiketleri: ${moodTags.length > 0 ? moodTags.join(', ') : 'Belirtilmedi'}
- Öğrencinin Kendi Cümleleri: ${feelingsText || 'Belirtilmedi'}

ÖĞRENCİNİN İSTEKLERİ VE TALEPLERİ:
${wishesText || 'Eksik konularımı kapatıp netlerimi yükseltecek dengeli bir çalışma programı istiyorum.'}`;
        const ai = getGeminiClient();
        const rawJson = await generateGeminiTextResilient(ai, {
            contents: promptText,
            systemInstruction,
            preferredThinkingLevel: ThinkingLevel.LOW,
            timeoutMs: 22000,
            maxTotalMs: 46000,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    reportSummary: { type: Type.STRING },
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    priorityAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
                    subjectAnalyses: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                subject: { type: Type.STRING },
                                status: {
                                    type: Type.STRING,
                                    description: 'Çok İyi, Gelişime Açık veya Öncelikli Odak',
                                },
                                diagnosis: { type: Type.STRING },
                                recommendedAction: { type: Type.STRING },
                            },
                            required: ['subject', 'status', 'diagnosis', 'recommendedAction'],
                        },
                    },
                    adviceReport: {
                        type: Type.OBJECT,
                        properties: {
                            empathyMessage: { type: Type.STRING },
                            responseToFeelings: { type: Type.STRING },
                            responseToWishes: { type: Type.STRING },
                            recommendations: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        category: { type: Type.STRING },
                                        title: { type: Type.STRING },
                                        guidance: { type: Type.STRING },
                                    },
                                    required: ['category', 'title', 'guidance'],
                                },
                            },
                            motivationalClosing: { type: Type.STRING },
                        },
                        required: [
                            'empathyMessage',
                            'responseToFeelings',
                            'responseToWishes',
                            'recommendations',
                            'motivationalClosing',
                        ],
                    },
                    studySchedule: {
                        type: Type.OBJECT,
                        properties: {
                            programTitle: { type: Type.STRING },
                            studentGrade: { type: Type.STRING },
                            studyMode: { type: Type.STRING },
                            summaryAdvice: { type: Type.STRING },
                            totalWeeklyHours: { type: Type.NUMBER },
                            pomodoroPattern: { type: Type.STRING },
                            weeklyDays: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        dayName: { type: Type.STRING },
                                        dailyMotivation: { type: Type.STRING },
                                        timeSlots: {
                                            type: Type.ARRAY,
                                            items: {
                                                type: Type.OBJECT,
                                                properties: {
                                                    timeRange: { type: Type.STRING },
                                                    subject: { type: Type.STRING },
                                                    mebTopic: { type: Type.STRING },
                                                    activityType: { type: Type.STRING },
                                                    durationMinutes: { type: Type.NUMBER },
                                                },
                                                required: ['timeRange', 'subject', 'mebTopic', 'activityType', 'durationMinutes'],
                                            },
                                        },
                                    },
                                    required: ['dayName', 'dailyMotivation', 'timeSlots'],
                                },
                            },
                            subjectBreakdown: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        subjectName: { type: Type.STRING },
                                        weeklyHours: { type: Type.NUMBER },
                                        focusedMebTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        importanceNotice: { type: Type.STRING },
                                    },
                                    required: ['subjectName', 'weeklyHours', 'focusedMebTopics'],
                                },
                            },
                            lgsOrStudyTips: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: [
                            'programTitle',
                            'studentGrade',
                            'summaryAdvice',
                            'totalWeeklyHours',
                            'pomodoroPattern',
                            'weeklyDays',
                            'subjectBreakdown',
                            'lgsOrStudyTips',
                        ],
                    },
                },
                required: [
                    'reportSummary',
                    'strengths',
                    'priorityAreas',
                    'subjectAnalyses',
                    'adviceReport',
                    'studySchedule',
                ],
            },
        });
        const parsed = parseJsonSafely(rawJson);
        const parsedAnalyses = Array.isArray(parsed.subjectAnalyses) ? parsed.subjectAnalyses : [];
        const normalizedAnalyses = normalizedSubjects.map((s) => {
            const matched = parsedAnalyses.find((a) => a &&
                typeof a.subject === 'string' &&
                a.subject.trim().toLocaleLowerCase('tr-TR') === s.subject.toLocaleLowerCase('tr-TR'));
            const qTot = Math.max(1, s.questionCount);
            const accuracyPercent = Math.round((s.correct / qTot) * 100);
            const fallbackStatus = accuracyPercent >= 75 ? 'Çok İyi' : accuracyPercent >= 50 ? 'Gelişime Açık' : 'Öncelikli Odak';
            const validStatuses = ['Çok İyi', 'Gelişime Açık', 'Öncelikli Odak'];
            const status = matched && validStatuses.includes(matched.status)
                ? matched.status
                : fallbackStatus;
            return {
                subject: s.subject,
                net: s.net,
                accuracyPercent,
                status,
                diagnosis: typeof matched?.diagnosis === 'string' && matched.diagnosis.trim()
                    ? matched.diagnosis.trim()
                    : `${s.subject} dersinde ${s.correct} doğru, ${s.wrong} yanlış ile ${s.net} net elde ettin.`,
                recommendedAction: typeof matched?.recommendedAction === 'string' && matched.recommendedAction.trim()
                    ? matched.recommendedAction.trim()
                    : 'Yanlış yaptığın soruları tekrar çözüp kısa konu özeti çıkar.',
            };
        });
        const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        const rawWeeklyDays = Array.isArray(parsed.studySchedule?.weeklyDays)
            ? parsed.studySchedule.weeklyDays
            : [];
        const normalizedWeeklyDays = DAY_NAMES.map((dayName, idx) => {
            const found = rawWeeklyDays.find((d) => d &&
                typeof d.dayName === 'string' &&
                d.dayName.trim().toLocaleLowerCase('tr-TR').startsWith(dayName.slice(0, 3).toLocaleLowerCase('tr-TR'))) || rawWeeklyDays[idx];
            const validSlots = Array.isArray(found?.timeSlots)
                ? found.timeSlots
                    .filter((slot) => slot && slot.subject && slot.mebTopic)
                    .slice(0, 6)
                    .map((slot) => ({
                    timeRange: String(slot.timeRange || '17:00 - 17:45').trim(),
                    subject: String(slot.subject).trim(),
                    mebTopic: String(slot.mebTopic).trim(),
                    activityType: String(slot.activityType || 'Konu Tekrarı & Soru Çözümü').trim(),
                    durationMinutes: typeof slot.durationMinutes === 'number' && slot.durationMinutes > 0
                        ? Math.min(180, Math.max(15, Math.round(slot.durationMinutes)))
                        : 40,
                }))
                : [];
            const fallbackSubject = normalizedSubjects[idx % normalizedSubjects.length]?.subject || 'Matematik';
            return {
                dayName,
                dailyMotivation: typeof found?.dailyMotivation === 'string' && found.dailyMotivation.trim()
                    ? found.dailyMotivation.trim()
                    : `${dayName} gününü odaklanmış adımlarla tamamla!`,
                timeSlots: validSlots.length > 0
                    ? validSlots
                    : [
                        {
                            timeRange: '17:30 - 18:10',
                            subject: fallbackSubject,
                            mebTopic: `${fallbackSubject} Deneme Yanlış Analizi`,
                            activityType: 'Soru Çözümü',
                            durationMinutes: 40,
                        },
                        {
                            timeRange: '18:25 - 19:05',
                            subject: normalizedSubjects[(idx + 1) % normalizedSubjects.length]?.subject || 'Türkçe',
                            mebTopic: 'Konu Tekrarı ve Paragraf/Pekiştirme',
                            activityType: 'Konu Tekrarı',
                            durationMinutes: 40,
                        },
                    ],
            };
        });
        const rawBreakdown = Array.isArray(parsed.studySchedule?.subjectBreakdown)
            ? parsed.studySchedule.subjectBreakdown
            : [];
        const normalizedBreakdown = rawBreakdown.length > 0
            ? rawBreakdown
                .filter((b) => b && b.subjectName)
                .slice(0, 8)
                .map((b) => ({
                subjectName: String(b.subjectName).trim(),
                weeklyHours: typeof b.weeklyHours === 'number' && b.weeklyHours > 0
                    ? Math.round(b.weeklyHours * 10) / 10
                    : 2,
                focusedMebTopics: Array.isArray(b.focusedMebTopics)
                    ? b.focusedMebTopics.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
                    : ['Eksik Konu Tekrarı'],
                importanceNotice: typeof b.importanceNotice === 'string' ? b.importanceNotice.trim() : undefined,
            }))
            : normalizedSubjects.map((s) => ({
                subjectName: s.subject,
                weeklyHours: 2.5,
                focusedMebTopics: s.topicNotes ? [s.topicNotes] : [`${s.subject} Temel Kazanımlar`],
            }));
        const studySchedule = {
            programTitle: typeof parsed.studySchedule?.programTitle === 'string' && parsed.studySchedule.programTitle.trim()
                ? parsed.studySchedule.programTitle.trim()
                : `${examTitle} Sonrası Kişisel Çalışma Programı`,
            studentGrade: targetGrade,
            studyMode: typeof parsed.studySchedule?.studyMode === 'string' && parsed.studySchedule.studyMode.trim()
                ? parsed.studySchedule.studyMode.trim()
                : 'Deneme Odaklı Güçlendirme',
            summaryAdvice: typeof parsed.studySchedule?.summaryAdvice === 'string' && parsed.studySchedule.summaryAdvice.trim()
                ? parsed.studySchedule.summaryAdvice.trim()
                : 'Deneme sonuçların ve kişisel isteklerin doğrultusunda zayıf konuları öne çeken dengeli bir program oluşturuldu.',
            totalWeeklyHours: typeof parsed.studySchedule?.totalWeeklyHours === 'number' && parsed.studySchedule.totalWeeklyHours > 0
                ? Math.round(parsed.studySchedule.totalWeeklyHours * 10) / 10
                : 14,
            pomodoroPattern: typeof parsed.studySchedule?.pomodoroPattern === 'string' && parsed.studySchedule.pomodoroPattern.trim()
                ? parsed.studySchedule.pomodoroPattern.trim()
                : '40 dk odak + 10 dk mola',
            weeklyDays: normalizedWeeklyDays,
            subjectBreakdown: normalizedBreakdown,
            lgsOrStudyTips: Array.isArray(parsed.studySchedule?.lgsOrStudyTips)
                ? parsed.studySchedule.lgsOrStudyTips.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
                : ['Her yanlış soruyu aynı gün Hata Kutusu veya defterine not et.'],
        };
        let savedScheduleRecord;
        if (autoSaveSchedule && req.user) {
            savedScheduleRecord = {
                id: 'sch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                userId: req.user.userId,
                title: studySchedule.programTitle,
                grade: targetGrade,
                createdAt: new Date().toISOString(),
                timetableData: {
                    studyMode: studySchedule.studyMode,
                    weakSubjects: normalizedAnalyses
                        .filter((a) => a.status !== 'Çok İyi')
                        .map((a) => a.subject),
                    lgsTarget: targetScoreOrGoal || undefined,
                },
                aiSchedule: studySchedule,
            };
            schedules.push(savedScheduleRecord);
            saveSchedules(schedules);
        }
        const reportRecord = {
            id: `trial_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            userId: req.user.userId,
            examTitle,
            examDate: rawExamDate,
            grade: targetGrade,
            ...(targetScoreOrGoal ? { targetScoreOrGoal } : {}),
            subjectResults: normalizedSubjects,
            totalQuestions,
            totalCorrect,
            totalWrong,
            totalBlank,
            totalNet,
            overallAccuracyPercent,
            moodTags,
            feelingsText,
            wishesText,
            reportSummary: typeof parsed.reportSummary === 'string' && parsed.reportSummary.trim()
                ? parsed.reportSummary.trim()
                : `${examTitle} değerlendirmesinde ${totalQuestions} soruda ${totalNet} net (%${overallAccuracyPercent} başarı) elde ettin.`,
            strengths: Array.isArray(parsed.strengths)
                ? parsed.strengths.map((x) => String(x).trim()).filter(Boolean).slice(0, 6)
                : [],
            priorityAreas: Array.isArray(parsed.priorityAreas)
                ? parsed.priorityAreas.map((x) => String(x).trim()).filter(Boolean).slice(0, 6)
                : [],
            subjectAnalyses: normalizedAnalyses,
            adviceReport: {
                empathyMessage: typeof parsed.adviceReport?.empathyMessage === 'string' && parsed.adviceReport.empathyMessage.trim()
                    ? parsed.adviceReport.empathyMessage.trim()
                    : 'Deneme sınavından sonra hislerini açıkça paylaşman gelişimin için en güçlü adımdır.',
                responseToFeelings: typeof parsed.adviceReport?.responseToFeelings === 'string' && parsed.adviceReport.responseToFeelings.trim()
                    ? parsed.adviceReport.responseToFeelings.trim()
                    : 'Sınav anında yaşadığın duygular çok normal; doğru nefes ve turlama tekniğiyle kontrolü eline alabilirsin.',
                responseToWishes: typeof parsed.adviceReport?.responseToWishes === 'string' && parsed.adviceReport.responseToWishes.trim()
                    ? parsed.adviceReport.responseToWishes.trim()
                    : 'İsteklerin haftalık çalışma programının günlük bloklarına doğrudan yerleştirildi.',
                recommendations: Array.isArray(parsed.adviceReport?.recommendations)
                    ? parsed.adviceReport.recommendations
                        .filter((r) => r && r.title && r.guidance)
                        .slice(0, 8)
                        .map((r) => ({
                        category: String(r.category || 'Rehberlik').trim(),
                        title: String(r.title).trim(),
                        guidance: String(r.guidance).trim(),
                    }))
                    : [],
                motivationalClosing: typeof parsed.adviceReport?.motivationalClosing === 'string' && parsed.adviceReport.motivationalClosing.trim()
                    ? parsed.adviceReport.motivationalClosing.trim()
                    : 'Her deneme bir fotoğraf değil, bir sonraki adıma ışık tutan pusuladır. Yanındayız!',
            },
            studySchedule,
            ...(savedScheduleRecord ? { savedScheduleId: savedScheduleRecord.id } : {}),
            createdAt: new Date().toISOString(),
        };
        trialReports.unshift(reportRecord);
        if (trialReports.length > 500) {
            trialReports = trialReports.slice(0, 500);
        }
        saveTrialReports(trialReports);
        const storeUser = ensureStoreUserFromDecoded(req.user);
        if (storeUser && touchUserStreak(storeUser)) {
            saveUsers(users);
        }
        return res.status(201).json({
            report: reportRecord,
            savedSchedule: savedScheduleRecord || null,
        });
    }
    catch (error) {
        console.error('[Trial Report AI] Error:', error);
        return handleGeminiApiError(res, error, 'Deneme raporu ve kişisel çalışma programı oluşturulurken geçici bir yoğunluk yaşandı. Lütfen tekrar deneyin.');
    }
});
app.post('/api/trial-reports/:id/save-schedule', authenticateToken, (req, res) => {
    const report = trialReports.find((r) => r.id === req.params.id && r.userId === req.user?.userId);
    if (!report) {
        return res.status(404).json({ error: 'Deneme raporu bulunamadı.' });
    }
    if (report.savedScheduleId) {
        const existing = schedules.find((s) => s.id === report.savedScheduleId && s.userId === req.user?.userId);
        if (existing) {
            return res.json({ savedSchedule: existing, alreadySaved: true });
        }
    }
    const newSchedule = {
        id: 'sch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        userId: req.user.userId,
        title: report.studySchedule?.programTitle || `${report.examTitle} Çalışma Programı`,
        grade: report.grade,
        createdAt: new Date().toISOString(),
        timetableData: {
            studyMode: report.studySchedule?.studyMode || 'Deneme Odaklı Güçlendirme',
            weakSubjects: report.subjectAnalyses
                .filter((a) => a.status !== 'Çok İyi')
                .map((a) => a.subject),
            lgsTarget: report.targetScoreOrGoal,
        },
        aiSchedule: report.studySchedule,
    };
    schedules.push(newSchedule);
    saveSchedules(schedules);
    report.savedScheduleId = newSchedule.id;
    saveTrialReports(trialReports);
    return res.status(201).json({ savedSchedule: newSchedule, alreadySaved: false });
});
app.delete('/api/trial-reports/:id', authenticateToken, (req, res) => {
    const index = trialReports.findIndex((r) => r.id === req.params.id && r.userId === req.user?.userId);
    if (index === -1) {
        return res.status(404).json({ error: 'Deneme raporu bulunamadı.' });
    }
    trialReports.splice(index, 1);
    saveTrialReports(trialReports);
    return res.json({ message: 'Deneme raporu silindi.' });
});
// --- BOOK ANSWER KEYS & OPTICAL SHEET AI ANALYSIS ENDPOINTS ---
function cleanJsonResponseText(raw) {
    let cleaned = (raw || '').trim();
    if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }
    return cleaned;
}
function parseJsonSafely(raw) {
    const cleaned = cleanJsonResponseText(raw);
    try {
        return JSON.parse(cleaned);
    }
    catch {
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
            return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
        }
        throw new Error('JSON yanıt ayrıştırma hatası');
    }
}
async function generateGeminiTextResilient(ai, opts) {
    const attempts = [
        { model: 'gemini-4-hydrogen', thinkingLevel: opts.preferredThinkingLevel ?? ThinkingLevel.LOW, withSchema: true },
        { model: 'gemini-4-hydrogen', thinkingLevel: undefined, withSchema: false },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, withSchema: false },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: undefined, withSchema: false },
    ];
    let lastError = null;
    const effectiveTimeoutMs = typeof opts.timeoutMs === 'number' && opts.timeoutMs > 0 ? opts.timeoutMs : 15000;
    const maxTotalMs = typeof opts.maxTotalMs === 'number' && opts.maxTotalMs > 0 ? opts.maxTotalMs : 40000;
    const deadlineAt = Date.now() + maxTotalMs;
    for (let i = 0; i < attempts.length; i++) {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs < 3500) {
            break;
        }
        const { model, thinkingLevel, withSchema } = attempts[i];
        const perAttemptTimeoutMs = Math.max(3000, Math.min(effectiveTimeoutMs, remainingMs - 800));
        try {
            const config = {
                systemInstruction: opts.systemInstruction,
                responseMimeType: 'application/json',
            };
            if (withSchema && opts.responseSchema) {
                config.responseSchema = opts.responseSchema;
            }
            if (thinkingLevel) {
                config.thinkingConfig = { thinkingLevel };
            }
            const response = await withTimeout(ai.models.generateContent({
                model,
                contents: opts.contents,
                config,
            }), perAttemptTimeoutMs, model);
            const rawText = cleanJsonResponseText(response.text ?? '');
            if (rawText) {
                parseJsonSafely(rawText);
                return rawText;
            }
            lastError = new Error(`${model} boş yanıt döndürdü.`);
        }
        catch (err) {
            lastError = err;
            const msg = (err?.message || '').toString();
            const isTimeout = msg.includes('içinde yanıt vermedi');
            const status = typeof err?.status === 'number' ? err.status : isTimeout ? 504 : 0;
            if (isTimeout && typeof err === 'object' && err !== null) {
                err.status = 504;
            }
            console.warn(`[Gemini Resilient] Attempt ${i + 1} (${model}) error:`, status, msg);
            // Non-retryable auth errors should stop immediately
            if (status === 401 || status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
                throw err;
            }
            const postErrRemaining = deadlineAt - Date.now();
            const delayMs = Math.min(1000, 400 * (i + 1));
            if (i < attempts.length - 1 && postErrRemaining > delayMs + 4000) {
                await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
        }
    }
    throw lastError || new Error('Yapay zekâ servisi şu an yanıt vermiyor.');
}
function handleGeminiApiError(res, error, fallbackMessage) {
    const rawMsg = (error?.message || '').toString();
    const isTimeout = rawMsg.includes('içinde yanıt vermedi') || error?.status === 504;
    const status = typeof error?.status === 'number' ? error.status : isTimeout ? 504 : 500;
    if (status === 400 || rawMsg.includes('API_KEY_INVALID')) {
        return res.status(400).json({
            error: 'Gönderilen içerik biçimi veya API anahtarı doğrulanamadı. Lütfen Ayarlar > Secrets panelindeki API anahtarınızı ve girdilerinizi kontrol edin.',
        });
    }
    if (status === 403 || rawMsg.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
            error: 'Gemini API erişim izni reddedildi. Lütfen Ayarlar > Secrets panelindeki API anahtarınızı kontrol edin.',
        });
    }
    if (status === 404 || rawMsg.includes('NOT_FOUND')) {
        return res.status(502).json({
            error: 'Yapay zekâ model uç noktası geçici olarak bulunamadı. Lütfen tekrar deneyin.',
        });
    }
    if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
            error: 'Yapay zekâ analiz servisi kota veya yoğunluk sınırına ulaştı. Lütfen birkaç saniye bekleyip tekrar deneyin.',
        });
    }
    if (status === 504 || isTimeout) {
        return res.status(504).json({
            error: 'Yapay zekâ analizi zaman aşımına uğradı. Lütfen tekrar deneyin.',
        });
    }
    if (status === 503 || rawMsg.includes('UNAVAILABLE')) {
        return res.status(503).json({
            error: 'Yapay zekâ sunucusu anlık yoğunluk yaşıyor (503). Lütfen 3–5 saniye bekleyip tekrar gönderin.',
        });
    }
    return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: fallbackMessage,
    });
}
function normalizeAnswerOption(val) {
    if (typeof val !== 'string')
        return null;
    const cleaned = val.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (cleaned === 'A' || cleaned === 'B' || cleaned === 'C' || cleaned === 'D')
        return cleaned;
    return null;
}
function normalizeStudentMark(val) {
    if (typeof val !== 'string')
        return 'BOS';
    const rawUp = val.trim().toUpperCase();
    if (!rawUp || rawUp.includes('BOS') || rawUp.includes('BOŞ') || rawUp.includes('EMPTY') || rawUp.includes('BLANK')) {
        return 'BOS';
    }
    const letters = rawUp.replace(/[^A-D]/g, '');
    if (letters.length === 1 && (letters === 'A' || letters === 'B' || letters === 'C' || letters === 'D')) {
        return letters;
    }
    return 'BOS';
}
function parseQuestionNumberLoose(val) {
    if (typeof val === 'number' && Number.isInteger(val))
        return val;
    if (typeof val === 'string') {
        const digits = val.replace(/[^0-9]/g, '');
        if (digits)
            return parseInt(digits, 10);
    }
    return NaN;
}
// List saved book answer keys
app.get('/api/answer-keys', (req, res) => {
    const gradeFilter = typeof req.query.grade === 'string' ? req.query.grade.trim() : '';
    const subjectFilter = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLocaleLowerCase('tr-TR') : '';
    let list = [...answerKeys].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (gradeFilter && gradeFilter !== 'Tümü') {
        list = list.filter((k) => k.grade === gradeFilter);
    }
    if (subjectFilter && subjectFilter !== 'Tümü') {
        list = list.filter((k) => k.subject === subjectFilter);
    }
    if (q) {
        list = list.filter((k) => k.bookTitle.toLocaleLowerCase('tr-TR').includes(q) ||
            k.testNumber.toLocaleLowerCase('tr-TR').includes(q) ||
            k.subject.toLocaleLowerCase('tr-TR').includes(q) ||
            (k.topicOverview || '').toLocaleLowerCase('tr-TR').includes(q));
    }
    res.json({ answerKeys: list });
});
// Create a new book answer key
app.post('/api/answer-keys', optionalAuthenticateToken, (req, res) => {
    try {
        const bookTitle = typeof req.body?.bookTitle === 'string' ? req.body.bookTitle.trim().slice(0, 140) : '';
        const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 80) : '';
        const grade = typeof req.body?.grade === 'string' ? req.body.grade.trim().slice(0, 50) : '7. Sınıf';
        const testNumber = typeof req.body?.testNumber === 'string' ? req.body.testNumber.trim().slice(0, 50) : '';
        const topicOverview = typeof req.body?.topicOverview === 'string' ? req.body.topicOverview.trim().slice(0, 500) : '';
        const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
        if (!bookTitle || !subject || !testNumber) {
            return res.status(400).json({
                error: 'Lütfen Kitap Adı, Ders ve Test Numarası alanlarını doldurunuz.',
            });
        }
        const normalizedMap = new Map();
        for (const raw of rawItems) {
            const qNum = Number(raw?.questionNumber);
            const opt = normalizeAnswerOption(raw?.correctOption);
            if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 40 && opt) {
                normalizedMap.set(qNum, {
                    questionNumber: qNum,
                    correctOption: opt,
                    topic: typeof raw?.topic === 'string' && raw.topic.trim() ? raw.topic.trim().slice(0, 140) : undefined,
                });
            }
        }
        const items = Array.from(normalizedMap.values()).sort((a, b) => a.questionNumber - b.questionNumber);
        if (items.length === 0) {
            return res.status(400).json({
                error: 'En az 1 geçerli soru ve şık (A, B, C veya D) eklemelisiniz.',
            });
        }
        const record = {
            id: 'ak_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            bookTitle,
            subject,
            grade,
            testNumber,
            topicOverview: topicOverview || undefined,
            items,
            createdBy: req.user?.name || 'Öğrenci',
            userId: req.user?.userId,
            createdAt: new Date().toISOString(),
        };
        answerKeys.push(record);
        saveAnswerKeys(answerKeys);
        return res.status(201).json({
            message: `"${bookTitle} - ${testNumber}" cevap anahtarı kaydedildi!`,
            answerKey: record,
        });
    }
    catch (err) {
        console.error('[Answer Key Save] Error:', err);
        return res.status(500).json({ error: 'Cevap anahtarı kaydedilirken bir hata oluştu.' });
    }
});
// Delete a book answer key
app.delete('/api/answer-keys/:id', optionalAuthenticateToken, (req, res) => {
    const idx = answerKeys.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
        return res.status(404).json({ error: 'Cevap anahtarı bulunamadı.' });
    }
    const target = answerKeys[idx];
    if (target.userId && (!req.user || (target.userId !== req.user.userId && req.user.role !== 'admin'))) {
        return res.status(403).json({ error: 'Bu cevap anahtarını silme yetkiniz bulunmuyor.' });
    }
    answerKeys.splice(idx, 1);
    saveAnswerKeys(answerKeys);
    return res.json({ message: 'Cevap anahtarı silindi.' });
});
// AI: Extract book answer key from an uploaded photo or PDF page
app.post('/api/answer-keys/extract', optionalAuthenticateToken, async (req, res) => {
    try {
        const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
        const imageMimeType = typeof req.body?.imageMimeType === 'string' && req.body.imageMimeType.trim()
            ? req.body.imageMimeType.trim()
            : 'image/jpeg';
        const hintText = typeof req.body?.hintText === 'string' ? req.body.hintText.trim().slice(0, 1000) : '';
        if (!imageBase64) {
            return res.status(400).json({ error: 'Lütfen cevap anahtarı fotoğrafı veya PDF dosyası yükleyin.' });
        }
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets panelinde tanımlı değil.',
            });
        }
        const ai = getGeminiClient();
        const prompt = `Ekteki ders kitabı veya soru bankası cevap anahtarı görselini/belgesini dikkatlice oku.
${hintText ? `Öğrencinin verdiği ek bilgi / odaklanılacak test: "${hintText}"` : ''}

GÖREV:
1. Görseldeki ilgili testin (eğer birden fazla test varsa öğrencinin belirttiği testin veya sayfadaki ilk 15–30 soruluk testin) soru numaralarını ve doğru cevap şıklarını (A, B, C veya D) eksiksiz çıkar.
2. Görünüyorsa Test Numarasını/Adını, Kitap/Ders adını ve varsa testin konu başlığını da çıkar.`;
        const rawText = await generateGeminiTextResilient(ai, {
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: imageMimeType,
                            data: imageBase64,
                        },
                    },
                    { text: prompt },
                ],
            },
            systemInstruction: 'Türkiye ortaokul kitaplarının cevap anahtarlarını görselden okuyan uzman bir asistansın. Yalnızca geçerli JSON döndür.',
            preferredThinkingLevel: ThinkingLevel.MEDIUM,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    bookTitle: { type: Type.STRING, description: 'Varsa kitap adı, yoksa boş string.' },
                    subject: { type: Type.STRING, description: 'Varsa ders adı (Matematik, Fen Bilimleri, Türkçe vb.).' },
                    testNumber: { type: Type.STRING, description: 'Test numarası veya adı (örn: Test 4).' },
                    topicOverview: { type: Type.STRING, description: 'Varsa testin konu başlığı.' },
                    items: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                questionNumber: { type: Type.INTEGER },
                                correctOption: { type: Type.STRING, description: 'A, B, C veya D' },
                                topic: { type: Type.STRING, description: 'Varsa soru konusu.' },
                            },
                            required: ['questionNumber', 'correctOption'],
                        },
                    },
                },
                required: ['testNumber', 'items'],
            },
        });
        const parsed = parseJsonSafely(rawText);
        const cleanedItems = [];
        if (Array.isArray(parsed.items)) {
            for (const item of parsed.items) {
                const qNum = parseQuestionNumberLoose(item?.questionNumber);
                const opt = normalizeAnswerOption(item?.correctOption);
                if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 40 && opt) {
                    cleanedItems.push({
                        questionNumber: qNum,
                        correctOption: opt,
                        topic: typeof item?.topic === 'string' && item.topic.trim() ? item.topic.trim() : undefined,
                    });
                }
            }
        }
        return res.json({
            bookTitle: typeof parsed.bookTitle === 'string' ? parsed.bookTitle.trim() : '',
            subject: typeof parsed.subject === 'string' ? parsed.subject.trim() : '',
            testNumber: typeof parsed.testNumber === 'string' ? parsed.testNumber.trim() : '',
            topicOverview: typeof parsed.topicOverview === 'string' ? parsed.topicOverview.trim() : '',
            items: cleanedItems.sort((a, b) => a.questionNumber - b.questionNumber),
        });
    }
    catch (error) {
        console.error('[Answer Key Extract AI] Error:', error);
        return handleGeminiApiError(res, error, 'Cevap anahtarı görseli işlenirken geçici bir yoğunluk yaşandı. Lütfen net bir görselle tekrar deneyin.');
    }
});
// AI: Analyze submitted optical sheet (photo/PDF or digital grid) against selected book answer keys & diagnose missing topics
app.post('/api/optical/analyze', optionalAuthenticateToken, async (req, res) => {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Gemini API anahtarı Ayarlar > Secrets panelinde tanımlı değil.',
            });
        }
        const answerKeyId1 = typeof req.body?.answerKeyId1 === 'string' ? req.body.answerKeyId1.trim() : '';
        const answerKeyId2 = typeof req.body?.answerKeyId2 === 'string' ? req.body.answerKeyId2.trim() : '';
        const requestedFormType = req.body?.opticalFormType === 'deneme20'
            ? 'deneme20'
            : req.body?.opticalFormType === '2x15'
                ? '2x15'
                : 'auto';
        const opticalImageBase64 = typeof req.body?.opticalImageBase64 === 'string' ? req.body.opticalImageBase64.trim() : '';
        const opticalImageMimeType = typeof req.body?.opticalImageMimeType === 'string' && req.body.opticalImageMimeType.trim()
            ? req.body.opticalImageMimeType.trim()
            : 'image/jpeg';
        const questionPagesImageBase64 = typeof req.body?.questionPagesImageBase64 === 'string' ? req.body.questionPagesImageBase64.trim() : '';
        const questionPagesImageMimeType = typeof req.body?.questionPagesImageMimeType === 'string' && req.body.questionPagesImageMimeType.trim()
            ? req.body.questionPagesImageMimeType.trim()
            : 'image/jpeg';
        const questionTopicsNote = typeof req.body?.questionTopicsNote === 'string' ? req.body.questionTopicsNote.trim().slice(0, 2000) : '';
        const manualMarks1 = req.body?.manualMarks1 && typeof req.body.manualMarks1 === 'object' ? req.body.manualMarks1 : null;
        const manualMarks2 = req.body?.manualMarks2 && typeof req.body.manualMarks2 === 'object' ? req.body.manualMarks2 : null;
        const key1 = answerKeys.find((k) => k.id === answerKeyId1);
        const key2 = requestedFormType === 'deneme20'
            ? undefined
            : answerKeyId2
                ? answerKeys.find((k) => k.id === answerKeyId2)
                : undefined;
        if (!key1) {
            return res.status(400).json({
                error: 'Lütfen analiz için kayıtlı bir kitap veya deneme cevap anahtarı seçin.',
            });
        }
        if (!opticalImageBase64 && !manualMarks1) {
            return res.status(400).json({
                error: 'Lütfen doldurduğunuz optik form fotoğrafını/PDF dosyasını yükleyin veya şıkları işaretleyin.',
            });
        }
        const isDeneme20 = requestedFormType === 'deneme20' ||
            (requestedFormType === 'auto' && !key2 && key1.items.length === 20);
        const ai = getGeminiClient();
        let detectedTestNo1 = key1.testNumber;
        let detectedTestNo2 = key2?.testNumber || '';
        const studentMap1 = new Map();
        const studentMap2 = new Map();
        // Step 1: If optical image/PDF was submitted, read every shaded bubble with resilient Gemini Vision
        if (opticalImageBase64) {
            const opticalReadPrompt = isDeneme20
                ? `Ekteki "20 Soruluk Deneme Optik Cevap Formu"nu dikkatlice incele.
Bu tek bir 20 soruluk deneme sınavı formudur:
- Sol yarıda 01–10 arası sorular (A, B, C, D yuvarlakları) yer alır.
- Sağ yarıda 11–20 arası sorular (A, B, C, D yuvarlakları) yer alır.
- Üst kısımda el yazısıyla "DENEME NO / DERS" kutusu bulunabilir.

KURALLAR:
1. 1'den ${key1.items.length}'e kadar TÜM soruların (01–10 ve 11–20) işaretlenen şıklarını "test1Answers" dizisinde sırasıyla döndür.
2. Her soru satırında hangi yuvarlağın (A, B, C veya D) karalandığını/işaretlendiğini tespit et; boş veya çift karalanmışsa "BOS" yaz.
3. Deneme adı/numarası yazıyorsa "detectedTestNo1" alanına ekle.`
                : `Ekteki optik cevap formunu dikkatlice incele.
Bu form genellikle okulGO'nun 2 bağımsız sütunlu optik formudur:
- Sol sütun ("1. TEST"): 1'den ${key1.items.length} numaraya kadar sorular ve her satırda A, B, C, D yuvarlakları bulunur. Üstünde el yazısıyla TEST NO yazabilir.
${key2
                    ? `- Sağ sütun ("2. TEST"): 1'den ${key2.items.length} numaraya kadar sorular ve her satırda A, B, C, D yuvarlakları bulunur. Üstünde el yazısıyla TEST NO yazabilir.`
                    : '- Eğer yalnızca tek sütun veya tek test işaretlenmişse sadece 1. TEST sütununu oku.'}

KURALLAR:
1. Her soru satırında hangi yuvarlağın (A, B, C veya D) karalandığını/işaretlendiğini tespit et.
2. Hiçbir şık işaretlenmemişse veya belirsiz/çift karalanmışsa "BOS" yaz.
3. Sütun başlıklarındaki TEST NO kutusunda el yazısı varsa "detectedTestNo1" ve "detectedTestNo2" alanlarına yaz.`;
            const readText = await generateGeminiTextResilient(ai, {
                contents: {
                    parts: [
                        {
                            inlineData: {
                                mimeType: opticalImageMimeType,
                                data: opticalImageBase64,
                            },
                        },
                        { text: opticalReadPrompt },
                    ],
                },
                systemInstruction: 'Optik cevap formlarındaki karalanmış şıkları yüksek doğrulukla okuyan optik okuyucu yapay zekâsısın. Yalnızca geçerli JSON döndür.',
                preferredThinkingLevel: ThinkingLevel.MEDIUM,
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        detectedTestNo1: { type: Type.STRING },
                        detectedTestNo2: { type: Type.STRING },
                        test1Answers: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    questionNumber: { type: Type.INTEGER },
                                    markedOption: { type: Type.STRING, description: 'A, B, C, D veya BOS' },
                                },
                                required: ['questionNumber', 'markedOption'],
                            },
                        },
                        test2Answers: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    questionNumber: { type: Type.INTEGER },
                                    markedOption: { type: Type.STRING, description: 'A, B, C, D veya BOS' },
                                },
                                required: ['questionNumber', 'markedOption'],
                            },
                        },
                    },
                    required: ['test1Answers'],
                },
            });
            const parsedRead = parseJsonSafely(readText);
            if (typeof parsedRead.detectedTestNo1 === 'string' && parsedRead.detectedTestNo1.trim()) {
                detectedTestNo1 = parsedRead.detectedTestNo1.trim();
            }
            if (typeof parsedRead.detectedTestNo2 === 'string' && parsedRead.detectedTestNo2.trim()) {
                detectedTestNo2 = parsedRead.detectedTestNo2.trim();
            }
            if (Array.isArray(parsedRead.test1Answers)) {
                for (const ans of parsedRead.test1Answers) {
                    const qn = parseQuestionNumberLoose(ans?.questionNumber);
                    if (Number.isInteger(qn) && qn >= 1) {
                        studentMap1.set(qn, normalizeStudentMark(ans?.markedOption));
                    }
                }
            }
            if (Array.isArray(parsedRead.test2Answers)) {
                for (const ans of parsedRead.test2Answers) {
                    const qn = parseQuestionNumberLoose(ans?.questionNumber);
                    if (Number.isInteger(qn) && qn >= 1) {
                        if (isDeneme20) {
                            // If model put right-side questions (11-20) into test2Answers, merge cleanly into studentMap1
                            const mappedQn = qn <= 10 && !studentMap1.has(qn + 10) ? qn + 10 : qn;
                            if (!studentMap1.has(mappedQn) || studentMap1.get(mappedQn) === 'BOS') {
                                studentMap1.set(mappedQn, normalizeStudentMark(ans?.markedOption));
                            }
                        }
                        else {
                            studentMap2.set(qn, normalizeStudentMark(ans?.markedOption));
                        }
                    }
                }
            }
        }
        // Apply manual marks when provided (either digital entry mode or user corrections)
        if (manualMarks1) {
            for (const [k, v] of Object.entries(manualMarks1)) {
                const qn = Number(k);
                if (Number.isInteger(qn) && qn >= 1) {
                    studentMap1.set(qn, normalizeStudentMark(v));
                }
            }
        }
        if (manualMarks2 && key2) {
            for (const [k, v] of Object.entries(manualMarks2)) {
                const qn = Number(k);
                if (Number.isInteger(qn) && qn >= 1) {
                    studentMap2.set(qn, normalizeStudentMark(v));
                }
            }
        }
        const gradedRows = [];
        for (const item of key1.items) {
            const stu = studentMap1.get(item.questionNumber) || 'BOS';
            const status = stu === 'BOS' ? 'BOS' : stu === item.correctOption ? 'DOGRU' : 'YANLIS';
            gradedRows.push({
                testIndex: 1,
                testNumber: detectedTestNo1 || key1.testNumber,
                questionNumber: item.questionNumber,
                studentAnswer: stu,
                correctAnswer: item.correctOption,
                status,
                keyTopic: item.topic,
            });
        }
        if (key2) {
            for (const item of key2.items) {
                const stu = studentMap2.get(item.questionNumber) || 'BOS';
                const status = stu === 'BOS' ? 'BOS' : stu === item.correctOption ? 'DOGRU' : 'YANLIS';
                gradedRows.push({
                    testIndex: 2,
                    testNumber: detectedTestNo2 || key2.testNumber,
                    questionNumber: item.questionNumber,
                    studentAnswer: stu,
                    correctAnswer: item.correctOption,
                    status,
                    keyTopic: item.topic,
                });
            }
        }
        const totalQuestions = gradedRows.length;
        const correctCount = gradedRows.filter((r) => r.status === 'DOGRU').length;
        const wrongCount = gradedRows.filter((r) => r.status === 'YANLIS').length;
        const blankCount = gradedRows.filter((r) => r.status === 'BOS').length;
        const netScore = Math.max(0, Number((correctCount - wrongCount / 3).toFixed(2)));
        const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
        // Step 3: Gemini Pedagogical Analysis (Topic-Gap Diagnosis & Teaching Notes per Question)
        const activeGrade = key1.grade || req.user?.grade || '7. Sınıf';
        const studentName = req.user?.name || 'Öğrenci';
        const gradeTopics = MEB_GRADE_TOPICS[activeGrade]?.[key1.subject] || [];
        const gradedTableSummary = gradedRows
            .map((r) => `- ${r.testIndex}. Test (${r.testNumber}) Soru ${r.questionNumber}: Öğrenci=${r.studentAnswer}, Doğru=${r.correctAnswer}, Durum=${r.status}${r.keyTopic ? `, Kayıtlı Konu=${r.keyTopic}` : ''}`)
            .join('\n');
        const analysisPrompt = `Bir ortaokul öğrencisinin çözdüğü testin optik analizi tamamlandı. Şimdi öğrencinin hangi konularda eksik olduğunu tespit et ve her soru için öğretici bir geri bildirim hazırla.

ÖĞRENCİ & TEST BİLGİLERİ:
- Öğrenci: ${studentName} (${activeGrade})
- Kitap: ${key1.bookTitle}${key2 && key2.bookTitle !== key1.bookTitle ? ` & ${key2.bookTitle}` : ''}
- Ders: ${key1.subject}
- Test(ler): 1. Test (${key1.testNumber})${key2 ? ` ve 2. Test (${key2.testNumber})` : ''}
- Kitap / Test Konu Özeti: ${key1.topicOverview || 'Belirtilmedi'}${key2?.topicOverview ? ` | 2. Test: ${key2.topicOverview}` : ''}
${questionTopicsNote ? `- Öğrencinin Soru Konu Notları: ${questionTopicsNote}` : ''}
${gradeTopics.length > 0 ? `- ${activeGrade} ${key1.subject} MEB Maarif Modeli Temaları: ${gradeTopics.join(' | ')}` : ''}

SONUÇ ÖZETİ:
- Toplam Soru: ${totalQuestions} | Doğru: ${correctCount} | Yanlış: ${wrongCount} | Boş: ${blankCount} | Net: ${netScore} | Başarı: %${accuracyPercent}

SORU BAZLI KONTROL LİSTESİ:
${gradedTableSummary}

GÖREVİN:
1. "overallSummary": Öğrenciye motive edici, net ve yol gösterici 2-3 cümlelik genel değerlendirme yaz.
2. "missingTopics": Yanlış veya boş bırakılan sorulara dayanarak öğrencinin EKSİK OLDUĞU KONULARI tespit et (her eksik konu için "topicName", "severity" ['Kritik' | 'Orta' | 'Tekrar'], o konudaki "wrongQuestions" ve "blankQuestions" soru numaraları, "explanation" [neden eksik görüldüğü], ve "studyAdvice" [bu eksiği kapatmak için net çalışma tavsiyesi]). Eğer tüm sorular doğruysa bile pekiştirme amaçlı 1 övgü/ileri seviye konu önerisi ekleyebilirsin.
3. "questionInsights": Listede verilen HER BİR soru için ("testIndex" ve "questionNumber" eşleşecek şekilde) sorunun ilgili olduğu Maarif konusunu ("topic") ve öğrenciye o soru hakkında öğretici kısa bir not ("teachingNote" - doğruysa tebrik/kavram hatırlatması, yanlış veya boşsa hangi kazanıma dikkat etmesi gerektiğini öğreten net bir cümle) yaz.
4. "actionPlan": Öğrencinin hemen uygulayabileceği 3-4 maddelik somut çalışma planı yaz.`;
        const analysisParts = [];
        if (questionPagesImageBase64) {
            analysisParts.push({
                inlineData: {
                    mimeType: questionPagesImageMimeType,
                    data: questionPagesImageBase64,
                },
            });
        }
        analysisParts.push({ text: analysisPrompt });
        const analysisText = await generateGeminiTextResilient(ai, {
            contents: { parts: analysisParts },
            systemInstruction: 'Türkiye Yüzyılı Maarif Modeli ortaokul müfredatına hâkim bir eğitim koçu ve ölçme-değerlendirme uzmanısın. Öğrencinin yanlış/boş sorularından eksik olduğu konuları tespit edip sade, öğretici Türkçe ile JSON raporu üretirsin.',
            preferredThinkingLevel: ThinkingLevel.LOW,
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    overallSummary: { type: Type.STRING },
                    missingTopics: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                topicName: { type: Type.STRING },
                                severity: { type: Type.STRING, description: 'Kritik, Orta veya Tekrar' },
                                wrongQuestions: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                                blankQuestions: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                                explanation: { type: Type.STRING },
                                studyAdvice: { type: Type.STRING },
                            },
                            required: ['topicName', 'severity', 'wrongQuestions', 'blankQuestions', 'explanation', 'studyAdvice'],
                        },
                    },
                    questionInsights: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                testIndex: { type: Type.INTEGER },
                                questionNumber: { type: Type.INTEGER },
                                topic: { type: Type.STRING },
                                teachingNote: { type: Type.STRING },
                            },
                            required: ['testIndex', 'questionNumber', 'topic', 'teachingNote'],
                        },
                    },
                    actionPlan: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                },
                required: ['overallSummary', 'missingTopics', 'questionInsights', 'actionPlan'],
            },
        });
        const parsedAnalysis = parseJsonSafely(analysisText);
        const insightMap = new Map();
        if (Array.isArray(parsedAnalysis.questionInsights)) {
            for (const ins of parsedAnalysis.questionInsights) {
                const key = `${Number(ins?.testIndex) === 2 ? 2 : 1}_${Number(ins?.questionNumber)}`;
                insightMap.set(key, {
                    topic: typeof ins?.topic === 'string' && ins.topic.trim() ? ins.topic.trim() : key1.subject,
                    teachingNote: typeof ins?.teachingNote === 'string' ? ins.teachingNote.trim() : '',
                });
            }
        }
        const questionResults = gradedRows.map((row) => {
            const ins = insightMap.get(`${row.testIndex}_${row.questionNumber}`);
            const defaultTopic = row.keyTopic ||
                (row.testIndex === 2 ? key2?.topicOverview : key1.topicOverview) ||
                key1.subject;
            const defaultNote = row.status === 'DOGRU'
                ? 'Doğru yanıtlandı; bu kazanımda temelin sağlam.'
                : row.status === 'BOS'
                    ? 'Boş bırakıldı; ilgili konu özetini tekrar edip soru çözümüne geçmelisin.'
                    : `Doğru şık ${row.correctAnswer} olmalıydı; sorunun çözüm mantığını tekrar incele.`;
            return {
                testIndex: row.testIndex,
                testNumber: row.testNumber,
                questionNumber: row.questionNumber,
                studentAnswer: row.studentAnswer,
                correctAnswer: row.correctAnswer,
                status: row.status,
                topic: ins?.topic || defaultTopic,
                teachingNote: ins?.teachingNote || defaultNote,
            };
        });
        const missingTopics = Array.isArray(parsedAnalysis.missingTopics)
            ? parsedAnalysis.missingTopics
                .filter((m) => m && typeof m.topicName === 'string' && m.topicName.trim())
                .map((m) => ({
                topicName: m.topicName.trim(),
                severity: (['Kritik', 'Orta', 'Tekrar'].includes(m.severity) ? m.severity : 'Orta'),
                wrongQuestions: Array.isArray(m.wrongQuestions) ? m.wrongQuestions.map(Number).filter(Boolean) : [],
                blankQuestions: Array.isArray(m.blankQuestions) ? m.blankQuestions.map(Number).filter(Boolean) : [],
                explanation: (m.explanation || '').trim(),
                studyAdvice: (m.studyAdvice || '').trim(),
            }))
            : [];
        const testSummaryLabel = key2
            ? `${key1.testNumber} (${key1.items.length} Soru) + ${key2.testNumber} (${key2.items.length} Soru)`
            : isDeneme20
                ? `Deneme Sınavı · ${key1.testNumber} (20 Soru)`
                : `${key1.testNumber} (${key1.items.length} Soru)`;
        const report = {
            reportId: 'optrep_' + Date.now(),
            analyzedAt: new Date().toISOString(),
            studentName,
            grade: activeGrade,
            bookTitle: key2 && key2.bookTitle !== key1.bookTitle ? `${key1.bookTitle} / ${key2.bookTitle}` : key1.bookTitle,
            subject: key1.subject,
            testSummaryLabel,
            totalQuestions,
            correctCount,
            wrongCount,
            blankCount,
            netScore,
            accuracyPercent,
            overallSummary: (parsedAnalysis.overallSummary || '').trim(),
            missingTopics,
            questionResults,
            actionPlan: Array.isArray(parsedAnalysis.actionPlan)
                ? parsedAnalysis.actionPlan.filter((s) => typeof s === 'string' && s.trim())
                : [],
        };
        if (req.user?.userId) {
            const activeUser = users.find((u) => u.id === req.user?.userId);
            if (activeUser) {
                activeUser.opticalReportsCount = (activeUser.opticalReportsCount || 0) + 1;
                touchUserStreak(activeUser);
                saveUsers(users);
            }
        }
        return res.json({
            report,
            detectedTestNo1,
            detectedTestNo2,
        });
    }
    catch (error) {
        console.error('[Optical Analyze AI] Error:', error);
        return handleGeminiApiError(res, error, 'Optik form işlenirken geçici bir yoğunluk yaşandı. Lütfen birkaç saniye bekleyip tekrar gönderin.');
    }
});
// --- SEO / ROBOTS UNBLOCKING ---
const resolveBaseUrl = (req) => {
    if (process.env.APP_URL) {
        return process.env.APP_URL.replace(/\/+$/, '');
    }
    const proto = req.headers['x-forwarded-proto']?.split(',')[0]?.trim() || req.protocol || 'https';
    const host = req.get('host') || 'localhost:3000';
    return `${proto}://${host}`;
};
app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'index, follow');
    next();
});
app.get('/robots.txt', (req, res) => {
    const origin = resolveBaseUrl(req);
    res
        .status(200)
        .type('text/plain; charset=utf-8')
        .send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
});
app.get('/sitemap.xml', (req, res) => {
    const origin = resolveBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    res
        .status(200)
        .type('application/xml; charset=utf-8')
        .send(`<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${origin}/</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>daily</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`);
});
const duelRooms = new Map();
function generateDuelCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return duelRooms.has(code) ? generateDuelCode() : code;
}
function serializeRoomForClients(room) {
    return {
        code: room.code,
        grade: room.grade,
        subject: room.subject,
        topicName: room.topicName,
        hostName: room.hostName,
        status: room.status,
        currentRound: room.currentRound,
        totalQuestions: room.questions.length,
        players: room.players.map((p) => ({
            playerId: p.playerId,
            name: p.name,
            grade: p.grade,
            score: p.score,
            correctCount: p.correctCount,
            answeredCurrent: p.answeredRound === room.currentRound,
        })),
        currentQuestion: room.status === 'PLAYING' && room.questions[room.currentRound]
            ? {
                index: room.currentRound,
                total: room.questions.length,
                subject: room.questions[room.currentRound].subject,
                topicName: room.questions[room.currentRound].topicName,
                prompt: room.questions[room.currentRound].prompt,
                options: room.questions[room.currentRound].options,
            }
            : null,
    };
}
function broadcastRoom(room, payload) {
    const raw = JSON.stringify(payload);
    room.players.forEach((p) => {
        if (p.ws.readyState === WebSocket.OPEN) {
            p.ws.send(raw);
        }
    });
}
function advanceDuelRoomRound(room) {
    if (room.roundTimer) {
        clearTimeout(room.roundTimer);
        room.roundTimer = undefined;
    }
    const finishedQuestion = room.questions[room.currentRound];
    broadcastRoom(room, {
        type: 'duel:round_reveal',
        roundIndex: room.currentRound,
        correctIndex: finishedQuestion?.correctIndex ?? 0,
        explanation: finishedQuestion?.explanation || '',
        players: serializeRoomForClients(room).players,
    });
    setTimeout(() => {
        if (!duelRooms.has(room.code))
            return;
        if (room.currentRound + 1 >= room.questions.length) {
            room.status = 'FINISHED';
            broadcastRoom(room, {
                type: 'duel:finished',
                room: serializeRoomForClients(room),
                questionsSummary: room.questions.map((q) => ({
                    prompt: q.prompt,
                    correctAnswer: q.options[q.correctIndex] || '-',
                    explanation: q.explanation,
                })),
            });
        }
        else {
            room.currentRound += 1;
            room.roundStartedAt = Date.now();
            room.players.forEach((p) => {
                p.answeredRound = null;
                p.lastPickIndex = null;
            });
            broadcastRoom(room, {
                type: 'duel:state',
                room: serializeRoomForClients(room),
            });
            room.roundTimer = setTimeout(() => {
                if (room.status === 'PLAYING') {
                    advanceDuelRoomRound(room);
                }
            }, 22000);
        }
    }, 1800);
}
app.get('/api/duel/rooms', (req, res) => {
    const gradeFilter = typeof req.query.grade === 'string' ? req.query.grade.trim() : '';
    const openRooms = Array.from(duelRooms.values())
        .filter((r) => r.status === 'WAITING' && r.players.length < 2 && (!gradeFilter || r.grade === gradeFilter))
        .map((r) => ({
        code: r.code,
        grade: r.grade,
        subject: r.subject,
        topicName: r.topicName,
        hostName: r.hostName,
        questionCount: r.questions.length,
        playerCount: r.players.length,
    }));
    return res.json({ rooms: openRooms });
});
const pomodoroRooms = new Map();
function ensureDefaultPomodoroRoom() {
    let room = pomodoroRooms.get('ODAK-1');
    if (!room) {
        room = {
            code: 'ODAK-1',
            title: 'Genel Çalışma Odası',
            isDefault: true,
            phase: 'work',
            workMinutes: 25,
            breakMinutes: 5,
            timeLeft: 25 * 60,
            isRunning: false,
            participants: [],
            messages: [],
            lastActivityAt: Date.now(),
        };
        pomodoroRooms.set('ODAK-1', room);
    }
    return room;
}
ensureDefaultPomodoroRoom();
function generatePomodoroRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return pomodoroRooms.has(code) ? generatePomodoroRoomCode() : code;
}
function serializePomodoroRoom(room) {
    return {
        code: room.code,
        title: room.title,
        phase: room.phase,
        workMinutes: room.workMinutes,
        breakMinutes: room.breakMinutes,
        timeLeft: room.timeLeft,
        isRunning: room.isRunning,
        participants: room.participants.map((p) => ({
            clientId: p.clientId,
            name: p.name,
            grade: p.grade,
            studyTopic: p.studyTopic,
        })),
        messages: room.messages.slice(-40),
    };
}
function broadcastPomodoroRoom(room, payload) {
    const raw = JSON.stringify(payload);
    room.participants.forEach((p) => {
        if (p.ws.readyState === WebSocket.OPEN) {
            p.ws.send(raw);
        }
    });
}
app.get('/api/pomodoro/rooms', (_req, res) => {
    ensureDefaultPomodoroRoom();
    const list = Array.from(pomodoroRooms.values()).map((r) => ({
        code: r.code,
        title: r.title,
        phase: r.phase,
        workMinutes: r.workMinutes,
        breakMinutes: r.breakMinutes,
        timeLeft: r.timeLeft,
        isRunning: r.isRunning,
        participantCount: r.participants.length,
    }));
    return res.json({ rooms: list });
});
// --- TEACHER RESOURCES API (Ödev, Ders Notu & Dosya Paylaşımı) ---
app.get('/api/teacher/resources', optionalAuthenticateToken, (req, res) => {
    const gradeFilter = typeof req.query.grade === 'string' ? req.query.grade.trim() : '';
    const sectionFilter = typeof req.query.section === 'string' ? req.query.section.trim() : '';
    const subjectFilter = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
    const typeFilter = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    let filtered = [...teacherResources].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (gradeFilter && gradeFilter !== 'Tümü') {
        filtered = filtered.filter((r) => r.grade === gradeFilter || r.grade === 'Tüm Sınıflar');
    }
    if (sectionFilter && sectionFilter !== 'Tümü') {
        filtered = filtered.filter((r) => !r.section || r.section === 'Tüm Şubeler' || r.section === sectionFilter);
    }
    if (subjectFilter && subjectFilter !== 'Tümü') {
        filtered = filtered.filter((r) => r.subject === subjectFilter);
    }
    if (typeFilter && ['file', 'note', 'homework'].includes(typeFilter)) {
        filtered = filtered.filter((r) => r.type === typeFilter);
    }
    return res.json({
        resources: filtered.map((r) => serializeTeacherResource(r, req.user?.userId)),
    });
});
app.post('/api/teacher/resources', authenticateToken, requireTeacherOrAdmin, upload.single('attachment'), (req, res) => {
    try {
        const rawType = typeof req.body?.type === 'string' ? req.body.type.trim() : 'homework';
        const type = rawType === 'file' || rawType === 'note' || rawType === 'homework' ? rawType : 'homework';
        const uploadedFile = req.file;
        const decodedOriginalName = uploadedFile
            ? Buffer.from(uploadedFile.originalname, 'latin1').toString('utf8')
            : undefined;
        const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
        const title = rawTitle ||
            (decodedOriginalName ? decodedOriginalName.replace(/\.[^/.]+$/, '').slice(0, 140) : '');
        if (!title) {
            return res.status(400).json({ error: 'Lütfen paylaşım için bir başlık giriniz.' });
        }
        const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 1500) : '';
        const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 12000) : '';
        const storeUser = users.find((u) => u.id === req.user?.userId);
        const subject = typeof req.body?.subject === 'string' && req.body.subject.trim()
            ? req.body.subject.trim().slice(0, 60)
            : storeUser?.branch || req.user?.branch || 'Genel';
        const grade = typeof req.body?.grade === 'string' && req.body.grade.trim()
            ? req.body.grade.trim().slice(0, 40)
            : 'Tüm Sınıflar';
        const rawSection = typeof req.body?.section === 'string' ? req.body.section.trim() : '';
        const section = rawSection
            ? /^[A-ZÇĞİÖŞÜ]$/i.test(rawSection)
                ? `${rawSection.toUpperCase()} Şubesi`
                : rawSection.slice(0, 30)
            : 'Tüm Şubeler';
        const school = typeof req.body?.school === 'string' && req.body.school.trim()
            ? req.body.school.trim().slice(0, 120)
            : storeUser?.school;
        const dueDateRaw = typeof req.body?.dueDate === 'string' ? req.body.dueDate.trim() : '';
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueDateRaw) ? dueDateRaw : undefined;
        if (type === 'file' && !uploadedFile) {
            return res.status(400).json({ error: 'Dosya paylaşımı için lütfen bir dosya seçiniz.' });
        }
        if (type === 'note' && !content && !description && !uploadedFile) {
            return res.status(400).json({ error: 'Ders notu içeriği veya dosya ekleyiniz.' });
        }
        if (type === 'homework' && !description && !content && !uploadedFile) {
            return res.status(400).json({ error: 'Ödev açıklaması veya ek dosya giriniz.' });
        }
        const record = {
            id: 'tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            type,
            title,
            description,
            ...(content ? { content } : {}),
            subject,
            grade,
            section,
            ...(school ? { school } : {}),
            ...(dueDate ? { dueDate } : {}),
            ...(uploadedFile && decodedOriginalName
                ? {
                    attachmentName: decodedOriginalName,
                    attachmentStoredName: uploadedFile.filename,
                    attachmentMimeType: uploadedFile.mimetype,
                    attachmentSize: uploadedFile.size,
                }
                : {}),
            authorId: req.user.userId,
            authorName: storeUser?.name || req.user.name,
            authorBranch: storeUser?.branch || req.user?.branch,
            completedByUserIds: [],
            createdAt: new Date().toISOString(),
        };
        teacherResources.unshift(record);
        saveTeacherResources(teacherResources);
        const typeLabel = type === 'homework' ? 'Ödev' : type === 'note' ? 'Ders notu' : 'Dosya';
        return res.status(201).json({
            message: `${typeLabel} başarıyla paylaşıldı!`,
            resource: serializeTeacherResource(record, req.user?.userId),
        });
    }
    catch (error) {
        console.error('Teacher resource upload error:', error);
        return res.status(500).json({ error: 'Paylaşım kaydedilirken bir hata oluştu.' });
    }
});
app.get('/api/teacher/resources/:id/attachment', (req, res) => {
    const record = teacherResources.find((r) => r.id === req.params.id);
    if (!record || !record.attachmentStoredName) {
        return res.status(404).json({ error: 'Ek dosya bulunamadı.' });
    }
    const filePath = resolveSafeUploadPath(record.attachmentStoredName);
    if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Dosya sunucu diskinde bulunamadı.' });
    }
    const inline = req.query.inline === '1';
    const fileName = record.attachmentName || 'dosya';
    res.setHeader('Content-Type', record.attachmentMimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(filePath);
});
app.post('/api/teacher/resources/:id/toggle-complete', authenticateToken, (req, res) => {
    const record = teacherResources.find((r) => r.id === req.params.id);
    if (!record) {
        return res.status(404).json({ error: 'Paylaşım bulunamadı.' });
    }
    const uid = req.user.userId;
    const list = Array.isArray(record.completedByUserIds) ? record.completedByUserIds : [];
    if (list.includes(uid)) {
        record.completedByUserIds = list.filter((id) => id !== uid);
    }
    else {
        record.completedByUserIds = [...list, uid];
    }
    saveTeacherResources(teacherResources);
    return res.json({
        resource: serializeTeacherResource(record, uid),
    });
});
app.delete('/api/teacher/resources/:id', authenticateToken, requireTeacherOrAdmin, (req, res) => {
    const idx = teacherResources.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
        return res.status(404).json({ error: 'Paylaşım bulunamadı.' });
    }
    const target = teacherResources[idx];
    if (req.user?.role !== 'admin' && target.authorId !== req.user?.userId) {
        return res.status(403).json({ error: 'Sadece kendi paylaştığınız dosya, not veya ödevleri silebilirsiniz.' });
    }
    const [removed] = teacherResources.splice(idx, 1);
    saveTeacherResources(teacherResources);
    if (removed.attachmentStoredName) {
        const filePath = resolveSafeUploadPath(removed.attachmentStoredName);
        if (filePath && fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
            }
            catch (err) {
                console.error('Failed to remove teacher attachment from disk:', err);
            }
        }
    }
    return res.json({ message: 'Paylaşım başarıyla silindi.' });
});
// ==================== Direct Messaging (DM) API ====================
app.get('/api/dm/contacts', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
    const cleanUsernameQuery = normalizeUsernameInput(rawQuery);
    // Never expose full member directory; only return results when user searches by @username (min 2 chars)
    if (cleanUsernameQuery.length < 2) {
        return res.json({ contacts: [] });
    }
    const contacts = users
        .filter((u) => {
        if (u.id === myId)
            return false;
        const uname = (u.username || '').trim().toLowerCase();
        return Boolean(uname && uname.includes(cleanUsernameQuery));
    })
        .sort((a, b) => {
        const aName = (a.username || '').toLowerCase();
        const bName = (b.username || '').toLowerCase();
        const aExact = aName === cleanUsernameQuery ? 0 : aName.startsWith(cleanUsernameQuery) ? 1 : 2;
        const bExact = bName === cleanUsernameQuery ? 0 : bName.startsWith(cleanUsernameQuery) ? 1 : 2;
        if (aExact !== bExact)
            return aExact - bExact;
        return aName.localeCompare(bName, 'tr');
    })
        .slice(0, 15)
        .map((u) => toPublicDmContact(u));
    return res.json({ contacts });
});
app.get('/api/dm/unread-count', authenticateToken, (req, res) => {
    const unreadCount = getDmUnreadCountForUser(req.user.userId);
    return res.json({ unreadCount });
});
app.get('/api/dm/conversations', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const conversations = dmConversations
        .filter((c) => c.participantIds.includes(myId))
        .map((c) => serializeDmConversationSummary(c, myId))
        .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
    const unreadCount = conversations.reduce((acc, c) => acc + c.unreadCount, 0);
    return res.json({ conversations, unreadCount });
});
app.post('/api/dm/conversations', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const rawTargetId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
    const rawTargetUsername = typeof req.body?.targetUsername === 'string'
        ? normalizeUsernameInput(req.body.targetUsername)
        : '';
    const targetUser = rawTargetId
        ? users.find((u) => u.id === rawTargetId)
        : rawTargetUsername
            ? users.find((u) => (u.username || '').toLowerCase() === rawTargetUsername)
            : undefined;
    if (!targetUser) {
        return res.status(404).json({ error: 'Mesaj göndermek istediğiniz kullanıcı bulunamadı.' });
    }
    if (targetUser.id === myId) {
        return res.status(400).json({ error: 'Kendinize direkt mesaj başlatamazsınız.' });
    }
    const conv = findOrCreateDmConversation(myId, targetUser.id);
    return res.json({
        conversation: serializeDmConversationSummary(conv, myId),
    });
});
app.get('/api/dm/conversations/:id/messages', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const conv = dmConversations.find((c) => c.id === req.params.id);
    if (!conv || !conv.participantIds.includes(myId)) {
        return res.status(404).json({ error: 'Sohbet bulunamadı veya erişim izniniz yok.' });
    }
    return res.json({
        conversation: serializeDmConversationSummary(conv, myId),
        messages: conv.messages.slice(-200).map(serializeDmMessage),
    });
});
app.post('/api/dm/messages', authenticateToken, dmImageUploadMiddleware, (req, res) => {
    const myId = req.user.userId;
    const sender = users.find((u) => u.id === myId);
    if (!sender) {
        return res.status(401).json({ error: 'Oturum sahibi kullanıcı bulunamadı.' });
    }
    const conversationIdInput = typeof req.body?.conversationId === 'string' ? req.body.conversationId.trim() : '';
    const targetUserIdInput = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (rawText.length > 2000) {
        return res.status(400).json({ error: 'Mesaj en fazla 2000 karakter olabilir.' });
    }
    const file = req.file;
    if (!rawText && !file) {
        return res.status(400).json({ error: 'Lütfen bir mesaj yazın veya fotoğraf seçin.' });
    }
    // Strict multi-language profanity / insult check BEFORE saving anything
    if (rawText) {
        const moderation = checkProfanity(rawText);
        if (moderation.hasProfanity) {
            return res.status(400).json({
                error: moderation.reason ||
                    'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.',
                code: 'PROFANITY_BLOCKED',
            });
        }
    }
    let conv;
    if (conversationIdInput) {
        conv = dmConversations.find((c) => c.id === conversationIdInput);
        if (!conv || !conv.participantIds.includes(myId)) {
            return res.status(404).json({ error: 'Sohbet bulunamadı veya erişim izniniz yok.' });
        }
    }
    else if (targetUserIdInput) {
        const targetUser = users.find((u) => u.id === targetUserIdInput);
        if (!targetUser) {
            return res.status(404).json({ error: 'Alıcı kullanıcı bulunamadı.' });
        }
        if (targetUser.id === myId) {
            return res.status(400).json({ error: 'Kendinize mesaj gönderemezsiniz.' });
        }
        conv = findOrCreateDmConversation(myId, targetUser.id);
    }
    else {
        return res.status(400).json({ error: 'Sohbet veya alıcı seçilmelidir.' });
    }
    const recipientId = conv.participantIds.find((id) => id !== myId) || '';
    if (!recipientId) {
        return res.status(400).json({ error: 'Alıcı belirlenemedi.' });
    }
    let imageStoredName;
    let imageMimeType;
    let imageName;
    if (file) {
        const detected = detectSafeDmImageType(file.buffer);
        if (!detected) {
            return res.status(400).json({
                error: 'Yalnızca geçerli JPEG, PNG, WEBP veya GIF fotoğraflar yüklenebilir.',
            });
        }
        const storedFilename = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
        const targetPath = resolveSafeDmUploadPath(storedFilename);
        if (!targetPath) {
            return res.status(400).json({ error: 'Geçersiz dosya yolu.' });
        }
        try {
            fs.writeFileSync(targetPath, file.buffer);
        }
        catch (err) {
            console.error('Failed to store DM photo:', err);
            return res.status(500).json({ error: 'Fotoğraf diske kaydedilemedi.' });
        }
        const decodedOrig = Buffer.from(file.originalname || 'foto', 'latin1')
            .toString('utf8')
            .replace(/[^a-zA-Z0-9._-ğüşöçıİĞÜŞÖÇ ]/g, '_')
            .slice(0, 80);
        imageStoredName = storedFilename;
        imageMimeType = detected.mime;
        imageName = decodedOrig || `foto${detected.ext}`;
    }
    const nowIso = new Date().toISOString();
    const newMessage = {
        id: `dmm_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        conversationId: conv.id,
        senderId: sender.id,
        senderName: sender.name,
        senderUsername: sender.username,
        recipientId,
        text: rawText,
        ...(imageStoredName ? { imageStoredName, imageMimeType, imageName } : {}),
        createdAt: nowIso,
    };
    conv.messages.push(newMessage);
    if (conv.messages.length > 500) {
        const dropped = conv.messages.splice(0, conv.messages.length - 500);
        for (const old of dropped) {
            if (old.imageStoredName) {
                const oldPath = resolveSafeDmUploadPath(old.imageStoredName);
                if (oldPath && fs.existsSync(oldPath)) {
                    try {
                        fs.unlinkSync(oldPath);
                    }
                    catch {
                        // ignore cleanup error
                    }
                }
            }
        }
    }
    conv.updatedAt = nowIso;
    saveDmConversations(dmConversations);
    const serializedMsg = serializeDmMessage(newMessage);
    sendDmWsEvent([sender.id, recipientId], {
        type: 'dm:message',
        conversationId: conv.id,
        message: serializedMsg,
    });
    return res.status(201).json({
        message: serializedMsg,
        conversation: serializeDmConversationSummary(conv, myId),
    });
});
app.post('/api/dm/conversations/:id/read', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const conv = dmConversations.find((c) => c.id === req.params.id);
    if (!conv || !conv.participantIds.includes(myId)) {
        return res.status(404).json({ error: 'Sohbet bulunamadı.' });
    }
    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    for (const m of conv.messages) {
        if (m.recipientId === myId && !m.readAt) {
            m.readAt = nowIso;
            updatedCount += 1;
        }
    }
    if (updatedCount > 0) {
        saveDmConversations(dmConversations);
        const peerId = conv.participantIds.find((id) => id !== myId);
        if (peerId) {
            sendDmWsEvent([peerId, myId], {
                type: 'dm:read',
                conversationId: conv.id,
                readerId: myId,
                readAt: nowIso,
            });
        }
    }
    return res.json({
        updatedCount,
        unreadCount: getDmUnreadCountForUser(myId),
    });
});
app.delete('/api/dm/messages/:messageId', authenticateToken, (req, res) => {
    const myId = req.user.userId;
    const targetMessageId = req.params.messageId;
    for (const conv of dmConversations) {
        if (!conv.participantIds.includes(myId) && req.user.role !== 'admin')
            continue;
        const idx = conv.messages.findIndex((m) => m.id === targetMessageId);
        if (idx === -1)
            continue;
        const msg = conv.messages[idx];
        if (msg.senderId !== myId && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Yalnızca kendi gönderdiğiniz mesajları silebilirsiniz.' });
        }
        conv.messages.splice(idx, 1);
        conv.updatedAt = new Date().toISOString();
        saveDmConversations(dmConversations);
        if (msg.imageStoredName) {
            const filePath = resolveSafeDmUploadPath(msg.imageStoredName);
            if (filePath && fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                }
                catch {
                    // ignore cleanup error
                }
            }
        }
        sendDmWsEvent(conv.participantIds, {
            type: 'dm:deleted',
            conversationId: conv.id,
            messageId: msg.id,
        });
        return res.json({
            message: 'Mesaj silindi.',
            messageId: msg.id,
            conversationId: conv.id,
        });
    }
    return res.status(404).json({ error: 'Mesaj bulunamadı.' });
});
app.get('/api/dm/media/:filename', (req, res) => {
    const rawName = String(req.params.filename || '');
    const sig = typeof req.query.s === 'string' ? req.query.s : '';
    const safeName = path.basename(rawName);
    if (!safeName || !verifyDmMediaSignature(safeName, sig)) {
        return res.status(403).json({ error: 'Görsel bağlantısı geçersiz veya yetkisiz.' });
    }
    const filePath = resolveSafeDmUploadPath(safeName);
    if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Görsel bulunamadı.' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.sendFile(filePath);
});
// ==================== Social Graph, Profiles & Achievement Tunnel API ====================
app.get('/api/social/profile/:userId', optionalAuthenticateToken, (req, res) => {
    const targetId = String(req.params.userId || '').trim();
    const targetUser = users.find((u) => u.id === targetId);
    if (!targetUser) {
        return res.status(404).json({ error: 'Kullanıcı profili bulunamadı.' });
    }
    const viewerId = req.user?.userId;
    const profile = buildPublicProfileDetail(targetUser, viewerId);
    const posts = socialData.posts
        .filter((p) => p.authorId === targetUser.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p) => serializeSocialPost(p, viewerId));
    return res.json({ profile, posts });
});
app.get('/api/social/profile/:userId/connections', optionalAuthenticateToken, (req, res) => {
    const targetId = String(req.params.userId || '').trim();
    const targetUser = users.find((u) => u.id === targetId);
    if (!targetUser) {
        return res.status(404).json({ error: 'Kullanıcı profili bulunamadı.' });
    }
    const viewerId = req.user?.userId;
    const type = req.query.type === 'following' ? 'following' : 'followers';
    const ids = type === 'following' ? getFollowingIdsForUser(targetId) : getFollowerIdsForUser(targetId);
    const uniqueIds = Array.from(new Set(ids));
    const list = uniqueIds
        .map((uid) => users.find((u) => u.id === uid))
        .filter((u) => Boolean(u))
        .map((u) => toPublicUserCard(u, viewerId));
    return res.json({ type, users: list });
});
app.post('/api/social/follow/:targetUserId', authenticateToken, (req, res) => {
    const viewerId = req.user.userId;
    const targetUserId = String(req.params.targetUserId || '').trim();
    if (viewerId === targetUserId) {
        return res.status(400).json({ error: 'Kendini takip edemezsin.' });
    }
    const targetUser = users.find((u) => u.id === targetUserId);
    if (!targetUser) {
        return res.status(404).json({ error: 'Takip edilecek kullanıcı bulunamadı.' });
    }
    const existingIdx = socialData.follows.findIndex((f) => f.followerId === viewerId && f.followingId === targetUserId);
    let isFollowing = false;
    if (existingIdx !== -1) {
        socialData.follows.splice(existingIdx, 1);
        isFollowing = false;
    }
    else {
        socialData.follows.push({
            followerId: viewerId,
            followingId: targetUserId,
            createdAt: new Date().toISOString(),
        });
        isFollowing = true;
    }
    saveSocialData(socialData);
    broadcastLiveUsersUpdate('social');
    const viewerUser = users.find((u) => u.id === viewerId);
    return res.json({
        isFollowing,
        isMutual: isFollowing && isUserFollowing(targetUserId, viewerId),
        targetUser: toPublicUserCard(targetUser, viewerId),
        currentUser: viewerUser ? serializeUser(viewerUser) : undefined,
        message: isFollowing
            ? `@${targetUser.username || targetUser.name} takip ediliyor!`
            : `@${targetUser.username || targetUser.name} takipten çıkarıldı.`,
    });
});
app.get('/api/social/users/search', authenticateToken, (req, res) => {
    const viewerId = req.user.userId;
    const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
    const cleanUsernameQuery = normalizeUsernameInput(rawQuery);
    // Strictly require @username search (min 2 chars) - never dump full member directory
    if (cleanUsernameQuery.length < 2) {
        return res.json({ users: [] });
    }
    const matches = users
        .filter((u) => {
        if (u.id === viewerId)
            return false;
        const uname = (u.username || '').trim().toLowerCase();
        return Boolean(uname && uname.includes(cleanUsernameQuery));
    })
        .sort((a, b) => {
        const aName = (a.username || '').toLowerCase();
        const bName = (b.username || '').toLowerCase();
        const aExact = aName === cleanUsernameQuery ? 0 : aName.startsWith(cleanUsernameQuery) ? 1 : 2;
        const bExact = bName === cleanUsernameQuery ? 0 : bName.startsWith(cleanUsernameQuery) ? 1 : 2;
        if (aExact !== bExact)
            return aExact - bExact;
        return aName.localeCompare(bName, 'tr');
    })
        .slice(0, 15)
        .map((u) => toPublicUserCard(u, viewerId));
    return res.json({ users: matches });
});
app.get('/api/social/posts', optionalAuthenticateToken, (req, res) => {
    const viewerId = req.user?.userId;
    const filter = req.query.filter === 'following' ? 'following' : 'all';
    let list = [...socialData.posts];
    if (filter === 'following') {
        if (!viewerId) {
            return res.json({ posts: [] });
        }
        const followingSet = new Set([...getFollowingIdsForUser(viewerId), viewerId]);
        list = list.filter((p) => followingSet.has(p.authorId));
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({
        posts: list.slice(0, 80).map((p) => serializeSocialPost(p, viewerId)),
    });
});
app.post('/api/social/posts', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const user = users.find((u) => u.id === userId);
    if (!user) {
        return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    }
    const achievementId = String(req.body?.achievementId || '').trim().slice(0, 80);
    const rawCaption = typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 280) : '';
    const rawStatHighlight = typeof req.body?.statHighlight === 'string' ? req.body.statHighlight.trim().slice(0, 60) : '';
    if (rawCaption) {
        const capCheck = checkProfanity(rawCaption);
        if (capCheck.hasProfanity) {
            return res.status(400).json({
                error: 'Paylaşım notunda uygunsuz ifadeler tespit edildi. Lütfen temiz bir dil kullan.',
            });
        }
    }
    if (rawStatHighlight) {
        const statCheck = checkProfanity(rawStatHighlight);
        if (statCheck.hasProfanity) {
            return res.status(400).json({ error: 'Öne çıkan istatistikte uygunsuz ifade kullanılamaz.' });
        }
    }
    const serverBadges = computeServerAchievementBadges(user);
    const matchedBadge = serverBadges.find((b) => b.id === achievementId);
    let achievementTitle = '';
    let achievementDescription = '';
    let achievementCategory = 'study';
    let statHighlight = rawStatHighlight;
    if (matchedBadge) {
        if (!matchedBadge.unlocked) {
            return res.status(400).json({ error: 'Henüz kilidini açmadığın bir başarımı paylaşamazsın.' });
        }
        achievementTitle = matchedBadge.title;
        achievementDescription = matchedBadge.description;
        achievementCategory = matchedBadge.category;
        if (!statHighlight) {
            statHighlight = matchedBadge.progressText;
        }
    }
    else if (achievementId.startsWith('milestone_')) {
        const totalScore = computeUserScore(user);
        const totalStudyMinutes = computeServerUserStudyMinutes(user);
        const hours = Math.floor(totalStudyMinutes / 60);
        const mins = totalStudyMinutes % 60;
        const durationText = hours > 0 ? (mins > 0 ? `${hours} sa ${mins} dk` : `${hours} sa`) : `${mins} dk`;
        const streak = resolveEffectiveStreak(user);
        if (achievementId === 'milestone_study_time') {
            if (totalStudyMinutes < 5) {
                return res.status(400).json({ error: 'Çalışma süresi paylaşımı için en az 5 dakika çalışmalısın.' });
            }
            achievementTitle = 'Odaklanmış Çalışma Kilometre Taşı';
            achievementDescription = `Toplam ${durationText} aktif ders çalışma süresine ulaştı!`;
            achievementCategory = 'study';
            statHighlight = statHighlight || `${durationText} Çalışma`;
        }
        else if (achievementId === 'milestone_league_score') {
            if (totalScore < 20) {
                return res.status(400).json({ error: 'Lig puanı paylaşımı için en az 20 puan kazanmalısın.' });
            }
            achievementTitle = 'Lig & Puan Yükselişi';
            achievementDescription = `Toplam ${totalScore} lig puanı ve #${computeUserRank(user.id)} sıraya ulaştı!`;
            achievementCategory = 'exam';
            statHighlight = statHighlight || `${totalScore} Puan • #${computeUserRank(user.id)}`;
        }
        else if (achievementId === 'milestone_streak') {
            if (streak.currentStreak < 1) {
                return res.status(400).json({ error: 'Seri paylaşımı için aktif bir günlük serin olmalı.' });
            }
            achievementTitle = `${streak.currentStreak} Günlük Kesintisiz Seri`;
            achievementDescription = 'Her gün düzenli çalışarak seri ateşini canlı tutuyor!';
            achievementCategory = 'streak';
            statHighlight = statHighlight || `${streak.currentStreak} Gün Seri`;
        }
        else {
            return res.status(400).json({ error: 'Geçersiz başarım türü seçildi.' });
        }
    }
    else {
        return res.status(400).json({ error: 'Paylaşılacak geçerli bir başarım bulunamadı.' });
    }
    const newPost = {
        id: `soc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        authorId: user.id,
        achievementId,
        achievementTitle,
        achievementDescription,
        achievementCategory,
        caption: rawCaption || `${achievementTitle} başarımımı kazandım!`,
        ...(statHighlight ? { statHighlight } : {}),
        likes: [],
        comments: [],
        createdAt: new Date().toISOString(),
    };
    socialData.posts.unshift(newPost);
    if (socialData.posts.length > 500) {
        socialData.posts = socialData.posts.slice(0, 500);
    }
    saveSocialData(socialData);
    broadcastLiveUsersUpdate('social');
    return res.status(201).json({
        message: 'Başarımın Sosyal Tünele eklendi!',
        post: serializeSocialPost(newPost, userId),
    });
});
app.post('/api/social/posts/:postId/like', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const post = socialData.posts.find((p) => p.id === req.params.postId);
    if (!post) {
        return res.status(404).json({ error: 'Gönderi bulunamadı.' });
    }
    if (!Array.isArray(post.likes)) {
        post.likes = [];
    }
    const existingIdx = post.likes.indexOf(userId);
    if (existingIdx !== -1) {
        post.likes.splice(existingIdx, 1);
    }
    else {
        post.likes.push(userId);
    }
    saveSocialData(socialData);
    broadcastLiveUsersUpdate('social');
    return res.json({
        post: serializeSocialPost(post, userId),
    });
});
app.post('/api/social/posts/:postId/comments', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const post = socialData.posts.find((p) => p.id === req.params.postId);
    if (!post) {
        return res.status(404).json({ error: 'Gönderi bulunamadı.' });
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 220) : '';
    if (!text) {
        return res.status(400).json({ error: 'Lütfen boş yorum göndermeyin.' });
    }
    const profanityCheck = checkProfanity(text);
    if (profanityCheck.hasProfanity) {
        return res.status(400).json({
            error: 'Yorumunda uygunsuz ifadeler tespit edildi. Saygılı ve yapıcı yorumlar yazalım.',
        });
    }
    if (!Array.isArray(post.comments)) {
        post.comments = [];
    }
    post.comments.push({
        id: `soc_c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        authorId: userId,
        text,
        createdAt: new Date().toISOString(),
    });
    if (post.comments.length > 100) {
        post.comments = post.comments.slice(-100);
    }
    saveSocialData(socialData);
    broadcastLiveUsersUpdate('social');
    return res.status(201).json({
        post: serializeSocialPost(post, userId),
    });
});
app.delete('/api/social/posts/:postId', authenticateToken, (req, res) => {
    const userId = req.user.userId;
    const idx = socialData.posts.findIndex((p) => p.id === req.params.postId);
    if (idx === -1) {
        return res.status(404).json({ error: 'Gönderi bulunamadı.' });
    }
    const post = socialData.posts[idx];
    if (post.authorId !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Yalnızca kendi paylaşımlarını silebilirsin.' });
    }
    socialData.posts.splice(idx, 1);
    saveSocialData(socialData);
    broadcastLiveUsersUpdate('social');
    return res.json({ message: 'Paylaşım Sosyal Tünelden kaldırıldı.', postId: post.id });
});
// Catch-all 404 for unknown /api routes so HTML is NEVER returned for API requests
app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'İstenen API uç noktası bulunamadı.' });
});
// Multer & API JSON error handler
app.use((err, _req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Dosya boyutu en fazla 20 MB olabilir.' });
    }
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Gönderilen veri veya görsel boyutu çok büyük.' });
    }
    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: 'Geçersiz JSON istek gövdesi.' });
    }
    if (err) {
        return res.status(err.status || 500).json({ error: err.message || 'Sunucu hatası oluştu.' });
    }
    next();
});
function setupAppWebSockets(httpServer) {
    const duelWss = new WebSocketServer({ noServer: true });
    const pomodoroWss = new WebSocketServer({ noServer: true });
    const liveWss = new WebSocketServer({ noServer: true });
    const dmWss = new WebSocketServer({ noServer: true });
    const adminLiveSockets = new Set();
    broadcastLiveUsersUpdate = (reason) => {
        const hasSubscribers = adminSseClients.size > 0 || adminLiveSockets.size > 0;
        const snapshot = hasSubscribers ? buildAdminUsersSnapshot() : null;
        if (snapshot && adminSseClients.size > 0) {
            const sseFrame = `event: snapshot\ndata: ${JSON.stringify({ reason, ...snapshot })}\n\n`;
            for (const clientRes of Array.from(adminSseClients)) {
                try {
                    clientRes.write(sseFrame);
                }
                catch {
                    adminSseClients.delete(clientRes);
                }
            }
        }
        const adminSnapshotPayload = snapshot
            ? JSON.stringify({ type: 'users:snapshot', reason, ...snapshot })
            : null;
        const genericPayload = JSON.stringify({
            type: 'users:updated',
            reason,
            ts: Date.now(),
        });
        liveWss.clients.forEach((client) => {
            if (client.readyState !== WebSocket.OPEN)
                return;
            try {
                if (adminSnapshotPayload && adminLiveSockets.has(client)) {
                    client.send(adminSnapshotPayload);
                }
                else {
                    client.send(genericPayload);
                }
            }
            catch {
                adminLiveSockets.delete(client);
            }
        });
    };
    // Keep live WebSocket connections alive through Cloud Run / proxy idle timeouts
    const livePingInterval = setInterval(() => {
        liveWss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                try {
                    client.send(JSON.stringify({ type: 'live:ping', ts: Date.now() }));
                }
                catch {
                    adminLiveSockets.delete(client);
                }
            }
        });
        dmWss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                try {
                    client.send(JSON.stringify({ type: 'dm:ping', ts: Date.now() }));
                }
                catch {
                    // ignore
                }
            }
        });
    }, 20000);
    liveWss.on('close', () => clearInterval(livePingInterval));
    liveWss.on('connection', (ws) => {
        try {
            ws.send(JSON.stringify({ type: 'live:connected', ts: Date.now() }));
        }
        catch {
            // ignore
        }
        ws.on('message', (rawMsg) => {
            try {
                const msg = JSON.parse(String(rawMsg || '{}'));
                if (msg?.type === 'live:auth' && typeof msg.token === 'string' && msg.token.trim()) {
                    const resolved = resolveUserFromToken(msg.token.trim());
                    if (resolved && resolved.role === 'admin') {
                        adminLiveSockets.add(ws);
                        ws.send(JSON.stringify({
                            type: 'users:snapshot',
                            reason: 'ws-init',
                            ...buildAdminUsersSnapshot(),
                        }));
                    }
                }
            }
            catch {
                // ignore malformed live auth frames
            }
        });
        ws.on('close', () => {
            adminLiveSockets.delete(ws);
        });
        ws.on('error', () => {
            adminLiveSockets.delete(ws);
        });
    });
    dmWss.on('connection', (ws) => {
        let authedUserId = null;
        const detachDmSocket = () => {
            if (!authedUserId)
                return;
            const set = dmClientsByUser.get(authedUserId);
            if (set) {
                set.delete(ws);
                if (set.size === 0) {
                    dmClientsByUser.delete(authedUserId);
                }
            }
        };
        try {
            ws.send(JSON.stringify({ type: 'dm:connected', ts: Date.now() }));
        }
        catch {
            // ignore
        }
        ws.on('message', (rawMsg) => {
            try {
                const msg = JSON.parse(String(rawMsg || '{}'));
                if (msg?.type === 'dm:auth' && typeof msg.token === 'string' && msg.token.trim()) {
                    const resolved = resolveUserFromToken(msg.token.trim());
                    if (resolved) {
                        detachDmSocket();
                        authedUserId = resolved.userId;
                        let set = dmClientsByUser.get(authedUserId);
                        if (!set) {
                            set = new Set();
                            dmClientsByUser.set(authedUserId, set);
                        }
                        set.add(ws);
                        ws.send(JSON.stringify({
                            type: 'dm:authed',
                            userId: authedUserId,
                            unreadCount: getDmUnreadCountForUser(authedUserId),
                        }));
                    }
                }
                else if (msg?.type === 'dm:typing' && authedUserId) {
                    const convId = typeof msg.conversationId === 'string' ? msg.conversationId : '';
                    const conv = dmConversations.find((c) => c.id === convId && c.participantIds.includes(authedUserId));
                    if (conv) {
                        const peerId = conv.participantIds.find((id) => id !== authedUserId);
                        if (peerId) {
                            sendDmWsEvent([peerId], {
                                type: 'dm:typing',
                                conversationId: conv.id,
                                senderId: authedUserId,
                                isTyping: Boolean(msg.isTyping),
                            });
                        }
                    }
                }
            }
            catch {
                // ignore malformed DM frames
            }
        });
        ws.on('close', detachDmSocket);
        ws.on('error', detachDmSocket);
    });
    httpServer.on('upgrade', (request, socket, head) => {
        try {
            const pathname = new URL(request.url || '/', 'http://localhost').pathname;
            if (pathname === '/ws/duel') {
                duelWss.handleUpgrade(request, socket, head, (ws) => {
                    duelWss.emit('connection', ws, request);
                });
            }
            else if (pathname === '/ws/pomodoro') {
                pomodoroWss.handleUpgrade(request, socket, head, (ws) => {
                    pomodoroWss.emit('connection', ws, request);
                });
            }
            else if (pathname === '/ws/live') {
                liveWss.handleUpgrade(request, socket, head, (ws) => {
                    liveWss.emit('connection', ws, request);
                });
            }
            else if (pathname === '/ws/dm') {
                dmWss.handleUpgrade(request, socket, head, (ws) => {
                    dmWss.emit('connection', ws, request);
                });
            }
            else {
                socket.destroy();
            }
        }
        catch {
            socket.destroy();
        }
    });
    duelWss.on('connection', (ws) => {
        let joinedRoomCode = null;
        const clientId = 'duel_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        ws.send(JSON.stringify({ type: 'duel:connected', playerId: clientId }));
        ws.on('message', (rawMsg) => {
            try {
                const msg = JSON.parse(String(rawMsg || '{}'));
                const action = msg?.type;
                if (action === 'duel:create') {
                    const questions = Array.isArray(msg.questions)
                        ? msg.questions
                            .filter((q) => q && typeof q.prompt === 'string' && Array.isArray(q.options) && q.options.length >= 2)
                            .slice(0, 10)
                        : [];
                    if (questions.length < 3) {
                        ws.send(JSON.stringify({ type: 'duel:error', error: 'Düello için en az 3 soru seçilmelidir.' }));
                        return;
                    }
                    const code = generateDuelCode();
                    const hostName = String(msg.playerName || 'Öğrenci 1').trim().slice(0, 40);
                    const grade = String(msg.grade || '7. Sınıf').trim();
                    const room = {
                        code,
                        grade,
                        subject: String(msg.subject || 'Karma').trim(),
                        topicName: String(msg.topicName || 'Maarif Düellosu').trim(),
                        hostName,
                        status: 'WAITING',
                        currentRound: 0,
                        roundStartedAt: Date.now(),
                        questions,
                        createdAt: Date.now(),
                        players: [
                            {
                                playerId: clientId,
                                name: hostName,
                                grade,
                                score: 0,
                                correctCount: 0,
                                answeredRound: null,
                                lastPickIndex: null,
                                ws,
                            },
                        ],
                    };
                    duelRooms.set(code, room);
                    joinedRoomCode = code;
                    ws.send(JSON.stringify({ type: 'duel:state', room: serializeRoomForClients(room) }));
                }
                else if (action === 'duel:join') {
                    const code = String(msg.code || '').trim().toUpperCase();
                    const room = duelRooms.get(code);
                    if (!room) {
                        ws.send(JSON.stringify({ type: 'duel:error', error: 'Bu oda koduna ait aktif bir düello bulunamadı.' }));
                        return;
                    }
                    if (room.players.length >= 2 && !room.players.some((p) => p.playerId === clientId)) {
                        ws.send(JSON.stringify({ type: 'duel:error', error: 'Bu düello odası dolu (2/2 oyuncu).' }));
                        return;
                    }
                    const playerName = String(msg.playerName || 'Öğrenci 2').trim().slice(0, 40);
                    const grade = String(msg.grade || room.grade).trim();
                    if (!room.players.some((p) => p.playerId === clientId)) {
                        room.players.push({
                            playerId: clientId,
                            name: playerName,
                            grade,
                            score: 0,
                            correctCount: 0,
                            answeredRound: null,
                            lastPickIndex: null,
                            ws,
                        });
                    }
                    joinedRoomCode = code;
                    broadcastRoom(room, { type: 'duel:state', room: serializeRoomForClients(room) });
                }
                else if (action === 'duel:start') {
                    if (!joinedRoomCode)
                        return;
                    const room = duelRooms.get(joinedRoomCode);
                    if (!room || room.status === 'PLAYING')
                        return;
                    room.status = 'PLAYING';
                    room.currentRound = 0;
                    room.roundStartedAt = Date.now();
                    room.players.forEach((p) => {
                        p.score = 0;
                        p.correctCount = 0;
                        p.answeredRound = null;
                        p.lastPickIndex = null;
                    });
                    broadcastRoom(room, { type: 'duel:state', room: serializeRoomForClients(room) });
                    room.roundTimer = setTimeout(() => {
                        if (room.status === 'PLAYING') {
                            advanceDuelRoomRound(room);
                        }
                    }, 22000);
                }
                else if (action === 'duel:answer') {
                    if (!joinedRoomCode)
                        return;
                    const room = duelRooms.get(joinedRoomCode);
                    if (!room || room.status !== 'PLAYING')
                        return;
                    const player = room.players.find((p) => p.playerId === clientId);
                    if (!player || player.answeredRound === room.currentRound)
                        return;
                    const optionIndex = Number(msg.optionIndex);
                    const q = room.questions[room.currentRound];
                    player.answeredRound = room.currentRound;
                    player.lastPickIndex = optionIndex;
                    if (q && optionIndex === q.correctIndex) {
                        const elapsedSec = Math.max(0, (Date.now() - room.roundStartedAt) / 1000);
                        const speedBonus = Math.max(0, Math.round((20 - elapsedSec) * 3));
                        player.score += 100 + speedBonus;
                        player.correctCount += 1;
                    }
                    broadcastRoom(room, { type: 'duel:state', room: serializeRoomForClients(room) });
                    const allAnswered = room.players.every((p) => p.answeredRound === room.currentRound);
                    if (allAnswered) {
                        advanceDuelRoomRound(room);
                    }
                }
            }
            catch (err) {
                console.error('[WS Duel Error]', err);
            }
        });
        ws.on('close', () => {
            if (!joinedRoomCode)
                return;
            const room = duelRooms.get(joinedRoomCode);
            if (!room)
                return;
            room.players = room.players.filter((p) => p.playerId !== clientId);
            if (room.players.length === 0) {
                if (room.roundTimer)
                    clearTimeout(room.roundTimer);
                duelRooms.delete(joinedRoomCode);
            }
            else {
                broadcastRoom(room, {
                    type: 'duel:opponent_left',
                    room: serializeRoomForClients(room),
                });
            }
        });
    });
    pomodoroWss.on('connection', (ws) => {
        let currentRoomCode = null;
        const clientId = 'pomo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        const leaveCurrentRoom = () => {
            if (!currentRoomCode)
                return;
            const oldRoom = pomodoroRooms.get(currentRoomCode);
            if (oldRoom) {
                oldRoom.participants = oldRoom.participants.filter((p) => p.clientId !== clientId);
                oldRoom.lastActivityAt = Date.now();
                if (oldRoom.participants.length === 0) {
                    oldRoom.isRunning = false;
                }
                else {
                    broadcastPomodoroRoom(oldRoom, {
                        type: 'pomo:state',
                        room: serializePomodoroRoom(oldRoom),
                    });
                }
            }
            currentRoomCode = null;
        };
        ws.send(JSON.stringify({ type: 'pomo:connected', clientId }));
        ws.on('message', (rawMsg) => {
            try {
                const msg = JSON.parse(String(rawMsg || '{}'));
                const action = msg?.type;
                if (action === 'pomo:join' || action === 'pomo:join_default') {
                    const targetCode = action === 'pomo:join_default'
                        ? 'ODAK-1'
                        : String(msg.roomCode || 'ODAK-1').trim().toUpperCase();
                    const room = targetCode === 'ODAK-1' ? ensureDefaultPomodoroRoom() : pomodoroRooms.get(targetCode);
                    if (!room) {
                        ws.send(JSON.stringify({ type: 'pomo:error', error: 'Bu oda koduna ait çalışma odası bulunamadı.' }));
                        return;
                    }
                    leaveCurrentRoom();
                    const name = String(msg.name || 'Öğrenci').trim().slice(0, 40) || 'Öğrenci';
                    const grade = String(msg.grade || 'Öğrenci').trim().slice(0, 28) || 'Öğrenci';
                    const studyTopic = String(msg.studyTopic || 'Genel Ders Odaklanması').trim().slice(0, 80);
                    room.participants.push({ clientId, name, grade, studyTopic, ws });
                    room.lastActivityAt = Date.now();
                    currentRoomCode = room.code;
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:create') {
                    leaveCurrentRoom();
                    const code = generatePomodoroRoomCode();
                    const workMin = Math.max(5, Math.min(120, Math.round(Number(msg.workMinutes) || 25)));
                    const breakMin = Math.max(1, Math.min(60, Math.round(Number(msg.breakMinutes) || 5)));
                    const title = String(msg.title || 'Çalışma Odası').trim().slice(0, 50) || 'Çalışma Odası';
                    const name = String(msg.name || 'Öğrenci').trim().slice(0, 40) || 'Öğrenci';
                    const grade = String(msg.grade || 'Öğrenci').trim().slice(0, 28) || 'Öğrenci';
                    const studyTopic = String(msg.studyTopic || 'Genel Ders Odaklanması').trim().slice(0, 80);
                    const room = {
                        code,
                        title,
                        isDefault: false,
                        phase: 'work',
                        workMinutes: workMin,
                        breakMinutes: breakMin,
                        timeLeft: workMin * 60,
                        isRunning: false,
                        participants: [{ clientId, name, grade, studyTopic, ws }],
                        messages: [],
                        lastActivityAt: Date.now(),
                    };
                    pomodoroRooms.set(code, room);
                    currentRoomCode = code;
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:start') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    room.isRunning = true;
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:pause') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    room.isRunning = false;
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:reset') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    room.isRunning = false;
                    room.timeLeft = (room.phase === 'work' ? room.workMinutes : room.breakMinutes) * 60;
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:switch_phase') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    room.isRunning = false;
                    room.phase = room.phase === 'work' ? 'break' : 'work';
                    room.timeLeft = (room.phase === 'work' ? room.workMinutes : room.breakMinutes) * 60;
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:set_preset') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    room.isRunning = false;
                    room.workMinutes = Math.max(5, Math.min(120, Math.round(Number(msg.workMinutes) || 25)));
                    room.breakMinutes = Math.max(1, Math.min(60, Math.round(Number(msg.breakMinutes) || 5)));
                    room.phase = 'work';
                    room.timeLeft = room.workMinutes * 60;
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:update_topic') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    const participant = room.participants.find((p) => p.clientId === clientId);
                    if (!participant)
                        return;
                    participant.studyTopic = String(msg.studyTopic || 'Genel Ders Odaklanması').trim().slice(0, 80);
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
                else if (action === 'pomo:chat') {
                    if (!currentRoomCode)
                        return;
                    const room = pomodoroRooms.get(currentRoomCode);
                    if (!room)
                        return;
                    const participant = room.participants.find((p) => p.clientId === clientId);
                    const cleanText = String(msg.text || '').trim().slice(0, 240);
                    if (!participant || !cleanText)
                        return;
                    room.messages.push({
                        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        senderName: participant.name,
                        text: cleanText,
                        sentAt: new Date().toISOString(),
                    });
                    room.messages = room.messages.slice(-40);
                    room.lastActivityAt = Date.now();
                    broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
                }
            }
            catch (err) {
                console.error('[WS Pomodoro Error]', err);
            }
        });
        ws.on('close', () => {
            leaveCurrentRoom();
        });
    });
    // Authoritative 1-second server tick for all active shared Pomodoro rooms
    setInterval(() => {
        for (const room of pomodoroRooms.values()) {
            if (!room.isRunning || room.participants.length === 0)
                continue;
            if (room.timeLeft > 1) {
                room.timeLeft -= 1;
                broadcastPomodoroRoom(room, { type: 'pomo:tick', room: serializePomodoroRoom(room) });
            }
            else {
                const completedPhase = room.phase;
                room.phase = completedPhase === 'work' ? 'break' : 'work';
                room.timeLeft = (room.phase === 'work' ? room.workMinutes : room.breakMinutes) * 60;
                room.isRunning = false;
                broadcastPomodoroRoom(room, {
                    type: 'pomo:phase_complete',
                    completedPhase,
                    room: serializePomodoroRoom(room),
                });
                broadcastPomodoroRoom(room, { type: 'pomo:state', room: serializePomodoroRoom(room) });
            }
        }
    }, 1000);
    // Periodic cleanup for stale duel & empty non-default pomodoro rooms
    setInterval(() => {
        const cutoff = Date.now() - 45 * 60 * 1000;
        for (const [code, room] of duelRooms.entries()) {
            if (room.createdAt < cutoff) {
                if (room.roundTimer)
                    clearTimeout(room.roundTimer);
                duelRooms.delete(code);
            }
        }
        const pomoCutoff = Date.now() - 30 * 60 * 1000;
        for (const [code, room] of pomodoroRooms.entries()) {
            if (!room.isDefault && room.participants.length === 0 && room.lastActivityAt < pomoCutoff) {
                pomodoroRooms.delete(code);
            }
        }
    }, 5 * 60 * 1000);
}
async function startServer() {
    const portArgIdx = process.argv.indexOf('--port');
    const cliPort = portArgIdx !== -1 ? parseInt(process.argv[portArgIdx + 1], 10) : NaN;
    const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : NaN;
    const nginxPort = process.env.NGINX_PORT ? parseInt(process.env.NGINX_PORT, 10) : NaN;
    const PORT = !Number.isNaN(cliPort)
        ? cliPort
        : !Number.isNaN(envPort) && envPort !== nginxPort
            ? envPort
            : Number(process.env.DEFAULT_APP_PORT) || 3000;
    app.get('/.well-known/assetlinks.json', (_req, res) => {
        const candidates = [
            path.resolve(process.cwd(), 'dist', '.well-known', 'assetlinks.json'),
            path.resolve(process.cwd(), 'public', '.well-known', 'assetlinks.json'),
        ];
        const target = candidates.find((p) => fs.existsSync(p));
        if (!target) {
            return res.status(404).json({ error: 'assetlinks.json not found' });
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.sendFile(target);
    });
    if (process.env.NODE_ENV !== 'production') {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom',
        });
        app.use(vite.middlewares);
        app.use('*', async (req, res, next) => {
            const url = req.originalUrl;
            if (url === '/api' || url.startsWith('/api/')) {
                return res.status(404).json({ error: 'İstenen API uç noktası bulunamadı.' });
            }
            try {
                let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
                template = await vite.transformIndexHtml(url, template);
                res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
            }
            catch (e) {
                vite.ssrFixStacktrace(e);
                next(e);
            }
        });
    }
    else {
        app.use(express.static(path.resolve(process.cwd(), 'dist')));
        app.use('*', (req, res) => {
            if (req.originalUrl === '/api' || req.originalUrl.startsWith('/api/')) {
                return res.status(404).json({ error: 'İstenen API uç noktası bulunamadı.' });
            }
            res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
        });
    }
    // Final Express error handler so /api/* routes never return Express's default HTML error page
    app.use((err, req, res, _next) => {
        console.error('[Express Final Error]', req.originalUrl, err);
        if (res.headersSent)
            return;
        if (req.originalUrl === '/api' || req.originalUrl.startsWith('/api/')) {
            return res.status(err?.status || 500).json({
                error: err?.message || 'Sunucu işlemi sırasında beklenmeyen bir hata oluştu.',
            });
        }
        return res.status(err?.status || 500).send(err?.message || 'Internal Server Error');
    });
    const httpServer = http.createServer(app);
    setupAppWebSockets(httpServer);
    httpServer.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 okulGO Server + Duel & Pomodoro WebSockets running at http://localhost:${PORT}`);
    });
}
startServer().catch((err) => {
    console.error('Failed to start server:', err);
});
