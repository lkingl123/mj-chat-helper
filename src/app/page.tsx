'use client';

import { useState } from 'react';

interface ExtractedData {
  date_posted: string;
  case_number: string;
  cloud_channel: string;
  time_received: string;
  response_timeframe: string;
  process_flow: string;
  kb_used: string;
  [key: string]: string;
}

export default function Home() {
  const [chatText, setChatText] = useState('');
  const [results, setResults] = useState<ExtractedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');

  const handleExtract = async () => {
    if (!chatText.trim()) {
      setError('Please paste a chat transcript first!');
      return;
    }
    setLoading(true);
    setError('');
    setResults(null);
    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatText }),
      });
      if (!response.ok) throw new Error('Failed to extract data');
      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError('Error extracting data. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 1500);
  };

  const FormField = ({ num, label, value, fieldKey, required = false }: {
    num: number; label: string; value: string; fieldKey: string; required?: boolean;
  }) => {
    const isCopied = copiedField === fieldKey;
    const baseClass = 'pl-5 py-2 px-3 rounded border-2';
    const stateClass = isCopied ? 'bg-green-50 border-green-400 text-green-700' : 'bg-gray-50 border-gray-200 text-gray-800 hover:border-purple-400';
    return (
      <div
        className="bg-white rounded-lg shadow-sm p-5 cursor-pointer hover:shadow-md transition-shadow border border-gray-100"
        onClick={() => copyToClipboard(value, fieldKey)}
      >
        <div className="flex items-start gap-2 mb-3">
          <span className="text-gray-600 font-medium">{num}.</span>
          <span className="text-gray-800 font-medium">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </span>
        </div>
        <div className={baseClass + ' ' + stateClass}>
          <span className="font-medium">{isCopied ? 'Copied!' : value}</span>
        </div>
        <p className="text-xs text-gray-400 mt-2 pl-5">Click to copy</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 py-6 px-4 shadow-lg">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-white">Collaboration Chat Support Report</h1>
          <p className="text-purple-200 mt-1">AI-Powered Form Helper for MJ</p>
        </div>
      </div>
      <div className="max-w-4xl mx-auto py-6 px-4">
        <div className="bg-white rounded-lg shadow-sm p-5 mb-4 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">Paste Chat Transcript</h2>
          <textarea
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Paste the chat transcript here..."
            className="w-full h-48 p-4 border-2 border-gray-200 rounded-lg font-mono text-sm focus:outline-none focus:border-purple-500 resize-y bg-gray-50"
          />
          <button
            onClick={handleExtract}
            disabled={loading}
            className="mt-4 py-3 px-8 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Extracting...' : 'Extract Form Fields'}
          </button>
          {error && <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">{error}</div>}
          {loading && <div className="mt-4 p-4 bg-yellow-50 text-yellow-700 rounded-lg border border-yellow-200">Analyzing chat with AI... (takes 2-5 seconds)</div>}
        </div>
        {results && (
          <>
            <div className="bg-purple-50 rounded-lg p-4 mb-4 border border-purple-100">
              <p className="text-purple-800 text-sm"><span className="font-semibold">Hi, MJ.</span> Click any field below to copy the value to your clipboard.</p>
              <p className="text-purple-600 text-xs mt-1"><span className="text-red-500">*</span> Required fields</p>
            </div>
            <div className="space-y-4">
              <FormField num={1} label="Date chat was posted" value={results.date_posted} fieldKey="date_posted" required />
              <FormField num={2} label="Case Number" value={results.case_number} fieldKey="case_number" />
              <FormField num={3} label="Name of Cloud Analyst" value="MJ Loke (985171)" fieldKey="analyst" />
              <FormField num={4} label="Cloud Channel" value={results.cloud_channel} fieldKey="cloud_channel" required />
              <FormField num={5} label="Time Chat Received" value={results.time_received} fieldKey="time_received" required />
              <FormField num={6} label="KB Used" value={results.kb_used} fieldKey="kb_used" />
              <FormField num={7} label="Timeframe to initial response in chat" value={results.response_timeframe} fieldKey="response_timeframe" required />
              <FormField num={8} label="Process Flow Direction" value={results.process_flow} fieldKey="process_flow" required />
            </div>
          </>
        )}
        {!results && !loading && (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center border border-gray-100">
            <div className="text-gray-400 text-5xl mb-4">📋</div>
            <p className="text-gray-500">Paste a chat transcript above and click Extract Form Fields</p>
            <p className="text-gray-400 text-sm mt-2">Results will appear here matching the form layout</p>
          </div>
        )}
        <div className="mt-8 text-center text-gray-400 text-sm">Made with love for MJ</div>
      </div>
    </div>
  );
}
