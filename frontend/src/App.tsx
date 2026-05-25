import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "post", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "body", type: "string" }, { name: "tag", type: "string" }, { name: "durationDays", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "feeFor", type: "function", stateMutability: "pure", inputs: [{ name: "days_", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getActive", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "poster", type: "address" }, { name: "title", type: "string" }, { name: "body", type: "string" }, { name: "tag", type: "string" }, { name: "expiresAt", type: "uint256" }, { name: "paid", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyNotices", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalNotices", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fb923c";
const TAGS = ["📢 General", "💼 Job", "🏠 Housing", "🛒 For Sale", "🎉 Event", "📚 Education", "🤝 Collab", "📋 Other"];
const TAG_COLORS: Record<string, string> = { "📢 General": "#fb923c", "💼 Job": "#60a5fa", "🏠 Housing": "#4ade80", "🛒 For Sale": "#fbbf24", "🎉 Event": "#f472b6", "📚 Education": "#a78bfa", "🤝 Collab": "#34d399", "📋 Other": "#94a3b8" };

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"board" | "post">("board");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState(TAGS[0]);
  const [days, setDays] = useState(7);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalNotices" });
  const { data: active, refetch: refetchActive } = useReadContract({ address: ADDR, abi: ABI, functionName: "getActive", args: [BigInt(20)] });
  const { data: fee } = useReadContract({ address: ADDR, abi: ABI, functionName: "feeFor", args: [BigInt(days)] });

  useEffect(() => { if (isSuccess) { refetch(); refetchActive(); setTitle(""); setBody(""); setTxHash(undefined); setTab("board"); } }, [isSuccess]);

  const notices = (active as any[]) ?? [];
  const feeEth = fee ? (Number(fee) / 1e18).toFixed(4) : "0";

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📋 NoticeBoard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} notices • {notices.length} active</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["board", "post"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "board" ? "📋 Board" : "+ Post Notice"}
            </button>
          ))}
        </div>

        {tab === "board" && (
          notices.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No active notices.</div> : (
            notices.map((n: any, i: number) => {
              const expired = Math.floor(Date.now() / 1000) >= Number(n.expiresAt);
              return (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${TAG_COLORS[n.tag] ?? ACCENT}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: TAG_COLORS[n.tag] ?? ACCENT, fontWeight: 700 }}>{n.tag}</span>
                    <span style={{ fontSize: 11, color: "#475569" }}>expires {formatDistanceToNow(Number(n.expiresAt))}</span>
                  </div>
                  <div style={{ color: "#e2e8f0", fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{n.title}</div>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6, lineHeight: 1.5 }}>{n.body}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>by {shortAddr(n.poster)} • {formatDistanceToNow(Number(n.createdAt))}</div>
                </div>
              );
            })
          )
        )}

        {tab === "post" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Notice title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Notice body..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Tag</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {TAGS.map(t => (
                      <button key={t} onClick={() => setTag(t)} style={{ padding: "4px 8px", background: tag === t ? ACCENT : "#0f172a", color: tag === t ? "#fff" : "#94a3b8", border: `1px solid ${tag === t ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{t}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Duration: <span style={{ color: ACCENT }}>{days} days</span> — fee: <span style={{ color: ACCENT }}>{feeEth} USDC</span></div>
                  <input type="range" min={1} max={30} value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "post", args: [title, body, tag, BigInt(days)], value: fee as bigint }, { onSuccess: h => setTxHash(h) })} disabled={!title || !body || isPending} style={{ width: "100%", padding: 12, background: title && body ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: title && body ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Posting..." : isSuccess ? "✅ Posted!" : `📋 Post for ${feeEth} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
