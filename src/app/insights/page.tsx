"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Brain,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Activity,
  ShieldAlert,
  ArrowRight,
  Loader2,
  Clock,
  Briefcase,
  Users,
  DollarSign,
  Play,
  Settings,
  XCircle,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

interface Hotspot {
  id: string;
  title: string;
  category: "ROAD" | "GARBAGE" | "WATER" | "ELECTRICITY" | "SAFETY" | "OTHER";
  description: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  latitude: number;
  longitude: number;
  radius: number;
  address: string;
  issueIds: string[];
  prediction: string;
  recommendation: string;
}

interface InsightsData {
  summary: string;
  hotspots: Hotspot[];
}

export default function InsightsPage() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cached, setCached] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);

  // Innovation States
  const [activeTab, setActiveTab] = useState<"citizen" | "authority">("citizen");
  const [budget, setBudget] = useState(25000);
  const [crews, setCrews] = useState(2);
  const [priority, setPriority] = useState<"balanced" | "health" | "accidents">("balanced");
  const [optimizationResult, setOptimizationResult] = useState<any>(null);
  const [optimizing, setOptimizing] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const circlesRef = useRef<Record<string, L.Circle>>({});
  const routesRef = useRef<any[]>([]); // To track Leaflet layers we draw for routes
  const [mapMounted, setMapMounted] = useState(false);

  useEffect(() => {
    setMapMounted(true);
    fetchInsights();
  }, []);

  const fetchInsights = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch(`/api/insights${force ? "?refresh=true" : ""}`);
      const json = await res.json();

      if (json.success) {
        setData(json.data);
        setCached(!!json.cached);
        if (json.data.hotspots?.length > 0) {
          setSelectedHotspot(json.data.hotspots[0]);
        }
      } else {
        toast.error("Failed to load AI Insights");
      }
    } catch (err) {
      toast.error("Error connecting to AI services");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRunOptimization = async () => {
    setOptimizing(true);
    try {
      const res = await fetch("/api/insights/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budget, crews, priority }),
      });
      const json = await res.json();
      if (json.success) {
        setOptimizationResult(json.data);
        toast.success("AI Dispatch Plan generated!");
      } else {
        toast.error("Optimization failed: " + json.error);
      }
    } catch (err) {
      toast.error("Error during resource optimization");
    } finally {
      setOptimizing(false);
    }
  };

  // Leaflet Map management (includes hotspots + route polylines drawing)
  useEffect(() => {
    if (!mapMounted || !mapContainerRef.current || !data) return;

    let map: L.Map | null = null;
    const hotspots = data.hotspots;

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      const defaultCenter: [number, number] =
        hotspots.length > 0
          ? [hotspots[0].latitude, hotspots[0].longitude]
          : [28.6139, 77.209];

      map = L.map(mapContainerRef.current!, {
        center: defaultCenter,
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      circlesRef.current = {};
      routesRef.current.forEach((layer) => layer.remove());
      routesRef.current = [];

      // Draw Hotspot circles
      hotspots.forEach((h) => {
        const color =
          h.severity === "HIGH"
            ? "#ef4444"
            : h.severity === "MEDIUM"
            ? "#f97316"
            : "#eab308";

        const circle = L.circle([h.latitude, h.longitude], {
          color: color,
          fillColor: color,
          fillOpacity: 0.15,
          radius: h.radius,
          weight: 2,
        }).addTo(map!);

        circle.bindPopup(`
          <div class="p-1.5" style="min-width: 200px; font-family: system-ui;">
            <div class="flex items-center gap-1 mb-1.5">
              <span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase text-white" style="background-color: ${color}">
                ${h.severity}
              </span>
              <span class="text-[10px] text-slate-500 font-bold uppercase ml-1">${h.category}</span>
            </div>
            <h4 style="margin: 0 0 4px 0; font-size: 12px; font-weight: 700; color: #1e293b;">${h.title}</h4>
            <p style="margin: 0; font-size: 10px; color: #475569; line-height: 1.3;">${h.description}</p>
          </div>
        `);

        circlesRef.current[h.id] = circle;
      });

      // Draw optimization dispatch routes on map (Authority tab only)
      if (activeTab === "authority" && optimizationResult?.crewRoutes) {
        const colors = ["#06b6d4", "#f59e0b", "#ec4899", "#10b981", "#8b5cf6"];
        
        optimizationResult.crewRoutes.forEach((route: any, cIdx: number) => {
          const crewColor = colors[cIdx % colors.length];
          const sortedHotspots = [...route.hotspots].sort((a, b) => a.sequence - b.sequence);
          const points: [number, number][] = [];

          sortedHotspots.forEach((rh: any) => {
            const orig = hotspots.find((h) => h.id === rh.id);
            if (orig) {
              points.push([orig.latitude, orig.longitude]);

              // Draw sequence marker offset slightly
              const seqIcon = L.divIcon({
                className: "seq-marker",
                html: `<div style="
                  width: 22px; height: 22px;
                  background-color: ${crewColor};
                  border-radius: 50%;
                  display: flex; align-items: center; justify-content: center;
                  color: white; font-size: 10px; font-weight: 800;
                  border: 2px solid #0f172a;
                  box-shadow: 0 0 10px ${crewColor};
                ">${rh.sequence}</div>`,
                iconSize: [22, 22],
                iconAnchor: [11, 11],
              });

              const seqMarker = L.marker([orig.latitude + 0.001, orig.longitude + 0.001], { icon: seqIcon }).addTo(map!);
              routesRef.current.push(seqMarker);
            }
          });

          // Draw dotted polyline connecting hotspots for this crew
          if (points.length >= 2) {
            const pl = L.polyline(points, {
              color: crewColor,
              weight: 4,
              opacity: 0.8,
              dashArray: "8, 8",
              lineJoin: "round",
            }).addTo(map!);

            routesRef.current.push(pl);
          }
        });
      }

      if (hotspots.length > 1) {
        const group = L.featureGroup(hotspots.map((h) => L.circle([h.latitude, h.longitude], { radius: h.radius })));
        map.fitBounds(group.getBounds().pad(0.1));
      }

      mapInstanceRef.current = map;
    };

    initMap();

    return () => {
      if (map) {
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mapMounted, data, activeTab, optimizationResult]);

  const handleHotspotClick = (h: Hotspot) => {
    setSelectedHotspot(h);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([h.latitude, h.longitude], 14, { animate: true });
      circlesRef.current[h.id]?.openPopup();
    }
  };

  const getCategoryEmoji = (cat: string) => {
    switch (cat) {
      case "ROAD": return "🛣️";
      case "GARBAGE": return "🗑️";
      case "WATER": return "💧";
      case "ELECTRICITY": return "⚡";
      case "SAFETY": return "🛡️";
      default: return "📌";
    }
  };

  const calculateHealthPercentage = () => {
    if (!data?.hotspots) return 100;
    const highRisk = data.hotspots.filter((h) => h.severity === "HIGH").length;
    const medRisk = data.hotspots.filter((h) => h.severity === "MEDIUM").length;
    return Math.max(10, 100 - (highRisk * 15 + medRisk * 5));
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 text-teal-500 animate-spin" />
        <p className="text-slate-400 animate-pulse text-sm">Generating AI Predictive Insights...</p>
      </div>
    );
  }

  const healthScore = calculateHealthPercentage();
  const crewColors = ["text-cyan-400", "text-amber-400", "text-pink-400", "text-emerald-400", "text-violet-400"];
  const crewBorderColors = ["border-cyan-500/20 bg-cyan-950/10", "border-amber-500/20 bg-amber-950/10", "border-pink-500/20 bg-pink-950/10", "border-emerald-500/20 bg-emerald-950/10", "border-violet-500/20 bg-violet-950/10"];

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8 border-b border-white/5 pb-8">
          <div>
            <div className="flex items-center gap-2 text-teal-400 font-semibold text-sm mb-2 uppercase tracking-widest">
              <Sparkles className="h-4 w-4" /> AI Predictive Intelligence
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
              Civic Hazards & Insights
            </h1>
            <p className="text-slate-400 mt-2 max-w-2xl text-sm sm:text-base leading-relaxed">
              Google Gemini clusters neighborhood reports to predict future public utilities and safety failures before they happen, recommending preventative actions.
            </p>
          </div>
          
          <div className="flex items-center gap-3 self-start md:self-center">
            {cached && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-white/5 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" /> Cached Analysis
              </span>
            )}
            <button
              onClick={() => fetchInsights(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-sm hover:from-teal-400 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-lg shadow-teal-500/10 hover:shadow-teal-500/25"
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {refreshing ? "Refreshing AI..." : "Re-Analyze Database"}
            </button>
          </div>
        </div>

        {/* Tab Toggle Switch */}
        <div className="flex p-1 rounded-2xl bg-slate-800/80 border border-white/5 max-w-md mb-8">
          <button
            onClick={() => setActiveTab("citizen")}
            className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === "citizen"
                ? "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Activity className="h-4 w-4" />
            Citizen Insights
          </button>
          <button
            onClick={() => setActiveTab("authority")}
            className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === "authority"
                ? "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Settings className="h-4 w-4" />
            Municipal Optimizer (Authority Mode)
          </button>
        </div>

        {/* Tab Contents: Executive Stats (Citizen vs Authority Metrics) */}
        {data && (
          <div className="mb-8">
            {activeTab === "citizen" ? (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-[400px] h-[200px] bg-teal-500/5 rounded-full blur-3xl" />
                  <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                    <Brain className="h-5 w-5 text-teal-400" /> Executive Brief
                  </h2>
                  <p className="text-slate-300 leading-relaxed text-sm md:text-base">
                    {data.summary}
                  </p>
                </div>
                
                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl flex flex-col justify-between relative overflow-hidden">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Civic Health Score
                  </h2>
                  <div className="flex items-baseline gap-2 my-2">
                    <span className={`text-5xl font-black ${
                      healthScore > 80 ? "text-emerald-400" : healthScore > 50 ? "text-amber-400" : "text-red-400"
                    }`}>
                      {healthScore}%
                    </span>
                    <span className="text-slate-500 text-xs font-semibold">Stability Index</span>
                  </div>
                  <div className="w-full bg-slate-700/50 rounded-full h-2">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        healthScore > 80 ? "bg-emerald-500" : healthScore > 50 ? "bg-amber-500" : "bg-red-500"
                  }`}
                      style={{ width: `${healthScore}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Derived from active clusters and predictive hazard severity.
                  </p>
                </div>
              </div>
            ) : (
              /* MUNICIPAL OPTIMIZER METRICS BANNER */
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
                    <DollarSign className="h-4 w-4 text-teal-400" /> Budget Allocated
                  </div>
                  <div className="text-3xl font-extrabold text-white">
                    ${optimizationResult ? optimizationResult.metrics.budgetSpent.toLocaleString() : "0"}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Remaining: ${optimizationResult ? (budget - optimizationResult.metrics.budgetSpent).toLocaleString() : budget.toLocaleString()}</p>
                </div>

                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
                    <Wrench className="h-4 w-4 text-amber-400" /> Active Crews
                  </div>
                  <div className="text-3xl font-extrabold text-white">
                    {optimizationResult ? optimizationResult.crewRoutes.length : "0"} <span className="text-sm font-normal text-slate-500">/ {crews} Dispatched</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Idle: {optimizationResult ? crews - optimizationResult.crewRoutes.length : crews}</p>
                </div>

                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
                    <TrendingUp className="h-4 w-4 text-emerald-400" /> Damages Prevented
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-400">
                    ${optimizationResult ? optimizationResult.metrics.damagesPrevented.toLocaleString() : "0"}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Simulated preventative savings</p>
                </div>

                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
                    <Activity className="h-4 w-4 text-pink-400" /> Safety Index Restored
                  </div>
                  <div className="text-3xl font-extrabold text-white">
                    {optimizationResult ? `${optimizationResult.metrics.safetyRestored}%` : "0%"}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Welfare metric improvement</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dashboard Panels */}
        {data && data.hotspots.length === 0 ? (
          <div className="text-center py-20 bg-slate-800/20 rounded-3xl border border-white/5">
            <Activity className="h-16 w-16 text-teal-500/20 mx-auto mb-6 animate-pulse" />
            <h3 className="text-xl font-semibold text-white mb-2">No Active Risk Hotspots Detected</h3>
            <p className="text-slate-400 max-w-md mx-auto text-sm">
              Great news! AI clustering has not detected any localized critical issues or impending infrastructure collapses.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Side Panel (Citizen Hotspots OR Municipal Optimizer Config) */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {activeTab === "citizen" ? (
                /* CITIZEN HOTSPOT LIST */
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-700">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Emerging Risk Areas ({data?.hotspots.length})</span>
                    <span className="text-xs text-slate-500 font-normal">Click to center map</span>
                  </h3>
                  
                  {data?.hotspots.map((hotspot) => {
                    const isSelected = selectedHotspot?.id === hotspot.id;
                    return (
                      <div
                        key={hotspot.id}
                        onClick={() => handleHotspotClick(hotspot)}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer select-none text-left relative ${
                          isSelected
                            ? "bg-teal-950/20 border-teal-500/40 shadow-lg shadow-teal-500/5 ring-1 ring-teal-500/25"
                            : "bg-slate-800/30 border-white/5 hover:border-white/10 hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                            {getCategoryEmoji(hotspot.category)} {hotspot.category}
                          </span>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wider ${
                            hotspot.severity === "HIGH"
                              ? "bg-red-500/10 border border-red-500/20 text-red-400"
                              : hotspot.severity === "MEDIUM"
                              ? "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                              : "bg-yellow-500/10 border border-yellow-500/20 text-yellow-400"
                          }`}>
                            {hotspot.severity} Risk
                          </span>
                        </div>

                        <h4 className="text-base font-bold text-white mb-2 group-hover:text-teal-400 transition-colors">
                          {hotspot.title}
                        </h4>

                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
                          <MapPin className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                          <span className="truncate">{hotspot.address.split(",")[0]}</span>
                          <span className="text-slate-600">•</span>
                          <span>{hotspot.issueIds.length} reports</span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                          {hotspot.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* MUNICIPAL OPTIMIZER SLIDERS PANEL */
                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 space-y-6 text-left">
                  <h3 className="font-extrabold text-white text-lg flex items-center gap-2 border-b border-white/5 pb-3">
                    <Settings className="h-5 w-5 text-teal-400" />
                    Simulation Parameters
                  </h3>

                  {/* Slider: Budget */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-semibold">
                      <label className="text-slate-300">Available Budget</label>
                      <span className="text-teal-400 font-bold">${budget.toLocaleString()}</span>
                    </div>
                    <input
                      type="range"
                      min="5000"
                      max="50000"
                      step="2500"
                      value={budget}
                      onChange={(e) => setBudget(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>$5,000</span>
                      <span>$50,000</span>
                    </div>
                  </div>

                  {/* Slider: Crews */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-semibold">
                      <label className="text-slate-300">Repair Crew Count</label>
                      <span className="text-teal-400 font-bold">{crews} Crews</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={crews}
                      onChange={(e) => setCrews(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>1 Crew</span>
                      <span>5 Crews</span>
                    </div>
                  </div>

                  {/* Radio Priority Focus */}
                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm font-semibold">Optimization Priority</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: "balanced", lbl: "⚖️ Balanced", tooltip: "Prioritize by overall report counts" },
                        { val: "health", lbl: "💧 Health", tooltip: "Prioritize Water, Sanitation & Safety" },
                        { val: "accidents", lbl: "🛣️ Safety", tooltip: "Prioritize Road defects & Safety hazards" },
                      ].map((item) => (
                        <button
                          key={item.val}
                          onClick={() => setPriority(item.val as any)}
                          className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-all ${
                            priority === item.val
                              ? "bg-teal-500/20 border-teal-500/40 text-teal-300"
                              : "bg-slate-800 border-white/5 text-slate-400 hover:text-white"
                          }`}
                          title={item.tooltip}
                        >
                          {item.lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleRunOptimization}
                    disabled={optimizing}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-bold hover:from-teal-400 hover:to-emerald-400 disabled:opacity-50 transition-all shadow-xl shadow-teal-500/20"
                  >
                    {optimizing ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 fill-white" />
                    )}
                    {optimizing ? "AI Optimizing Dispatch..." : "Compute AI Route Dispatch"}
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Interactive Map & Detailed Card (Citizen Description OR Dispatch Route Schedule) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              
              {/* Interactive Map */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-slate-800/50 shadow-2xl h-[400px]">
                {mapMounted ? (
                  <div ref={mapContainerRef} className="w-full h-full" style={{ zIndex: 1 }} />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                    Initializing dashboard map...
                  </div>
                )}
              </div>

              {/* CARD DISPLAY DETAILED INSIGHTS */}
              {activeTab === "citizen" ? (
                /* CITIZEN VIEW: SELECTED HOTSPOT CARD */
                selectedHotspot && (
                  <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl space-y-4 text-left animate-in fade-in duration-300">
                    <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-3">
                      <h3 className="font-extrabold text-white text-md flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-red-400" />
                        Predictive Failure Report
                      </h3>
                      <span className="text-xs text-slate-400">
                        Coords: {selectedHotspot.latitude.toFixed(4)}, {selectedHotspot.longitude.toFixed(4)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5" /> Future Prediction
                        </span>
                        <p className="text-sm text-slate-300 leading-relaxed italic bg-red-950/10 border border-red-500/10 p-3.5 rounded-2xl">
                          &quot;{selectedHotspot.prediction}&quot;
                        </p>
                      </div>
                      
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5" /> Action Plan Recommendation
                        </span>
                        <p className="text-sm text-slate-300 leading-relaxed bg-teal-950/10 border border-teal-500/10 p-3.5 rounded-2xl">
                          {selectedHotspot.recommendation}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-slate-500">
                        Impact radius: ~{selectedHotspot.radius}m
                      </span>
                      
                      <div className="flex gap-2">
                        {selectedHotspot.issueIds.slice(0, 3).map((id, index) => (
                          <Link
                            key={id}
                            href={`/issues/${id}`}
                            className="inline-flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 hover:underline bg-white/5 border border-white/5 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            Report #{index + 1}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              ) : (
                /* AUTHORITY VIEW: OPTIMIZATION SIMULATOR DISPATCH PATHS */
                <div className="p-6 rounded-3xl bg-slate-800/40 border border-white/5 backdrop-blur-xl space-y-4 text-left animate-in fade-in duration-300">
                  <h3 className="font-extrabold text-white text-md flex items-center gap-2 border-b border-white/5 pb-3">
                    <Briefcase className="h-5 w-5 text-teal-400" />
                    AI Crew Scheduling & Dispatch Timeline
                  </h3>

                  {optimizationResult ? (
                    <div className="space-y-6">
                      
                      {/* Executive Summary */}
                      <p className="text-sm text-slate-300 leading-relaxed bg-white/5 border border-white/5 p-4 rounded-2xl">
                        {optimizationResult.summary}
                      </p>

                      {/* Crew Schedules Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {optimizationResult.crewRoutes.map((crew: any, idx: number) => (
                          <div key={crew.crewId} className={`p-4 rounded-2xl border ${crewBorderColors[idx % crewBorderColors.length]}`}>
                            <h4 className={`text-sm font-bold flex items-center gap-2 mb-3 ${crewColors[idx % crewColors.length]}`}>
                              <Users className="h-4 w-4" />
                              {crew.crewName}
                            </h4>
                            
                            <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-white/5">
                              {crew.hotspots.map((hs: any) => (
                                <div key={hs.id} className="flex gap-3 text-xs items-start pl-6 relative">
                                  <div className="absolute left-[7px] top-[3px] w-2 h-2 rounded-full bg-teal-400 ring-4 ring-slate-900" />
                                  <div className="flex-1">
                                    <span className="text-slate-400 block font-semibold">Sequence #{hs.sequence}: {hs.title}</span>
                                    <div className="flex gap-3 text-[10px] text-slate-500 mt-0.5">
                                      <span>Est: {hs.estRepairTimeHours}h</span>
                                      <span>Cost: ${hs.allocatedCost}</span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Backlog Alert */}
                      {optimizationResult.backlog?.length > 0 && (
                        <div className="p-4 rounded-2xl bg-red-950/10 border border-red-500/10 space-y-2">
                          <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                            <AlertTriangle className="h-4 w-4" /> Unfunded Backlog ({optimizationResult.backlog.length})
                          </h4>
                          <p className="text-xs text-slate-400">The following hotspots were deferred due to budget shortages. An additional budget of <strong className="text-red-400">${optimizationResult.backlog.reduce((acc: number, item: any) => acc + item.missingBudget, 0).toLocaleString()}</strong> is required to address them:</p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {optimizationResult.backlog.map((item: any) => (
                              <span key={item.id} className="text-[10px] bg-red-500/5 border border-red-500/10 text-slate-300 px-2.5 py-1 rounded-lg">
                                🚫 {item.title} (${item.missingBudget.toLocaleString()})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                      <Play className="h-12 w-12 text-slate-600 mb-2 fill-slate-800" />
                      <p className="text-sm font-semibold">Ready to run city repair simulation</p>
                      <p className="text-xs text-slate-600 mt-1 max-w-xs text-center">Adjust budget and crew sliders on the left, then click &quot;Compute AI Route Dispatch&quot; to optimize.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
