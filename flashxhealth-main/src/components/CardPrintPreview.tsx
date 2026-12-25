'use client';

import React, { useState, useRef } from 'react';
import { toPng } from 'html-to-image';
import { 
  Printer, 
  Download, 
  ExternalLink, 
  Check, 
  Copy,
  Layers,
  ShieldCheck,
  Eye,
  CreditCard
} from 'lucide-react';
import { CardFinish, BloodGroup } from '@/lib/types';
import { formatCardUniqueId, getCardEmergencyUrl } from '@/lib/nfcUtils';
import InteractiveCard, { CardFront, CardBack } from '@/components/InteractiveCard';

export interface CardPrintPreviewProps {
  cardholderName?: string;
  bloodGroup?: BloodGroup;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyPhone?: string;
  cardUid?: string;
  shortId?: string;
  cardId?: string;
  shortUrl?: string;
  finish?: CardFinish;
  orderNumber?: string;
  memberIndex?: number;
}

export default function CardPrintPreview({
  cardholderName = 'Rahul Kumar',
  bloodGroup = 'O+',
  emergencyContactName = 'Ramesh Kumar',
  emergencyContactRelation = 'Father',
  emergencyPhone = '+91 98588 35789',
  cardUid = '04:8A:2F:1A:6B:70:80',
  shortId,
  cardId,
  shortUrl,
  finish = 'obsidian',
}: CardPrintPreviewProps) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [viewMode, setViewMode] = useState<'plates' | '3d'>('plates');

  // Screen visible refs
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);

  // Dedicated off-screen fixed 1.59:1 export refs (guaranteed 477px x 300px without screen squishing)
  const exportFrontRef = useRef<HTMLDivElement>(null);
  const exportBackRef = useRef<HTMLDivElement>(null);

  // Official Emergency Access ID (Unguessable random token)
  const displayId = cardId || shortId || cardUid || 'k7m9q2w4x8j5b1v3c6z0n4p8';
  const finalShortUrl = shortUrl || getCardEmergencyUrl(displayId);

  // Download Front Face as High-Res PNG strictly at 1.59:1 Aspect Ratio (1590px x 1000px)
  const downloadFrontPng = async () => {
    const target = exportFrontRef.current || frontRef.current;
    if (!target) return;
    setDownloading('front');
    try {
      const dataUrl = await toPng(target, {
        pixelRatio: 1000 / 300, // Exactly 1590px x 1000px (1.5900 : 1 aspect ratio)
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `FlashXHealth-front-${displayId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export Front PNG:', err);
    } finally {
      setDownloading(null);
    }
  };

  // Download Back Face as High-Res PNG strictly at 1.59:1 Aspect Ratio (1590px x 1000px)
  const downloadBackPng = async () => {
    const target = exportBackRef.current || backRef.current;
    if (!target) return;
    setDownloading('back');
    try {
      const dataUrl = await toPng(target, {
        pixelRatio: 1000 / 300, // Exactly 1590px x 1000px (1.5900 : 1 aspect ratio)
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `FlashXHealth-back-${displayId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export Back PNG:', err);
    } finally {
      setDownloading(null);
    }
  };

  // Download Both PNGs sequentially
  const downloadBothPng = async () => {
    setDownloading('both');
    await downloadFrontPng();
    setTimeout(async () => {
      await downloadBackPng();
      setDownloading(null);
    }, 450);
  };

  // Print via browser print dialog
  const handlePrint = () => {
    window.print();
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(finalShortUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* HIDDEN FIXED 1.59:1 HIGH-RES EXPORT NODES (PREVENTS SCREEN-SIZE CONTAMINATION) */}
      {/* ========================================================================= */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: '-9999px',
          width: '477px',
          height: '300px',
          zIndex: -9999,
          pointerEvents: 'none',
          opacity: 1,
        }}
        aria-hidden="true"
      >
        <div
          ref={exportFrontRef}
          style={{
            width: '477px',
            height: '300px',
            aspectRatio: '1.59 / 1',
            boxSizing: 'border-box',
          }}
          className="w-[477px] h-[300px] rounded-3xl overflow-hidden bg-white border border-slate-300 relative select-none"
        >
          <CardFront
            cardholderName={cardholderName}
            bloodGroup={bloodGroup}
            finish={finish}
            cardId={displayId}
            shortUrl={finalShortUrl}
            className="w-full h-full p-3.5 border-0 shadow-none rounded-none"
            isPrint={true}
          />
        </div>
      </div>

      <div
        style={{
          position: 'fixed',
          top: 0,
          left: '-9999px',
          width: '477px',
          height: '300px',
          zIndex: -9999,
          pointerEvents: 'none',
          opacity: 1,
        }}
        aria-hidden="true"
      >
        <div
          ref={exportBackRef}
          style={{
            width: '477px',
            height: '300px',
            aspectRatio: '1.59 / 1',
            boxSizing: 'border-box',
          }}
          className="w-[477px] h-[300px] rounded-3xl overflow-hidden bg-white border border-slate-300 relative select-none"
        >
          <CardBack
            emergencyContactName={emergencyContactName}
            emergencyContactRelation={emergencyContactRelation}
            emergencyPhone={emergencyPhone}
            finish={finish}
            cardId={displayId}
            className="w-full h-full p-3.5 border-0 shadow-none rounded-none"
            isPrint={true}
          />
        </div>
      </div>

      {/* Dedicated Physical Printer Target (@media print only: 85.6mm x 53.98mm CR80) */}
      <div id="card-print-target" className="hidden">
        <div className="print-card-face">
          <CardFront
            cardholderName={cardholderName}
            bloodGroup={bloodGroup}
            finish={finish}
            cardId={displayId}
            shortUrl={finalShortUrl}
            className="w-full h-full p-3.5 border-0 shadow-none rounded-none"
            isPrint={true}
          />
        </div>
        <div className="print-card-face">
          <CardBack
            emergencyContactName={emergencyContactName}
            emergencyContactRelation={emergencyContactRelation}
            emergencyPhone={emergencyPhone}
            finish={finish}
            cardId={displayId}
            className="w-full h-full p-3.5 border-0 shadow-none rounded-none"
            isPrint={true}
          />
        </div>
      </div>

      {/* Top Bar: Active Card Emergency Access Code & Direct Profile URL Verification */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">
              Emergency Access Code:
            </span>
            <span className="font-mono font-black text-base text-[#E52538] bg-black/50 px-2.5 py-0.5 rounded-lg border border-red-500/40">
              {displayId}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>Public Profile:</span>
            <code className="font-mono font-bold text-sky-400">{finalShortUrl}</code>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Copy URL"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <a
              href={finalShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline font-bold text-xs"
            >
              <span>Test Profile</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Export & View Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switch */}
          <div className="inline-flex rounded-xl bg-slate-800 p-1 border border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('plates')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === 'plates' ? 'bg-[#E52538] text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Print Plates</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === '3d' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Interactive 3D</span>
            </button>
          </div>

          <button
            type="button"
            onClick={downloadFrontPng}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#E52538]" />
            <span>{downloading === 'front' ? 'Generating...' : 'Save Front PNG'}</span>
          </button>

          <button
            type="button"
            onClick={downloadBackPng}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>{downloading === 'back' ? 'Generating...' : 'Save Back PNG'}</span>
          </button>

          <button
            type="button"
            onClick={downloadBothPng}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E52538] hover:bg-[#C01526] text-white text-xs font-black transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{downloading === 'both' ? 'Exporting...' : 'Save Both PNGs'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Visual Display Container */}
      {viewMode === '3d' ? (
        <div className="bg-slate-950/40 p-8 rounded-3xl border border-slate-800/80 flex flex-col items-center justify-center">
          <div className="text-center mb-4">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">
              Exact Home Page Interactive 3D Card (Front &amp; Back)
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5">Click the card to flip between front and back surfaces</p>
          </div>
          <InteractiveCard
            cardholderName={cardholderName}
            bloodGroup={bloodGroup}
            emergencyContactName={emergencyContactName}
            emergencyContactRelation={emergencyContactRelation}
            emergencyPhone={emergencyPhone}
            finish={finish}
            cardId={displayId}
            shortUrl={finalShortUrl}
            interactive={true}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center justify-items-center bg-slate-950/40 p-6 sm:p-8 rounded-3xl border border-slate-800/80">
          
          {/* Front Face Container */}
          <div className="flex flex-col items-center space-y-3 w-full max-w-[445px]">
            <div className="flex items-center justify-between w-full px-2 text-xs text-slate-400 font-bold">
              <span className="flex items-center gap-1.5 text-white">
                <span className="w-2 h-2 rounded-full bg-[#E52538]" />
                FRONT FACE (1.59:1 Aspect Ratio)
              </span>
              <span className="font-mono text-[11px] text-slate-400">85.6mm &times; 53.98mm &bull; CR80</span>
            </div>

            <div 
              ref={frontRef}
              style={{ aspectRatio: '1.59 / 1' }}
              className="w-full max-w-[445px] aspect-[1.59/1] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white border border-slate-300 relative select-none"
            >
              <CardFront
                cardholderName={cardholderName}
                bloodGroup={bloodGroup}
                finish={finish}
                cardId={displayId}
                shortUrl={finalShortUrl}
                className="w-full h-full p-2.5 sm:p-3.5 border-0 shadow-none rounded-none"
                isPrint={true}
              />
            </div>

            <button
              type="button"
              onClick={downloadFrontPng}
              disabled={downloading !== null}
              className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#E52538]" />
              <span>Download Front (1.59:1 PNG)</span>
            </button>
          </div>

          {/* Back Face Container */}
          <div className="flex flex-col items-center space-y-3 w-full max-w-[445px]">
            <div className="flex items-center justify-between w-full px-2 text-xs text-slate-400 font-bold">
              <span className="flex items-center gap-1.5 text-white">
                <span className="w-2 h-2 rounded-full bg-[#1665C1]" />
                BACK FACE (1.59:1 Aspect Ratio)
              </span>
              <span className="font-mono text-[11px] text-slate-400">85.6mm &times; 53.98mm &bull; CR80</span>
            </div>

            <div 
              ref={backRef}
              style={{ aspectRatio: '1.59 / 1' }}
              className="w-full max-w-[445px] aspect-[1.59/1] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white border border-slate-300 relative select-none"
            >
              <CardBack
                emergencyContactName={emergencyContactName}
                emergencyContactRelation={emergencyContactRelation}
                emergencyPhone={emergencyPhone}
                finish={finish}
                cardId={displayId}
                className="w-full h-full p-2.5 sm:p-3.5 border-0 shadow-none rounded-none"
                isPrint={true}
              />
            </div>

            <button
              type="button"
              onClick={downloadBackPng}
              disabled={downloading !== null}
              className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Download Back (1.59:1 PNG)</span>
            </button>
          </div>

        </div>
      )}

      {/* Production & Dispatch Note */}
      <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Generated PNGs are exported at high-resolution 1590 &times; 1000 px (exact 1.59:1 CR80 credit card standard) filling the entire card edge-to-edge with the customer credentials.
          </span>
        </div>
        <span className="font-mono font-bold text-slate-300 shrink-0">ISO/IEC 7810 ID-1 Standard</span>
      </div>

    </div>
  );
}
