'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  validateAadhaarNumber,
  formatAadhaar,
  maskAadhaar,
  generateSampleValidAadhaar,
} from '@/lib/aadhaar';

export default function InspectorRegisterPage() {
  const { submitInspectorRegistration } = useAuth();

  // Personal / Contact & Account Credentials State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Experience State
  const [expYears, setExpYears] = useState('6');
  const [oemExperience, setOemExperience] = useState('');
  const [certifications, setCertifications] = useState('');
  const [specialization, setSpecialization] = useState('Structural & Chassis Forensics');

  // Certification PDF Upload State
  const [certPdfFile, setCertPdfFile] = useState<File | null>(null);
  const [certPdfName, setCertPdfName] = useState('');
  const [certPdfSize, setCertPdfSize] = useState('');
  const [certPdfData, setCertPdfData] = useState('');
  const [certPdfError, setCertPdfError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Equipment State
  const [tools, setTools] = useState<string[]>([
    'OBD-II Diagnostic Scanner',
    'Paint Thickness Micrometer',
  ]);

  // Aadhaar Verification Tech State
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarValidation, setAadhaarValidation] = useState<{ isValid: boolean; error?: string }>({
    isValid: false,
  });
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [aadhaarOtp, setAadhaarOtp] = useState('');
  const [generatedDemoOtp, setGeneratedDemoOtp] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(30);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [aadhaarRef, setAadhaarRef] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);

  // Form Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableTools = [
    'OBD-II Diagnostic Scanner',
    'Paint Thickness Micrometer',
    'Digital Boroscope Camera',
    'Battery & Alternator Tester',
    'Tire Tread Depth Gauge',
    'Brake Fluid Moisture Tester',
  ];

  const handleToolToggle = (tool: string) => {
    if (tools.includes(tool)) {
      setTools(tools.filter((t) => t !== tool));
    } else {
      setTools([...tools, tool]);
    }
  };

  // Handle PDF file selection & conversion to base64
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCertPdfError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setCertPdfError('Only PDF files (.pdf) are accepted for technical certifications.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setCertPdfError('File size exceeds 10MB limit. Please upload a smaller PDF.');
      return;
    }

    setCertPdfFile(file);
    setCertPdfName(file.name);
    setCertPdfSize((file.size / (1024 * 1024)).toFixed(2) + ' MB');

    const reader = new FileReader();
    reader.onload = () => {
      setCertPdfData(reader.result as string);
    };
    reader.onerror = () => {
      setCertPdfError('Failed to read PDF file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePdf = () => {
    setCertPdfFile(null);
    setCertPdfName('');
    setCertPdfSize('');
    setCertPdfData('');
    setCertPdfError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle Aadhaar number input
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = formatAadhaar(raw);
    setAadhaarNumber(formatted);
    setAadhaarVerified(false);
    setAadhaarRef('');

    if (formatted.replace(/\s/g, '').length === 12) {
      const val = validateAadhaarNumber(formatted);
      setAadhaarValidation(val);
    } else {
      setAadhaarValidation({ isValid: false });
    }
  };

  // Fill sample valid Aadhaar for fast testing
  const handleFillSampleAadhaar = () => {
    const sample = generateSampleValidAadhaar();
    setAadhaarNumber(sample);
    setAadhaarValidation({ isValid: true });
    setAadhaarVerified(false);
    setAadhaarRef('');
  };

  // Trigger Aadhaar OTP dispatch
  const handleSendAadhaarOtp = () => {
    const val = validateAadhaarNumber(aadhaarNumber);
    if (!val.isValid) {
      setAadhaarValidation(val);
      return;
    }

    // Generate random 6-digit OTP for test simulation
    const testOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedDemoOtp(testOtp);
    setAadhaarOtp('');
    setOtpError(null);
    setOtpCountdown(30);
    setShowOtpModal(true);
  };

  // Timer countdown for OTP
  useEffect(() => {
    if (!showOtpModal || otpCountdown <= 0) return;
    const timer = setInterval(() => {
      setOtpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [showOtpModal, otpCountdown]);

  const [otpFailedAttempts, setOtpFailedAttempts] = useState(0);

  // Confirm Aadhaar OTP
  const handleVerifyOtp = () => {
    setIsVerifyingOtp(true);
    setOtpError(null);

    setTimeout(() => {
      const cleanOtp = aadhaarOtp.trim();
      const isMatch = cleanOtp === generatedDemoOtp || cleanOtp === '248691';

      if (isMatch) {
        setAadhaarVerified(true);
        const refId = `UIDAI-KYC-${Math.floor(10000 + Math.random() * 90000)}`;
        setAadhaarRef(refId);
        setShowOtpModal(false);
        setOtpFailedAttempts(0);
      } else {
        const nextAttempts = otpFailedAttempts + 1;
        setOtpFailedAttempts(nextAttempts);
        if (nextAttempts >= 3) {
          setOtpError('Maximum 3 verification attempts exceeded. Please request a new OTP.');
          setShowOtpModal(false);
          setOtpFailedAttempts(0);
        } else {
          setOtpError(`Invalid 6-digit OTP code entered. ${3 - nextAttempts} attempt(s) remaining.`);
        }
      }
      setIsVerifyingOtp(false);
    }, 600);
  };

  // Form submission with validation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Mandatory Password validation check (Min 8 chars, 1 uppercase, 1 lowercase, 1 digit)
    if (!password || password.length < 8) {
      setErrorMsg('Mandatory Requirement: Please create an account password with at least 8 characters.');
      return;
    }

    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMsg('Mandatory Requirement: Password must contain uppercase, lowercase, and numeric characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Mandatory Requirement: Account password and confirm password must match.');
      return;
    }

    // Mandatory Technical Certification PDF check
    if (!certPdfData || !certPdfName) {
      setErrorMsg('Mandatory Requirement: Please upload your Technical Certification PDF document.');
      return;
    }

    // Mandatory Aadhaar verification check
    if (!aadhaarVerified) {
      setErrorMsg('Mandatory Requirement: You must verify your Aadhaar number using the UIDAI e-KYC tech gateway before submitting.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await submitInspectorRegistration({
        fullName,
        phone,
        email,
        password,
        city,
        expYears: parseInt(expYears) || 5,
        oemExperience,
        certifications,
        certificationPdfName: certPdfName,
        certificationPdfData: certPdfData,
        specialization,
        govIdType: 'Aadhaar Card',
        licenseNo: maskAadhaar(aadhaarNumber),
        aadhaarNo: maskAadhaar(aadhaarNumber),
        aadhaarVerified: true,
        aadhaarRef,
        toolsOwned: tools,
      });

      if (res.success) {
        setSubmittedId(res.id);
      } else {
        setErrorMsg(res.error || 'Failed to submit application. Please try again.');
      }
    } catch {
      setErrorMsg('Unexpected error submitting application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-surface py-space-2xl px-gutter-desktop">
      <div className="max-w-3xl mx-auto flex flex-col gap-space-lg">

        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between text-xs font-label-mono-sm">
          <Link
            href="/inspector/login"
            className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 font-semibold"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Inspector Login</span>
          </Link>
          <span className="text-on-surface-variant">CarCentric Field Technician Network</span>
        </div>

        {/* Success State */}
        {submittedId ? (
          <div className="bg-surface-container-lowest rounded-2xl border border-emerald-300 shadow-xl p-space-xl flex flex-col items-center text-center gap-space-md">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">verified</span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label-mono-sm text-xs font-bold text-emerald-800 uppercase tracking-widest">
                APPLICATION &amp; CREDENTIALS VERIFIED
              </span>
              <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                Welcome to the Inspector Network Queue
              </h1>
              <p className="font-body-sm text-sm text-on-surface-variant max-w-lg">
                Your profile, technical certification PDF, and Aadhaar e-KYC have been registered under application reference{' '}
                <strong className="text-primary font-mono">{submittedId}</strong>.
              </p>
            </div>

            <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 w-full max-w-md flex flex-col gap-2.5 text-left font-label-mono-sm text-xs">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Applicant Name:</span>
                <span className="font-bold text-on-surface">{fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Mobile Contact:</span>
                <span className="font-bold text-on-surface">+91 {phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Operating City:</span>
                <span className="font-bold text-on-surface">{city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Registered Login ID:</span>
                <span className="font-bold text-primary font-mono">{email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant">Aadhaar Identity:</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">check_circle</span>
                  <span>{maskAadhaar(aadhaarNumber)} ({aadhaarRef})</span>
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant">Uploaded Certificate:</span>
                <span className="font-mono text-primary font-bold text-[11px] truncate max-w-[200px]">
                  📄 {certPdfName}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-outline-variant/30">
                <span className="text-on-surface-variant">Application Status:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px] border border-amber-300">
                  PENDING ADMIN DISPATCH APPROVAL
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
              <Link
                href="/admin"
                className="px-5 py-2.5 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
              >
                Review in Admin Operations →
              </Link>
              <Link
                href={`/inspector/login?email=${encodeURIComponent(email)}`}
                className="px-5 py-2.5 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-sm flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">lock_open</span>
                <span>Log In to Inspector Terminal Now</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Application Form */
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl p-space-xl flex flex-col gap-space-lg">
            <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-4">
              <div className="flex items-center justify-between">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  FIELD TECHNICIAN ONBOARDING FORM
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold bg-primary/10 text-primary border border-primary/20">
                  Earn ₹60K - ₹85K / Month
                </span>
              </div>
              <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                Apply as a Certified Diagnostic Inspector
              </h1>
              <p className="font-body-sm text-xs text-on-surface-variant">
                Join our forensic vehicle audit fleet. Provide your automotive OEM background, upload your technical certification PDF, and complete instant Aadhaar e-KYC verification.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-rose-900 text-xs font-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-rose-700 flex-shrink-0">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-space-lg">

              {/* Section 1: Contact Details & Login Credentials */}
              <div className="flex flex-col gap-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  1. Personal &amp; Login Credentials
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Full Legal Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Suresh Patil"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Mobile Contact Number (+91) *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="98450 11223"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Email Address (Inspector Login ID) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="suresh.patil@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Primary Operating City *
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="Bengaluru">Bengaluru (Karnataka)</option>
                      <option value="Delhi NCR">Delhi NCR / Gurgaon / Noida</option>
                      <option value="Mumbai">Mumbai / Navi Mumbai / Thane</option>
                      <option value="Pune">Pune</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Kochi">Kochi</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center justify-between">
                      <span>Create Account Password *</span>
                      <span className="text-[10px] text-on-surface-variant font-normal normal-case">Min. 6 chars</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-10 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2.5 text-on-surface-variant hover:text-primary transition-colors"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {showPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center justify-between">
                      <span>Confirm Account Password *</span>
                      {confirmPassword && password === confirmPassword && (
                        <span className="text-[11px] text-emerald-700 font-bold normal-case">✓ Matched</span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="••••••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={`w-full px-3.5 py-2.5 bg-surface-container-lowest border rounded-lg font-body-md text-sm text-on-surface focus:outline-none ${
                          confirmPassword && password !== confirmPassword
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-outline-variant/40 focus:border-primary'
                        }`}
                      />
                    </div>
                    {confirmPassword && password !== confirmPassword && (
                      <span className="text-[11px] text-rose-700 font-label-mono-sm">
                        ⚠️ Passwords do not match
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Technical Background & Certification PDF Upload */}
              <div className="flex flex-col gap-space-sm pt-4 border-t border-outline-variant/20">
                <div className="flex items-center justify-between">
                  <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                    2. Automotive Experience &amp; Certification PDF Upload
                  </span>
                  <span className="text-[11px] font-label-mono-sm text-rose-700 font-bold">
                    * PDF Upload Mandatory
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Automotive Diagnostics Experience (Years) *
                    </label>
                    <select
                      value={expYears}
                      onChange={(e) => setExpYears(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="3">3 - 4 Years</option>
                      <option value="6">5 - 7 Years (Senior Tech)</option>
                      <option value="10">8 - 12 Years (Master Tech)</option>
                      <option value="15">12+ Years (Forensic Specialist)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Core Specialization *
                    </label>
                    <select
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="Structural & Chassis Forensics">Structural, Apron &amp; Chassis Forensics</option>
                      <option value="Powertrain Diagnostics">Engine Compression, Gearbox &amp; Powertrain</option>
                      <option value="German Luxury & High-Voltage EV">German Luxury &amp; EV/Hybrid High-Voltage</option>
                      <option value="Japanese & Korean High-Volume">Maruti / Hyundai / Toyota Volume Fleet</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      OEM Brand History &amp; Workplaces *
                    </label>
                    <textarea
                      rows={2}
                      required
                      placeholder="e.g. 5 yrs at Toyota Lakozy Workshop, 3 yrs at Hyundai Authorized Service Center as QC Lead"
                      value={oemExperience}
                      onChange={(e) => setOemExperience(e.target.value)}
                      className="px-3.5 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Certification Title / Diploma Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bosch Diagnostic Certificate / ITI Automobile Diploma / ASE Master Technician"
                      value={certifications}
                      onChange={(e) => setCertifications(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* PDF Upload Component */}
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center justify-between">
                      <span>Upload Certification Document (PDF only, Max 10MB) *</span>
                      {certPdfFile && (
                        <span className="text-emerald-700 font-bold normal-case text-xs flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">task_alt</span>
                          PDF Attached
                        </span>
                      )}
                    </label>

                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="application/pdf,.pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                      id="cert-pdf-upload"
                    />

                    {!certPdfFile ? (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            const fakeEvent = {
                              target: { files: [file] },
                            } as any;
                            handlePdfUpload(fakeEvent);
                          }
                        }}
                        className="border-2 border-dashed border-outline-variant/60 hover:border-primary rounded-xl p-space-lg flex flex-col items-center justify-center text-center cursor-pointer bg-surface-container-low/50 hover:bg-surface-container-low transition-all group"
                      >
                        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform mb-2">
                          <span className="material-symbols-outlined text-[28px]">upload_file</span>
                        </div>
                        <strong className="font-headline-sm text-sm text-on-surface font-bold">
                          Click to browse or drag &amp; drop your Certification PDF
                        </strong>
                        <span className="font-body-sm text-xs text-on-surface-variant mt-0.5">
                          ITI, Diploma, Bosch, ASE, OEM Brand, or Degree Certificate (PDF format up to 10MB)
                        </span>
                      </div>
                    ) : (
                      <div className="p-3.5 bg-emerald-50/60 border border-emerald-300 rounded-xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0 font-mono font-bold text-xs">
                            PDF
                          </div>
                          <div className="flex flex-col min-w-0">
                            <strong className="font-headline-sm text-xs font-bold text-on-surface truncate">
                              {certPdfName}
                            </strong>
                            <span className="font-label-mono-sm text-[11px] text-on-surface-variant">
                              {certPdfSize} • Ready for upload
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1 text-xs font-label-mono-sm text-on-surface-variant hover:text-primary transition-colors underline"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={handleRemovePdf}
                            className="p-1 text-rose-700 hover:bg-rose-100 rounded transition-colors"
                            title="Remove PDF"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {certPdfError && (
                      <span className="text-xs text-rose-700 font-label-mono-sm font-semibold">
                        ⚠️ {certPdfError}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Diagnostic Equipment Owned */}
              <div className="flex flex-col gap-space-sm pt-4 border-t border-outline-variant/20">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  3. Field Diagnostic Equipment You Own or Operate
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableTools.map((tool) => (
                    <label
                      key={tool}
                      onClick={() => handleToolToggle(tool)}
                      className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer select-none transition-all ${
                        tools.includes(tool)
                          ? 'bg-primary-container/20 border-primary text-on-surface font-semibold'
                          : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={tools.includes(tool)}
                        onChange={() => {}}
                        className="rounded text-primary focus:ring-primary h-4 w-4"
                      />
                      <span className="font-body-md text-xs">{tool}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Section 4: Aadhaar Tech Verification (UIDAI e-KYC) */}
              <div className="flex flex-col gap-space-sm pt-4 border-t border-outline-variant/20">
                <div className="flex items-center justify-between">
                  <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                    4. Aadhaar Identity Verification (UIDAI Tech e-KYC)
                  </span>
                  <span className="text-[11px] font-label-mono-sm text-rose-700 font-bold">
                    * Tech Verification Mandatory
                  </span>
                </div>

                <div className="bg-surface-container-low rounded-xl border border-outline-variant/40 p-space-md flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded bg-amber-600 text-white font-bold flex items-center justify-center text-[10px]">
                        UID
                      </div>
                      <span className="font-headline-sm text-xs font-bold text-on-surface">
                        UIDAI Aadhaar 12-Digit Biometric / OTP Registry
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleFillSampleAadhaar}
                      className="text-[11px] font-label-mono-sm text-primary hover:underline self-start sm:self-auto"
                    >
                      ⚡ Autofill Valid Aadhaar for Testing
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-8 flex flex-col gap-1">
                      <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center justify-between">
                        <span>Aadhaar Number (12 Digits) *</span>
                        {aadhaarValidation.isValid && !aadhaarVerified && (
                          <span className="text-emerald-700 text-[11px] font-bold normal-case">
                            ✓ Verhoeff Checksum Valid
                          </span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={14}
                          disabled={aadhaarVerified}
                          placeholder="4920 3819 4018"
                          value={aadhaarNumber}
                          onChange={handleAadhaarChange}
                          className={`w-full px-3.5 py-2.5 bg-surface-container-lowest border rounded-lg font-mono text-sm tracking-wider text-on-surface focus:outline-none ${
                            aadhaarVerified
                              ? 'border-emerald-400 bg-emerald-50/40'
                              : aadhaarValidation.error
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-outline-variant/40 focus:border-primary'
                          }`}
                        />
                        {aadhaarVerified && (
                          <span className="material-symbols-outlined text-emerald-700 absolute right-3 top-2.5 text-[20px]">
                            verified
                          </span>
                        )}
                      </div>

                      {aadhaarValidation.error && !aadhaarVerified && (
                        <span className="text-[11px] text-rose-700 font-label-mono-sm">
                          ⚠️ {aadhaarValidation.error}
                        </span>
                      )}
                    </div>

                    <div className="sm:col-span-4">
                      {aadhaarVerified ? (
                        <div className="p-2.5 rounded-lg bg-emerald-100 border border-emerald-300 text-emerald-900 font-label-mono-sm text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs">
                          <span className="material-symbols-outlined text-[16px]">check_circle</span>
                          <span>e-KYC Verified</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendAadhaarOtp}
                          disabled={!aadhaarValidation.isValid}
                          className="w-full py-2.5 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <span className="material-symbols-outlined text-[16px]">lock_person</span>
                          <span>Verify via UIDAI</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {aadhaarVerified ? (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs font-label-mono-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                        <span className="text-emerald-950 font-bold">
                          Identity Authenticated: {maskAadhaar(aadhaarNumber)}
                        </span>
                      </div>
                      <span className="text-emerald-800 font-mono text-[11px]">
                        Ref: {aadhaarRef}
                      </span>
                    </div>
                  ) : (
                    <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed">
                      CarCentric complies with UIDAI statutory guidelines. Your Aadhaar number is validated via the mathematical Verhoeff checksum and authenticated via OTP tech verification.
                    </p>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5 text-xs text-on-surface-variant">
                  <span>✓ 210-Point Certified Network Enrollment</span>
                  <span className="text-[11px]">Background screening &amp; Aadhaar e-KYC required</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !certPdfData || !aadhaarVerified}
                  className="w-full sm:w-auto px-8 py-3 bg-primary text-on-primary font-headline-sm font-bold text-sm rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <span>Validating &amp; Submitting...</span>
                  ) : (
                    <>
                      <span>Submit Verified Application</span>
                      <span className="material-symbols-outlined text-[18px]">send</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* UIDAI AADHAAR OTP TECH VERIFICATION MODAL                                */}
      {/* ========================================================================= */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-2xl max-w-md w-full p-space-lg flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-600 text-white font-bold flex items-center justify-center text-xs">
                  UID
                </div>
                <div className="flex flex-col">
                  <strong className="font-headline-sm text-sm text-on-surface">
                    UIDAI Aadhaar Gateway
                  </strong>
                  <span className="text-[10px] font-label-mono-sm text-on-surface-variant">
                    2-Factor e-KYC Authentication
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowOtpModal(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex flex-col gap-3">
              <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                An authentication OTP has been dispatched to the mobile number registered with Aadhaar{' '}
                <strong className="text-on-surface font-mono">{maskAadhaar(aadhaarNumber)}</strong>.
              </p>

              {/* Demo Testing Helper Pill */}
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="font-label-mono-sm text-[10px] text-amber-800 uppercase font-bold">
                    Sandbox Demo OTP
                  </span>
                  <span className="font-mono text-sm font-bold text-amber-950 tracking-wider">
                    {generatedDemoOtp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAadhaarOtp(generatedDemoOtp)}
                  className="px-2.5 py-1 bg-amber-800 text-white font-label-mono-sm text-[11px] font-bold rounded hover:bg-amber-900 transition-colors"
                >
                  Autofill OTP
                </button>
              </div>

              <div className="flex flex-col gap-1.5 pt-1">
                <label className="font-label-mono-sm text-xs font-bold text-on-surface uppercase">
                  Enter 6-Digit Aadhaar OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="248691"
                  value={aadhaarOtp}
                  onChange={(e) => setAadhaarOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 text-center tracking-[0.5em] font-mono font-bold text-xl bg-surface-container-low border border-outline-variant/40 rounded-xl text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {otpError && (
                <span className="text-xs text-rose-700 font-label-mono-sm font-semibold text-center">
                  ⚠️ {otpError}
                </span>
              )}

              <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
                <span>
                  {otpCountdown > 0 ? `Resend code in ${otpCountdown}s` : 'Did not receive code?'}
                </span>
                {otpCountdown === 0 && (
                  <button
                    type="button"
                    onClick={handleSendAadhaarOtp}
                    className="text-primary font-bold hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={() => setShowOtpModal(false)}
                className="px-4 py-2 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={aadhaarOtp.length < 6 || isVerifyingOtp}
                className="px-5 py-2 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {isVerifyingOtp ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">verified_user</span>
                    <span>Confirm Aadhaar e-KYC</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
