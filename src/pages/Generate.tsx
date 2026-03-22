import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Box, Plus, Trash2, Download } from "lucide-react";
import { useUIStore } from "../store/ui";
import { PageHeader, Card, CardHeader, Btn, FormField, Input, Select, PerchantFooter } from "../components/common/StatusDot";
import BuildsList from "../components/generate/BuildsList";

interface C2Profile { type: string; url: string; }

const STEP_LABELS = ["TARGET", "C2 PROFILES", "OPTIONS", "REVIEW"];

export default function Generate() {
  const [step, setStep]         = useState(0);
  const [name, setName]         = useState("MY_IMPLANT");
  const [os, setOs]             = useState("windows");
  const [arch, setArch]         = useState("amd64");
  const [format, setFormat]     = useState("exe");
  const [isBeacon, setIsBeacon] = useState(false);
  const [interval, setInterval] = useState("60");
  const [jitter, setJitter]     = useState("15");
  const [c2s, setC2s]           = useState<C2Profile[]>([{ type: "mtls", url: "10.0.0.1:8888" }]);
  const [obfuscate, setObfuscate] = useState(true);
  const [garble, setGarble]       = useState(true);
  const [debug, setDebug]         = useState(false);
  const [evasion, setEvasion]     = useState(true);
  const [generating, setGenerating] = useState(false);
  const { addToast, addConsoleLine } = useUIStore();

  function addC2() { setC2s([...c2s, { type: "http", url: "" }]); }
  function removeC2(i: number) { setC2s(c2s.filter((_, idx) => idx !== i)); }
  function updateC2(i: number, field: keyof C2Profile, val: string) {
    setC2s(c2s.map((p, idx) => idx === i ? { ...p, [field]: val } : p));
  }

  async function generate() {
    setGenerating(true);
    addConsoleLine("[~] Generating implant — this may take 30-90s…", "cmd");
    try {
      await invoke("generate_implant", {
        config: {
          name, os, arch, format, isBeacon,
          beaconInterval: parseInt(interval) * 1000,
          beaconJitter: parseInt(jitter) * 1000,
          debug, evasion, obfuscate, garble,
          skipSymbols: false,
          reconnectInterval: 60,
          maxErrors: 10,
          timeout: 60,
          c2Profiles: c2s.map((p, i) => ({ type: p.type, url: p.url, priority: i })),
          canaryDomains: [],
          connectionStrategy: "",
          trafficEncoders: [],
        },
      });
      addToast(`Implant ${name} generated!`, "success");
      addConsoleLine(`[+] Implant ${name} compiled successfully`, "success");
    } catch (e) {
      addToast(`Generate failed: ${e}`, "error");
      addConsoleLine(`[!] generate_implant error: ${e}`, "error");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<Box size={20} />} title="GENERATE IMPLANT" subtitle="Craft and compile custom implant payloads" />

      {/* Wizard steps */}
      <div className="flex items-center gap-0 flex-shrink-0">
        {STEP_LABELS.map((label, i) => (
          <div key={i} className="flex items-center">
            <button
              onClick={() => setStep(i)}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-[11px] font-bold flex-shrink-0 border transition-all"
                style={{
                  background: i < step ? "rgba(34,197,94,0.2)" : i === step ? "var(--blood)" : "var(--bg-secondary)",
                  borderColor: i < step ? "#22c55e" : i === step ? "var(--blood-bright)" : "var(--border)",
                  color: i < step ? "#22c55e" : i === step ? "white" : "var(--text-muted)",
                  boxShadow: i === step ? "0 0 10px rgba(139,0,0,0.5)" : "none",
                }}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: i <= step ? "var(--text-primary)" : "var(--text-muted)", fontFamily: "IBM Plex Sans, sans-serif" }}>
                {label}
              </span>
            </button>
            {i < STEP_LABELS.length - 1 && (
              <div className="w-12 h-px mx-2" style={{ background: "var(--border)" }} />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5 flex-1">
        {/* LEFT: wizard form */}
        <div className="flex flex-col gap-4">
          {step === 0 && (
            <Card>
              <CardHeader title="TARGET CONFIGURATION" />
              <div className="p-4 flex flex-col gap-3">
                <FormField label="IMPLANT NAME">
                  <Input value={name} onChange={setName} placeholder="MY_IMPLANT" />
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="OS">
                    <Select value={os} onChange={setOs}>
                      <option value="windows">Windows</option>
                      <option value="linux">Linux</option>
                      <option value="darwin">macOS</option>
                      <option value="freebsd">FreeBSD</option>
                    </Select>
                  </FormField>
                  <FormField label="ARCH">
                    <Select value={arch} onChange={setArch}>
                      <option value="amd64">amd64</option>
                      <option value="386">386</option>
                      <option value="arm64">arm64</option>
                      <option value="arm">arm</option>
                    </Select>
                  </FormField>
                </div>
                <FormField label="FORMAT">
                  <Select value={format} onChange={setFormat}>
                    <option value="exe">Executable (.exe / ELF)</option>
                    <option value="shared-lib">Shared Library (.dll / .so)</option>
                    <option value="shellcode">Shellcode (raw bytes)</option>
                    <option value="service">Windows Service</option>
                  </Select>
                </FormField>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isBeacon} onChange={(e) => setIsBeacon(e.target.checked)} style={{ accentColor: "var(--blood-vivid)" }} />
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>Beacon (async) mode</span>
                  </label>
                </div>
                {isBeacon && (
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="INTERVAL (s)"><Input value={interval} onChange={setInterval} type="number" /></FormField>
                    <FormField label="JITTER (s)"><Input value={jitter} onChange={setJitter} type="number" /></FormField>
                  </div>
                )}
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <CardHeader title="C2 PROFILES" actions={<Btn size="sm" variant="ghost" onClick={addC2}><Plus size={12} /> ADD</Btn>} />
              <div className="p-4 flex flex-col gap-2">
                {c2s.map((c2, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 rounded border" style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}>
                    <Select value={c2.type} onChange={(v) => updateC2(i, "type", v)} className="w-24">
                      <option value="mtls">MTLS</option>
                      <option value="wg">WG</option>
                      <option value="http">HTTP</option>
                      <option value="https">HTTPS</option>
                      <option value="dns">DNS</option>
                    </Select>
                    <Input value={c2.url} onChange={(v) => updateC2(i, "url", v)} placeholder="host:port or URL" className="flex-1" />
                    <button onClick={() => removeC2(i)} className="cursor-pointer transition-colors" style={{ color: "var(--text-muted)" }} onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--blood-vivid)")} onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)")}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                {c2s.length === 0 && <div className="py-4 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>No C2 profiles — add at least one</div>}
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <CardHeader title="OPTIONS" />
              <div className="p-4 flex flex-col gap-3">
                {[
                  ["Obfuscate symbols", obfuscate, setObfuscate],
                  ["Garble (code obfuscation)", garble, setGarble],
                  ["Debug build", debug, setDebug],
                  ["Evasion techniques", evasion, setEvasion],
                ].map(([label, val, fn]) => (
                  <label key={label as string} className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={val as boolean} onChange={(e) => (fn as (v: boolean) => void)(e.target.checked)} style={{ accentColor: "var(--blood-vivid)" }} />
                    <span className="font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>{label as string}</span>
                  </label>
                ))}
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <CardHeader title="REVIEW & GENERATE" />
              <div className="p-4">
                <div className="font-mono text-[11px] p-3 rounded mb-4" style={{ background: "#000", border: "1px solid var(--border)", color: "#a0e4a0", lineHeight: 1.8 }}>
                  <span style={{ color: "var(--blood-vivid)" }}>Name:</span>    {name}{"\n"}
                  <span style={{ color: "var(--blood-vivid)" }}>Target:</span>  {os}/{arch} — {format}{"\n"}
                  <span style={{ color: "var(--blood-vivid)" }}>C2:</span>      {c2s.map(p => `${p.type}://${p.url}`).join(", ") || "none"}{"\n"}
                  <span style={{ color: "var(--blood-vivid)" }}>Options:</span> {[obfuscate && "obfuscate", garble && "garble", debug && "debug", evasion && "evasion"].filter(Boolean).join(", ")}
                </div>
                <Btn variant="primary" className="w-full justify-center py-3" onClick={generate}>
                  {generating ? "COMPILING…" : "⚡ GENERATE IMPLANT"}
                </Btn>
              </div>
            </Card>
          )}

          {/* Step navigation */}
          <div className="flex gap-2">
            {step > 0 && <Btn variant="ghost" onClick={() => setStep(s => s - 1)}>← BACK</Btn>}
            {step < 3 && <Btn variant="primary" onClick={() => setStep(s => s + 1)} className="ml-auto">NEXT →</Btn>}
          </div>
        </div>

        {/* RIGHT: builds list */}
        <div>
          <BuildsList />
        </div>
      </div>

      <PerchantFooter />
    </div>
  );
}
