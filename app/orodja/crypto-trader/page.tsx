"use client";

import { useState, useEffect, useCallback } from "react";
import ToolShell from "@/components/ToolShell";
import Icon from "@/components/Icon";

const COINS = [
  { id: "bitcoin", symbol: "BTC", ime: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", ime: "Ethereum" },
  { id: "solana", symbol: "SOL", ime: "Solana" },
  { id: "binancecoin", symbol: "BNB", ime: "BNB" },
  { id: "ripple", symbol: "XRP", ime: "XRP" },
  { id: "cardano", symbol: "ADA", ime: "Cardano" },
  { id: "dogecoin", symbol: "DOGE", ime: "Dogecoin" },
  { id: "avalanche-2", symbol: "AVAX", ime: "Avalanche" },
  { id: "chainlink", symbol: "LINK", ime: "Chainlink" },
  { id: "polkadot", symbol: "DOT", ime: "Polkadot" },
];

type Holding = {
  uid: string;
  coinId: string;
  kolicina: string;
  kupnaCena: string;
};

type PriceData = {
  eur: number;
  eur_24h_change: number;
};

type LivePrices = Record<string, PriceData>;

type MarketCoin = {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  image: string;
};

const fmtEur = (n: number) =>
  new Intl.NumberFormat("sl-SI", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " €";

const fmtCoin = (n: number) => {
  if (n >= 1) return n.toLocaleString("sl-SI", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return n.toLocaleString("sl-SI", { minimumFractionDigits: 4, maximumFractionDigits: 8 });
};

const fmtPct = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";

const fmtMarketCap = (n: number) => {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + " T €";
  if (n >= 1e9) return (n / 1e9).toFixed(2) + " B €";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + " M €";
  return fmtEur(n);
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const COIN_IDS = COINS.map((c) => c.id).join(",");

export default function CryptoTrader() {
  const [tab, setTab] = useState<"portfolio" | "trg">("portfolio");
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [prices, setPrices] = useState<LivePrices>({});
  const [market, setMarket] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [marketLoading, setMarketLoading] = useState(false);
  const [zadnjePosod, setZadnjePosod] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add holding form state
  const [formOpen, setFormOpen] = useState(false);
  const [formCoin, setFormCoin] = useState("bitcoin");
  const [formKolicina, setFormKolicina] = useState("");
  const [formCena, setFormCena] = useState("");

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("suri-crypto-holdings");
      if (saved) setHoldings(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem("suri-crypto-holdings", JSON.stringify(holdings));
  }, [holdings]);

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${COIN_IDS}&vs_currencies=eur&include_24hr_change=true`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("API nedosegljiv");
      const data = await res.json();
      setPrices(data);
      setZadnjePosod(new Date());
    } catch {
      setError("Cen ni bilo mogoče naložiti. Preverite internetno povezavo.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMarket = useCallback(async () => {
    setMarketLoading(true);
    try {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&order=market_cap_desc&per_page=15&page=1&price_change_percentage=24h`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMarket(data);
    } catch {
      // silent fail for market
    } finally {
      setMarketLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 60_000);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  useEffect(() => {
    if (tab === "trg") {
      fetchMarket();
    }
  }, [tab, fetchMarket]);

  const addHolding = () => {
    if (!formKolicina || !formCena) return;
    setHoldings((prev) => [
      ...prev,
      { uid: uid(), coinId: formCoin, kolicina: formKolicina, kupnaCena: formCena },
    ]);
    setFormKolicina("");
    setFormCena("");
    setFormOpen(false);
  };

  const removeHolding = (id: string) => {
    setHoldings((prev) => prev.filter((h) => h.uid !== id));
  };

  // Portfolio calculations
  const portfolioData = holdings.map((h) => {
    const coinInfo = COINS.find((c) => c.id === h.coinId)!;
    const livePrice = prices[h.coinId]?.eur ?? null;
    const change24h = prices[h.coinId]?.eur_24h_change ?? null;
    const kol = parseFloat(h.kolicina.replace(",", ".")) || 0;
    const kupna = parseFloat(h.kupnaCena.replace(",", ".")) || 0;
    const vrednost = livePrice !== null ? kol * livePrice : null;
    const investicija = kol * kupna;
    const plPct = livePrice !== null && kupna > 0 ? ((livePrice - kupna) / kupna) * 100 : null;
    const plEur = vrednost !== null ? vrednost - investicija : null;
    return { ...h, coinInfo, livePrice, change24h, kol, kupna, vrednost, investicija, plPct, plEur };
  });

  const totalVrednost = portfolioData.reduce((s, h) => s + (h.vrednost ?? 0), 0);
  const totalInvesticija = portfolioData.reduce((s, h) => s + h.investicija, 0);
  const totalPL = totalVrednost - totalInvesticija;
  const totalPLPct = totalInvesticija > 0 ? (totalPL / totalInvesticija) * 100 : 0;

  return (
    <ToolShell
      kicker="Brezplačno orodje #4"
      title="SURI Crypto Tracker"
      opis="Sledi svojemu kripto portfelju v realnem času. Vnesi svoje pozicije — SURI izračuna vrednost in P&L v EUR."
    >
      {/* Tabs */}
      <div className="flex gap-2 mb-8">
        <button
          onClick={() => setTab("portfolio")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === "portfolio" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "surface-elev text-text-secondary hover:text-text-primary"}`}
          type="button"
        >
          Moj portfelj
        </button>
        <button
          onClick={() => setTab("trg")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === "trg" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "surface-elev text-text-secondary hover:text-text-primary"}`}
          type="button"
        >
          Trg
        </button>
        <div className="flex-1" />
        <button
          onClick={tab === "portfolio" ? fetchPrices : fetchMarket}
          disabled={loading || marketLoading}
          className="px-3 py-2 rounded-lg text-xs text-text-muted surface-elev hover:text-text-secondary transition disabled:opacity-40"
          type="button"
          title="Osveži cene"
        >
          <Icon name="bolt" size={14} />
        </button>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-3 mb-6 text-xs text-text-muted">
        <span className={`w-2 h-2 rounded-full ${loading || marketLoading ? "bg-amber-400 animate-pulse" : "bg-emerald-500"}`} />
        {loading || marketLoading ? "Nalagam cene…" : zadnjePosod ? `Posodobljeno: ${zadnjePosod.toLocaleTimeString("sl-SI")} · Vir: CoinGecko` : "Čakam…"}
      </div>

      {error && (
        <div className="surface-elev p-4 border-amber-500/40 mb-6 text-sm text-amber-400 flex items-center gap-3">
          <Icon name="bolt" size={16} />
          {error}
        </div>
      )}

      {/* PORTFOLIO TAB */}
      {tab === "portfolio" && (
        <div className="space-y-6">
          {/* Summary */}
          {holdings.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <SummaryCard label="Skupna vrednost" value={fmtEur(totalVrednost)} accent />
              <SummaryCard label="Investicija" value={fmtEur(totalInvesticija)} />
              <SummaryCard
                label="P&L (EUR)"
                value={(totalPL >= 0 ? "+" : "") + fmtEur(totalPL)}
                positive={totalPL >= 0}
                negative={totalPL < 0}
              />
              <SummaryCard
                label="P&L (%)"
                value={fmtPct(totalPLPct)}
                positive={totalPLPct >= 0}
                negative={totalPLPct < 0}
              />
            </div>
          )}

          {/* Holdings list */}
          {holdings.length === 0 && !formOpen && (
            <div className="text-center py-16 text-text-muted">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <Icon name="trending-up" size={24} className="text-emerald-400" />
              </div>
              <p className="text-sm">Portfelj je prazen.</p>
              <p className="text-xs mt-1">Dodaj svojo prvo pozicijo.</p>
            </div>
          )}

          <div className="space-y-2">
            {portfolioData.map((h) => (
              <div key={h.uid} className="surface-elev p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-emerald-400">{h.coinInfo.symbol.slice(0, 3)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-text-primary">{h.coinInfo.ime}</span>
                    <span className="text-xs text-text-muted">{fmtCoin(h.kol)} {h.coinInfo.symbol}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-text-muted">
                    <span>Kupno: {fmtEur(h.kupna)}</span>
                    {h.livePrice !== null && (
                      <span>Live: {fmtEur(h.livePrice)}</span>
                    )}
                    {h.change24h !== null && (
                      <span className={h.change24h >= 0 ? "text-emerald-400" : "text-red-400"}>
                        {fmtPct(h.change24h)} (24h)
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {h.vrednost !== null ? (
                    <>
                      <div className="font-semibold text-text-primary tabular-nums">{fmtEur(h.vrednost)}</div>
                      <div className={`text-xs tabular-nums ${h.plPct !== null && h.plPct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {h.plEur !== null && ((h.plEur >= 0 ? "+" : "") + fmtEur(h.plEur))}
                        {h.plPct !== null && ` (${fmtPct(h.plPct)})`}
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-text-muted">…</span>
                  )}
                </div>
                <button
                  onClick={() => removeHolding(h.uid)}
                  className="w-7 h-7 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition flex items-center justify-center shrink-0"
                  type="button"
                  title="Odstrani"
                >
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
          </div>

          {/* Add form */}
          {formOpen ? (
            <div className="surface-elev p-6 border-emerald-500/30 space-y-4">
              <div className="text-sm font-medium text-text-primary mb-2">Nova pozicija</div>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-text-muted mb-2">Kriptovaluta</label>
                  <select
                    value={formCoin}
                    onChange={(e) => setFormCoin(e.target.value)}
                    className="w-full bg-bg-elev border border-border rounded-xl px-4 py-3 text-sm text-text-primary outline-none focus:border-accent-emerald/50 transition"
                  >
                    {COINS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ime} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest text-text-muted mb-2">Količina</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="npr. 0.5"
                    value={formKolicina}
                    onChange={(e) => setFormKolicina(e.target.value)}
                    className="w-full bg-bg-elev border border-border rounded-xl px-4 py-3 text-sm text-text-primary outline-none focus:border-accent-emerald/50 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest text-text-muted mb-2">
                    Kupna cena (EUR/kos)
                    {prices[formCoin]?.eur && (
                      <span className="ml-2 text-emerald-400 normal-case tracking-normal">
                        Live: {fmtEur(prices[formCoin].eur)}
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="npr. 85000"
                    value={formCena}
                    onChange={(e) => setFormCena(e.target.value)}
                    className="w-full bg-bg-elev border border-border rounded-xl px-4 py-3 text-sm text-text-primary outline-none focus:border-accent-emerald/50 transition"
                  />
                </div>
              </div>
              {prices[formCoin]?.eur && formCena && (
                <div className="text-xs text-text-muted">
                  Vrednost pri nakupu:{" "}
                  <strong className="text-text-primary">
                    {fmtEur((parseFloat(formKolicina.replace(",", ".")) || 0) * (parseFloat(formCena.replace(",", ".")) || 0))}
                  </strong>
                  {" · "}Trenutna vrednost:{" "}
                  <strong className="text-emerald-400">
                    {fmtEur((parseFloat(formKolicina.replace(",", ".")) || 0) * prices[formCoin].eur)}
                  </strong>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={addHolding}
                  disabled={!formKolicina || !formCena}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-400 transition disabled:opacity-40"
                  type="button"
                >
                  Dodaj pozicijo
                </button>
                <button
                  onClick={() => { setFormOpen(false); setFormKolicina(""); setFormCena(""); }}
                  className="px-6 py-2.5 rounded-xl surface-elev text-text-secondary text-sm hover:text-text-primary transition"
                  type="button"
                >
                  Prekliči
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setFormOpen(true)}
              className="w-full py-3 rounded-xl border border-dashed border-border-soft text-text-muted text-sm hover:border-emerald-500/40 hover:text-emerald-400 transition flex items-center justify-center gap-2"
              type="button"
            >
              <Icon name="trending-up" size={16} />
              Dodaj pozicijo
            </button>
          )}

          {holdings.length > 0 && (
            <div className="text-xs text-text-muted border-t border-border-soft pt-4">
              Portfelj je shranjen lokalno v tvojem brskalniku (localStorage). Nobeni podatki niso poslani na strežnik.
            </div>
          )}
        </div>
      )}

      {/* MARKET TAB */}
      {tab === "trg" && (
        <div>
          {marketLoading && market.length === 0 ? (
            <div className="text-center py-12 text-text-muted text-sm">Nalagam podatke trga…</div>
          ) : market.length === 0 ? (
            <div className="text-center py-12 text-text-muted text-sm">Podatki trga niso na voljo.</div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-[2rem_1fr_auto_auto_auto] gap-3 px-4 pb-2 text-xs uppercase tracking-widest text-text-muted">
                <span>#</span>
                <span>Ime</span>
                <span className="text-right">Cena</span>
                <span className="text-right">24h</span>
                <span className="text-right hidden md:block">Tržna kap.</span>
              </div>
              {market.map((coin, i) => (
                <div key={coin.id} className="grid grid-cols-[2rem_1fr_auto_auto_auto] gap-3 items-center surface-elev px-4 py-3">
                  <span className="text-xs text-text-muted tabular-nums">{i + 1}</span>
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coin.image} alt={coin.name} width={28} height={28} className="rounded-full shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-text-primary text-sm truncate">{coin.name}</div>
                      <div className="text-xs text-text-muted uppercase">{coin.symbol}</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums text-sm font-medium text-text-primary">
                    {fmtEur(coin.current_price)}
                  </div>
                  <div className={`text-right tabular-nums text-sm ${coin.price_change_percentage_24h >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {fmtPct(coin.price_change_percentage_24h)}
                  </div>
                  <div className="text-right tabular-nums text-xs text-text-muted hidden md:block">
                    {fmtMarketCap(coin.market_cap)}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6 text-xs text-text-muted text-center">
            Vir podatkov: CoinGecko · Vse cene v EUR
          </div>
        </div>
      )}

      <div className="mt-10 text-xs text-text-muted leading-relaxed border-t border-border-soft pt-6">
        <strong className="text-text-secondary">Opozorilo:</strong> Orodje je zgolj informativne narave. Kripto trgi so visoko volatilni. SURI ne nudi investicijskega ali finančnega svetovanja. Vsaka odločitev je vaša lastna odgovornost.
      </div>
    </ToolShell>
  );
}

function SummaryCard({
  label,
  value,
  accent,
  positive,
  negative,
}: {
  label: string;
  value: string;
  accent?: boolean;
  positive?: boolean;
  negative?: boolean;
}) {
  const color = accent
    ? "text-gradient-emerald"
    : positive
    ? "text-emerald-400"
    : negative
    ? "text-red-400"
    : "text-text-primary";
  return (
    <div className="surface-elev p-4">
      <div className="text-xs text-text-muted mb-1">{label}</div>
      <div className={`text-lg font-semibold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}
