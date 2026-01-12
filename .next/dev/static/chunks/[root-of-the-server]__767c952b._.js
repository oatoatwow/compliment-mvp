(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[turbopack]/browser/dev/hmr-client/hmr-client.ts [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/// <reference path="../../../shared/runtime-types.d.ts" />
/// <reference path="../../runtime/base/dev-globals.d.ts" />
/// <reference path="../../runtime/base/dev-protocol.d.ts" />
/// <reference path="../../runtime/base/dev-extensions.ts" />
__turbopack_context__.s([
    "connect",
    ()=>connect,
    "setHooks",
    ()=>setHooks,
    "subscribeToUpdate",
    ()=>subscribeToUpdate
]);
function connect({ addMessageListener, sendMessage, onUpdateError = console.error }) {
    addMessageListener((msg)=>{
        switch(msg.type){
            case 'turbopack-connected':
                handleSocketConnected(sendMessage);
                break;
            default:
                try {
                    if (Array.isArray(msg.data)) {
                        for(let i = 0; i < msg.data.length; i++){
                            handleSocketMessage(msg.data[i]);
                        }
                    } else {
                        handleSocketMessage(msg.data);
                    }
                    applyAggregatedUpdates();
                } catch (e) {
                    console.warn('[Fast Refresh] performing full reload\n\n' + "Fast Refresh will perform a full reload when you edit a file that's imported by modules outside of the React rendering tree.\n" + 'You might have a file which exports a React component but also exports a value that is imported by a non-React component file.\n' + 'Consider migrating the non-React component export to a separate file and importing it into both files.\n\n' + 'It is also possible the parent component of the component you edited is a class component, which disables Fast Refresh.\n' + 'Fast Refresh requires at least one parent function component in your React tree.');
                    onUpdateError(e);
                    location.reload();
                }
                break;
        }
    });
    const queued = globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS;
    if (queued != null && !Array.isArray(queued)) {
        throw new Error('A separate HMR handler was already registered');
    }
    globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS = {
        push: ([chunkPath, callback])=>{
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    };
    if (Array.isArray(queued)) {
        for (const [chunkPath, callback] of queued){
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    }
}
const updateCallbackSets = new Map();
function sendJSON(sendMessage, message) {
    sendMessage(JSON.stringify(message));
}
function resourceKey(resource) {
    return JSON.stringify({
        path: resource.path,
        headers: resource.headers || null
    });
}
function subscribeToUpdates(sendMessage, resource) {
    sendJSON(sendMessage, {
        type: 'turbopack-subscribe',
        ...resource
    });
    return ()=>{
        sendJSON(sendMessage, {
            type: 'turbopack-unsubscribe',
            ...resource
        });
    };
}
function handleSocketConnected(sendMessage) {
    for (const key of updateCallbackSets.keys()){
        subscribeToUpdates(sendMessage, JSON.parse(key));
    }
}
// we aggregate all pending updates until the issues are resolved
const chunkListsWithPendingUpdates = new Map();
function aggregateUpdates(msg) {
    const key = resourceKey(msg.resource);
    let aggregated = chunkListsWithPendingUpdates.get(key);
    if (aggregated) {
        aggregated.instruction = mergeChunkListUpdates(aggregated.instruction, msg.instruction);
    } else {
        chunkListsWithPendingUpdates.set(key, msg);
    }
}
function applyAggregatedUpdates() {
    if (chunkListsWithPendingUpdates.size === 0) return;
    hooks.beforeRefresh();
    for (const msg of chunkListsWithPendingUpdates.values()){
        triggerUpdate(msg);
    }
    chunkListsWithPendingUpdates.clear();
    finalizeUpdate();
}
function mergeChunkListUpdates(updateA, updateB) {
    let chunks;
    if (updateA.chunks != null) {
        if (updateB.chunks == null) {
            chunks = updateA.chunks;
        } else {
            chunks = mergeChunkListChunks(updateA.chunks, updateB.chunks);
        }
    } else if (updateB.chunks != null) {
        chunks = updateB.chunks;
    }
    let merged;
    if (updateA.merged != null) {
        if (updateB.merged == null) {
            merged = updateA.merged;
        } else {
            // Since `merged` is an array of updates, we need to merge them all into
            // one, consistent update.
            // Since there can only be `EcmascriptMergeUpdates` in the array, there is
            // no need to key on the `type` field.
            let update = updateA.merged[0];
            for(let i = 1; i < updateA.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateA.merged[i]);
            }
            for(let i = 0; i < updateB.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateB.merged[i]);
            }
            merged = [
                update
            ];
        }
    } else if (updateB.merged != null) {
        merged = updateB.merged;
    }
    return {
        type: 'ChunkListUpdate',
        chunks,
        merged
    };
}
function mergeChunkListChunks(chunksA, chunksB) {
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    return chunks;
}
function mergeChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted' || updateA.type === 'deleted' && updateB.type === 'added') {
        return undefined;
    }
    if (updateA.type === 'partial') {
        invariant(updateA.instruction, 'Partial updates are unsupported');
    }
    if (updateB.type === 'partial') {
        invariant(updateB.instruction, 'Partial updates are unsupported');
    }
    return undefined;
}
function mergeChunkListEcmascriptMergedUpdates(mergedA, mergedB) {
    const entries = mergeEcmascriptChunkEntries(mergedA.entries, mergedB.entries);
    const chunks = mergeEcmascriptChunksUpdates(mergedA.chunks, mergedB.chunks);
    return {
        type: 'EcmascriptMergedUpdate',
        entries,
        chunks
    };
}
function mergeEcmascriptChunkEntries(entriesA, entriesB) {
    return {
        ...entriesA,
        ...entriesB
    };
}
function mergeEcmascriptChunksUpdates(chunksA, chunksB) {
    if (chunksA == null) {
        return chunksB;
    }
    if (chunksB == null) {
        return chunksA;
    }
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeEcmascriptChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    if (Object.keys(chunks).length === 0) {
        return undefined;
    }
    return chunks;
}
function mergeEcmascriptChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted') {
        // These two completely cancel each other out.
        return undefined;
    }
    if (updateA.type === 'deleted' && updateB.type === 'added') {
        const added = [];
        const deleted = [];
        const deletedModules = new Set(updateA.modules ?? []);
        const addedModules = new Set(updateB.modules ?? []);
        for (const moduleId of addedModules){
            if (!deletedModules.has(moduleId)) {
                added.push(moduleId);
            }
        }
        for (const moduleId of deletedModules){
            if (!addedModules.has(moduleId)) {
                deleted.push(moduleId);
            }
        }
        if (added.length === 0 && deleted.length === 0) {
            return undefined;
        }
        return {
            type: 'partial',
            added,
            deleted
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'partial') {
        const added = new Set([
            ...updateA.added ?? [],
            ...updateB.added ?? []
        ]);
        const deleted = new Set([
            ...updateA.deleted ?? [],
            ...updateB.deleted ?? []
        ]);
        if (updateB.added != null) {
            for (const moduleId of updateB.added){
                deleted.delete(moduleId);
            }
        }
        if (updateB.deleted != null) {
            for (const moduleId of updateB.deleted){
                added.delete(moduleId);
            }
        }
        return {
            type: 'partial',
            added: [
                ...added
            ],
            deleted: [
                ...deleted
            ]
        };
    }
    if (updateA.type === 'added' && updateB.type === 'partial') {
        const modules = new Set([
            ...updateA.modules ?? [],
            ...updateB.added ?? []
        ]);
        for (const moduleId of updateB.deleted ?? []){
            modules.delete(moduleId);
        }
        return {
            type: 'added',
            modules: [
                ...modules
            ]
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'deleted') {
        // We could eagerly return `updateB` here, but this would potentially be
        // incorrect if `updateA` has added modules.
        const modules = new Set(updateB.modules ?? []);
        if (updateA.added != null) {
            for (const moduleId of updateA.added){
                modules.delete(moduleId);
            }
        }
        return {
            type: 'deleted',
            modules: [
                ...modules
            ]
        };
    }
    // Any other update combination is invalid.
    return undefined;
}
function invariant(_, message) {
    throw new Error(`Invariant: ${message}`);
}
const CRITICAL = [
    'bug',
    'error',
    'fatal'
];
function compareByList(list, a, b) {
    const aI = list.indexOf(a) + 1 || list.length;
    const bI = list.indexOf(b) + 1 || list.length;
    return aI - bI;
}
const chunksWithIssues = new Map();
function emitIssues() {
    const issues = [];
    const deduplicationSet = new Set();
    for (const [_, chunkIssues] of chunksWithIssues){
        for (const chunkIssue of chunkIssues){
            if (deduplicationSet.has(chunkIssue.formatted)) continue;
            issues.push(chunkIssue);
            deduplicationSet.add(chunkIssue.formatted);
        }
    }
    sortIssues(issues);
    hooks.issues(issues);
}
function handleIssues(msg) {
    const key = resourceKey(msg.resource);
    let hasCriticalIssues = false;
    for (const issue of msg.issues){
        if (CRITICAL.includes(issue.severity)) {
            hasCriticalIssues = true;
        }
    }
    if (msg.issues.length > 0) {
        chunksWithIssues.set(key, msg.issues);
    } else if (chunksWithIssues.has(key)) {
        chunksWithIssues.delete(key);
    }
    emitIssues();
    return hasCriticalIssues;
}
const SEVERITY_ORDER = [
    'bug',
    'fatal',
    'error',
    'warning',
    'info',
    'log'
];
const CATEGORY_ORDER = [
    'parse',
    'resolve',
    'code generation',
    'rendering',
    'typescript',
    'other'
];
function sortIssues(issues) {
    issues.sort((a, b)=>{
        const first = compareByList(SEVERITY_ORDER, a.severity, b.severity);
        if (first !== 0) return first;
        return compareByList(CATEGORY_ORDER, a.category, b.category);
    });
}
const hooks = {
    beforeRefresh: ()=>{},
    refresh: ()=>{},
    buildOk: ()=>{},
    issues: (_issues)=>{}
};
function setHooks(newHooks) {
    Object.assign(hooks, newHooks);
}
function handleSocketMessage(msg) {
    sortIssues(msg.issues);
    handleIssues(msg);
    switch(msg.type){
        case 'issues':
            break;
        case 'partial':
            // aggregate updates
            aggregateUpdates(msg);
            break;
        default:
            // run single update
            const runHooks = chunkListsWithPendingUpdates.size === 0;
            if (runHooks) hooks.beforeRefresh();
            triggerUpdate(msg);
            if (runHooks) finalizeUpdate();
            break;
    }
}
function finalizeUpdate() {
    hooks.refresh();
    hooks.buildOk();
    // This is used by the Next.js integration test suite to notify it when HMR
    // updates have been completed.
    // TODO: Only run this in test environments (gate by `process.env.__NEXT_TEST_MODE`)
    if (globalThis.__NEXT_HMR_CB) {
        globalThis.__NEXT_HMR_CB();
        globalThis.__NEXT_HMR_CB = null;
    }
}
function subscribeToChunkUpdate(chunkListPath, sendMessage, callback) {
    return subscribeToUpdate({
        path: chunkListPath
    }, sendMessage, callback);
}
function subscribeToUpdate(resource, sendMessage, callback) {
    const key = resourceKey(resource);
    let callbackSet;
    const existingCallbackSet = updateCallbackSets.get(key);
    if (!existingCallbackSet) {
        callbackSet = {
            callbacks: new Set([
                callback
            ]),
            unsubscribe: subscribeToUpdates(sendMessage, resource)
        };
        updateCallbackSets.set(key, callbackSet);
    } else {
        existingCallbackSet.callbacks.add(callback);
        callbackSet = existingCallbackSet;
    }
    return ()=>{
        callbackSet.callbacks.delete(callback);
        if (callbackSet.callbacks.size === 0) {
            callbackSet.unsubscribe();
            updateCallbackSets.delete(key);
        }
    };
}
function triggerUpdate(msg) {
    const key = resourceKey(msg.resource);
    const callbackSet = updateCallbackSets.get(key);
    if (!callbackSet) {
        return;
    }
    for (const callback of callbackSet.callbacks){
        callback(msg);
    }
    if (msg.type === 'notFound') {
        // This indicates that the resource which we subscribed to either does not exist or
        // has been deleted. In either case, we should clear all update callbacks, so if a
        // new subscription is created for the same resource, it will send a new "subscribe"
        // message to the server.
        // No need to send an "unsubscribe" message to the server, it will have already
        // dropped the update stream before sending the "notFound" message.
        updateCallbackSets.delete(key);
    }
}
}),
"[project]/Desktop/compliment-mvp/lib/compliments.ts [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// lib/compliments.ts
__turbopack_context__.s([
    "COMPLIMENTS",
    ()=>COMPLIMENTS,
    "pickRandom",
    ()=>pickRandom
]);
const COMPLIMENTS = {
    th: [
        "แค่คุณอยู่ตรงนี้ก็มีความหมายมากแล้ว",
        "คุณทำได้ดีมากแล้วจริง ๆ",
        "วันนี้อาจยาก แต่คุณก็ยังไม่ยอมแพ้—เท่มาก",
        "คุณมีเสน่ห์แบบที่คนอื่นเลียนแบบไม่ได้",
        "ขอบคุณที่พยายาม แม้ไม่มีใครเห็นทั้งหมด",
        "คุณเก่งเรื่อง “ไปต่อ” มากกว่าที่คุณคิด",
        "คุณเป็นคนที่อยู่ด้วยแล้วสบายใจ",
        "สิ่งที่คุณทำอยู่ มันค่อยๆ เปลี่ยนชีวิตคุณจริง ๆ",
        "คุณมีวินัยที่น่าชื่นชมมาก",
        "คุณเป็นคนมีน้ำใจ และมันมีค่าเสมอ"
    ],
    en: [
        "Just by being here, you already matter.",
        "You’re doing better than you think.",
        "You kept going—today that’s brave.",
        "Your vibe is uniquely yours, and it’s awesome.",
        "Thank you for trying, even when it’s hard.",
        "Consistency is your superpower.",
        "You make people feel safe and seen.",
        "Small steps. Real progress. That’s you.",
        "Your effort is visible—keep it up.",
        "You’ve got this. Seriously."
    ]
};
function pickRandom(list, last) {
    if (list.length === 0) return "";
    if (list.length === 1) return list[0];
    let next = list[Math.floor(Math.random() * list.length)];
    if (next === last) {
        const idx = list.indexOf(next);
        next = list[(idx + 1) % list.length];
    }
    return next;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/Desktop/compliment-mvp/pages/index.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Home
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/compliment-mvp/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/compliment-mvp/node_modules/styled-jsx/style.js [client] (ecmascript)");
// pages/index.tsx
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/compliment-mvp/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$lib$2f$compliments$2e$ts__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/compliment-mvp/lib/compliments.ts [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
const UI_TEXT = {
    th: {
        title: "คำชมดีสามารถซื้อได้ ✨",
        badge: "MVP: สุ่มคำชมก่อน (ยังไม่เปิดจ่ายเงินจริง) • กดแล้วรับพลังใจ",
        subtitle: "บางครั้งเราไม่ต้องการคำตอบ… แค่ต้องการ “คำชมที่ใช่” สักประโยค 💜",
        spin: "🎁 สุ่มคำชมให้หน่อย",
        copy: "📋 คัดลอกคำชม",
        tip: "ทิป: เปิดเสียง Relaxing แล้วค่อยกดสุ่ม จะฟีลดีขึ้นอีก 🎧",
        howTitle: "How it works",
        howText: "กด “สุ่มคำชม” → มีเอฟเฟกต์/เสียงคลิกเบาๆ → คำชมจะค่อยๆ โผล่แบบพิมพ์ทีละตัว (MVP ยังไม่มีจ่ายเงินจริง)",
        qrTitle: "Future payment (QR)",
        qrText: "เฟสถัดไป: สแกนจ่าย → ปลดล็อกคำชม 1 ครั้ง/ครั้งละ 10 บาท (ตอนนี้ยังไม่เชื่อม TrueMoney)",
        reset: "รีเซ็ตข้อความ",
        copied: "✅ คัดลอกแล้ว",
        readyText: "พร้อมแล้วกดปุ่มด้านล่าง เพื่อสุ่มคำชมแบบมีเอฟเฟกต์ ✨",
        music: "🎵 Relaxing",
        musicOn: "🎵 Relaxing: ON",
        langBtn: "🌐 ไทย"
    },
    en: {
        title: "Compliments you can buy ✨",
        badge: "MVP: random compliments (payment not enabled yet) • instant good vibes",
        subtitle: "Sometimes you don’t need answers… just the right compliment 💜",
        spin: "🎁 Give me a compliment",
        copy: "📋 Copy compliment",
        tip: "Tip: turn on Relaxing sound, then press the button 🎧",
        howTitle: "How it works",
        howText: "Press “Random compliment” → subtle effect + click → message appears with a typewriter reveal (MVP only, no payment yet)",
        qrTitle: "Future payment (QR)",
        qrText: "Next: pay via QR → unlock 1 compliment per payment (e.g., 10 THB) (not connected yet)",
        reset: "Reset message",
        copied: "✅ Copied",
        readyText: "Ready? Press the button for a compliment with effects ✨",
        music: "🎵 Relaxing",
        musicOn: "🎵 Relaxing: ON",
        langBtn: "🌐 English"
    }
};
function Home() {
    _s();
    const [lang, setLang] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("th");
    const t = UI_TEXT[lang];
    const [text, setText] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(t.readyText);
    const [last, setLast] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [musicOn, setMusicOn] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const audioCtxRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const nodesRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])([]);
    // update placeholder text when language changes (only if user hasn't rolled yet)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Home.useEffect": ()=>{
            setText({
                "Home.useEffect": (prev)=>{
                    const thDefault = UI_TEXT.th.readyText;
                    const enDefault = UI_TEXT.en.readyText;
                    if (prev === thDefault || prev === enDefault) return UI_TEXT[lang].readyText;
                    return prev;
                }
            }["Home.useEffect"]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
        }
    }["Home.useEffect"], [
        lang
    ]);
    const pool = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "Home.useMemo[pool]": ()=>__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$lib$2f$compliments$2e$ts__$5b$client$5d$__$28$ecmascript$29$__["COMPLIMENTS"][lang]
    }["Home.useMemo[pool]"], [
        lang
    ]);
    // ------- tiny click sound (no file)
    function clickSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = audioCtxRef.current || new AudioCtx();
            audioCtxRef.current = ctx;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "sine";
            o.frequency.value = 520;
            g.gain.value = 0.0001;
            o.connect(g);
            g.connect(ctx.destination);
            const t0 = ctx.currentTime;
            o.start();
            g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.10);
            o.stop(t0 + 0.11);
        } catch  {}
    }
    // ------- Lofi generator (no mp3) -------
    function startLofi() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;
        // master
        const master = ctx.createGain();
        master.gain.value = 0.16;
        master.connect(ctx.destination);
        // gentle compression
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -22;
        comp.knee.value = 18;
        comp.ratio.value = 3.2;
        comp.attack.value = 0.01;
        comp.release.value = 0.18;
        comp.connect(master);
        // ===== Vinyl noise =====
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for(let i = 0; i < bufferSize; i++)data[i] = (Math.random() * 2 - 1) * 0.25;
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;
        const noiseLP = ctx.createBiquadFilter();
        noiseLP.type = "lowpass";
        noiseLP.frequency.value = 2200;
        const noiseHP = ctx.createBiquadFilter();
        noiseHP.type = "highpass";
        noiseHP.frequency.value = 120;
        const noiseGain = ctx.createGain();
        noiseGain.gain.value = 0.12;
        noise.connect(noiseLP);
        noiseLP.connect(noiseHP);
        noiseHP.connect(noiseGain);
        noiseGain.connect(comp);
        // tiny crackle (random clicks)
        const crackleGain = ctx.createGain();
        crackleGain.gain.value = 0.0;
        crackleGain.connect(comp);
        function crackleTick() {
            if (!nodesRef.current.length) return;
            const t0 = ctx.currentTime;
            crackleGain.gain.setValueAtTime(0.0001, t0);
            crackleGain.gain.exponentialRampToValueAtTime(0.08, t0 + 0.002);
            crackleGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.012);
            setTimeout(crackleTick, 220 + Math.random() * 900);
        }
        // ===== Chords (soft, lowpassed) =====
        const chordBus = ctx.createGain();
        chordBus.gain.value = 0.20;
        const chordLP = ctx.createBiquadFilter();
        chordLP.type = "lowpass";
        chordLP.frequency.value = measuredMobile() ? 1100 : 1400;
        chordBus.connect(chordLP);
        chordLP.connect(comp);
        // simple lo-fi-ish progression in C major: Am7 -> Dm7 -> G7 -> Cmaj7
        const prog = [
            [
                220.0,
                261.63,
                329.63,
                392.0
            ],
            [
                293.66,
                349.23,
                392.0,
                440.0
            ],
            [
                196.0,
                246.94,
                293.66,
                349.23
            ],
            [
                261.63,
                329.63,
                392.0,
                493.88
            ]
        ];
        let step = 0;
        const chordGainPerVoice = 0.07;
        const voices = (freqs)=>{
            return freqs.map((f)=>{
                const o = ctx.createOscillator();
                o.type = "triangle";
                o.frequency.value = f;
                const g = ctx.createGain();
                g.gain.value = 0.0001;
                // wow/flutter (slow pitch wobble)
                const lfo = ctx.createOscillator();
                lfo.type = "sine";
                lfo.frequency.value = 0.12 + Math.random() * 0.08;
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 2.2;
                lfo.connect(lfoGain);
                lfoGain.connect(o.frequency);
                o.connect(g);
                g.connect(chordBus);
                o.start();
                lfo.start();
                return {
                    o,
                    g,
                    lfo,
                    lfoGain
                };
            });
        };
        let currentVoices = voices(prog[0]);
        function setChord(next) {
            const now = ctx.currentTime;
            // fade out old
            currentVoices.forEach(({ g })=>{
                g.gain.setValueAtTime(g.gain.value, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
            });
            // create new voices & fade in
            const newVoices = voices(next);
            newVoices.forEach(({ g })=>{
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(chordGainPerVoice, now + 0.16);
            });
            // stop old oscillators a bit later
            setTimeout(()=>{
                try {
                    currentVoices.forEach(({ o, lfo })=>{
                        o.stop();
                        lfo.stop();
                    });
                } catch  {}
                currentVoices = newVoices;
            }, 260);
        }
        // ===== Beat (very soft) =====
        const beatBus = ctx.createGain();
        beatBus.gain.value = 0.22;
        beatBus.connect(comp);
        function kick(at) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "sine";
            o.frequency.setValueAtTime(110, at);
            o.frequency.exponentialRampToValueAtTime(48, at + 0.09);
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(0.65, at + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
            o.connect(g);
            g.connect(beatBus);
            o.start(at);
            o.stop(at + 0.20);
        }
        function hat(at) {
            // filtered noise burst
            const b = ctx.createBuffer(1, 0.02 * ctx.sampleRate, ctx.sampleRate);
            const ch = b.getChannelData(0);
            for(let i = 0; i < ch.length; i++)ch[i] = Math.random() * 2 - 1;
            const s = ctx.createBufferSource();
            s.buffer = b;
            const hp = ctx.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = 7000;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(0.20, at + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
            s.connect(hp);
            hp.connect(g);
            g.connect(beatBus);
            s.start(at);
            s.stop(at + 0.05);
        }
        function snare(at) {
            // noise + tone
            const b = ctx.createBuffer(1, 0.10 * ctx.sampleRate, ctx.sampleRate);
            const ch = b.getChannelData(0);
            for(let i = 0; i < ch.length; i++)ch[i] = (Math.random() * 2 - 1) * 0.65;
            const s = ctx.createBufferSource();
            s.buffer = b;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1800;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(0.28, at + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
            s.connect(bp);
            bp.connect(g);
            g.connect(beatBus);
            // little body tone
            const o = ctx.createOscillator();
            const og = ctx.createGain();
            o.type = "triangle";
            o.frequency.setValueAtTime(220, at);
            og.gain.setValueAtTime(0.0001, at);
            og.gain.exponentialRampToValueAtTime(0.10, at + 0.01);
            og.gain.exponentialRampToValueAtTime(0.0001, at + 0.10);
            o.connect(og);
            og.connect(beatBus);
            s.start(at);
            s.stop(at + 0.14);
            o.start(at);
            o.stop(at + 0.14);
        }
        // scheduling loop
        const bpm = 78;
        const stepDur = 60 / bpm / 2; // 8th note
        let nextTime = ctx.currentTime + 0.05;
        let tick = 0;
        let running = true;
        function scheduler() {
            if (!running) return;
            const now = ctx.currentTime;
            while(nextTime < now + 0.12){
                // simple pattern: kick on 1, (and sometimes), snare on 3, hats on offbeats
                const isBarStart = tick % 16 === 0; // 2 bars of 8th
                const pos = tick % 8;
                if (pos === 0) kick(nextTime);
                if (pos === 4) snare(nextTime);
                if (pos % 2 === 1) hat(nextTime); // offbeat hats
                // chord change every 2 bars
                if (isBarStart) {
                    setChord(prog[step % prog.length]);
                    step++;
                }
                tick++;
                nextTime += stepDur;
            }
            setTimeout(scheduler, 35);
        }
        // helper to detect mobile to soften highs
        function measuredMobile() {
            return ("TURBOPACK compile-time value", "object") !== "undefined" && window.innerWidth < 560;
        }
        noise.start();
        crackleTick();
        scheduler();
        // keep references for stopping
        nodesRef.current = [
            master,
            comp,
            noise,
            noiseLP,
            noiseHP,
            noiseGain,
            crackleGain,
            chordBus,
            chordLP,
            beatBus,
            {
                stopAll: ()=>{
                    running = false;
                }
            },
            // keep current voices container
            {
                getVoices: ()=>currentVoices
            }
        ];
    }
    function stopLofi() {
        const ctx = audioCtxRef.current;
        if (!ctx) return;
        const nodes = nodesRef.current;
        const master = nodes[0];
        const stopper = nodes.find((n)=>n?.stopAll)?.stopAll;
        const voicesGetter = nodes.find((n)=>n?.getVoices)?.getVoices;
        try {
            if (stopper) stopper();
        } catch  {}
        const now = ctx.currentTime;
        try {
            if (master?.gain) {
                master.gain.setValueAtTime(master.gain.value, now);
                master.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
            }
        } catch  {}
        setTimeout(()=>{
            try {
                // stop chord voices
                const vs = voicesGetter ? voicesGetter() : [];
                vs.forEach(({ o, lfo })=>{
                    try {
                        o.stop();
                    } catch  {}
                    try {
                        lfo.stop();
                    } catch  {}
                });
                // stop buffer sources if any
                nodes.forEach((n)=>{
                    if (n && typeof n.stop === "function") {
                        try {
                            n.stop();
                        } catch  {}
                    }
                });
            } catch  {}
            nodesRef.current = [];
        }, 1100);
    }
    async function typewriter(next) {
        setText(""); // clear first
        const speed = 18;
        for(let i = 0; i < next.length; i++){
            setText((prev)=>prev + next[i]);
            // eslint-disable-next-line no-await-in-loop
            await new Promise((r)=>setTimeout(r, speed));
        }
    }
    function throwConfetti() {
        const wrap = document.getElementById("confetti");
        if (!wrap) return;
        const N = 18;
        const cx = window.innerWidth * 0.5;
        const cy = window.innerHeight * 0.43;
        for(let i = 0; i < N; i++){
            const p = document.createElement("div");
            p.className = "piece";
            const size = 6 + Math.random() * 10;
            p.style.width = `${size}px`;
            p.style.height = `${size}px`;
            const hue = Math.floor(Math.random() * 360);
            p.style.background = `hsl(${hue} 90% 70%)`;
            const x0 = `${cx + (Math.random() * 40 - 20)}px`;
            const y0 = `${cy + (Math.random() * 20 - 10)}px`;
            const x1 = `${cx + (Math.random() * 360 - 180)}px`;
            const y1 = `${cy + (220 + Math.random() * 240)}px`;
            p.style.setProperty("--x0", x0);
            p.style.setProperty("--y0", y0);
            p.style.setProperty("--x1", x1);
            p.style.setProperty("--y1", y1);
            wrap.appendChild(p);
            p.addEventListener("animationend", ()=>p.remove());
        }
    }
    async function onSpin() {
        clickSound();
        setBusy(true);
        // subtle delay for drama
        await new Promise((r)=>setTimeout(r, 240));
        const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$lib$2f$compliments$2e$ts__$5b$client$5d$__$28$ecmascript$29$__["pickRandom"])(pool, last);
        setLast(next);
        throwConfetti();
        await typewriter(next);
        setBusy(false);
    }
    async function onCopy() {
        clickSound();
        try {
            await navigator.clipboard.writeText(text.trim());
            const old = t.copy;
            // quick feedback
            const btn = document.getElementById("copyBtn");
            if (btn) btn.textContent = t.copied;
            setTimeout(()=>{
                if (btn) btn.textContent = old;
            }, 900);
        } catch  {
            alert(lang === "th" ? "คัดลอกไม่สำเร็จ (เบราว์เซอร์บล็อก)" : "Copy failed (browser blocked).");
        }
    }
    function toggleLang() {
        clickSound();
        setLang((p)=>p === "th" ? "en" : "th");
    }
    function toggleMusic() {
        clickSound();
        setMusicOn((prev)=>{
            const next = !prev;
            if (next) startLofi();
            else stopLofi();
            return next;
        });
    }
    function reset() {
        clickSound();
        setText(t.readyText);
        setLast("");
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-248e29f0430fa732" + " " + "noise"
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 534,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                id: "confetti",
                className: "jsx-248e29f0430fa732" + " " + "confetti"
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 535,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "jsx-248e29f0430fa732" + " " + "wrap",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "jsx-248e29f0430fa732" + " " + "container",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                            className: "jsx-248e29f0430fa732" + " " + "header",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "jsx-248e29f0430fa732" + " " + "brand",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "title",
                                            children: t.title
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 541,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "badge",
                                            children: t.badge
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 542,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 540,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "jsx-248e29f0430fa732" + " " + "tools",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            onClick: toggleLang,
                                            className: "jsx-248e29f0430fa732" + " " + `pill ${lang === "en" ? "pressed" : ""}`,
                                            children: t.langBtn
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 546,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            onClick: toggleMusic,
                                            className: "jsx-248e29f0430fa732" + " " + `pill ${musicOn ? "pressed" : ""}`,
                                            children: musicOn ? t.musicOn : t.music
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 549,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 545,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                            lineNumber: 539,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "jsx-248e29f0430fa732" + " " + "grid",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "jsx-248e29f0430fa732" + " " + "card pad hero",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "sub",
                                            children: t.subtitle
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 557,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + `box ${busy ? "burst" : ""}`,
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "jsx-248e29f0430fa732" + " " + "glow"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 560,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "jsx-248e29f0430fa732" + " " + `compliment ${busy ? "" : "pop"}`,
                                                    children: text
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 561,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 559,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "ctaRow",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    onClick: onSpin,
                                                    disabled: busy,
                                                    className: "jsx-248e29f0430fa732" + " " + "bigbtn",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            "aria-hidden": "true",
                                                            className: "jsx-248e29f0430fa732" + " " + "shine"
                                                        }, void 0, false, {
                                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                            lineNumber: 566,
                                                            columnNumber: 19
                                                        }, this),
                                                        busy ? "⏳ ..." : t.spin
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 565,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    id: "copyBtn",
                                                    onClick: onCopy,
                                                    className: "jsx-248e29f0430fa732" + " " + "secondary",
                                                    children: t.copy
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 569,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 564,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "hint",
                                            children: t.tip
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 574,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 556,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                                    className: "jsx-248e29f0430fa732" + " " + "side",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "card mini",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                                    className: "jsx-248e29f0430fa732",
                                                    children: t.howTitle
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 579,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "jsx-248e29f0430fa732" + " " + "small",
                                                    children: t.howText
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 580,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 578,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "jsx-248e29f0430fa732" + " " + "card mini",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                                    className: "jsx-248e29f0430fa732",
                                                    children: t.qrTitle
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 584,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "jsx-248e29f0430fa732" + " " + "qr",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-248e29f0430fa732" + " " + "fake",
                                                            children: "QR PLACEHOLDER"
                                                        }, void 0, false, {
                                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                            lineNumber: 586,
                                                            columnNumber: 19
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-248e29f0430fa732" + " " + "small",
                                                            children: t.qrText
                                                        }, void 0, false, {
                                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                            lineNumber: 587,
                                                            columnNumber: 19
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                                    lineNumber: 585,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                            lineNumber: 583,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 577,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                            lineNumber: 555,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                            className: "jsx-248e29f0430fa732" + " " + "footer",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "jsx-248e29f0430fa732",
                                    children: [
                                        "Made for happiness • ",
                                        lang.toUpperCase()
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 594,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    onClick: reset,
                                    className: "jsx-248e29f0430fa732" + " " + "link",
                                    children: t.reset
                                }, void 0, false, {
                                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                                    lineNumber: 595,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                            lineNumber: 593,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                    lineNumber: 538,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 537,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$compliment$2d$mvp$2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                id: "248e29f0430fa732",
                children: ":root{--bg1:#0b1220;--bg2:#0f1a33;--card:#0e1730cc;--stroke:#ffffff14;--text:#eaf0ff;--muted:#b8c3e6;--accent:#7c5cff;--accent2:#34d399;--shadow:0 18px 60px #00000073;--radius:22px}*{box-sizing:border-box}html,body{height:100%}body{color:var(--text);background:radial-gradient(1200px 700px at 10% 0%,#7c5cff59,transparent 55%),radial-gradient(1000px 700px at 90% 10%,#34d39938,transparent 60%),radial-gradient(900px 600px at 50% 120%,#ff4d6d2e,transparent 55%),linear-gradient(140deg,var(--bg1),var(--bg2));margin:0;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Noto Sans,Ubuntu,Cantarell,Helvetica Neue,Arial;overflow-x:hidden}.noise{pointer-events:none;mix-blend-mode:overlay;opacity:.14;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.25'/%3E%3C/svg%3E\");position:fixed;inset:0}.confetti{pointer-events:none;position:fixed;inset:0;overflow:hidden}.piece{opacity:.95;border-radius:4px;width:10px;height:10px;animation:.9s ease-out forwards fall;position:absolute}@keyframes fall{0%{transform:translate(var(--x0),var(--y0))rotate(0deg);opacity:1}to{transform:translate(var(--x1),var(--y1))rotate(220deg);opacity:0}}.wrap{place-items:center;min-height:100%;padding:28px 16px 40px;display:grid}.container{gap:18px;width:min(980px,100%);display:grid}.header{justify-content:space-between;align-items:flex-start;gap:14px;display:flex}.brand{flex-direction:column;gap:6px;display:flex}.title{letter-spacing:.2px;font-size:max(26px,min(3.4vw,42px));font-weight:800}.badge{color:var(--muted);border:1px solid var(--stroke);background:#ffffff0f;border-radius:999px;width:fit-content;padding:7px 10px;font-size:12px}.tools{flex-wrap:wrap;justify-content:flex-end;gap:10px;display:flex}.pill{border:1px solid var(--stroke);color:var(--text);cursor:pointer;-webkit-user-select:none;user-select:none;background:#ffffff0f;border-radius:999px;padding:10px 12px;transition:transform .15s,background .2s,border-color .2s}.pill:hover{background:#ffffff1a;border-color:#ffffff2a;transform:translateY(-1px)}.pill:active{transform:translateY(0)scale(.98)}.pill.pressed{border-color:#7c5cff8c;box-shadow:0 0 0 4px #7c5cff1f}.grid{grid-template-columns:1.2fr .8fr;gap:16px;display:grid}@media (width<=860px){.grid{grid-template-columns:1fr}}.card{background:var(--card);border:1px solid var(--stroke);border-radius:var(--radius);box-shadow:var(--shadow);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}.pad{padding:20px}.hero{position:relative;overflow:hidden}.hero:before{content:\"\";opacity:.9;pointer-events:none;background:radial-gradient(600px 280px at 15% 10%,#7c5cff40,#0000 55%),radial-gradient(600px 280px at 90% 20%,#34d3992e,#0000 60%);position:absolute;inset:-2px}.sub{color:var(--muted);font-size:14.5px;line-height:1.5;position:relative}.box{border:1px solid var(--stroke);text-align:center;background:#ffffff0a;border-radius:18px;justify-content:center;align-items:center;min-height:120px;margin-top:14px;padding:18px;display:flex;position:relative;overflow:hidden}.glow{opacity:0;pointer-events:none;background:radial-gradient(260px 140px,#7c5cff2e,#0000 62%);transition:opacity .25s;position:absolute;inset:-60px}.box.burst .glow{opacity:1}.compliment{letter-spacing:.1px;font-size:max(18px,min(2.2vw,26px));font-weight:750;line-height:1.35;position:relative}.pop{animation:.28s ease-out pop}@keyframes pop{0%{opacity:0;transform:scale(.98)}to{opacity:1;transform:scale(1)}}.ctaRow{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;display:flex;position:relative}.bigbtn{color:#fff;letter-spacing:.2px;cursor:pointer;background:radial-gradient(200px 120px at 20% 30%,#ffffff2e,transparent 60%),linear-gradient(135deg,var(--accent),#4aa3ff);border:0;border-radius:16px;flex:1;min-width:220px;padding:14px 16px;font-size:16px;font-weight:800;transition:transform .15s,filter .2s,box-shadow .2s;position:relative;overflow:hidden;box-shadow:0 14px 40px #7c5cff47}.bigbtn:hover{filter:brightness(1.05);transform:translateY(-2px);box-shadow:0 18px 55px #7c5cff59}.bigbtn:active{transform:translateY(0)scale(.98)}.bigbtn:disabled{opacity:.7;cursor:not-allowed;transform:none}.shine{pointer-events:none;background:linear-gradient(115deg,#0000 30%,#fff3 40%,#0000 55%);animation:2.6s ease-in-out infinite shine;position:absolute;inset:-40% -30%;transform:translate(-60%)rotate(8deg)}@keyframes shine{0%{opacity:0;transform:translate(-65%)rotate(8deg)}20%{opacity:.9}55%{opacity:.35}to{opacity:0;transform:translate(65%)rotate(8deg)}}.secondary{border:1px solid var(--stroke);min-width:210px;color:var(--text);cursor:pointer;background:#ffffff0f;border-radius:16px;padding:14px;font-weight:700;transition:transform .15s,background .2s,border-color .2s}.secondary:hover{background:#ffffff1a;border-color:#ffffff2a;transform:translateY(-1px)}.secondary:active{transform:translateY(0)scale(.98)}.hint{color:var(--muted);text-align:center;margin-top:10px;font-size:13px;position:relative}.side{gap:12px;display:grid}.mini{padding:16px}.mini h3{color:var(--muted);letter-spacing:.2px;text-transform:uppercase;margin:0 0 8px;font-size:14px;font-weight:800}.small{color:var(--muted);font-size:13px;line-height:1.45}.qr{background:#ffffff08;border:1px dashed #ffffff38;border-radius:18px;gap:10px;padding:16px;display:grid}.fake{border:1px solid var(--stroke);color:#ffffffbf;letter-spacing:.3px;background:repeating-linear-gradient(0deg,#ffffff0f,#ffffff0f 6px,#ffffff05 6px 12px),radial-gradient(300px 120px at 20% 20%,#34d39924,#0000 60%),radial-gradient(300px 120px at 80% 30%,#7c5cff2e,#0000 60%);border-radius:14px;place-items:center;height:170px;font-weight:800;display:grid}.footer{color:#ffffff8c;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;font-size:12px;display:flex}.link{color:#ffffffbf;cursor:pointer;background:0 0;border:none;border-bottom:1px dashed #ffffff40;padding:0}.link:hover{color:#fff;border-bottom-color:#ffffff73}@media (prefers-reduced-motion:reduce){.shine{animation:none}.piece{animation:none;display:none}}"
            }, void 0, false, void 0, this)
        ]
    }, void 0, true);
}
_s(Home, "GHgHhoonjY38xAc5eztU1+10LWc=");
_c = Home;
var _c;
__turbopack_context__.k.register(_c, "Home");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[next]/entry/page-loader.ts { PAGE => \"[project]/Desktop/compliment-mvp/pages/index.tsx [client] (ecmascript)\" } [client] (ecmascript)", ((__turbopack_context__, module, exports) => {

const PAGE_PATH = "/";
(window.__NEXT_P = window.__NEXT_P || []).push([
    PAGE_PATH,
    ()=>{
        return __turbopack_context__.r("[project]/Desktop/compliment-mvp/pages/index.tsx [client] (ecmascript)");
    }
]);
// @ts-expect-error module.hot exists
if (module.hot) {
    // @ts-expect-error module.hot exists
    module.hot.dispose(function() {
        window.__NEXT_P.push([
            PAGE_PATH
        ]);
    });
}
}),
"[hmr-entry]/hmr-entry.js { ENTRY => \"[project]/Desktop/compliment-mvp/pages/index\" }", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.r("[next]/entry/page-loader.ts { PAGE => \"[project]/Desktop/compliment-mvp/pages/index.tsx [client] (ecmascript)\" } [client] (ecmascript)");
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__767c952b._.js.map