"use client";
import { useState } from "react";

const PURPOSES = ["Software", "Marketing", "Finance", "Design", "General"];
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export default function Home() {
  const [fileName, setFileName] = useState("");
  const [text, setText] = useState("");
  const [purpose, setPurpose] = useState("Software");
  const [showPopup, setShowPopup] = useState(false);
  const [isLogged, setIsLogged] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [drag, setDrag] = useState(false);

  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState("");

  const handleFile = async (f: File | undefined) => {
    if (!f) return;
    setFileName(f.name);
    const t = await f.text().catch(() => "");
    if (t && t.length > 50) setText(t);
    else setText(`Resume file: ${f.name}\n\nPlease paste your resume text below if the file is PDF, or continue with manual check.\n\n`);
  };

  const onAnalyzeClick = () => {
    if (!text.trim() && !fileName) { alert("Please upload your resume first"); return; }
    if (!isLogged) { setShowPopup(true); return; }
    runCheck();
  };

  const headers = { "apikey": SUPABASE_KEY, "Content-Type": "application/json" };

  const handleSignup = async () => {
    if (!username.trim()) { alert("Enter a username"); return; }
    if (!email.includes("@")) { alert("Enter a valid email"); return; }
    if (password.length < 6) { alert("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password, data: { username } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || data.message || "Signup failed");
      setCodeSent(true);
      alert("Verification code sent to your email! Check Spam too.");
    } catch (e: any) {
      alert(e.message || "Signup failed");
    }
    setLoading(false);
  };

  const verifyCode = async () => {
    if (code.length < 6) { alert("Enter the 6-digit code"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, token: code, type: "signup" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Wrong code");
      setDisplayName(username || email);
      setIsLogged(true); setShowPopup(false); setCodeSent(false); setCode("");
      setTimeout(runCheck, 200);
    } catch {
      alert("Wrong code, try again");
    }
    setLoading(false);
  };

  const handleLogin = async () => {
    if (!username.trim()) { alert("Enter your username"); return; }
    if (!email.includes("@")) { alert("Enter a valid email"); return; }
    if (!password) { alert("Enter your password"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || "Wrong email or password");
      const savedUsername = data.user?.user_metadata?.username;
      if (savedUsername && savedUsername !== username.trim()) {
        alert(`Username doesn't match this account. You signed up as: ${savedUsername}`);
        setLoading(false);
        return;
      }
      setDisplayName(username.trim());
      setIsLogged(true); setShowPopup(false);
      setTimeout(runCheck, 200);
    } catch (e: any) {
      alert(e.message || "Login failed. If you didn't verify your email yet, sign up again.");
    }
    setLoading(false);
  };

  const runCheck = () => {
    const lower = text.toLowerCase();
    const issues: string[] = [];
    let score = 0;
    const words = text.trim().split(/\s+/).length;
    if (words < 100) issues.push(`Too short - only ${words} words. Aim for 300-600 words.`);
    else if (words > 800) issues.push(`Too long - ${words} words. Recruiters spend only 7 seconds.`);
    else score += 20;
    if (!lower.includes("@") && !lower.includes("linkedin") && !lower.includes("phone")) issues.push("Missing contact info - add email, phone or LinkedIn.");
    else score += 10;
    if (!lower.includes("experience")) issues.push("Missing 'Experience' section - the most important part.");
    else score += 15;
    if (!lower.includes("education")) issues.push("Missing 'Education' section.");
    else score += 10;
    if (!lower.includes("skills")) issues.push("Missing 'Skills' section.");
    else score += 10;
    if (!/\d+%|\d+/.test(text)) issues.push("Add numbers - 'Increased sales by 30%' is much stronger than 'Increased sales'.");
    else score += 15;
    const verbs = ["achieved", "improved", "led", "built", "increased", "managed"];
    if (!verbs.some(v => lower.includes(v))) issues.push("Use strong action verbs: Achieved, Led, Built, Improved...");
    else score += 20;
    if (issues.length === 0) issues.push("Excellent! Your resume looks professional.");
    setResult({ score, issues, words });
    window.scrollTo({ top: 600, behavior: "smooth" });
  };

  return (
    <div className="page">
      <header>
        <div className="logo"><span className="logo-icon">✓</span> ResumeCheck</div>
        <div className="header-links"><span>Tools</span><span>Blog</span><span>Pricing</span>{isLogged ? <span className="user-badge">{displayName}</span> : <button className="login-btn" onClick={() => { setMode("login"); setShowPopup(true); }}>Log in</button>}</div>
      </header>
      <main>
        <h1>Check Your Resume <span>for Free</span></h1>
        <p className="subtitle">Upload your CV, choose your target job, and get a professional score + exactly what to fix.</p>
        <div className="purpose-row"><span>Resume for:</span><select value={purpose} onChange={e => setPurpose(e.target.value)}>{PURPOSES.map(p => <option key={p}>{p}</option>)}</select></div>
        <div className={`upload-box ${drag ? "drag" : ""}`} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}>
          <input type="file" id="file" accept=".pdf,.docx,.txt" onChange={e => handleFile(e.target.files?.[0])} hidden />
          <div className="upload-icon">⬆</div>
          <h2>{fileName ? `✓ ${fileName}` : "Drop your resume here"}</h2>
          <p>{fileName ? "File uploaded! Now click Check below." : "or"}</p>
          {!fileName && <label htmlFor="file" className="choose-btn">Choose File</label>}
          {fileName && <label htmlFor="file" className="choose-btn outline">Change File</label>}
          <span className="formats">PDF, DOCX, TXT • 100% Free • Private</span>
        </div>
        <div className="paste-wrap"><label>Or paste your resume text here (for best accuracy):</label><textarea value={text} onChange={e => setText(e.target.value)} placeholder="Paste your resume here..." /></div>
        <button className="big-check" onClick={onAnalyzeClick}>Check My Resume →</button>
        <p className="under-btn">🔒 Free • No credit card • Your file is not stored</p>
        {result && (
          <div className="result-card">
            <div className="score-left"><div className="big-score" style={{ color: result.score >= 80 ? "#16a34a" : result.score >= 50 ? "#f59e0b" : "#ef4444" }}>{result.score}<span>/100</span></div><div><b>{result.score >= 80 ? "Excellent - Ready to send!" : result.score >= 50 ? "Good, but needs fixes" : "Needs major improvements"}</b><p>{result.words} words • Target: {purpose}</p></div></div>
            <div className="bar"><div className="fill" style={{ width: `${result.score}%`, background: result.score >= 80 ? "#16a34a" : result.score >= 50 ? "#f59e0b" : "#ef4444" }} /></div>
            <h3>What to fix:</h3>
            {result.issues.map((i: string, idx: number) => <div key={idx} className="issue">⚠️ {i}</div>)}
            <button className="big-check" onClick={() => { setResult(null); setText(""); setFileName(""); }}>Check Another Resume</button>
          </div>
        )}
        <div className="features"><div><b>⚡ 10 Seconds</b><p>Get instant feedback</p></div><div><b>🎯 Targeted</b><p>Optimized for your job</p></div><div><b>🔒 Private</b><p>We never store your CV</p></div></div>
      </main>
      {showPopup && (
        <div className="overlay" onClick={() => setShowPopup(false)}>
          <div className="popup" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setShowPopup(false)}>✕</button>
            <div className="popup-icon">✦</div>
            {!codeSent && (
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <button onClick={() => setMode("signup")} className="popup-btn" style={{ flex: 1, background: mode === "signup" ? "#111" : "#eee", color: mode === "signup" ? "#fff" : "#111" }}>Sign Up</button>
                <button onClick={() => setMode("login")} className="popup-btn" style={{ flex: 1, background: mode === "login" ? "#111" : "#eee", color: mode === "login" ? "#fff" : "#111" }}>Log In</button>
              </div>
            )}
            {codeSent ? (
              <>
                <h2>Verify your email</h2>
                <p>We sent a 6-digit code to {email}</p>
                <label>Verification code</label>
                <input type="text" placeholder="Enter 6-digit code" value={code} onChange={e => setCode(e.target.value)} maxLength={6} />
                <button className="popup-btn" onClick={verifyCode} disabled={loading}>{loading ? "Checking..." : "Verify & Continue →"}</button>
                <button className="popup-btn" style={{ background: "transparent", color: "#666", marginTop: 8 }} onClick={() => setCodeSent(false)}>Back</button>
              </>
            ) : mode === "signup" ? (
              <>
                <h2>Create your free account</h2>
                <p>Unlock your full resume score and personalized fixes.</p>
                <label>Username *</label>
                <input type="text" placeholder="e.g. david_cohen" value={username} onChange={e => setUsername(e.target.value)} />
                <label>Your email *</label>
                <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
                <label>Password *</label>
                <input type="password" placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
                <button className="popup-btn" onClick={handleSignup} disabled={loading}>{loading ? "Creating..." : "Sign Up - It's Free →"}</button>
              </>
            ) : (
              <>
                <h2>Welcome back</h2>
                <p>Log in to continue checking resumes.</p>
                <label>Username *</label>
                <input type="text" placeholder="Your username" value={username} onChange={e => setUsername(e.target.value)} />
                <label>Your email *</label>
                <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
                <label>Password *</label>
                <input type="password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} />
                <button className="popup-btn" onClick={handleLogin} disabled={loading}>{loading ? "Logging in..." : "Log In →"}</button>
              </>
            )}
            <span className="popup-small">By continuing you agree to our Terms. No spam, ever.</span>
            <div className="popup-benefits">✓ Full score breakdown<br />✓ Save your history<br />✓ Unlimited checks</div>
          </div>
        </div>
      )}
    </div>
  );
}
