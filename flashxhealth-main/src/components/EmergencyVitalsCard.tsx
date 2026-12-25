'use client';

import React, { useState } from 'react';
import { 
  HeartPulse, 
  Phone, 
  MessageCircle, 
  AlertTriangle, 
  ShieldAlert, 
  Pill, 
  Activity, 
  Heart, 
  FileText, 
  Lock, 
  Unlock, 
  MapPin, 
  Share2, 
  Check, 
  User, 
  Building, 
  CheckCircle2,
  Download
} from 'lucide-react';
import { UserProfile, PatientProfile, Allergy, Medication, EmergencyContact } from '@/lib/types';
import { formatDate, calculateAge } from '@/lib/utils';

interface EmergencyVitalsCardProps {
  profile?: UserProfile;
  patient?: UserProfile;
  isPublicView?: boolean;
}

export default function EmergencyVitalsCard({
  profile,
  patient: legacyPatient,
  isPublicView = true,
}: EmergencyVitalsCardProps) {
  const patient = (profile || legacyPatient)!;
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Real numeric PIN protection (ignores legacy FXH- access codes)
  const hasSecurityPin = Boolean(
    patient.securityPin &&
    patient.securityPin.trim() !== '' &&
    !patient.securityPin.startsWith('FXH-')
  );

  const age = calculateAge(patient.dob);
  const severeAllergies = patient.allergies.filter((a) => a.severity.includes('Severe'));
  const otherAllergies = patient.allergies.filter((a) => !a.severity.includes('Severe'));

  // Trigger GPS WhatsApp SOS
  const handleWhatsAppSos = (contact: EmergencyContact) => {
    if (navigator.geolocation) {
      setLocationStatus('Fetching GPS coordinates...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
          const message = `🚨 EMERGENCY ALERT: Emergency Medical ID for ${patient.fullName} (Blood: ${patient.bloodGroup}) was scanned.\n\n📍 Live Location: ${mapsUrl}\n\n📋 Medical Profile: ${typeof window !== 'undefined' ? window.location.href : ''}\n\nPlease respond immediately!`;
          const whatsappUrl = `https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
          window.open(whatsappUrl, '_blank');
          setLocationStatus(null);
        },
        () => {
          const message = `🚨 EMERGENCY ALERT: Emergency ID for ${patient.fullName} (Blood: ${patient.bloodGroup}) was scanned: ${window.location.href}`;
          const whatsappUrl = `https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
          window.open(whatsappUrl, '_blank');
          setLocationStatus(null);
        }
      );
    } else {
      const message = `🚨 EMERGENCY ALERT: Emergency ID for ${patient.fullName} was scanned: ${window.location.href}`;
      const whatsappUrl = `https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  const handleUnlockPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasSecurityPin && pinInput.trim() === patient.securityPin!.trim()) {
      setPinUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="w-full space-y-6">
      
      {/* Top Paramedic High-Alert Emergency Banner */}
      <div className="bg-[#E52538] text-white rounded-2xl p-4 sm:p-8 shadow-xl relative overflow-hidden">
        
        {/* Urgent Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/20">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-white text-[#E52538]">
              <HeartPulse className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono font-bold tracking-wider uppercase text-white">
              CRITICAL EMERGENCY MEDICAL RECORD
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs text-white font-bold flex items-center gap-1.5 transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Copied' : 'Share ID'}</span>
            </button>
            <span className="px-3 py-1 rounded-lg bg-black/20 text-xs font-mono text-white font-bold">
              ID: {patient.shortId.toUpperCase()}
            </span>
          </div>
        </div>

        {/* User Identity & Blood Group */}
        <div className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-center">
          
          <div className="md:col-span-2 flex items-center gap-3.5 sm:gap-5">
            <div className="relative shrink-0">
              {patient.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={patient.photoUrl}
                  alt={patient.fullName}
                  className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white shadow-lg"
                />
              ) : (
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl bg-white/20 border-2 border-white flex items-center justify-center">
                  <User className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                </div>
              )}
              {patient.organDonor && (
                <div 
                  title="Registered Organ Donor"
                  className="absolute -bottom-1.5 -right-1.5 p-1 sm:p-1.5 rounded-full bg-white text-[#E52538] shadow-md"
                >
                  <Heart className="w-3.5 h-3.5 fill-[#E52538]" />
                </div>
              )}
            </div>

            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <h1 className="text-xl sm:text-4xl font-extrabold text-white font-heading tracking-tight truncate">
                {patient.fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono text-white/90">
                {(age !== null || patient.gender) && (
                  <span>
                    {age !== null ? `${age} Yrs` : ''}
                    {patient.gender ? (age !== null ? ` (${patient.gender})` : patient.gender) : ''}
                  </span>
                )}
                {(age !== null || patient.gender) && patient.dob && <span>•</span>}
                {patient.dob && <span>DOB: {formatDate(patient.dob)}</span>}
                {(patient.dob || age !== null || patient.gender) && patient.heightCm && <span>•</span>}
                {patient.heightCm && (
                  <span>{patient.heightCm}cm {patient.weightKg ? `/ ${patient.weightKg}kg` : ''}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {patient.resuscitationStatus && (
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-[11px] sm:text-xs font-bold">
                    Code: {patient.resuscitationStatus}
                  </span>
                )}
                {patient.organDonor && (
                  <span className="px-2 py-0.5 rounded-md bg-white text-[#E52538] text-[11px] sm:text-xs font-bold">
                    ✓ Organ Donor
                  </span>
                )}
                {patient.primaryLanguage && (
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-[11px] sm:text-xs">
                    Lang: {patient.primaryLanguage}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Blood Group Mega Box */}
          <div className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl bg-black/25 border border-white/20 text-center">
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-widest text-white/80 font-bold">BLOOD GROUP</span>
            <div className="text-4xl sm:text-6xl font-black text-white font-mono my-0.5 sm:my-1">
              {patient.bloodGroup}
            </div>
            <span className="text-[9px] sm:text-[10px] font-mono text-white/80">
              {patient.bloodGroup === 'O-' ? 'Universal Red Cell Donor' : 
               patient.bloodGroup === 'AB+' ? 'Universal Plasma Recipient' : 
               ''}
            </span>
          </div>
        </div>

        {/* Paramedic Directive Alert (High-Priority Alert Banner) */}
        <div className="mt-6 p-4 rounded-xl bg-white text-[#191c1e] flex items-start gap-3 shadow-lg border-l-4 border-[#E52538]">
          <AlertTriangle className="w-5 h-5 text-[#E52538] shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold font-mono uppercase tracking-wider text-[#E52538]">
              PARAMEDIC EMERGENCY DIRECTIVE:
            </div>
            <div className="text-sm font-semibold leading-relaxed mt-0.5 text-[#191c1e]">
              {patient.emergencyNotes?.trim() || "Use the information below to treat me, please alert my emergency contact about this incident."}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Emergency Contacts: 1-Tap Call & WhatsApp SOS */}
      <div className="bg-white rounded-2xl p-4 sm:p-8 shadow-sm border border-[#e0e3e5]">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#e0e3e5]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#c9e6ff] text-[#006591]">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c1e] font-heading">Emergency Contacts</h2>
              <p className="text-xs text-[#45464d]">1-Tap Direct Phone Call &amp; WhatsApp SOS with Live GPS Coordinates</p>
            </div>
          </div>
          {locationStatus && (
            <span className="text-xs font-mono text-[#006591] animate-pulse flex items-center gap-1 font-bold">
              <MapPin className="w-3.5 h-3.5" /> {locationStatus}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patient.emergencyContacts.map((contact) => (
            <div
              key={contact.id}
              className={`p-5 rounded-xl border-2 transition-all ${
                contact.isPrimary
                  ? 'bg-[#f7f9fb] border-[#006591] shadow-sm'
                  : 'bg-white border-[#e0e3e5]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#191c1e] text-base">{contact.name}</span>
                  {contact.isPrimary && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#c9e6ff] text-[#004666]">
                      Primary SOS
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#45464d] font-medium">{contact.relationship}</p>
                <p className="text-sm font-mono text-[#191c1e] font-bold mt-1">{contact.phone}</p>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${contact.phone}`}
                  className="py-2.5 px-3 rounded-lg bg-[#000000] hover:bg-[#333333] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Direct</span>
                </a>
                <button
                  onClick={() => handleWhatsAppSos(contact)}
                  className="py-2.5 px-3 rounded-lg bg-[#006591] hover:bg-[#004666] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send SOS + GPS</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Allergies & Chronic Conditions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Allergies Card */}
        <div className="bg-white rounded-2xl p-4 sm:p-8 shadow-sm border border-[#e0e3e5] space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#e0e3e5]">
            <div className="p-2 rounded-xl bg-[#ffdad6] text-[#E52538]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c1e] font-heading">Allergies &amp; Adverse Reactions</h2>
              <p className="text-xs text-[#45464d]">Drug, food, and environmental triggers</p>
            </div>
          </div>

          {patient.allergies.length === 0 ? (
            <p className="text-xs text-[#45464d] italic">No known drug or environmental allergies reported.</p>
          ) : (
            <div className="space-y-2.5">
              {severeAllergies.map((allergy) => (
                <div
                  key={allergy.id}
                  className="p-3.5 rounded-xl bg-[#ffdad6] border border-[#E52538]/30 text-xs text-[#93000a]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#93000a]">{allergy.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E52538] text-white">
                      {allergy.severity}
                    </span>
                  </div>
                  {allergy.reaction && (
                    <p className="text-xs text-[#93000a] mt-1">{allergy.reaction}</p>
                  )}
                </div>
              ))}

              {otherAllergies.map((allergy) => (
                <div
                  key={allergy.id}
                  className="p-3.5 rounded-xl bg-[#f2f4f6] border border-[#e0e3e5] text-xs text-[#191c1e]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#191c1e]">{allergy.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-[#e6e8ea] text-[#45464d]">
                      {allergy.severity}
                    </span>
                  </div>
                  {allergy.reaction && (
                    <p className="text-xs text-[#45464d] mt-1">{allergy.reaction}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chronic Conditions & Implants */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e0e3e5] space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#e0e3e5]">
            <div className="p-2 rounded-xl bg-[#c9e6ff] text-[#006591]">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c1e] font-heading">Chronic Conditions &amp; Implants</h2>
              <p className="text-xs text-[#45464d]">Pacemakers, diabetes, cardiac &amp; respiratory</p>
            </div>
          </div>

          {patient.chronicConditions.length === 0 ? (
            <p className="text-xs text-[#45464d] italic">No chronic medical conditions recorded.</p>
          ) : (
            <div className="space-y-2.5">
              {patient.chronicConditions.map((condition) => (
                <div
                  key={condition.id}
                  className="p-3.5 rounded-xl bg-[#f2f4f6] border border-[#e0e3e5] text-xs text-[#191c1e]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#191c1e]">{condition.name}</span>
                    {condition.diagnosedYear && (
                      <span className="text-[10px] font-mono text-[#45464d]">
                        Since {condition.diagnosedYear}
                      </span>
                    )}
                  </div>
                  {condition.notes && (
                    <p className="text-xs text-[#45464d] mt-1 leading-relaxed">{condition.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Medications */}
      <div className="bg-white rounded-2xl p-4 sm:p-8 shadow-sm border border-[#e0e3e5]">
        <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-[#e0e3e5]">
          <div className="p-2 rounded-xl bg-[#e6e8ea] text-[#191c1e]">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#191c1e] font-heading">Active Medications &amp; Dosages</h2>
            <p className="text-xs text-[#45464d]">Critical for drug-drug interaction screening</p>
          </div>
        </div>

        {patient.medications.length === 0 ? (
          <p className="text-xs text-[#45464d] italic">No current prescription medications listed.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {patient.medications.map((med) => (
              <div
                key={med.id}
                className="p-4 rounded-xl bg-[#f7f9fb] border border-[#e0e3e5] flex flex-col justify-between space-y-2"
              >
                <div>
                  <div className="text-sm font-bold text-[#191c1e]">{med.name}</div>
                  <div className="text-xs font-mono text-[#006591] font-bold">{med.dosage}</div>
                </div>
                <div className="pt-2 border-t border-[#e0e3e5] text-xs text-[#45464d]">
                  <div>Frequency: <span className="text-[#191c1e] font-medium">{med.frequency}</span></div>
                  {med.prescribedFor && (
                    <div className="truncate text-[11px] text-[#76767e]">For: {med.prescribedFor}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Diagnostic Documents & PIN Unlock */}
      <div className="bg-white rounded-2xl p-4 sm:p-8 shadow-sm border border-[#e0e3e5]">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#e0e3e5]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#eceef0] text-[#191c1e]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c1e] font-heading">Diagnostic Reports &amp; ECG Records</h2>
              <p className="text-xs text-[#45464d]">Recent clinical test summaries and doctor notes</p>
            </div>
          </div>

          {hasSecurityPin && (
            <button
              onClick={() => setPinUnlocked(!pinUnlocked)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#eceef0] text-xs font-bold text-[#191c1e] hover:bg-[#e0e3e5] transition-colors cursor-pointer"
            >
              {pinUnlocked ? <Unlock className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5 text-amber-600" />}
              <span>{pinUnlocked ? 'PIN Unlocked' : 'Unlock Confidential'}</span>
            </button>
          )}
        </div>

        {/* PIN Unlock Prompt */}
        {hasSecurityPin && !pinUnlocked && (
          <form onSubmit={handleUnlockPin} className="mb-4 p-4 rounded-xl bg-[#f2f4f6] border border-[#e0e3e5] flex flex-col sm:flex-row items-center gap-3">
            <Lock className="w-5 h-5 text-[#006591] shrink-0" />
            <div className="text-xs text-[#45464d] flex-1">
              Diagnostic records are protected by security PIN. Enter PIN to view documents:
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="PIN"
                className="w-24 px-3 py-1.5 rounded-lg bg-white border border-[#c6c6ce] text-xs text-[#191c1e] text-center font-bold tracking-widest focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#000000] text-white font-bold text-xs hover:bg-[#222222] transition-colors cursor-pointer"
              >
                Unlock
              </button>
            </div>
            {pinError && <span className="text-xs text-[#E52538] font-bold">Invalid PIN</span>}
          </form>
        )}

        {/* Documents List */}
        <div className="space-y-3">
          {patient.medicalRecords.map((record) => {
            const isLocked = hasSecurityPin && !pinUnlocked && (record.isConfidential !== false);
            return (
              <div
                key={record.id}
                className="p-4 rounded-xl border border-[#e0e3e5] bg-[#f7f9fb] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#191c1e]">{record.title}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-[#e6e8ea] text-[#45464d] font-mono">
                      {record.type}
                    </span>
                    {hasSecurityPin && (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-[#c9e6ff] text-[#004666] font-bold">
                        {isLocked ? '🔒 PIN Protected' : '✓ Unlocked'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#76767e] font-mono">
                    Date: {formatDate(record.date)} {record.doctorName && `• ${record.doctorName}`}
                  </div>
                  {!isLocked && (record.summary || record.notes) && (
                    <p className="text-xs text-[#191c1e] mt-1 bg-white p-3 rounded-lg border border-[#e0e3e5]">
                      {record.summary || record.notes}
                    </p>
                  )}
                </div>

                <div>
                  {!isLocked && (
                    record.fileUrl ? (
                      <a
                        href={record.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={record.title}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#000000] hover:bg-[#333333] text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View / Download</span>
                      </a>
                    ) : (
                      <button
                        onClick={() => alert(`Clinical Summary:\n\n${record.summary || record.notes || 'Document record on file.'}`)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#000000] text-white text-xs font-bold hover:bg-[#333333] transition-colors"
                      >
                        View Record
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
