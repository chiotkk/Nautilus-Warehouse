'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Anchor, Package2, ArrowRightLeft, FileSearch, Factory, ShoppingCart, Truck, Fish, Snowflake, History } from 'lucide-react';
import WarehouseView from '@/components/WarehouseView';
import ProductionView from '@/components/ProductionView';
import SalesView from '@/components/SalesView';
import ProcurementView from '@/components/ProcurementView';
import LogisticsView from '@/components/LogisticsView';
import AuditLogView from '@/components/AuditLogView';
import AiChat from '@/components/AiChat';

import DashboardView from '@/components/DashboardView';

type Tab = 'dashboard' | 'warehouse' | 'production' | 'logistics' | 'sales' | 'procurement' | 'audit';

export default function AppDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard'); // Default to overview

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: FileSearch },
    { id: 'warehouse', label: 'Warehouse', icon: Package2 },
    { id: 'production', label: 'Production', icon: Factory },
    { id: 'logistics', label: 'Logistics', icon: Truck },
    { id: 'sales', label: 'Sales', icon: ShoppingCart },
    { id: 'procurement', label: 'Procurement', icon: Anchor },
    { id: 'audit', label: 'Audit Logs', icon: History },
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 relative overflow-hidden text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full z-10 shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2 text-indigo-600 font-semibold text-lg tracking-tight">
            <Anchor className="h-6 w-6 stroke-[2.5]" />
            Nautilus
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as Tab)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-700' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <item.icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            )
          })}
        </nav>
        
        <AiChat activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <div className="p-4 border-t border-slate-100 shrink-0">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
              JS
            </div>
            <div className="flex flex-col text-left overflow-hidden">
              <span className="text-sm font-medium text-slate-900 truncate">John Smith</span>
              <span className="text-xs text-slate-500 truncate">Warehouse Manager</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative bg-slate-50/50">
        <div className="h-full w-full max-w-[1600px] mx-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'warehouse' && <WarehouseView />}
              {activeTab === 'production' && <ProductionView />}
              {activeTab === 'sales' && <SalesView />}
              {activeTab === 'procurement' && <ProcurementView />}
              {activeTab === 'logistics' && <LogisticsView />}
              {activeTab === 'audit' && (
                <div className="h-full flex flex-col space-y-4">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight text-slate-900">System Audit Logs</h1>
                      <p className="text-slate-500 mt-1">Immutable record of all operational activities across modules.</p>
                    </div>
                  </div>
                  <div className="flex-1 min-h-[500px]">
                    <AuditLogView />
                  </div>
                </div>
              )}
              {activeTab === 'dashboard' && <DashboardView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
