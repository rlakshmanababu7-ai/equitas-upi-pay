"use client";

import { useState } from "react";
import EquitasLogo from "@/components/EquitasLogo";
import { Copy, Check, Send, ExternalLink, ArrowRight, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { generateEquitasUpiId, formatINR } from "@/lib/upi";
import { encodePaymentPayload } from "@/lib/payload";

export default function GeneratorPage() {
  const [customerName, setCustomerName] = useState("");
  const [loanAccountNumber, setLoanAccountNumber] = useState("");
  const [isManualUpi, setIsManualUpi] = useState(false);
  const [manualUpiId, setManualUpiId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingResult, setPendingResult] = useState<{
    paymentUrl: string;
    customerName: string;
    loanAccountNumber: string | null;
    upiId: string;
    amount: number | null;
  } | null>(null);

  const [generatedResult, setGeneratedResult] = useState<{
    paymentUrl: string;
    customerName: string;
    loanAccountNumber: string | null;
    upiId: string;
    amount: number | null;
  } | null>(null);

  const [copied, setCopied] = useState(false);

  // Auto-calculated UPI ID preview as user types
  const autoUpiId = loanAccountNumber.trim()
    ? generateEquitasUpiId(loanAccountNumber)
    : "loan.<loanaccountnumber>@equitas";

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCustomer = customerName.trim();
    if (!trimmedCustomer) {
      setError("Please enter Customer Name.");
      return;
    }

    let finalUpiId = "";
    let finalLoanAccount: string | null = null;

    if (!isManualUpi) {
      // Auto-generate Mode: Loan Account Number is mandatory (12 numeric digits)
      const trimmedLoan = loanAccountNumber.trim();
      if (!trimmedLoan) {
        setError("Please enter Loan Account Number.");
        return;
      }

      if (trimmedLoan.length !== 12 || !/^\d{12}$/.test(trimmedLoan)) {
        setError("Loan Account Number must be exactly 12 digits (numbers only).");
        return;
      }

      finalLoanAccount = trimmedLoan;
      finalUpiId = generateEquitasUpiId(trimmedLoan);
    } else {
      // Manual Mode: Manual UPI ID is mandatory, Loan Account Number is optional
      const trimmedUpi = manualUpiId.trim().toLowerCase();
      if (!trimmedUpi) {
        setError("Please enter Manual UPI ID.");
        return;
      }

      if (!trimmedUpi.includes("@") || trimmedUpi.startsWith("@") || trimmedUpi.endsWith("@")) {
        setError("Please enter a valid UPI ID (e.g. loan.DHJ474949@equitas or name@bank).");
        return;
      }

      finalUpiId = trimmedUpi;

      if (loanAccountNumber.trim()) {
        const trimmedLoan = loanAccountNumber.trim();
        if (trimmedLoan.length !== 12 || !/^\d{12}$/.test(trimmedLoan)) {
          setError("If provided, Loan Account Number must be 12 digits (numbers only).");
          return;
        }
        finalLoanAccount = trimmedLoan;
      }
    }

    const parsedAmount = amount.trim() ? parseFloat(amount) : null;

    // Generate stateless token directly on frontend - NO DB required
    const token = encodePaymentPayload({
      customerName: trimmedCustomer,
      loanAccountNumber: finalLoanAccount,
      upiId: finalUpiId,
      amount: parsedAmount,
      createdAt: Date.now(),
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      (typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "");
    const paymentUrl = `${origin.replace(/\/+$/, "")}/pay/${token}`;

    setPendingResult({
      paymentUrl,
      customerName: trimmedCustomer,
      loanAccountNumber: finalLoanAccount,
      upiId: finalUpiId,
      amount: parsedAmount,
    });
    setGeneratedResult(null);
    setShowConfirmModal(true);
  };

  const handleConfirm = () => {
    if (pendingResult) {
      setGeneratedResult(pendingResult);
      setPendingResult(null);
    }
    setShowConfirmModal(false);
  };

  const handleCancelModal = () => {
    setShowConfirmModal(false);
    setPendingResult(null);
  };

  const handleCopy = () => {
    if (!generatedResult) return;
    navigator.clipboard.writeText(generatedResult.paymentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Only share that link only in WhatsApp share (no extra text)
  const getWhatsAppUrl = () => {
    if (!generatedResult) return "#";
    const cleanUrl = generatedResult.paymentUrl.trim();
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(cleanUrl)}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header with Official Equitas Logo */}
      <header className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 shadow-sm">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <EquitasLogo className="h-8 sm:h-9" />
          <span className="text-[11px] font-semibold text-[#003874] bg-blue-50 px-2.5 py-1 rounded border border-blue-100">
            Loan Payment
          </span>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="max-w-lg mx-auto px-4 py-1 w-full flex-1 flex flex-col justify-start">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-bold text-[#003874] tracking-tight">
              Generate UPI Payment Link
            </h1>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            {isManualUpi
              ? "Enter Manual UPI ID to generate instant Equitas payment link"
              : "Enter 12-digit loan number to generate an instant Equitas UPI payment link"}
          </p>

          {error && (
            <div className="mb-4 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-3.5">
            {/* Field 1: Customer Name (Mandatory) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Customer Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Suriya"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#003874]"
              />
            </div>

            {/* Field 2: Loan Account Number (Mandatory in Auto mode, Optional in Manual mode) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Loan Number (Flex No) {!isManualUpi ? <span className="text-red-500">*</span> : <span className="text-[11px] text-slate-400 font-normal lowercase">(optional)</span>}
                </label>
                <span
                  className={`text-[11px] font-semibold ${loanAccountNumber.length === 12
                    ? "text-emerald-600"
                    : "text-slate-400"
                    }`}
                >
                  {loanAccountNumber.length}/12 digits
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                required={!isManualUpi}
                maxLength={12}
                placeholder="e.g. 7000XXXXXXXX"
                value={loanAccountNumber}
                onChange={(e) => {
                  // Only allow digits 0-9
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 12) {
                    setLoanAccountNumber(val);
                  }
                }}
                onWheel={(e) => (e.target as HTMLElement).blur()}
                className={`w-full px-3 py-2 rounded-lg border text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 ${loanAccountNumber.length > 0 && loanAccountNumber.length !== 12
                  ? "border-amber-300 focus:ring-amber-500"
                  : "border-slate-300 focus:ring-[#003874]"
                  }`}
              />

              {/* UPI ID Selection / Preview Area */}
              {!isManualUpi ? (
                <div className="mt-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Generated UPI ID:</span>
                    <span className="font-mono font-bold text-[#003874]">
                      {autoUpiId}
                    </span>
                  </div>

                </div>
              ) : null}
            </div>

            {/* Field 2.5: Manual UPI ID (Mandatory when isManualUpi is true) */}
            {isManualUpi ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Manual UPI ID <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualUpi(false);
                      setError(null);
                    }}
                    className="text-[11px] font-semibold text-[#003874] hover:underline"
                  >
                    ← Switch to Auto-generate
                  </button>
                </div>
                <input
                  type="text"
                  required

                  value={manualUpiId}
                  onChange={(e) => setManualUpiId(e.target.value.trim().toLowerCase())}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#003874]"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Loan Account Number is optional when entering a Manual UPI ID.
                </span>
              </div>
            ) : null}

            {/* Field 3: Amount (Optional - Text Field Only, Numbers Only, No Stepper Arrows) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Amount (INR)
                </label>
                <span className="text-[11px] text-slate-400 font-medium">Optional</span>
              </div>
              <div className="relative rounded-lg">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-400 text-sm pointer-events-none">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 5000 (optional)"
                  value={amount}
                  onChange={(e) => {
                    const val = e.target.value;
                    // Only numbers and at most one decimal point allowed
                    if (/^\d*\.?\d*$/.test(val)) {
                      setAmount(val);
                    }
                  }}
                  onWheel={(e) => (e.target as HTMLElement).blur()}
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#003874]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#003874] hover:bg-[#002855] text-white font-bold text-sm shadow-sm transition-colors mt-2"
            >
              Generate Payment Link
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Generated Result Card */}
          {generatedResult && (
            <div className="mt-5 pt-4 border-t border-slate-200 animate-in fade-in">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-2.5">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Payment Link Generated!
                </div>
                <div className="text-xs text-slate-600 space-y-0.5 mt-1">
                  <div>
                    <strong>Customer:</strong> {generatedResult.customerName}
                  </div>
                  {generatedResult.loanAccountNumber && (
                    <div>
                      <strong>Loan A/c:</strong> {generatedResult.loanAccountNumber}
                    </div>
                  )}
                  <div>
                    <strong>UPI ID:</strong>{" "}
                    <code className="font-mono font-bold text-[#003874]">
                      {generatedResult.upiId}
                    </code>
                  </div>
                  {generatedResult.amount && (
                    <div>
                      <strong>Amount:</strong> {formatINR(generatedResult.amount)}
                    </div>
                  )}
                </div>
              </div>

              {/* Shareable URL input and action buttons */}
              <div className="space-y-2">
                <input
                  type="text"
                  readOnly
                  value={generatedResult.paymentUrl}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 font-mono text-xs select-all focus:outline-none"
                />

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#003874] hover:bg-[#002855] text-white text-xs font-semibold transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>

                  {/* WhatsApp Share: Only link shared, no extra info */}
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>

                  <a
                    href={generatedResult.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Page
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Office Staff Verification Dialog */}
      {showConfirmModal && pendingResult && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={handleCancelModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={handleCancelModal}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header with Warning / Verification Icon */}
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="pr-6">
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  Verification Required
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirm before generating and sending link
                </p>
              </div>
            </div>

            {/* Exact Required Warning Message */}
            <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-3.5 mb-4">
              <p className="text-sm font-semibold text-amber-900 leading-relaxed">
                Always test this link on your phone first! Verify that the UPI app displays the correct customer name before sending the link to your customer.
              </p>
            </div>

            {/* Quick Details Review */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1.5 mb-5">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Customer:</span>
                <span className="font-semibold text-slate-900">{pendingResult.customerName}</span>
              </div>
              {pendingResult.loanAccountNumber && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Loan A/c:</span>
                  <span className="font-mono font-semibold text-slate-900">{pendingResult.loanAccountNumber}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">UPI ID:</span>
                <span className="font-mono font-bold text-[#003874]">{pendingResult.upiId}</span>
              </div>
              {pendingResult.amount && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Amount:</span>
                  <span className="font-bold text-slate-900">{formatINR(pendingResult.amount)}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleCancelModal}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                autoFocus
                className="px-5 py-2 rounded-lg bg-[#003874] hover:bg-[#002855] text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Ok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-2.5 text-center text-xs text-slate-400">
        Equitas Small Finance Bank
      </footer>
    </div>
  );
}
