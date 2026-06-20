"use client";

import { useState, useCallback } from "react";

const OLD_SLABS = [
  { min: 0, max: 250000, rate: 0 },
  { min: 250000, max: 500000, rate: 0.05 },
  { min: 500000, max: 1000000, rate: 0.2 },
  { min: 1000000, max: Infinity, rate: 0.3 },
];

const NEW_SLABS = [
  { min: 0, max: 300000, rate: 0 },
  { min: 300000, max: 700000, rate: 0.05 },
  { min: 700000, max: 1000000, rate: 0.1 },
  { min: 1000000, max: 1200000, rate: 0.15 },
  { min: 1200000, max: 1500000, rate: 0.2 },
  { min: 1500000, max: Infinity, rate: 0.3 },
];

function calcTax(income: number, slabs: typeof OLD_SLABS): number {
  let tax = 0;
  for (const slab of slabs) {
    if (income <= slab.min) break;
    const taxable = Math.min(income, slab.max) - slab.min;
    tax += taxable * slab.rate;
  }
  return tax;
}

function applyRebate87A(tax: number, income: number, regime: "old" | "new"): number {
  const limit = regime === "new" ? 700000 : 500000;
  const rebate = regime === "new" ? 25000 : 12500;
  return income <= limit ? Math.max(0, tax - rebate) : tax;
}

function getSurcharge(tax: number, income: number): number {
  if (income > 50000000) return tax * 0.37;
  if (income > 20000000) return tax * 0.25;
  if (income > 10000000) return tax * 0.15;
  if (income > 5000000) return tax * 0.1;
  return 0;
}

function fmtCurrency(n: number): string {
  return "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
}

interface TaxResult {
  basicTax: number;
  rebate: number;
  taxAfterRebate: number;
  surcharge: number;
  cess: number;
  total: number;
  effectiveRate: number;
}

function computeResult(income: number, regime: "old" | "new", deductions: number): TaxResult {
  const taxableIncome = regime === "old" ? Math.max(0, income - deductions) : income;
  const slabs = regime === "old" ? OLD_SLABS : NEW_SLABS;
  const basicTax = calcTax(taxableIncome, slabs);
  const rebate = basicTax - applyRebate87A(basicTax, taxableIncome, regime);
  const taxAfterRebate = basicTax - rebate;
  const sc = getSurcharge(taxAfterRebate, taxableIncome);
  const cess = (taxAfterRebate + sc) * 0.04;
  const total = taxAfterRebate + sc + cess;
  const effectiveRate = income > 0 ? (total / income) * 100 : 0;
  return { basicTax, rebate, taxAfterRebate, surcharge: sc, cess, total, effectiveRate };
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-xs font-medium ${highlight ? "text-green-600" : "text-gray-700"}`}>{value}</span>
    </div>
  );
}

export default function IncomeTaxCalculator() {
  const [income, setIncome] = useState("");
  const [regime, setRegime] = useState<"old" | "new">("new");
  const [deductions, setDeductions] = useState("");
  const [result, setResult] = useState<{ old: TaxResult; new: TaxResult } | null>(null);

  const calculate = useCallback(() => {
    const inc = parseFloat(income) || 0;
    const ded = parseFloat(deductions) || 0;
    setResult({
      old: computeResult(inc, "old", ded),
      new: computeResult(inc, "new", 0),
    });
  }, [income, deductions]);

  const incomeNum = parseFloat(income) || 0;
  const saving = result ? Math.abs(result.old.total - result.new.total) : 0;
  const betterRegime = result ? (result.old.total <= result.new.total ? "old" : "new") : null;

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Header */}
      <header className="bg-[#1e5b8a] text-white py-4 px-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-blue-200 mb-0.5">
              Kanhaiya Gautam & Associates
            </p>
            <h1 className="text-xl font-bold leading-tight">Income Tax Calculator</h1>
            <p className="text-blue-200 text-xs mt-0.5">FY 2024-25 &nbsp;|&nbsp; AY 2025-26</p>
          </div>
          <a
            href="https://kgautam.in/tools/"
            className="text-xs text-blue-200 hover:text-white border border-blue-300 hover:border-white px-3 py-1.5 rounded transition-colors"
          >
            Back to Tools
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Input Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-base font-semibold text-gray-800 mb-5">Enter your details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Gross Annual Income
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                  ₹
                </span>
                <input
                  type="number"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  placeholder="e.g. 1200000"
                  className="w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e5b8a] focus:border-transparent"
                />
              </div>
              {incomeNum > 0 && (
                <p className="text-xs text-gray-400 mt-1">{fmtCurrency(incomeNum)}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Tax Regime</label>
              <div className="flex gap-2">
                {(["new", "old"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRegime(r)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                      regime === r
                        ? "bg-[#1e5b8a] text-white border-[#1e5b8a]"
                        : "bg-white text-gray-600 border-gray-300 hover:border-[#1e5b8a]"
                    }`}
                  >
                    {r === "new" ? "New Regime" : "Old Regime"}
                  </button>
                ))}
              </div>
            </div>

            {regime === "old" && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Total Deductions{" "}
                  <span className="text-gray-400 font-normal">(80C, 80D, HRA, etc.)</span>
                </label>
                <div className="relative max-w-xs">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    placeholder="e.g. 150000"
                    className="w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e5b8a] focus:border-transparent"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={calculate}
            disabled={!income}
            className="mt-6 w-full md:w-auto px-8 py-3 bg-[#1e5b8a] hover:bg-[#154470] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors text-sm"
          >
            Calculate Tax
          </button>
        </div>

        {result && (
          <>
            {/* Recommendation banner */}
            {betterRegime && (
              <div
                className={`rounded-xl p-4 mb-6 flex items-center gap-3 ${
                  betterRegime === "new"
                    ? "bg-green-50 border border-green-200"
                    : "bg-amber-50 border border-amber-200"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                    betterRegime === "new" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {betterRegime === "new" ? "N" : "O"}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {betterRegime === "new" ? "New" : "Old"} Regime saves you more
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    You save {fmtCurrency(saving)} per year by choosing the {betterRegime} tax regime
                  </p>
                </div>
              </div>
            )}

            {/* Side-by-side comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {(["new", "old"] as const).map((r) => {
                const res = result[r];
                const isBetter = betterRegime === r;
                const isSelected = regime === r;
                return (
                  <div
                    key={r}
                    className={`bg-white rounded-xl border p-5 shadow-sm ${
                      isBetter ? "border-[#1e5b8a]" : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-gray-800 text-sm">
                        {r === "new" ? "New Regime" : "Old Regime"}
                      </h3>
                      <div className="flex gap-1.5">
                        {isBetter && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                            Best
                          </span>
                        )}
                        {isSelected && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                            Selected
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Row label="Basic Tax" value={fmtCurrency(res.basicTax)} />
                      {res.rebate > 0 && (
                        <Row label="Rebate u/s 87A" value={`- ${fmtCurrency(res.rebate)}`} highlight />
                      )}
                      <Row label="Tax after Rebate" value={fmtCurrency(res.taxAfterRebate)} />
                      {res.surcharge > 0 && (
                        <Row label="Surcharge" value={fmtCurrency(res.surcharge)} />
                      )}
                      <Row label="Health & Ed. Cess (4%)" value={fmtCurrency(res.cess)} />
                      <div className="border-t border-gray-100 pt-2.5 mt-1">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-bold text-gray-800">Total Tax</span>
                          <span className="text-lg font-bold text-[#1e5b8a]">
                            {fmtCurrency(res.total)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 text-right mt-0.5">
                          Effective rate: {res.effectiveRate.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Slab breakdown */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm mb-6">
              <h3 className="font-semibold text-gray-800 text-sm mb-4">
                Tax Slab Breakdown — {regime === "new" ? "New" : "Old"} Regime
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 border-b border-gray-100">
                      <th className="text-left pb-2 font-medium">Income Slab</th>
                      <th className="text-right pb-2 font-medium">Rate</th>
                      <th className="text-right pb-2 font-medium">Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(regime === "new" ? NEW_SLABS : OLD_SLABS).map((slab, i) => {
                      const taxable =
                        regime === "old"
                          ? Math.max(0, incomeNum - (parseFloat(deductions) || 0))
                          : incomeNum;
                      if (taxable <= slab.min) return null;
                      const taxableInSlab = Math.min(taxable, slab.max) - slab.min;
                      const taxInSlab = taxableInSlab * slab.rate;
                      return (
                        <tr key={i} className="border-b border-gray-50 last:border-0">
                          <td className="py-2 text-gray-600">
                            {fmtCurrency(slab.min)} –{" "}
                            {slab.max === Infinity ? "above" : fmtCurrency(slab.max)}
                          </td>
                          <td className="py-2 text-right text-gray-600">
                            {(slab.rate * 100).toFixed(0)}%
                          </td>
                          <td className="py-2 text-right font-medium text-gray-800">
                            {fmtCurrency(taxInSlab)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-gray-400 text-center leading-relaxed">
              This calculator is for general assistance only and should not be treated as final tax
              advice. Consult a Chartered Accountant for accurate computation.{" "}
              <a href="https://kgautam.in/contact" className="text-[#1e5b8a] underline">
                Contact us
              </a>
              .
            </p>
          </>
        )}
      </main>
    </div>
  );
}
