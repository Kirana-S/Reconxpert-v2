"use client";

import { useEffect, useState } from "react";

interface ReconciliationRow {
  Normalized_Type: string;
  ADAM: number;
  STANLEY: number;
  DIFFERENCE: number;
}

interface MismatchedDetail {
  category: string;
  adam_total: number;
  stanley_total: number;
  difference: number;
  adam_transaction_count: number;
  stanley_transaction_count: number;
  adam_transactions: Record<string, unknown>[];
  stanley_transactions: Record<string, unknown>[];
  adam_columns: string[];
  stanley_columns: string[];
}

interface ReferenceCheckData {
  available: boolean;
  message?: string;
  adam_reference_column?: string;
  stanley_reference_column?: string;
  matched_count?: number;
  matched_references?: string[];
  adam_only_count?: number;
  adam_only_references?: string[];
  adam_only_transactions?: Record<string, unknown>[];
  adam_columns?: string[];
  stanley_only_count?: number;
  stanley_only_references?: string[];
  stanley_only_transactions?: Record<string, unknown>[];
  stanley_columns?: string[];
  total_adam_refs?: number;
  total_stanley_refs?: number;
  company_names?: { adam: string; stanley: string };
}

export default function Results() {
  const [results, setResults] = useState<ReconciliationRow[] | null>(null);
  const [mismatchedDetails, setMismatchedDetails] = useState<MismatchedDetail[] | null>(null);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"adam" | "stanley">("adam");
  const [companyNames, setCompanyNames] = useState({ adam: "Company A", stanley: "Company B" });
  const [referenceCheck, setReferenceCheck] = useState<ReferenceCheckData | null>(null);
  const [showReferenceCheck, setShowReferenceCheck] = useState(false);
  const [expandedRefCheck, setExpandedRefCheck] = useState<"adam" | "stanley" | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch results
        const resultsResponse = await fetch("http://127.0.0.1:8005/results");
        if (!resultsResponse.ok) {
          // 404 means no data available, not an error
          if (resultsResponse.status === 404) {
            setResults([]);
            setError("");
            return;
          }
          throw new Error(`HTTP error! status: ${resultsResponse.status}`);
        }
        const resultsData = await resultsResponse.json();
        setResults(resultsData);

        // Fetch insights to get company names
        const insightsResponse = await fetch("http://127.0.0.1:8005/insights");
        if (insightsResponse.ok) {
          const insightsData = await insightsResponse.json();
          if (insightsData.files) {
            setCompanyNames({
              adam: insightsData.files.adam.company_name || "Company A",
              stanley: insightsData.files.stanley.company_name || "Company B"
            });
          }
        }

        // Fetch mismatched details
        const mismatchedResponse = await fetch("http://127.0.0.1:8005/all-mismatched");
        if (mismatchedResponse.ok) {
          const mismatchedData = await mismatchedResponse.json();
          setMismatchedDetails(mismatchedData);
        }

        // Fetch reference check data
        const referenceCheckResponse = await fetch("http://127.0.0.1:8005/reference-check");
        if (referenceCheckResponse.ok) {
          const referenceCheckData = await referenceCheckResponse.json();
          setReferenceCheck(referenceCheckData);
        }
      } catch (error) {
        console.error("Failed to fetch results:", error);
        setError(error instanceof Error ? error.message : "Failed to fetch results");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatCurrency = (value: number) => {
    const formatted = Math.abs(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return value < 0 ? `-₹${formatted}` : `₹${formatted}`;
  };

  const getStatusBadge = (difference: number) => {
    if (Math.abs(difference) < 0.01) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          ✓ Matched
        </span>
      );
    } else if (Math.abs(difference) < 100) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          ⚠ Minor Diff
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
          ✗ Mismatch
        </span>
      );
    }
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      INVOICE: "📄",
      PAYMENT: "💳",
      "CREDIT NOTE": "📝",
      JOURNAL: "📒",
      TDS: "🏛️",
      "DEBIT NOTE": "📋",
      UNKNOWN: "❓",
    };
    return icons[type] || "📁";
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mb-4"></div>
        <p className="text-lg text-gray-600">Loading reconciliation results...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto text-center p-8">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8">
          <div className="text-6xl mb-4">📊</div>
          <h2 className="text-2xl font-bold text-blue-800 mb-2">Start Reconciliation</h2>
          <p className="text-blue-600 mb-6">Upload your ledger files to begin the reconciliation process and view comparison results.</p>
          <a href="/upload" className="bg-blue-500 text-white px-8 py-3 rounded-lg hover:bg-blue-600 inline-block font-semibold">
            Upload Files
          </a>
        </div>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center p-8">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8">
          <div className="text-6xl mb-4">📊</div>
          <h2 className="text-2xl font-bold text-blue-800 mb-2">Start Reconciliation</h2>
          <p className="text-blue-600 mb-6">Upload your ledger files to begin the reconciliation process and view detailed comparison results.</p>
          <a href="/upload" className="bg-blue-500 text-white px-8 py-3 rounded-lg hover:bg-blue-600 inline-block font-semibold">
            Upload Files
          </a>
        </div>
      </div>
    );
  }

  const totals = results.reduce(
    (acc, row) => ({
      adam: acc.adam + row.ADAM,
      stanley: acc.stanley + row.STANLEY,
      difference: acc.difference + row.DIFFERENCE,
    }),
    { adam: 0, stanley: 0, difference: 0 }
  );

  const matchedCount = results.filter((r) => Math.abs(r.DIFFERENCE) < 0.01).length;
  const mismatchedCount = results.length - matchedCount;

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
          Reconciliation Results
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Comparison between {companyNames.adam} and {companyNames.stanley} ledgers
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <p className="text-blue-100 text-sm font-medium">Total Categories</p>
          <p className="text-3xl font-bold mt-1">{results.length}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <p className="text-green-100 text-sm font-medium">Matched</p>
          <p className="text-3xl font-bold mt-1">{matchedCount}</p>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
          <p className="text-red-100 text-sm font-medium">Mismatched</p>
          <p className="text-3xl font-bold mt-1">{mismatchedCount}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
          <p className="text-purple-100 text-sm font-medium">Net Difference</p>
          <p className="text-3xl font-bold mt-1">{formatCurrency(totals.difference)}</p>
        </div>
      </div>

      {/* Main Results Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-green-600 px-6 py-4">
          <h2 className="text-xl font-semibold text-white">Summary Comparison</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700">
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Category</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-blue-600 uppercase">{companyNames.adam}</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-green-600 uppercase">{companyNames.stanley}</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Difference</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {results.map((row, index) => {
                const isMismatched = Math.abs(row.DIFFERENCE) >= 0.01;
                return (
                  <tr key={index} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${isMismatched ? "bg-red-50/50 dark:bg-red-900/10" : ""}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getTypeIcon(row.Normalized_Type)}</span>
                        <span className="font-medium text-gray-800 dark:text-white">{row.Normalized_Type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-blue-600 font-medium">{formatCurrency(row.ADAM)}</td>
                    <td className="px-6 py-4 text-right font-mono text-green-600 font-medium">{formatCurrency(row.STANLEY)}</td>
                    <td className={`px-6 py-4 text-right font-mono font-bold ${Math.abs(row.DIFFERENCE) < 0.01 ? "text-green-600" : "text-red-600"}`}>
                      {formatCurrency(row.DIFFERENCE)}
                    </td>
                    <td className="px-6 py-4 text-center">{getStatusBadge(row.DIFFERENCE)}</td>
                    <td className="px-6 py-4 text-center">
                      {isMismatched && (
                        <button
                          onClick={() => setExpandedCategory(expandedCategory === row.Normalized_Type ? null : row.Normalized_Type)}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm flex items-center gap-1 mx-auto"
                        >
                          {expandedCategory === row.Normalized_Type ? "Hide" : "View"} Details
                          <svg className={`w-4 h-4 transform transition-transform ${expandedCategory === row.Normalized_Type ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100 dark:bg-gray-700 font-bold">
                <td className="px-6 py-4 text-gray-800 dark:text-white">TOTAL</td>
                <td className="px-6 py-4 text-right font-mono text-blue-700">{formatCurrency(totals.adam)}</td>
                <td className="px-6 py-4 text-right font-mono text-green-700">{formatCurrency(totals.stanley)}</td>
                <td className={`px-6 py-4 text-right font-mono ${Math.abs(totals.difference) < 0.01 ? "text-green-700" : "text-red-700"}`}>
                  {formatCurrency(totals.difference)}
                </td>
                <td className="px-6 py-4"></td>
                <td className="px-6 py-4"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Reference Check Section */}
      {referenceCheck && referenceCheck.available && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <button
            onClick={() => setShowReferenceCheck(!showReferenceCheck)}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center justify-between hover:from-indigo-700 hover:to-purple-700 transition"
          >
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <span className="text-2xl">🔍</span>
              Reference Check
            </h2>
            <svg
              className={`w-6 h-6 text-white transform transition-transform ${showReferenceCheck ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showReferenceCheck && (
            <div className="p-6 space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border-2 border-green-200">
                  <p className="text-sm text-green-600 font-medium mb-1">✓ Matched References</p>
                  <p className="text-3xl font-bold text-green-800">{referenceCheck.matched_count}</p>
                  <p className="text-xs text-green-500 mt-1">Present in both companies</p>
                </div>
                <div
                  onClick={() => setExpandedRefCheck(expandedRefCheck === "adam" ? null : "adam")}
                  className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border-2 border-blue-200 cursor-pointer hover:bg-blue-100 transition"
                >
                  <p className="text-sm text-blue-600 font-medium mb-1">{companyNames.adam} Only</p>
                  <p className="text-3xl font-bold text-blue-800">{referenceCheck.adam_only_count}</p>
                  <p className="text-xs text-blue-500 mt-1">Not found in {companyNames.stanley}</p>
                </div>
                <div
                  onClick={() => setExpandedRefCheck(expandedRefCheck === "stanley" ? null : "stanley")}
                  className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border-2 border-orange-200 cursor-pointer hover:bg-orange-100 transition"
                >
                  <p className="text-sm text-orange-600 font-medium mb-1">{companyNames.stanley} Only</p>
                  <p className="text-3xl font-bold text-orange-800">{referenceCheck.stanley_only_count}</p>
                  <p className="text-xs text-orange-500 mt-1">Not found in {companyNames.adam}</p>
                </div>
              </div>

              {/* Company A Detailed Transactions */}
              {expandedRefCheck === "adam" && referenceCheck.adam_only_count! > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border-2 border-blue-200">
                  <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                    <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                      <span className="text-2xl">📋</span>
                      {companyNames.adam} - Unmatched Transactions ({referenceCheck.adam_only_count})
                    </h2>
                  </div>
                  <div className="p-6">
                    <p className="text-sm text-blue-600 mb-4">
                      These transactions exist in {companyNames.adam} but not in {companyNames.stanley}
                    </p>

                    {/* Group by category */}
                    {(() => {
                      const groupedByCategory: Record<string, any[]> = {};
                      referenceCheck.adam_only_transactions?.forEach((tx) => {
                        const category = String(tx.Normalized_Type || "UNKNOWN");
                        if (!groupedByCategory[category]) {
                          groupedByCategory[category] = [];
                        }
                        groupedByCategory[category].push(tx);
                      });

                      return Object.entries(groupedByCategory).map(([category, transactions]) => (
                        <div key={category} className="mb-6 last:mb-0">
                          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                            <span className="bg-blue-100 px-3 py-1 rounded-full text-sm text-black">{category}</span>
                            <span className="text-sm text-gray-300">({transactions.length} transactions)</span>
                          </h3>
                          <div className="overflow-x-auto border rounded-lg">
                            <table className="w-full text-sm">
                              <thead className="bg-blue-100 dark:bg-blue-900/30">
                                <tr>
                                  {referenceCheck.adam_columns?.filter(col => col !== "Normalized_Type").map((col) => (
                                    <th key={col} className="px-3 py-2 text-left font-semibold text-white whitespace-nowrap">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200">
                                {transactions.map((tx, idx) => (
                                  <tr key={idx} className="hover:bg-blue-50/50">
                                    {referenceCheck.adam_columns?.filter(col => col !== "Normalized_Type").map((col) => (
                                      <td key={col} className="px-3 py-2 whitespace-nowrap text-white">
                                        {typeof tx[col] === "number" ? formatCurrency(tx[col] as number) : String(tx[col] || "")}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot className="bg-blue-200 dark:bg-blue-800 font-bold">
                                <tr>
                                  {referenceCheck.adam_columns?.filter(col => col !== "Normalized_Type").map((col) => {
                                    const colLower = col.toLowerCase();
                                    if (colLower.includes('debit')) {
                                      const total = transactions.reduce((sum, tx) => sum + (typeof tx[col] === 'number' ? tx[col] : 0), 0);
                                      return <td key={col} className="px-3 py-2 text-right text-white">{formatCurrency(total)}</td>;
                                    } else if (colLower.includes('credit')) {
                                      const total = transactions.reduce((sum, tx) => sum + (typeof tx[col] === 'number' ? tx[col] : 0), 0);
                                      return <td key={col} className="px-3 py-2 text-right text-white">{formatCurrency(total)}</td>;
                                    } else if (col === referenceCheck.adam_columns?.filter(c => c !== "Normalized_Type")[0]) {
                                      return <td key={col} className="px-3 py-2 text-white">Total</td>;
                                    } else {
                                      return <td key={col} className="px-3 py-2"></td>;
                                    }
                                  })}
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Company B Detailed Transactions */}
              {expandedRefCheck === "stanley" && referenceCheck.stanley_only_count! > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border-2 border-orange-200">
                  <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
                    <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                      <span className="text-2xl">📋</span>
                      {companyNames.stanley} - Unmatched Transactions ({referenceCheck.stanley_only_count})
                    </h2>
                  </div>
                  <div className="p-6">
                    <p className="text-sm text-orange-600 mb-4">
                      These transactions exist in {companyNames.stanley} but not in {companyNames.adam}
                    </p>

                    {/* Group by category */}
                    {(() => {
                      const groupedByCategory: Record<string, any[]> = {};
                      referenceCheck.stanley_only_transactions?.forEach((tx) => {
                        const category = String(tx.Normalized_Type || "UNKNOWN");
                        if (!groupedByCategory[category]) {
                          groupedByCategory[category] = [];
                        }
                        groupedByCategory[category].push(tx);
                      });

                      return Object.entries(groupedByCategory).map(([category, transactions]) => (
                        <div key={category} className="mb-6 last:mb-0">
                          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                            <span className="bg-orange-100 px-3 py-1 rounded-full text-sm text-black">{category}</span>
                            <span className="text-sm text-gray-300">({transactions.length} transactions)</span>
                          </h3>
                          <div className="overflow-x-auto border rounded-lg">
                            <table className="w-full text-sm">
                              <thead className="bg-orange-100 dark:bg-orange-900/30">
                                <tr>
                                  {referenceCheck.stanley_columns?.filter(col => col !== "Normalized_Type").map((col) => (
                                    <th key={col} className="px-3 py-2 text-left font-semibold text-white whitespace-nowrap">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200">
                                {transactions.map((tx, idx) => (
                                  <tr key={idx} className="hover:bg-orange-50/50">
                                    {referenceCheck.stanley_columns?.filter(col => col !== "Normalized_Type").map((col) => (
                                      <td key={col} className="px-3 py-2 whitespace-nowrap text-white">
                                        {typeof tx[col] === "number" ? formatCurrency(tx[col] as number) : String(tx[col] || "")}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot className="bg-orange-200 dark:bg-orange-800 font-bold">
                                <tr>
                                  {referenceCheck.stanley_columns?.filter(col => col !== "Normalized_Type").map((col) => {
                                    const colLower = col.toLowerCase();
                                    if (colLower.includes('debit')) {
                                      const total = transactions.reduce((sum, tx) => sum + (typeof tx[col] === 'number' ? tx[col] : 0), 0);
                                      return <td key={col} className="px-3 py-2 text-right text-white">{formatCurrency(total)}</td>;
                                    } else if (colLower.includes('credit')) {
                                      const total = transactions.reduce((sum, tx) => sum + (typeof tx[col] === 'number' ? tx[col] : 0), 0);
                                      return <td key={col} className="px-3 py-2 text-right text-white">{formatCurrency(total)}</td>;
                                    } else if (col === referenceCheck.stanley_columns?.filter(c => c !== "Normalized_Type")[0]) {
                                      return <td key={col} className="px-3 py-2 text-white">Total</td>;
                                    } else {
                                      return <td key={col} className="px-3 py-2"></td>;
                                    }
                                  })}
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Info message if all matched */}
              {referenceCheck.adam_only_count === 0 && referenceCheck.stanley_only_count === 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                  <div className="text-4xl mb-2">✅</div>
                  <p className="text-lg font-semibold text-green-800">Perfect Match!</p>
                  <p className="text-sm text-green-600 mt-1">
                    All reference numbers are present in both companies.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Expanded Mismatched Details */}
      {expandedCategory && mismatchedDetails && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border-2 border-red-200">
          <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-4">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <span className="text-2xl">{getTypeIcon(expandedCategory)}</span>
              {expandedCategory} - Detailed Transactions
            </h2>
          </div>

          {mismatchedDetails.filter(d => d.category === expandedCategory).map((detail) => (
            <div key={detail.category} className="p-6">
              {/* Summary for this category */}
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <p className="text-sm text-blue-600 font-medium">{companyNames.adam} Total</p>
                  <p className="text-2xl font-bold text-blue-800">{formatCurrency(detail.adam_total)}</p>
                  <p className="text-xs text-blue-500">{detail.adam_transaction_count} transactions</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <p className="text-sm text-green-600 font-medium">{companyNames.stanley} Total</p>
                  <p className="text-2xl font-bold text-green-800">{formatCurrency(detail.stanley_total)}</p>
                  <p className="text-xs text-green-500">{detail.stanley_transaction_count} transactions</p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                  <p className="text-sm text-red-600 font-medium">Difference</p>
                  <p className="text-2xl font-bold text-red-800">{formatCurrency(detail.difference)}</p>
                </div>
              </div>

              {/* Tab buttons */}
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setActiveTab("adam")}
                  className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === "adam" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                >
                  {companyNames.adam} Transactions ({detail.adam_transaction_count})
                </button>
                <button
                  onClick={() => setActiveTab("stanley")}
                  className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === "stanley" ? "bg-green-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                >
                  {companyNames.stanley} Transactions ({detail.stanley_transaction_count})
                </button>
              </div>

              {/* Transactions Table */}
              <div className="overflow-x-auto max-h-96 border rounded-lg">
                {activeTab === "adam" && detail.adam_transactions.length > 0 && (
                  <table className="w-full text-sm">
                    <thead className="bg-blue-50 dark:bg-blue-900/30 sticky top-0">
                      <tr>
                        {detail.adam_columns.filter(col => col !== "Normalized_Type").map((col) => (
                          <th key={col} className="px-3 py-2 text-left font-semibold text-blue-800 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {detail.adam_transactions.map((tx, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/50">
                          {detail.adam_columns.filter(col => col !== "Normalized_Type").map((col) => (
                            <td key={col} className="px-3 py-2 whitespace-nowrap">
                              {typeof tx[col] === "number" ? formatCurrency(tx[col] as number) : String(tx[col] || "")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeTab === "stanley" && detail.stanley_transactions.length > 0 && (
                  <table className="w-full text-sm">
                    <thead className="bg-green-50 dark:bg-green-900/30 sticky top-0">
                      <tr>
                        {detail.stanley_columns.filter(col => col !== "Normalized_Type").map((col) => (
                          <th key={col} className="px-3 py-2 text-left font-semibold text-green-800 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {detail.stanley_transactions.map((tx, idx) => (
                        <tr key={idx} className="hover:bg-green-50/50">
                          {detail.stanley_columns.filter(col => col !== "Normalized_Type").map((col) => (
                            <td key={col} className="px-3 py-2 whitespace-nowrap">
                              {typeof tx[col] === "number" ? formatCurrency(tx[col] as number) : String(tx[col] || "")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {((activeTab === "adam" && detail.adam_transactions.length === 0) ||
                  (activeTab === "stanley" && detail.stanley_transactions.length === 0)) && (
                    <div className="p-8 text-center text-gray-500">
                      No transactions found for this category
                    </div>
                  )}
              </div>

              {detail.adam_transaction_count > 50 || detail.stanley_transaction_count > 50 ? (
                <p className="text-xs text-gray-500 mt-2">
                  Showing first 50 transactions. Export to Excel to see all data.
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap justify-center gap-4">
        <a
          href="http://127.0.0.1:8005/export"
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-blue-600 hover:to-blue-700 transition font-semibold flex items-center gap-2"
          download
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export to Excel
        </a>
        <a
          href="/insights"
          className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-purple-600 hover:to-purple-700 transition font-semibold flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          View Insights
        </a>
        <a
          href="/upload"
          className="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-green-600 hover:to-green-700 transition font-semibold flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Upload New Files
        </a>
      </div>
    </div>
  );
}
