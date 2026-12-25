'use client';

import React, { useState } from 'react';
import { Radio, CheckCircle, AlertTriangle, Cpu, Info, Copy, Check } from 'lucide-react';
import { calculateNtag213Breakdown, NTAG213_MAX_BYTES } from '@/lib/nfcUtils';

interface Ntag213ByteGaugeProps {
  url?: string;
  showPageGrid?: boolean;
}

export default function Ntag213ByteGauge({
  url = 'https://flashxhealth.com/p/k7m9q2w4x8j5b1v3c6z0n4p8',
  showPageGrid = true,
}: Ntag213ByteGaugeProps) {
  const [testUrl, setTestUrl] = useState(url);
  const [copied, setCopied] = useState(false);

  const breakdown = calculateNtag213Breakdown(testUrl);
  const percentage = Math.min(100, Math.round((breakdown.totalUsedBytes / NTAG213_MAX_BYTES) * 100));

  const handleCopy = () => {
    navigator.clipboard.writeText(testUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl bg-[#0a1020]/90 border border-white/10 p-5 text-white shadow-xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-tight">NTAG213 Silicon Byte Analyzer</h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                breakdown.satisfiesHeadroom 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                  : breakdown.fitsNtag213
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}>
                {breakdown.satisfiesHeadroom ? '✓ <130B SAFE (14B+ HEADROOM)' : breakdown.fitsNtag213 ? '⚠️ FITS (LOW HEADROOM)' : '⚠️ EXCEEDS CAPACITY'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              Target Chip: NXP NTAG213 (144B Total • Max Safe: 130B • 14B Headroom Guaranteed)
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-black font-mono tracking-tight text-white">
            {breakdown.totalUsedBytes} <span className="text-xs font-normal text-slate-400">/ 144 B</span>
          </div>
          <div className="text-[11px] font-mono text-emerald-400">
            {breakdown.remainingBytes}B Free ({breakdown.headroomBytes}B under 130B ceiling)
          </div>
        </div>
      </div>

      {/* Live URL Input for testing */}
      <div className="mt-4">
        <label className="block text-xs font-mono text-slate-300 mb-1.5 flex items-center justify-between">
          <span>Active NFC Encoded URL:</span>
          <span className="text-slate-400">{testUrl.length} characters</span>
        </label>
        <div className="relative flex items-center">
          <input
            type="text"
            value={testUrl}
            onChange={(e) => setTestUrl(e.target.value)}
            className="w-full pl-3 pr-20 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
            placeholder="https://flashxhealth.com/p/..."
          />
          <button
            onClick={handleCopy}
            className="absolute right-2 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-slate-300 flex items-center gap-1 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Progress Gauge Bar */}
      <div className="mt-4 space-y-1.5">
        <div className="flex justify-between text-[11px] font-mono text-slate-400">
          <span>Memory Utilization</span>
          <span>{percentage}% of 144 Bytes</span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-950 border border-white/5 overflow-hidden p-0.5 flex">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage < 50
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : percentage <= 100
                ? 'bg-gradient-to-r from-teal-400 to-amber-400'
                : 'bg-gradient-to-r from-rose-500 to-red-600'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Detailed Technical Byte Breakdown */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5">
          <div className="text-[10px] text-slate-400 font-mono">NDEF HEADER</div>
          <div className="text-sm font-bold text-slate-200 font-mono">{breakdown.ndefHeaderBytes} B</div>
          <div className="text-[9px] text-slate-500 font-mono">TLV & Record Header</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5">
          <div className="text-[10px] text-slate-400 font-mono">URI PREFIX</div>
          <div className="text-sm font-bold text-cyan-400 font-mono">1 B</div>
          <div className="text-[9px] text-slate-500 font-mono">0x04 (https://)</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5">
          <div className="text-[10px] text-slate-400 font-mono">URL STRING</div>
          <div className="text-sm font-bold text-emerald-400 font-mono">{breakdown.urlPayloadBytes} B</div>
          <div className="text-[9px] text-slate-500 font-mono">Path & Short ID</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5">
          <div className="text-[10px] text-slate-400 font-mono">PAGES OCCUPIED</div>
          <div className="text-sm font-bold text-amber-300 font-mono">
            {breakdown.pagesUsed} <span className="text-[10px] text-slate-400">/ 36</span>
          </div>
          <div className="text-[9px] text-slate-500 font-mono">4 Bytes / Page</div>
        </div>
      </div>

      {/* Visual NTAG213 36-Page Memory Grid */}
      {showPageGrid && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
            <span>NTAG213 36-Page Memory Map (4 Bytes / Block)</span>
            <span className="text-emerald-400">
              ● Used ({breakdown.pagesUsed}) ○ Free ({36 - breakdown.pagesUsed})
            </span>
          </div>
          <div className="grid grid-cols-9 sm:grid-cols-12 gap-1">
            {Array.from({ length: 36 }).map((_, idx) => {
              const isUsed = idx < breakdown.pagesUsed;
              return (
                <div
                  key={idx}
                  title={`Page ${idx + 4}: ${isUsed ? 'Occupied NDEF Data (4B)' : 'Empty / Free (4B)'}`}
                  className={`h-4 rounded-[3px] transition-all text-[8px] flex items-center justify-center font-mono ${
                    isUsed
                      ? 'bg-emerald-500/30 border border-emerald-400/50 text-emerald-300'
                      : 'bg-slate-950 border border-white/10 text-slate-600'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
