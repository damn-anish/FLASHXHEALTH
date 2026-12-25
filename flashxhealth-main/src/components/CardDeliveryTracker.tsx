'use client';

import React from 'react';
import { 
  Truck, 
  Package, 
  CheckCircle2, 
  MapPin, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';
import { CardOrder } from '@/lib/types';

interface CardDeliveryTrackerProps {
  order?: CardOrder | null;
  className?: string;
  isDelivered?: boolean;
}

export default function CardDeliveryTracker({
  order,
  className = '',
  isDelivered = false,
}: CardDeliveryTrackerProps) {
  const [isExpanded, setIsExpanded] = React.useState(!isDelivered);

  // Fallback defaults if order is still syncing
  const orderNumber = order?.orderNumber || 'FXH-IND-7842';
  const status = order?.status || (isDelivered ? 'delivered' : 'shipped');
  const packageType = order?.packageType === 'family' ? 'Family Safeguard 4-Pack (4 Cards)' : 'Single Emergency Card (1 Card)';
  const shippingAddress = order?.shippingAddress;
  const destination = shippingAddress
    ? `${shippingAddress.city || 'Bengaluru'}, ${shippingAddress.state || 'Karnataka'} - ${shippingAddress.postalCode || '560001'}`
    : 'Pan-India Express Delivery';

  // Step indices
  const getStepStatus = () => {
    switch (status) {
      case 'pending_print':
        return 1;
      case 'printed':
        return 2;
      case 'shipped':
        return 3;
      case 'delivered':
        return 4;
      default:
        return isDelivered ? 4 : 3;
    }
  };

  const currentStep = getStepStatus();
  const actuallyDelivered = currentStep >= 4;

  const steps = [
    {
      num: 1,
      label: 'Order Verified',
      desc: 'Payment logged & verified',
    },
    {
      num: 2,
      label: 'NFC Engraving',
      desc: 'Laser printed & programmed',
    },
    {
      num: 3,
      label: 'Courier Dispatched',
      desc: 'In transit via Express DTDC',
    },
    {
      num: 4,
      label: 'Delivered',
      desc: 'Delivered to doorstep',
    },
  ];

  return (
    <div
      className={`rounded-2xl sm:rounded-3xl border transition-all duration-300 shadow-sm ${
        actuallyDelivered
          ? 'bg-white border-emerald-200/80 p-4 sm:p-6'
          : 'bg-gradient-to-br from-white via-red-50/20 to-slate-50 border-red-200/80 p-4 sm:p-6 shadow-md'
      } ${className}`}
    >
      {/* Top Banner Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
              actuallyDelivered
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-red-100 text-[#E52538]'
            }`}
          >
            {actuallyDelivered ? (
              <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : (
              <Truck className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400">
                Card Delivery Status
              </span>
              <span
                className={`text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                  actuallyDelivered
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-[#E52538] border border-red-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    actuallyDelivered ? 'bg-emerald-500' : 'bg-[#E52538] animate-ping'
                  }`}
                />
                <span>
                  {actuallyDelivered
                    ? 'Delivered to Doorstep'
                    : status === 'shipped'
                    ? 'In Transit • Express Delivery'
                    : status === 'printed'
                    ? 'Printed & Quality Inspected'
                    : 'In Production Queue'}
                </span>
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
              {actuallyDelivered
                ? 'Your Emergency ID Card has been Delivered'
                : 'Your Physical NFC Card is on the way!'}
            </h3>
          </div>
        </div>

        {/* Order Meta & Expand/Collapse Toggle */}
        <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0">
          <div className="text-left sm:text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Order Ref:</span>
            <span className="font-mono font-black text-xs sm:text-sm text-slate-800">
              {orderNumber}
            </span>
          </div>

          {actuallyDelivered && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>{isExpanded ? 'Less' : 'Details'}</span>
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Stepper & Details Area */}
      {isExpanded && (
        <div className="pt-4 space-y-4 animate-in fade-in duration-200">
          
          {/* Visual 4-Step Progress Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {steps.map((s) => {
              const isDone = currentStep > s.num;
              const isCurrent = currentStep === s.num;
              return (
                <div
                  key={s.num}
                  className={`p-2.5 sm:p-3 rounded-2xl border transition-all text-left flex items-start gap-2.5 ${
                    isDone
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                      : isCurrent
                      ? 'bg-red-50/80 border-[#E52538] ring-2 ring-red-100 text-slate-900 shadow-xs'
                      : 'bg-slate-50/80 border-slate-200 text-slate-400 opacity-60'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[11px] shrink-0 mt-0.5 ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-[#E52538] text-white animate-pulse'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-black block leading-tight truncate">
                      {s.label}
                    </span>
                    <span className="text-[10px] text-slate-500 block leading-tight mt-0.5 truncate">
                      {s.desc}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Logistics Summary Footer Bar */}
          <div className="bg-white/80 rounded-2xl p-3 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <div className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-700">{packageType}</span>
              </div>
              <div className="hidden sm:inline text-slate-300">•</div>
              <div className="flex items-center gap-1.5 truncate max-w-xs sm:max-w-md">
                <MapPin className="w-3.5 h-3.5 text-[#E52538] shrink-0" />
                <span className="truncate">{destination}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {actuallyDelivered
                  ? 'Card is active on person'
                  : 'Courier: Express DTDC / Bluedart Air'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
