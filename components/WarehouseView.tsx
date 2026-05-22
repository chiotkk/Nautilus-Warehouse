'use client';

import { useState } from 'react';
import { Package2, Inbox, TrendingUp } from 'lucide-react';
import IngestionPane from './warehouse/IngestionPane';
import InventoryList from './warehouse/InventoryList';
import ParLevelsPane from './warehouse/ParLevelsPane';

export default function WarehouseView() {
  const [activeTab, setActiveTab] = useState<'ingestion' | 'inventory' | 'parLevels'>('ingestion');

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Warehouse</h1>
          <p className="text-slate-500 mt-1">Manage intake, verification, inventory levels and raw-to-processed genealogy.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1 inline-flex shrink-0 shadow-sm self-start overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('ingestion')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'ingestion' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Inbox className="h-4 w-4" />
          Ingestion & DO
        </button>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'inventory' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Package2 className="h-4 w-4" />
          Raw Inventory & Genealogy
        </button>
        <button
          onClick={() => setActiveTab('parLevels')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'parLevels' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          SKU Par Levels
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-[500px]">
        {activeTab === 'ingestion' && <IngestionPane />}
        {activeTab === 'inventory' && <InventoryList />}
        {activeTab === 'parLevels' && <ParLevelsPane />}
      </div>
    </div>
  );
}
