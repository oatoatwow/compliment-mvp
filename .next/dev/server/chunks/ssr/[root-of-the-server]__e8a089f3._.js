module.exports = [
"[externals]/react/jsx-dev-runtime [external] (react/jsx-dev-runtime, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("react/jsx-dev-runtime", () => require("react/jsx-dev-runtime"));

module.exports = mod;
}),
"[project]/Desktop/compliment-mvp/pages/index.tsx [ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Home
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/react/jsx-dev-runtime [external] (react/jsx-dev-runtime, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/react [external] (react, cjs)");
;
;
const COMPLIMENTS = {
    TH: [
        "วันนี้คุณทำได้ดีมาก ขอบคุณที่พยายามนะ",
        "คุณเก่งกว่าที่คุณคิดอีกนะ",
        "พลังบวกของคุณทำให้คนรอบข้างยิ้มได้จริงๆ",
        "ค่อยๆ ไปก็ได้ แต่คุณกำลังไปถูกทางแล้ว",
        "แค่คุณอยู่ตรงนี้ก็มีความหมายมากแล้ว"
    ],
    EN: [
        "You’re doing better than you think—keep going.",
        "Your effort today matters. I’m proud of you.",
        "You have a calm strength that’s inspiring.",
        "Small steps still move you forward.",
        "You make things brighter just by being you."
    ]
};
function pickRandom(list, avoid) {
    if (list.length === 0) return "";
    if (list.length === 1) return list[0];
    let next = list[Math.floor(Math.random() * list.length)];
    while(avoid && next === avoid){
        next = list[Math.floor(Math.random() * list.length)];
    }
    return next;
}
function Home() {
    const [lang, setLang] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])("TH");
    const [current, setCurrent] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])("");
    const title = lang === "TH" ? "คำชมดีสามารถซื้อได้" : "Compliments you can buy";
    const sub = lang === "TH" ? "MVP: สุ่มคำชมก่อน (ยังไม่เปิดจ่ายเงิน)" : "MVP: random compliments (no payments yet)";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
        style: {
            maxWidth: 640,
            margin: "48px auto",
            padding: "0 16px",
            fontFamily: "system-ui"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h1", {
                style: {
                    marginBottom: 8
                },
                children: title
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("p", {
                style: {
                    marginTop: 0,
                    color: "#444"
                },
                children: sub
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 42,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                style: {
                    display: "flex",
                    gap: 8,
                    margin: "12px 0"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                        onClick: ()=>setLang("TH"),
                        disabled: lang === "TH",
                        children: "ไทย"
                    }, void 0, false, {
                        fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                        lineNumber: 45,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                        onClick: ()=>setLang("EN"),
                        disabled: lang === "EN",
                        children: "English"
                    }, void 0, false, {
                        fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                        lineNumber: 46,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 44,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                onClick: ()=>setCurrent(pickRandom(COMPLIMENTS[lang], current)),
                style: {
                    padding: "10px 14px"
                },
                children: lang === "TH" ? "สุ่มคำชม ✨" : "Random compliment ✨"
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                style: {
                    marginTop: 16,
                    padding: 16,
                    border: "1px solid #ddd",
                    borderRadius: 12,
                    background: "#fafafa"
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                    style: {
                        fontSize: 18,
                        lineHeight: 1.6
                    },
                    children: current || (lang === "TH" ? "กดปุ่มเพื่อสุ่มคำชม" : "Press the button to get a compliment")
                }, void 0, false, {
                    fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                    lineNumber: 57,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
                lineNumber: 56,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/Desktop/compliment-mvp/pages/index.tsx",
        lineNumber: 40,
        columnNumber: 5
    }, this);
}
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__e8a089f3._.js.map