'use client';

import { useStore } from '@/lib/store';
import { Truck, MapPin, Navigation, Clock, AlertTriangle, CheckCircle2, ChevronRight, Plus, Box } from 'lucide-react';
import { useState } from 'react';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import FleetPane from './logistics/FleetPane';
import PlannerPane from './logistics/PlannerPane';
import TrackingPane from './logistics/TrackingPane';

export default function LogisticsView() {
  const [activeTab, setActiveTab] = useState<'tracking' | 'planner' | 'fleet'>('tracking');

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Logistics & Fleet</h1>
          <p className="text-slate-500 mt-1">Manage vehicles, plan routing for deliveries/pickups, and track live trips.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1 inline-flex shrink-0 shadow-sm self-start overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('tracking')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'tracking' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Navigation className="h-4 w-4" />
          Live Tracking & Alerts
        </button>
        <button
          onClick={() => setActiveTab('planner')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'planner' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <MapPin className="h-4 w-4" />
          Trip Planner
        </button>
        <button
          onClick={() => setActiveTab('fleet')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'fleet' 
              ? 'bg-slate-100 text-indigo-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Truck className="h-4 w-4" />
          Fleet Configuration
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-[500px]">
        {activeTab === 'tracking' && <TrackingPane />}
        {activeTab === 'planner' && <PlannerPane />}
        {activeTab === 'fleet' && <FleetPane />}
      </div>
    </div>
  );
}
