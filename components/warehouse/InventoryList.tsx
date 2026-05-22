'use client';

import { useStore } from '@/lib/store';
import { BadgeCheck, Search, Filter, Printer, X, Box, ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';
import Barcode from 'react-barcode';
import * as Dialog from '@radix-ui/react-dialog';

export function getUOM(productName: string) {
  const kgProducts = [
    'Crab Meat', 
    'Alaskan King Crab (Live)', 
    'Premium Atlantic Salmon',
    'King Crab Legs',
    'King Crab Legs (Processed)', 
    'Crab Meat (Processed)'
  ];
  return kgProducts.includes(productName) ? 'kg' : 'units';
}

export default function InventoryList() {
  const { batches, processedGoods, verifyBatch } = useStore();
  const [filterMode, setFilterMode] = useState<'All' | 'Active' | 'Depleted'>('Active');
  const [history, setHistory] = useState<string[]>([]);
  
  const expandedId = history.length > 0 ? history[history.length - 1] : null;
  const pushHistory = (id: string) => setHistory(prev => [...prev, id]);
  const popHistory = () => setHistory(prev => prev.slice(0, -1));
  const closeDialog = () => setHistory([]);

  // Base list shouldn't include Pending Verification batches
  const baseBatches = batches.filter(b => b.status !== 'Pending Verification');

  const filteredBatches = baseBatches.filter(b => {
    if (filterMode === 'All') return true;
    return b.status === filterMode;
  });

  const selectedBatch = batches.find(b => b.id === expandedId);
  const relatedGoods = selectedBatch ? processedGoods.filter(g => g.outputBatchId === selectedBatch.id) : [];
  const parentRawBatch = selectedBatch?.sourceBatchId ? batches.find(b => b.id === selectedBatch.sourceBatchId) : null;
  const derivedBatches = selectedBatch ? batches.filter(b => b.sourceBatchId === selectedBatch.id) : [];

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
      {/* Header & Filters */}
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div className="flex bg-slate-200/50 p-1 rounded-lg">
          {(['All', 'Active', 'Depleted'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                filterMode === mode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search inventory..." className="input pl-9 h-9 w-full" />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-auto p-0">
        {filteredBatches.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 min-h-[300px]">
            <Filter className="h-12 w-12 mb-4 opacity-20" />
            <p>No inventory found for this filter.</p>
          </div>
        ) : (
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 font-medium">Batch ID</th>
                <th className="px-4 py-3 font-medium">Arrival Date</th>
                <th className="px-4 py-3 font-medium">Product / Category</th>
                <th className="px-4 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBatches.map(batch => (
                <tr 
                  key={batch.id} 
                  className="hover:bg-slate-50 transition-colors cursor-pointer bg-white"
                  onClick={() => pushHistory(batch.id)}
                >
                  <td className="px-4 py-3">
                    <span className="font-mono text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline decoration-indigo-300 underline-offset-2 transition-colors cursor-pointer inline-flex items-center gap-2">
                       {batch.batchNumber}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {format(new Date(batch.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{batch.productName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{batch.category}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs">
                    {batch.supplier}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded inline-block">
                      {batch.locationId}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{batch.currentQuantity} <span className="text-xs text-slate-500 font-normal">{getUOM(batch.productName)}</span></div>
                    <div className="text-xs text-slate-500">of {batch.initialQuantity}</div>
                  </td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      {batch.status === 'Depleted' ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700">
                          Depleted
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700">
                          Active
                        </span>
                      )}
                      <button 
                        className="h-7 w-7 inline-flex items-center justify-center rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors border border-transparent hover:border-indigo-100"
                        title="Print Barcode"
                        onClick={(e) => {
                          e.stopPropagation();
                          alert(`Printing barcode ${batch.barcode} to assigned printer...`);
                        }}
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail Modal */}
      <Dialog.Root open={!!expandedId} onOpenChange={(open) => !open && closeDialog()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-4xl translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col max-h-[90vh] overflow-hidden">
            {selectedBatch && (
              <>
                <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-4">
                    {history.length > 1 && (
                      <button onClick={popHistory} className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors">
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                    )}
                    <div>
                      <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight">
                        Inventory Details: {selectedBatch.productName}
                      </Dialog.Title>
                      <Dialog.Description className="text-sm text-slate-500 mt-1 flex items-center gap-2">
                        <span className="font-mono text-indigo-600 font-medium hover:text-indigo-800 hover:underline decoration-indigo-300 underline-offset-2 transition-colors cursor-pointer bg-indigo-50/50 px-1.5 py-0.5 rounded">{selectedBatch.batchNumber}</span>
                        <span>•</span>
                        <span>{selectedBatch.category}</span>
                      </Dialog.Description>
                    </div>
                  </div>
                  <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                  <div className="flex flex-col md:flex-row gap-8">
                    {/* Left Panel: Origins & Details */}
                    <div className="w-full md:w-[320px] shrink-0 flex flex-col gap-6">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <h4 className="font-semibold text-slate-900 text-sm mb-3">Origin Information</h4>
                        <div className="space-y-3 text-sm">
                          {!selectedBatch.sourceBatchId ? (
                            <>
                              <div className="flex flex-col">
                                <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Supplier</span>
                                <span className="font-medium text-slate-900">{selectedBatch.supplier}</span>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Arrival Date</span>
                                <span className="font-medium text-slate-900">{format(new Date(selectedBatch.createdAt), 'PP pp')}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex flex-col">
                                <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Origin Source</span>
                                <span className="font-medium text-slate-900">{selectedBatch.supplier}</span>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Processed On</span>
                                <span className="font-medium text-slate-900">{format(new Date(selectedBatch.createdAt), 'PP pp')}</span>
                              </div>
                              {parentRawBatch && (
                                <div className="flex flex-col bg-slate-100 p-2 rounded-md border border-slate-200 mt-2">
                                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Parent Raw Batch</span>
                                  <button onClick={() => pushHistory(parentRawBatch.id)} className="font-mono text-xs text-indigo-600 hover:text-indigo-800 hover:underline decoration-indigo-300 underline-offset-2 transition-colors text-left inline-block mt-0.5">
                                     {parentRawBatch.batchNumber}
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                          <div className="flex flex-col">
                            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">Location Zone</span>
                            <span className="font-mono bg-white border border-slate-200 px-2 py-1 rounded w-fit mt-1">{selectedBatch.locationId}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-slate-900 text-sm mb-2">Identification Tag</h4>
                        <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-col items-center shadow-sm w-full overflow-hidden">
                          <div className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto">
                            <Barcode value={selectedBatch.barcode} height={40} fontSize={13} background="#ffffff" displayValue={true} />
                          </div>
                          <button className="btn btn-secondary w-full mt-4 h-9 text-sm shrink-0">
                            <Printer className="h-4 w-4 mr-2" />
                            Print Tag
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Panel: Content / Genealogy */}
                    <div className="flex-1 min-w-0">
                      {selectedBatch.sourceBatchId ? (
                        <>
                          <h4 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                            <Box className="h-4 w-4 text-slate-400" />
                            Detailed Makeup (Item-Level Tracking)
                            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full text-xs font-bold">{relatedGoods.length} parts</span>
                          </h4>
                          {relatedGoods.length === 0 ? (
                            <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-500 bg-slate-50/50">
                              <Box className="h-10 w-10 text-slate-300 mb-3" />
                              <p className="text-sm font-medium text-slate-700">No instance level tracking available</p>
                            </div>
                          ) : (
                            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm max-h-[350px] flex flex-col">
                              <div className="overflow-y-auto">
                                <table className="w-full text-xs text-left whitespace-nowrap">
                                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                                    <tr>
                                      <th className="px-4 py-3 font-medium text-slate-600">Product Form</th>
                                      <th className="px-4 py-3 font-medium text-slate-600">Processed Wt.</th>
                                      <th className="px-4 py-3 font-medium text-slate-600">Instance ID</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {relatedGoods.map(g => (
                                      <tr key={g.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-slate-900">{g.productName}</td>
                                        <td className="px-4 py-3">
                                          <span className="font-mono bg-indigo-50 text-indigo-700 font-medium px-2 py-0.5 rounded">
                                            {g.weight.toFixed(2)} kg
                                          </span>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-slate-600">{g.instanceBarcode}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-col h-full gap-4">
                          <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 text-center">
                            <Box className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                            <h4 className="font-semibold text-slate-900 mb-1">Raw Material Batch</h4>
                            <p className="text-sm text-slate-500 max-w-sm mx-auto">
                              No item-level instances are tracked for incoming raw materials. Check derived production products for instance level components.
                            </p>
                          </div>
                          
                          {derivedBatches.length > 0 && (
                            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm flex flex-col max-h-[350px]">
                              <h4 className="font-semibold text-slate-900 text-sm p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
                                  <span className="flex items-center gap-2">
                                    <ArrowRight className="h-4 w-4 text-slate-400" />
                                    Downstream Processed Products
                                  </span>
                                  <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full text-xs font-bold">{derivedBatches.length} batches</span>
                              </h4>
                              <div className="overflow-y-auto">
                                <table className="w-full text-xs text-left whitespace-nowrap">
                                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                                    <tr>
                                      <th className="px-4 py-3 font-medium text-slate-600">Product Line</th>
                                      <th className="px-4 py-3 font-medium text-slate-600">Category</th>
                                      <th className="px-4 py-3 font-medium text-slate-600">Generated Wt. / Qty</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {derivedBatches.map(b => (
                                      <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-slate-900 flex flex-col items-start gap-0.5">
                                          {b.productName}
                                          <button 
                                            onClick={(e) => { e.stopPropagation(); pushHistory(b.id); }}
                                            className="font-mono text-[10px] text-indigo-600 hover:text-indigo-800 hover:underline decoration-indigo-300 underline-offset-2 transition-colors text-left"
                                          >
                                            {b.batchNumber}
                                          </button>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{b.category}</td>
                                        <td className="px-4 py-3">
                                          <span className="font-mono bg-indigo-50 text-indigo-700 font-medium px-2 py-0.5 rounded flex items-center w-fit gap-1">
                                            {b.currentQuantity} <span className="text-[10px] font-normal">{getUOM(b.productName)}</span>
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
