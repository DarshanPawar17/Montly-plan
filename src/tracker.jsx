import { useState, useEffect, useCallback } from "react";

// ── DATA ─────────────────────────────────────────────────────────────────────
const WEEKS = [
  {
    week: 1, color: "#FF6B35", label: "DSA Sprint + Backend Core",
    days: [
      { day: "Mon", dsa: "Recursion — 5 problems (0/25)", mern: "Revise Express.js: routing, middleware, REST APIs" },
      { day: "Tue", dsa: "Recursion — 5 more problems", mern: "MongoDB: Schema design, CRUD with Mongoose" },
      { day: "Wed", dsa: "Bit Manipulation — 9 problems (0/18)", mern: "Auth: JWT, bcrypt, cookies — build login/register API" },
      { day: "Thu", dsa: "Bit Manipulation — finish all 9", mern: "Error handling middleware, env vars, folder structure" },
      { day: "Fri", dsa: "Heaps — 8 problems (0/17)", mern: "Build a mini REST API (Todo/Notes) from scratch" },
      { day: "Sat", dsa: "Heaps — finish 9 remaining", mern: "Same mini API — add Auth + protect routes" },
      { day: "Sun", dsa: "Review week's DSA + redo 3 hard ones", mern: "Deploy mini API to Render/Railway — push to GitHub" },
    ],
  },
  {
    week: 2, color: "#00C9A7", label: "Frontend Fundamentals (React)",
    days: [
      { day: "Mon", dsa: "Finish remaining Arrays (9 left)", mern: "React basics: components, props, useState, useEffect" },
      { day: "Tue", dsa: "Graphs — finish remaining 13", mern: "React Router, conditional rendering, lifting state" },
      { day: "Wed", dsa: "DP — finish remaining 17", mern: "Axios + fetch: connect React to your backend API" },
      { day: "Thu", dsa: "Tries (0/7) + Strings Adv (0/9)", mern: "Build frontend for your Week 1 backend (full CRUD UI)" },
      { day: "Fri", dsa: "Greedy — finish remaining 12", mern: "Add Auth UI: login/register forms, token storage" },
      { day: "Sat", dsa: "Strings Basic — finish 11 remaining", mern: "Protected routes in React, redirect logic" },
      { day: "Sun", dsa: "Mock test: 3 problems (E/M/H) timed", mern: "Polish the full-stack app — deploy frontend (Vercel)" },
    ],
  },
  {
    week: 3, color: "#845EF7", label: "Real Project (No AI Coding)",
    days: [
      { day: "Mon", dsa: "BST — finish 5 remaining", mern: "Pick project: Chat App / Job Board / Blog CMS" },
      { day: "Tue", dsa: "Binary Trees — finish 8 remaining", mern: "Plan DB schema, routes, and component tree on paper" },
      { day: "Wed", dsa: "2 LeetCode Mediums (any topic)", mern: "Build backend: models + routes (no AI, use docs)" },
      { day: "Thu", dsa: "2 LeetCode Mediums", mern: "Build backend: auth + protected routes" },
      { day: "Fri", dsa: "1 LeetCode Hard", mern: "Build frontend: core pages + API integration" },
      { day: "Sat", dsa: "1 LeetCode Hard", mern: "Add features: search, filters, or real-time if chat" },
      { day: "Sun", dsa: "Mock interview: 45 min, 2 problems", mern: "Deploy project. Write README. Push to GitHub." },
    ],
  },
  {
    week: 4, color: "#FF4D6D", label: "Polish, Practice & Interview Prep",
    days: [
      { day: "Mon", dsa: "Revisit weak topics (Recursion/DP)", mern: "Add 1 new feature to project (WebSockets or file upload)" },
      { day: "Tue", dsa: "3 LeetCode Mediums (timed)", mern: "Write 3 strong project explanations for interviews" },
      { day: "Wed", dsa: "System Design basics: scalability, DB, caching", mern: "Refactor project code — remove AI-written patterns" },
      { day: "Thu", dsa: "Mock: 2 problems in 45 min", mern: "Update portfolio/GitHub with all 3 projects" },
      { day: "Fri", dsa: "Full mock interview (DSA round)", mern: "Prep MERN interview Q&A (top 30 questions)" },
      { day: "Sat", dsa: "Full mock interview (DSA round)", mern: "Record a 2-min walkthrough of your project" },
      { day: "Sun", dsa: "Rest + review what changed in 30 days", mern: "Apply to 5 internships/jobs with polished profile" },
    ],
  },
];

const TOTAL_TASKS = WEEKS.reduce((a, w) => a + w.days.length * 2, 0); // 56 tasks (28 days × 2)

// ── STORAGE HELPERS ───────────────────────────────────────────────────────────
const STORAGE_KEY = "dev30_tracker_v1";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { checked: {}, startDate: null, streakDates: [] };
}

function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function calcStreak(streakDates) {
  if (!streakDates.length) return 0;
  const sorted = [...new Set(streakDates)].sort().reverse();
  const today = todayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (sorted[0] !== today && sorted[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (prev - curr) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

function getWeekProgress(weekIdx, checked) {
  const days = WEEKS[weekIdx].days;
  let done = 0, total = days.length * 2;
  days.forEach((_, di) => {
    if (checked[`${weekIdx}-${di}-dsa`]) done++;
    if (checked[`${weekIdx}-${di}-mern`]) done++;
  });
  return { done, total, pct: Math.round((done / total) * 100) };
}

function getTotalDone(checked) {
  return Object.values(checked).filter(Boolean).length;
}

// ── MINI SPARKLINE (SVG) ──────────────────────────────────────────────────────
function Sparkline({ data, color }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const w = 120, h = 36;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - (v / max) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`sg-${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

// ── RADIAL PROGRESS ───────────────────────────────────────────────────────────
function RadialProgress({ pct, color, size = 80, stroke = 7, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1A1A2E" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.6s ease" }} />
      </svg>
      <div style={{ textAlign: "center", marginTop: -size/2 - 4, height: size, display: "flex", flexDirection: "column", justifyContent: "center", position: "relative", top: -size - 8 }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: "#FFF", fontFamily: "monospace" }}>{pct}%</div>
      </div>
      {label && <div style={{ fontSize: 9, color: "#666", letterSpacing: 2, marginTop: -size + 8 }}>{label}</div>}
    </div>
  );
}

// ── HEATMAP (last 30 days) ────────────────────────────────────────────────────
function Heatmap({ streakDates }) {
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400000);
    return d.toISOString().slice(0, 10);
  });
  return (
    <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
      {days.map((d) => {
        const active = streakDates.includes(d);
        const isToday = d === todayStr();
        return (
          <div key={d} title={d} style={{
            width: 14, height: 14, borderRadius: 3,
            background: active ? "#FF6B35" : "#1A1A2E",
            border: isToday ? "1px solid #FF6B35" : "1px solid transparent",
            transition: "background 0.3s",
          }} />
        );
      })}
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function Tracker() {
  const [state, setState] = useState(() => loadState());
  const [activeWeek, setActiveWeek] = useState(0);
  const [tab, setTab] = useState("checklist");
  const [justChecked, setJustChecked] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // daily progress tracking for sparkline (tasks per day over last 7 days)
  const [dailySnap] = useState(() => {
    try {
      const raw = localStorage.getItem("dev30_daily");
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  const { checked, streakDates } = state;
  const streak = calcStreak(streakDates);
  const totalDone = getTotalDone(checked);
  const totalPct = Math.round((totalDone / TOTAL_TASKS) * 100);

  // Snapshot daily progress
  useEffect(() => {
    const today = todayStr();
    const snap = { ...dailySnap, [today]: totalDone };
    try { localStorage.setItem("dev30_daily", JSON.stringify(snap)); } catch {}
  }, [totalDone]);

  const sparkData = (() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10);
      return dailySnap[d] || 0;
    });
  })();

  const toggle = useCallback((key, weekIdx, dayIdx) => {
    setState(prev => {
      const newChecked = { ...prev.checked, [key]: !prev.checked[key] };
      // Update streak dates
      const today = todayStr();
      let newStreakDates = [...(prev.streakDates || [])];
      if (!newStreakDates.includes(today)) newStreakDates.push(today);

      // Check if entire day is done
      const dsaKey = `${weekIdx}-${dayIdx}-dsa`;
      const mernKey = `${weekIdx}-${dayIdx}-mern`;
      if (newChecked[dsaKey] && newChecked[mernKey]) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 2000);
      }

      const newState = { ...prev, checked: newChecked, streakDates: newStreakDates };
      saveState(newState);
      return newState;
    });
    setJustChecked(key);
    setTimeout(() => setJustChecked(null), 600);
  }, []);

  const resetAll = () => {
    if (window.confirm("Reset ALL progress? This cannot be undone.")) {
      const fresh = { checked: {}, startDate: todayStr(), streakDates: [] };
      saveState(fresh);
      setState(fresh);
    }
  };

  // Week progress bars
  const weekProgresses = WEEKS.map((_, i) => getWeekProgress(i, checked));

  return (
    <div style={{
      background: "transparent",
      minHeight: "100vh",
      fontFamily: "'Inter', sans-serif",
      color: "#F8FAFC",
      position: "relative",
      overflowX: "hidden", // Allow vertical scrolling, hide horizontal
    }}>
      {/* Confetti burst */}
      {showConfetti && (
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 999 }}>
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} style={{
              position: "absolute",
              left: `${20 + Math.random() * 60}%`,
              top: `${Math.random() * 40}%`,
              width: 8, height: 8,
              background: ["#FF6B35","#00C9A7","#845EF7","#FF4D6D","#FFD700"][i % 5],
              borderRadius: Math.random() > 0.5 ? "50%" : 0,
              animation: `fall${i % 3} 2s ease-out forwards`,
              transform: `rotate(${Math.random()*360}deg)`,
            }} />
          ))}
        </div>
      )}

      <style>{`
        @keyframes fall0 { to { transform: translateY(300px) rotate(720deg); opacity: 0; } }
        @keyframes fall1 { to { transform: translateY(250px) translateX(40px) rotate(-360deg); opacity: 0; } }
        @keyframes fall2 { to { transform: translateY(280px) translateX(-30px) rotate(540deg); opacity: 0; } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideIn { from{opacity:0;transform:translateX(-8px)} to{opacity:1;transform:translateX(0)} }
        @keyframes checkBounce { 0%{transform:scale(1)} 40%{transform:scale(1.3)} 100%{transform:scale(1)} }
        .task-row:hover { background: #111120 !important; }
        .check-btn { transition: all 0.15s; }
        .check-btn:hover { transform: scale(1.1); }
        .week-btn:hover { opacity: 0.85; }
        ::-webkit-scrollbar { width: 4px; } 
        ::-webkit-scrollbar-track { background: #080810; }
        ::-webkit-scrollbar-thumb { background: #222; border-radius: 2px; }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{
        padding: "24px 28px 20px",
        background: "rgba(13, 13, 26, 0.4)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        position: "sticky", top: 0, zIndex: 10,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          {/* Title */}
          <div>
            <div style={{ fontSize: 11, color: "#FF6B35", letterSpacing: 4, marginBottom: 4, fontFamily: "'Outfit', sans-serif", fontWeight: 800 }}>30-DAY TRACKER</div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, letterSpacing: -0.5, fontFamily: "'Outfit', sans-serif" }}>
              <span style={{ background: "linear-gradient(90deg, #FF6B35, #00C9A7, #845EF7)", WebkitBackgroundClip: "text", color: "transparent" }}>MERN + DSA</span> <span style={{ color: "#F8FAFC" }}>Battle Log</span>
            </h1>
          </div>

          {/* Stats row */}
          <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
            {/* Streak */}
            <div style={{
              background: streak > 0 ? "#1A0A00" : "#0D0D1A",
              border: `1px solid ${streak > 0 ? "#FF6B35" : "#1A1A2E"}`,
              borderRadius: 8, padding: "10px 16px", textAlign: "center", minWidth: 80,
            }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: streak > 0 ? "#FF6B35" : "#333", fontFamily: "'Outfit', sans-serif" }}>
                {streak > 0 ? "🔥" : "❄️"} {streak}
              </div>
              <div style={{ fontSize: 10, color: "#94A3B8", letterSpacing: 2, marginTop: 2, fontFamily: "'Outfit', sans-serif", fontWeight: 600 }}>DAY STREAK</div>
            </div>

            {/* Total % */}
            <div style={{
              background: "#0D0D1A", border: "1px solid #1A1A2E",
              borderRadius: 8, padding: "10px 16px", textAlign: "center", minWidth: 80,
            }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#00C9A7", fontFamily: "'Outfit', sans-serif" }}>{totalPct}%</div>
              <div style={{ fontSize: 10, color: "#94A3B8", letterSpacing: 2, marginTop: 2, fontFamily: "'Outfit', sans-serif", fontWeight: 600 }}>OVERALL</div>
            </div>

            {/* Tasks */}
            <div style={{
              background: "#0D0D1A", border: "1px solid #1A1A2E",
              borderRadius: 8, padding: "10px 16px", textAlign: "center", minWidth: 80,
            }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#845EF7", fontFamily: "'Outfit', sans-serif" }}>{totalDone}<span style={{ fontSize: 14, color: "#64748B" }}>/{TOTAL_TASKS}</span></div>
              <div style={{ fontSize: 10, color: "#94A3B8", letterSpacing: 2, marginTop: 2, fontFamily: "'Outfit', sans-serif", fontWeight: 600 }}>TASKS DONE</div>
            </div>
          </div>
        </div>

        {/* Master progress bar */}
        <div style={{ marginTop: 16 }}>
          <div style={{
            background: "#0D0D1A", borderRadius: 4, height: 6, overflow: "hidden",
            position: "relative",
          }}>
            <div style={{
              height: "100%", width: `${totalPct}%`,
              background: "linear-gradient(90deg, #FF6B35 0%, #845EF7 50%, #00C9A7 100%)",
              borderRadius: 4, transition: "width 0.5s ease",
              boxShadow: "0 0 10px rgba(255,107,53,0.4)",
            }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 9, color: "#333" }}>
            <span>START</span>
            <span style={{ color: "#FF6B35" }}>{totalDone} tasks completed</span>
            <span>GOAL: 100%</span>
          </div>
        </div>
      </div>

      {/* ── TABS ── */}
      <div style={{ display: "flex", borderBottom: "1px solid rgba(255, 255, 255, 0.05)", padding: "0 28px", background: "rgba(8, 8, 16, 0.4)", backdropFilter: "blur(8px)" }}>
        {[
          { id: "checklist", label: "✅ Checklist" },
          { id: "progress", label: "📊 Progress" },
          { id: "streak", label: "🔥 Streak" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: "none", border: "none",
            color: tab === t.id ? "#FF6B35" : "#444",
            padding: "12px 18px", cursor: "pointer", fontSize: 12,
            letterSpacing: 1.5, textTransform: "uppercase",
            borderBottom: tab === t.id ? "2px solid #FF6B35" : "2px solid transparent",
            fontFamily: "'Outfit', sans-serif", fontWeight: 600, transition: "all 0.2s",
          }}>{t.label}</button>
        ))}
        <button onClick={resetAll} style={{
          marginLeft: "auto", background: "none", border: "none",
          color: "#94A3B8", cursor: "pointer", fontSize: 11, letterSpacing: 1,
          fontFamily: "'Outfit', sans-serif", fontWeight: 800, padding: "12px 0",
        }}>RESET</button>
      </div>

      <div style={{ padding: "24px 28px", maxWidth: 900, margin: "0 auto" }}>

        {/* ══ CHECKLIST TAB ══ */}
        {tab === "checklist" && (
          <div>
            {/* Week selector */}
            <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
              {WEEKS.map((w, i) => {
                const { pct } = weekProgresses[i];
                return (
                  <button key={i} className="week-btn" onClick={() => setActiveWeek(i)} style={{
                    background: activeWeek === i ? w.color : "transparent",
                    border: `1px solid ${activeWeek === i ? w.color : "#1A1A2E"}`,
                    color: activeWeek === i ? "#000" : "#666",
                    padding: "6px 14px", borderRadius: 4, cursor: "pointer",
                    fontSize: 11, letterSpacing: 1, fontWeight: 700,
                    fontFamily: "'Outfit', sans-serif", transition: "all 0.2s",
                    position: "relative",
                  }}>
                    W{w.week} {pct === 100 ? "✓" : `${pct}%`}
                  </button>
                );
              })}
            </div>

            {/* Active week header */}
            <div style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
              animation: "slideIn 0.3s ease",
            }}>
              <div style={{
                width: 4, height: 36, background: WEEKS[activeWeek].color,
                borderRadius: 2, flexShrink: 0,
              }} />
              <div>
                <div style={{ fontSize: 10, color: WEEKS[activeWeek].color, letterSpacing: 3 }}>WEEK {activeWeek + 1}</div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>{WEEKS[activeWeek].label}</div>
              </div>
              <div style={{ marginLeft: "auto", fontSize: 22, fontWeight: 900, color: WEEKS[activeWeek].color }}>
                {weekProgresses[activeWeek].pct}%
              </div>
            </div>

            {/* Week progress bar */}
            <div style={{ background: "#1A1A2E", borderRadius: 3, height: 4, marginBottom: 20, overflow: "hidden" }}>
              <div style={{
                height: "100%", width: `${weekProgresses[activeWeek].pct}%`,
                background: WEEKS[activeWeek].color, borderRadius: 3,
                transition: "width 0.5s ease",
                boxShadow: `0 0 8px ${WEEKS[activeWeek].color}66`,
              }} />
            </div>

            {/* Days */}
            {WEEKS[activeWeek].days.map((d, di) => {
              const dsaKey = `${activeWeek}-${di}-dsa`;
              const mernKey = `${activeWeek}-${di}-mern`;
              const dsaDone = !!checked[dsaKey];
              const mernDone = !!checked[mernKey];
              const dayDone = dsaDone && mernDone;

              return (
                <div key={di} style={{
                  marginBottom: 8, borderRadius: 6, overflow: "hidden",
                  border: `1px solid ${dayDone ? WEEKS[activeWeek].color + "44" : "#111120"}`,
                  background: dayDone ? WEEKS[activeWeek].color + "08" : "#0B0B14",
                  animation: "slideIn 0.3s ease",
                  transition: "all 0.3s",
                }}>
                  {/* Day label */}
                  <div style={{
                    padding: "8px 14px",
                    background: dayDone ? WEEKS[activeWeek].color + "18" : "#0D0D18",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    borderBottom: "1px solid #111120",
                  }}>
                    <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, fontFamily: "'Outfit', sans-serif", color: dayDone ? WEEKS[activeWeek].color : "#94A3B8" }}>
                      {d.day.toUpperCase()} — DAY {activeWeek * 7 + di + 1}
                    </span>
                    {dayDone && <span style={{ fontSize: 11, color: WEEKS[activeWeek].color, fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>✓ COMPLETE</span>}
                  </div>

                  {/* DSA task */}
                  {[
                    { key: dsaKey, label: "DSA", text: d.dsa, done: dsaDone, accent: "#FF6B35" },
                    { key: mernKey, label: "MERN", text: d.mern, done: mernDone, accent: "#00C9A7" },
                  ].map(task => (
                    <div key={task.key} className="task-row" onClick={() => toggle(task.key, activeWeek, di)}
                      style={{
                        display: "flex", alignItems: "flex-start", gap: 12,
                        padding: "12px 14px", cursor: "pointer",
                        borderBottom: task.label === "DSA" ? "1px solid #0F0F1C" : "none",
                        transition: "background 0.2s",
                        userSelect: "none",
                      }}>
                      {/* Checkbox */}
                      <div className="check-btn" style={{
                        width: 20, height: 20, borderRadius: 4, flexShrink: 0, marginTop: 1,
                        border: `2px solid ${task.done ? task.accent : "#222"}`,
                        background: task.done ? task.accent : "transparent",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        animation: justChecked === task.key ? "checkBounce 0.4s ease" : "none",
                        transition: "all 0.2s",
                        boxShadow: task.done ? `0 0 8px ${task.accent}55` : "none",
                      }}>
                        {task.done && <span style={{ fontSize: 11, color: "#000", fontWeight: 900 }}>✓</span>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 10, color: task.done ? task.accent : "#CBD5E1", letterSpacing: 2, marginBottom: 3, fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>{task.label}</div>
                        <div style={{
                          fontSize: 14, color: task.done ? "#64748B" : "#F1F5F9",
                          textDecoration: task.done ? "line-through" : "none",
                          lineHeight: 1.5, fontWeight: task.done ? 400 : 500
                        }}>{task.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {/* ══ PROGRESS TAB ══ */}
        {tab === "progress" && (
          <div>
            {/* Overall radial */}
            <div style={{
              display: "flex", justifyContent: "center", alignItems: "center",
              gap: 40, marginBottom: 32, flexWrap: "wrap",
            }}>
              {/* Big radial */}
              <div style={{ textAlign: "center" }}>
                <svg width={140} height={140} style={{ transform: "rotate(-90deg)" }}>
                  <circle cx={70} cy={70} r={58} fill="none" stroke="#141424" strokeWidth={10} />
                  <circle cx={70} cy={70} r={58} fill="none"
                    stroke="url(#mainGrad)" strokeWidth={10}
                    strokeDasharray={`${(totalPct / 100) * 2 * Math.PI * 58} ${2 * Math.PI * 58}`}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dasharray 0.8s ease" }} />
                  <defs>
                    <linearGradient id="mainGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FF6B35" />
                      <stop offset="100%" stopColor="#845EF7" />
                    </linearGradient>
                  </defs>
                </svg>
                <div style={{ marginTop: -80, marginBottom: 60, textAlign: "center" }}>
                  <div style={{ fontSize: 36, fontWeight: 900, color: "#FFF", fontFamily: "'Outfit', sans-serif" }}>{totalPct}%</div>
                  <div style={{ fontSize: 12, color: "#94A3B8", letterSpacing: 2, fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>TOTAL</div>
                </div>
                <div style={{ fontSize: 14, color: "#CBD5E1", fontFamily: "'Outfit', sans-serif", fontWeight: 600 }}>{totalDone} / {TOTAL_TASKS} tasks</div>
              </div>

              {/* Week radials */}
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
                {WEEKS.map((w, i) => {
                  const { pct, done, total } = weekProgresses[i];
                  const r = 32, sw = 6, circ = 2 * Math.PI * r;
                  return (
                    <div key={i} style={{ textAlign: "center" }}>
                      <svg width={80} height={80} style={{ transform: "rotate(-90deg)" }}>
                        <circle cx={40} cy={40} r={r} fill="none" stroke="#141424" strokeWidth={sw} />
                        <circle cx={40} cy={40} r={r} fill="none" stroke={w.color} strokeWidth={sw}
                          strokeDasharray={`${(pct / 100) * circ} ${circ}`} strokeLinecap="round"
                          style={{ transition: "stroke-dasharray 0.6s ease" }} />
                      </svg>
                      <div style={{ marginTop: -46, marginBottom: 30 }}>
                        <div style={{ fontSize: 16, fontWeight: 900, color: w.color }}>{pct}%</div>
                      </div>
                      <div style={{ fontSize: 9, color: "#555", letterSpacing: 1 }}>W{w.week}</div>
                      <div style={{ fontSize: 10, color: "#444" }}>{done}/{total}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weekly breakdown bars */}
            <div style={{ marginBottom: 28 }}>
              <div style={{ fontSize: 10, color: "#444", letterSpacing: 3, marginBottom: 16 }}>WEEK-BY-WEEK BREAKDOWN</div>
              {WEEKS.map((w, i) => {
                const { done, total, pct } = weekProgresses[i];
                return (
                  <div key={i} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5 }}>
                      <span style={{ color: pct === 100 ? w.color : "#666" }}>
                        {pct === 100 ? "✓ " : ""}Week {w.week} — {w.label}
                      </span>
                      <span style={{ color: w.color }}>{done}/{total}</span>
                    </div>
                    <div style={{ background: "#0D0D1A", borderRadius: 3, height: 8, overflow: "hidden" }}>
                      <div style={{
                        height: "100%", width: `${pct}%`,
                        background: `linear-gradient(90deg, ${w.color}88, ${w.color})`,
                        borderRadius: 3, transition: "width 0.6s ease",
                        boxShadow: pct > 0 ? `0 0 6px ${w.color}44` : "none",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 7-day sparkline */}
            <div style={{
              background: "#0D0D1A", border: "1px solid #141424",
              borderRadius: 8, padding: "18px 20px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: "#444", letterSpacing: 3 }}>7-DAY ACTIVITY</div>
                <Sparkline data={sparkData} color="#FF6B35" />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                {Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(Date.now() - (6 - i) * 86400000);
                  const label = d.toLocaleDateString("en", { weekday: "short" }).slice(0, 1);
                  return (
                    <div key={i} style={{ textAlign: "center" }}>
                      <div style={{
                        fontSize: 14, fontWeight: 700,
                        color: sparkData[i] > 0 ? "#FF6B35" : "#222",
                      }}>{sparkData[i]}</div>
                      <div style={{ fontSize: 9, color: "#333", marginTop: 3 }}>{label}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Motivational milestone */}
            <div style={{
              marginTop: 20, padding: "16px 20px",
              background: totalPct >= 50 ? "#0A1A0A" : "#0D0D1A",
              border: `1px solid ${totalPct >= 50 ? "#00C9A733" : "#141424"}`,
              borderRadius: 8, textAlign: "center",
            }}>
              {totalPct === 0 && <div style={{ color: "#444", fontSize: 13 }}>🚀 Start today. Your future self is waiting.</div>}
              {totalPct > 0 && totalPct < 25 && <div style={{ color: "#FF6B35", fontSize: 13 }}>🔥 You've started. Don't stop now.</div>}
              {totalPct >= 25 && totalPct < 50 && <div style={{ color: "#FF6B35", fontSize: 13 }}>⚡ Quarter way there. Keep the streak alive.</div>}
              {totalPct >= 50 && totalPct < 75 && <div style={{ color: "#00C9A7", fontSize: 13 }}>🎯 Past the halfway mark. You're building something real.</div>}
              {totalPct >= 75 && totalPct < 100 && <div style={{ color: "#845EF7", fontSize: 13 }}>🏆 Almost there. Don't break now.</div>}
              {totalPct === 100 && <div style={{ color: "#FFD700", fontSize: 14, fontWeight: 900 }}>🎉 COMPLETE. You did the whole 30 days. Incredible.</div>}
            </div>
          </div>
        )}

        {/* ══ STREAK TAB ══ */}
        {tab === "streak" && (
          <div>
            {/* Streak hero */}
            <div style={{
              textAlign: "center", padding: "32px 0 24px",
              borderBottom: "1px solid #111",
            }}>
              <div style={{ fontSize: 72, marginBottom: 8, filter: streak > 0 ? "none" : "grayscale(1)" }}>
                {streak >= 7 ? "🔥🔥" : streak > 0 ? "🔥" : "❄️"}
              </div>
              <div style={{
                fontSize: 64, fontWeight: 900,
                color: streak > 0 ? "#FF6B35" : "#222",
                lineHeight: 1, fontFamily: "'Outfit', sans-serif"
              }}>{streak}</div>
              <div style={{ fontSize: 14, color: "#94A3B8", letterSpacing: 3, marginTop: 8, fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>
                DAY{streak !== 1 ? "S" : ""} STREAK
              </div>
              {streak === 0 && (
                <div style={{ fontSize: 12, color: "#333", marginTop: 12 }}>
                  Check off a task today to start your streak 🔥
                </div>
              )}
              {streak >= 3 && streak < 7 && (
                <div style={{ fontSize: 12, color: "#FF6B35", marginTop: 12 }}>
                  {7 - streak} more days to hit a week streak!
                </div>
              )}
              {streak >= 7 && (
                <div style={{ fontSize: 12, color: "#FFD700", marginTop: 12, fontWeight: 700 }}>
                  🏆 WEEK STREAK ACHIEVED — keep going!
                </div>
              )}
            </div>

            {/* Milestone badges */}
            <div style={{ marginTop: 24, marginBottom: 24 }}>
              <div style={{ fontSize: 10, color: "#444", letterSpacing: 3, marginBottom: 14 }}>STREAK MILESTONES</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {[
                  { days: 1, emoji: "🌱", label: "Day 1" },
                  { days: 3, emoji: "⚡", label: "3 Days" },
                  { days: 7, emoji: "🔥", label: "1 Week" },
                  { days: 14, emoji: "💪", label: "2 Weeks" },
                  { days: 21, emoji: "🏅", label: "3 Weeks" },
                  { days: 30, emoji: "🏆", label: "Full 30" },
                ].map(m => {
                  const unlocked = streak >= m.days;
                  return (
                    <div key={m.days} style={{
                      background: unlocked ? "#1A0A00" : "#0D0D1A",
                      border: `1px solid ${unlocked ? "#FF6B35" : "#1A1A2E"}`,
                      borderRadius: 8, padding: "12px 16px", textAlign: "center", minWidth: 70,
                      filter: unlocked ? "none" : "grayscale(1) opacity(0.4)",
                      transition: "all 0.3s",
                    }}>
                      <div style={{ fontSize: 24 }}>{m.emoji}</div>
                      <div style={{ fontSize: 9, color: unlocked ? "#FF6B35" : "#444", letterSpacing: 1, marginTop: 4 }}>{m.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 30-day heatmap */}
            <div style={{
              background: "#0D0D1A", border: "1px solid #141424",
              borderRadius: 8, padding: "18px 20px",
            }}>
              <div style={{ fontSize: 10, color: "#444", letterSpacing: 3, marginBottom: 14 }}>LAST 30 DAYS</div>
              <Heatmap streakDates={streakDates} />
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 14 }}>
                <div style={{ width: 14, height: 14, background: "#1A1A2E", borderRadius: 3 }} />
                <span style={{ fontSize: 10, color: "#333" }}>No activity</span>
                <div style={{ width: 14, height: 14, background: "#FF6B35", borderRadius: 3, marginLeft: 8 }} />
                <span style={{ fontSize: 10, color: "#333" }}>Active day</span>
              </div>
            </div>

            {/* Streak rules */}
            <div style={{ marginTop: 20, padding: "16px 20px", background: "#0D0D1A", borderRadius: 8, border: "1px solid #141424" }}>
              <div style={{ fontSize: 10, color: "#845EF7", letterSpacing: 3, marginBottom: 12 }}>STREAK RULES</div>
              {[
                "Check off at least 1 task per day to maintain your streak",
                "Miss a day and the streak resets to 0 — no exceptions",
                "Streak counts even on weekends — consistency is the point",
                "A 30-day unbroken streak means you actually did this",
              ].map((r, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, fontSize: 12, color: "#666", lineHeight: 1.5 }}>
                  <span style={{ color: "#845EF7", flexShrink: 0 }}>→</span>
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
