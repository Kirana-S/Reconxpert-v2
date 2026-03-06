"use client";

import { useEffect, useState } from "react";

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

export default function ReferenceCheckPage() {
    const [referenceCheck, setReferenceCheck] = useState<ReferenceCheckData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>("");
    const [companyNames, setCompanyNames] = useState({ adam: "Company A", stanley: "Company B" });

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                // Fetch reference check data
                const referenceCheckResponse = await fetch("http://127.0.0.1:8005/reference-check");
                if (referenceCheckResponse.ok) {
                    const referenceCheckData = await referenceCheckResponse.json();
                    console.log("Reference Check Data:", referenceCheckData);
                    console.log("Adam Only Transactions:", referenceCheckData.adam_only_transactions);
                    console.log("Stanley Only Transactions:", referenceCheckData.stanley_only_transactions);
                    setReferenceCheck(referenceCheckData);

                    if (referenceCheckData.company_names) {
                        setCompanyNames(referenceCheckData.company_names);
                    }
                } else {
                    setError("Failed to fetch reference check data");
                }
            } catch (error) {
                console.error("Failed to fetch reference check data:", error);
                setError(error instanceof Error ? error.message : "Failed to fetch data");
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

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-500 border-t-transparent mb-4"></div>
                <p className="text-lg text-gray-600">Loading reference check data...</p>
            </div>
        );
    }

    if (error || !referenceCheck) {
        return (
            <div className="max-w-2xl mx-auto text-center p-8">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-8">
                    <div className="text-6xl mb-4">📊</div>
                    <h2 className="text-2xl font-bold text-blue-800 mb-2">No Reference Check Data</h2>
                    <p className="text-blue-600 mb-6">Upload your ledger files with reference columns configured to see reference matching results.</p>
                    <a href="/upload" className="bg-blue-500 text-white px-8 py-3 rounded-lg hover:bg-blue-600 inline-block font-semibold">
                        Upload Files
                    </a>
                </div>
            </div>
        );
    }

    if (!referenceCheck.available) {
        return (
            <div className="max-w-2xl mx-auto text-center p-8">
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-8">
                    <div className="text-6xl mb-4">⚠️</div>
                    <h2 className="text-2xl font-bold text-yellow-800 mb-2">Reference Check Not Available</h2>
                    <p className="text-yellow-600 mb-6">{referenceCheck.message || "Please configure reference columns in both files."}</p>
                    <a href="/upload" className="bg-yellow-500 text-white px-8 py-3 rounded-lg hover:bg-yellow-600 inline-block font-semibold">
                        Configure & Upload
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8 p-6">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
                    🔍 Reference Check
                </h1>
                <p className="text-gray-600 dark:text-gray-300">
                    Matching reference numbers between {companyNames.adam} and {companyNames.stanley}
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
                    <p className="text-green-100 text-sm font-medium">✓ Matched References</p>
                    <p className="text-4xl font-bold mt-2">{referenceCheck.matched_count}</p>
                    <p className="text-xs text-green-100 mt-2">Present in both companies</p>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
                    <p className="text-blue-100 text-sm font-medium">{companyNames.adam} Only</p>
                    <p className="text-4xl font-bold mt-2">{referenceCheck.adam_only_count}</p>
                    <p className="text-xs text-blue-100 mt-2">Not found in {companyNames.stanley}</p>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
                    <p className="text-orange-100 text-sm font-medium">{companyNames.stanley} Only</p>
                    <p className="text-4xl font-bold mt-2">{referenceCheck.stanley_only_count}</p>
                    <p className="text-xs text-orange-100 mt-2">Not found in {companyNames.adam}</p>
                </div>
            </div>

            {/* Unmatched Transactions - Company A Only */}
            {referenceCheck.adam_only_count! > 0 && (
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
                                    <h3 className="text-lg font-semibold text-blue-800 mb-3 flex items-center gap-2">
                                        <span className="bg-blue-100 px-3 py-1 rounded-full text-sm">{category}</span>
                                        <span className="text-sm text-gray-600">({transactions.length} transactions)</span>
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

            {/* Unmatched Transactions - Company B Only */}
            {referenceCheck.stanley_only_count! > 0 && (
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
                                    <h3 className="text-lg font-semibold text-orange-800 mb-3 flex items-center gap-2">
                                        <span className="bg-orange-100 px-3 py-1 rounded-full text-sm">{category}</span>
                                        <span className="text-sm text-gray-600">({transactions.length} transactions)</span>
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

            {/* Perfect Match Message */}
            {referenceCheck.adam_only_count === 0 && referenceCheck.stanley_only_count === 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border-2 border-green-200">
                    <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                        <h2 className="text-xl font-semibold text-white">Perfect Match! ✅</h2>
                    </div>
                    <div className="p-12 text-center">
                        <div className="text-6xl mb-4">🎉</div>
                        <p className="text-2xl font-semibold text-green-800 mb-2">All References Matched!</p>
                        <p className="text-gray-600">
                            All {referenceCheck.matched_count} reference numbers are present in both {companyNames.adam} and {companyNames.stanley}.
                        </p>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-center gap-4">
                <a
                    href="/results"
                    className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-purple-600 hover:to-purple-700 transition font-semibold flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    View Full Results
                </a>
                <a
                    href="/upload"
                    className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-lg shadow-lg hover:from-blue-600 hover:to-blue-700 transition font-semibold flex items-center gap-2"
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
