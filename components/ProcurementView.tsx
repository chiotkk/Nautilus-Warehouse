'use client';

import { useState, useMemo } from 'react';
import { 
  ShoppingCart, Plus, X, 
  CheckCircle2, AlertCircle, Calendar, Ship, FileText, Building2, ExternalLink, Copy, Check
} from 'lucide-react';
import { useStore, ProcurementTask } from '@/lib/store';
import { format } from 'date-fns';
import * as Dialog from '@radix-ui/react-dialog';

const SKUS = [
  'King Crab Legs',
  'Crab Meat',
  'Alaskan King Crab (Live)',
  'Premium Atlantic Salmon',
  'Fresh Oysters (Dozen)',
  'Dried Kombu Pack'
];

interface Vendor {
  name: string;
  price: string;
  quality: string;
  availability: string;
  score: number;
  contact: string;
}

const MOCK_VENDORS: Record<string, Vendor[]> = {
  'King Crab Legs': [
    { name: 'Arctic Sea Catch', price: '$45/kg', quality: '98%', availability: 'High (2 days)', score: 95, contact: 'orders@arcticseacatch.com' },
    { name: 'Global Oceans Inc.', price: '$42/kg', quality: '90%', availability: 'Medium (5 days)', score: 88, contact: 'sales@globaloceans.com' },
  ],
  'Alaskan King Crab (Live)': [
    { name: 'Arctic Sea Catch', price: '$55/kg', quality: '99%', availability: 'High (2 days)', score: 97, contact: 'orders@arcticseacatch.com' },
    { name: 'Bering Seafoods', price: '$50/kg', quality: '92%', availability: 'Low (7 days)', score: 85, contact: 'bering@seafoods.com' },
  ],
  'Premium Atlantic Salmon': [
    { name: 'Nordic Fisks', price: '$22/kg', quality: '99%', availability: 'High (1 day)', score: 98, contact: 'sales@nordicfisks.no' },
    { name: 'Global Oceans Inc.', price: '$20/kg', quality: '93%', availability: 'High (2 days)', score: 92, contact: 'sales@globaloceans.com' },
  ],
};

const DEFAULT_VENDORS: Vendor[] = [
  { name: 'Global Oceans Inc.', price: 'Market Value', quality: '92%', availability: 'Medium', score: 90, contact: 'sales@globaloceans.com' },
  { name: 'Local Catch Suppliers', price: 'Market Value', quality: '85%', availability: 'High', score: 82, contact: 'hello@localcatch.sg' },
];

export default function ProcurementView() {
  const { procurementTasks, addProcurementTask, updateProcurementTaskStatus } = useStore();
  
  // Create Task Dialog state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [sku, setSku] = useState('');
  const [quantityRequired, setQuantityRequired] = useState<number | ''>('');
  const [sourceRecordId, setSourceRecordId] = useState('');
  const [selectedVendorEmail, setSelectedVendorEmail] = useState('');
  const [copied, setCopied] = useState(false);

  const pendingTasks = procurementTasks.filter(t => t.status === 'Pending');
  const orderedTasks = procurementTasks.filter(t => t.status === 'Ordered');
  const receivedTasks = procurementTasks.filter(t => t.status === 'Received');

  const suggestedVendors = useMemo(() => {
    if (!sku) return [];
    return MOCK_VENDORS[sku] || DEFAULT_VENDORS;
  }, [sku]);

  const draftMessage = useMemo(() => {
    if (!sku || !quantityRequired || !selectedVendorEmail) return '';
    const vendor = suggestedVendors.find(v => v.contact === selectedVendorEmail);
    const vendorName = vendor ? vendor.name : 'Vendor';
    return `Hi ${vendorName} team,\n\nWe would like to place an order for ${quantityRequired} units of ${sku}. Could you please confirm pricing, availability, and an estimated delivery timeframe?\n\nThank you,\nPacific Catch Operations`;
  }, [sku, quantityRequired, selectedVendorEmail, suggestedVendors]);

  const handleCopy = () => {
    navigator.clipboard.writeText(draftMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateTask = () => {
    if (!sku || !quantityRequired || quantityRequired <= 0) {
      alert("Please fill all required fields correctly.");
      return;
    }
    // Automatically use the selected vendor or first vendor's name for reference in a real app, just creating the task for now
    addProcurementTask({
      productName: sku,
      quantityRequired: Number(quantityRequired),
      sourceRecordId: sourceRecordId || undefined
    }, 'John Smith');
    setIsCreateOpen(false);
    setSku('');
    setQuantityRequired('');
    setSourceRecordId('');
    setSelectedVendorEmail('');
  };

  const getStatusBadge = (status: ProcurementTask['status']) => {
    switch (status) {
      case 'Pending':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
      case 'Ordered':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">Ordered</span>;
      case 'Received':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Received</span>;
    }
  };

  const renderTaskCard = (task: ProcurementTask) => (
    <div key={task.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-slate-900">{task.productName}</h3>
        {getStatusBadge(task.status)}
      </div>
      <div className="text-sm text-slate-600 mb-3 flex items-center gap-2 font-mono">
        <span className="font-medium px-1.5 py-0.5 bg-slate-100 rounded text-slate-700">{task.quantityRequired} units</span>
      </div>
      {(task.sourceRecordId) && (
        <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-4">
           {task.sourceRecordId.startsWith('SO') ? <FileText className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
           Ref: <span className="font-medium text-slate-700">{task.sourceRecordId}</span>
        </div>
      )}
      <div className="text-xs text-slate-400 mb-4 flex items-center gap-1">
        <Calendar className="h-3 w-3" />
        {format(new Date(task.createdAt), 'MMM d, HH:mm')}
      </div>
      
      {/* Actions */}
      <div className="flex gap-2 border-t border-slate-100 pt-3">
        {task.status === 'Pending' && (
          <button 
           onClick={() => updateProcurementTaskStatus(task.id, 'Ordered', 'John Smith')}
           className="w-full text-xs py-1.5 font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors"
          >
            Mark as Ordered
          </button>
        )}
        {task.status === 'Ordered' && (
          <button 
           onClick={() => updateProcurementTaskStatus(task.id, 'Received', 'John Smith')}
           className="w-full text-xs py-1.5 font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200 transition-colors flex items-center justify-center gap-1"
          >
            <CheckCircle2 className="h-3 w-3" /> Mark as Received
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Procurement Queue</h1>
          <p className="text-slate-500 mt-1">Manage and execute requests for unprocessed raw materials.</p>
        </div>
        
        <Dialog.Root open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <Dialog.Trigger asChild>
            <button className="btn btn-primary flex items-center gap-2">
              <Plus className="h-4 w-4" /> New Manual Request
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
            <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <div>
                  <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight">
                    Manual Procurement Request
                  </Dialog.Title>
                  <Dialog.Description className="text-sm text-slate-500 mt-1">
                    Select a SKU and automatically parse vendor suggestions.
                  </Dialog.Description>
                </div>
                <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <X className="h-5 w-5" />
                </Dialog.Close>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">SKU</label>
                    <select 
                      className="input cursor-pointer" 
                      value={sku}
                      onChange={e => {
                        setSku(e.target.value);
                        setSelectedVendorEmail('');
                      }}
                    >
                      <option value="" disabled>Select SKU...</option>
                      {SKUS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">Quantity Required</label>
                    <input 
                      type="number" 
                      className="input" 
                      placeholder="e.g. 50"
                      min="1"
                      value={quantityRequired}
                      onChange={e => setQuantityRequired(parseInt(e.target.value, 10) || '')}
                    />
                  </div>
                </div>

                {/* Vendor Suggestions Section */}
                {sku && quantityRequired && (
                  <div className="border border-indigo-100 bg-indigo-50/30 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                       <Building2 className="h-4 w-4" /> 
                       Suggested Vendors for {sku}
                    </h3>
                    <div className="space-y-3">
                      {suggestedVendors.map((vendor, index) => (
                        <div 
                          key={index} 
                          className={`bg-white border rounded-lg p-3 transition-colors cursor-pointer ${
                            selectedVendorEmail === vendor.contact 
                              ? 'border-indigo-500 ring-1 ring-indigo-500' 
                              : 'border-slate-200 hover:border-indigo-300'
                          }`}
                          onClick={() => setSelectedVendorEmail(vendor.contact)}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-semibold text-slate-900">{vendor.name}</span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              vendor.score >= 95 ? 'bg-emerald-100 text-emerald-800' :
                              vendor.score >= 90 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-800'
                            }`}>
                              Score: {vendor.score}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
                             <div><span className="text-slate-400">Price:</span> {vendor.price}</div>
                             <div><span className="text-slate-400">Quality:</span> {vendor.quality}</div>
                             <div><span className="text-slate-400">Avail:</span> {vendor.availability}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Auto-drafted message */}
                    {selectedVendorEmail && (
                      <div className="mt-4 pt-4 border-t border-indigo-100">
                         <div className="flex items-center justify-between mb-2">
                           <span className="text-xs font-semibold text-indigo-900 uppercase tracking-wider">Outreach Draft</span>
                           <button onClick={handleCopy} className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium bg-indigo-100/50 px-2 py-1 rounded">
                             {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                             {copied ? 'Copied' : 'Copy'}
                           </button>
                         </div>
                         <div className="bg-white border border-slate-200 rounded p-3 text-sm text-slate-700 whitespace-pre-wrap font-mono relative leading-relaxed">
                            {draftMessage}
                         </div>
                         <div className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
                           <ExternalLink className="h-3 w-3" /> To: {selectedVendorEmail}
                         </div>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="border-t border-slate-100 pt-4">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Source Reference (Optional)</label>
                  <input 
                    type="text" 
                    className="input w-full" 
                    placeholder="e.g. SO-2026-1044 or Manual Topup"
                    value={sourceRecordId}
                    onChange={e => setSourceRecordId(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-slate-100">
                <Dialog.Close asChild>
                  <button className="btn btn-secondary">Cancel</button>
                </Dialog.Close>
                <button 
                  className="btn btn-primary" 
                  onClick={handleCreateTask}
                  disabled={!sku || !quantityRequired}
                >
                  Create Task
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 items-start min-h-[500px]">
        {/* Pending Column */}
        <div className="bg-slate-50/50 rounded-xl border border-slate-200 p-4 min-h-[400px]">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" /> Pending Requests
            </span>
            <span className="bg-amber-100/50 text-amber-700 text-xs px-2 py-0.5 rounded-full">{pendingTasks.length}</span>
          </h2>
          <div className="space-y-4">
            {pendingTasks.map(renderTaskCard)}
            {pendingTasks.length === 0 && (
              <div className="text-center text-sm text-slate-400 py-8 italic">No pending tasks</div>
            )}
          </div>
        </div>

        {/* Ordered Column */}
        <div className="bg-slate-50/50 rounded-xl border border-slate-200 p-4 min-h-[400px]">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Ship className="h-4 w-4 text-blue-500" /> Ordered (In Transit)
            </span>
            <span className="bg-blue-100/50 text-blue-700 text-xs px-2 py-0.5 rounded-full">{orderedTasks.length}</span>
          </h2>
          <div className="space-y-4">
            {orderedTasks.map(renderTaskCard)}
            {orderedTasks.length === 0 && (
              <div className="text-center text-sm text-slate-400 py-8 italic">No active orders</div>
            )}
          </div>
        </div>

        {/* Received Column */}
        <div className="bg-slate-50/50 rounded-xl border border-slate-200 p-4 min-h-[400px]">
           <h2 className="font-semibold text-slate-800 mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Received
            </span>
            <span className="bg-emerald-100/50 text-emerald-700 text-xs px-2 py-0.5 rounded-full">{receivedTasks.length}</span>
          </h2>
          <div className="space-y-4">
            {receivedTasks.map(renderTaskCard)}
            {receivedTasks.length === 0 && (
              <div className="text-center text-sm text-slate-400 py-8 italic">No recently received</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
