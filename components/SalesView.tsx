'use client';

import { useState } from 'react';
import { 
  FileText, ArrowRightLeft, Plus, X, 
  CheckCircle2, AlertCircle, TrendingUp, Calendar, Trash2 
} from 'lucide-react';
import { useStore, PurchaseOrder, SalesOrder } from '@/lib/store';
import { format } from 'date-fns';
import * as Dialog from '@radix-ui/react-dialog';

export default function SalesView() {
  const { purchaseOrders, salesOrders, batches, createPurchaseOrder, convertPoToSo } = useStore();
  
  // Create PO Dialog state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [poItems, setPoItems] = useState<{ productName: string, quantity: number }[]>([{ productName: '', quantity: 1 }]);

  // Drill-down Modal states
  const [selectedPOId, setSelectedPOId] = useState<string | null>(null);
  const [selectedSOId, setSelectedSOId] = useState<string | null>(null);

  const selectedPO = purchaseOrders.find(po => po.id === selectedPOId);
  const selectedSO = salesOrders.find(so => so.id === selectedSOId);

  // Exclude Converted POs from main list
  const pendingPOs = purchaseOrders.filter(po => po.status !== 'Converted');
  
  // Gather unique products for dropdown
  const uniqueProducts = Array.from(new Set(batches.map(b => b.productName))).sort();

  const handleCreatePO = () => {
    if (!clientName || !expectedDeliveryDate || poItems.some(i => !i.productName || i.quantity <= 0)) {
      alert("Please fill all fields correctly. Ensure products are selected and quantities are greater than 0.");
      return;
    }
    createPurchaseOrder({
      clientName,
      expectedDeliveryDate,
      items: poItems.map(item => ({ 
        ...item, 
        id: Math.random().toString(36).substring(2, 9) 
      }))
    }, 'John Smith');
    setIsCreateOpen(false);
    setClientName('');
    setExpectedDeliveryDate('');
    setPoItems([{ productName: '', quantity: 1 }]);
  };

  const addItemRow = () => {
    setPoItems([...poItems, { productName: '', quantity: 1 }]);
  };

  const removeItemRow = (index: number) => {
    const newItems = poItems.filter((_, i) => i !== index);
    setPoItems(newItems.length ? newItems : [{ productName: '', quantity: 1 }]);
  };

  const evaluateReadiness = (so: SalesOrder) => {
    const gaps = so.items.map(item => {
      // Sum the currentQuantity of active batches that match this productName
      const available = batches
        .filter(b => b.productName === item.productName && b.status !== 'Depleted')
        .reduce((sum, b) => sum + b.currentQuantity, 0);
        
      return {
        productName: item.productName,
        required: item.quantity,
        available,
        isShort: available < item.quantity,
        gap: item.quantity - available
      };
    });
    
    const hasGaps = gaps.some(g => g.isShort);
    return { hasGaps, gaps };
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Sales & Orders</h1>
          <p className="text-slate-500 mt-1">Manage incoming Purchase Orders and configure Sales Orders against inventory.</p>
        </div>
        
        <Dialog.Root open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <Dialog.Trigger asChild>
            <button className="btn btn-primary flex items-center gap-2">
              <Plus className="h-4 w-4" /> New Purchase Order
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
            <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight">
                    Create Purchase Order
                  </Dialog.Title>
                  <Dialog.Description className="text-sm text-slate-500 mt-1">
                    Log a new incoming request from a client.
                  </Dialog.Description>
                </div>
                <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <X className="h-5 w-5" />
                </Dialog.Close>
              </div>

              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">Client Name</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="e.g. Oceania Dining Group"
                      value={clientName}
                      onChange={e => setClientName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">Expected Delivery Date</label>
                    <input 
                      type="date" 
                      className="input" 
                      value={expectedDeliveryDate}
                      onChange={e => setExpectedDeliveryDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">Order Items</label>
                    <button type="button" onClick={addItemRow} className="text-indigo-600 hover:text-indigo-800 text-xs font-semibold flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Add Item
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {poItems.map((item, index) => (
                      <div key={index} className="flex gap-3">
                        <select 
                          className="input flex-1"
                          value={item.productName}
                          onChange={e => {
                            const newItems = [...poItems];
                            newItems[index].productName = e.target.value;
                            setPoItems(newItems);
                          }}
                        >
                          <option value="" disabled>Select a product...</option>
                          {uniqueProducts.map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                        <input 
                          type="number" 
                          className="input w-24 text-right"
                          min="1"
                          placeholder="Qty"
                          value={item.quantity === 0 ? '' : item.quantity}
                          onChange={e => {
                            const newItems = [...poItems];
                            newItems[index].quantity = parseInt(e.target.value, 10) || 0;
                            setPoItems(newItems);
                          }}
                        />
                        <button 
                          onClick={() => removeItemRow(index)}
                          className="h-10 w-10 shrink-0 inline-flex items-center justify-center text-slate-400 hover:text-red-500 rounded-md border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <Dialog.Close asChild>
                  <button className="btn btn-secondary">Cancel</button>
                </Dialog.Close>
                <button className="btn btn-primary" onClick={handleCreatePO}>
                  Create Order
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 min-h-[500px]">
        {/* Purchase Orders Table (Pending Only) */}
        <div className="card flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-500" />
              Pending Purchase Orders
            </h2>
            <span className="bg-white border border-slate-200 text-slate-600 text-xs font-semibold px-2 py-0.5 rounded-full shadow-sm">
              {pendingPOs.length} Total
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {pendingPOs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 min-h-[250px]">
                <FileText className="h-10 w-10 mb-3 opacity-20" />
                <p>No Pending Purchase Orders.</p>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/80 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-5 py-3 font-medium">PO Number</th>
                    <th className="px-5 py-3 font-medium">Client</th>
                    <th className="px-5 py-3 font-medium">Items Summary</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingPOs.map(po => (
                    <tr 
                      key={po.id} 
                      className="hover:bg-slate-50 transition-colors bg-white cursor-pointer group"
                      onClick={() => setSelectedPOId(po.id)}
                    >
                      <td className="px-5 py-4">
                        <span className="font-mono text-sm font-medium text-indigo-600 group-hover:text-indigo-800 transition-colors underline decoration-indigo-300 underline-offset-2">
                          {po.poNumber}
                        </span>
                        <div className="text-xs flex items-center gap-1 text-slate-500 mt-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(po.expectedDeliveryDate), 'MMM d, yy')}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-700">{po.clientName}</td>
                      <td className="px-5 py-4">
                        <div className="text-sm font-medium text-slate-700">
                          {po.items.length} product{po.items.length !== 1 && 's'}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {po.items.reduce((sum, item) => sum + item.quantity, 0)} units total
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button 
                          onClick={(e) => { e.stopPropagation(); convertPoToSo(po.id, 'John Smith'); }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 rounded-md text-xs font-semibold transition-colors shadow-sm"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          Convert
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Sales Orders & Inventory Check Table */}
        <div className="card flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Confirmed Sales Orders
            </h2>
             <span className="bg-white border border-slate-200 text-slate-600 text-xs font-semibold px-2 py-0.5 rounded-full shadow-sm">
              {salesOrders.length} Total
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {salesOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 min-h-[250px]">
                <CheckCircle2 className="h-10 w-10 mb-3 opacity-20" />
                <p>No Sales Orders yet.</p>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/80 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-5 py-3 font-medium">SO Number</th>
                    <th className="px-5 py-3 font-medium">Client / PO Ref</th>
                    <th className="px-5 py-3 font-medium">Inventory Overview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesOrders.map(so => {
                    const { hasGaps, gaps } = evaluateReadiness(so);
                    const matchedPO = purchaseOrders.find(po => po.id === so.poId);
                    const shortCount = gaps.filter(g => g.isShort).length;

                    return (
                      <tr 
                        key={so.id} 
                        className="hover:bg-slate-50 transition-colors bg-white cursor-pointer group"
                        onClick={() => setSelectedSOId(so.id)}
                      >
                        <td className="px-5 py-4 align-top">
                          <span className="font-mono text-sm font-medium text-emerald-600 group-hover:text-emerald-800 transition-colors underline decoration-emerald-300 underline-offset-2">
                            {so.soNumber}
                          </span>
                          <div className="text-xs flex items-center gap-1 text-slate-500 mt-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(so.expectedDeliveryDate), 'MMM d, yy')}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="font-medium text-slate-700">{so.clientName}</div>
                          {matchedPO && (
                             <div className="font-mono text-[10px] text-slate-400 mt-1 uppercase tracking-wider">
                               PO: {matchedPO.poNumber}
                             </div>
                          )}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="text-sm font-medium text-slate-700 mb-1">
                            {so.items.length} product{so.items.length !== 1 && 's'}
                          </div>
                          {hasGaps ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded text-xs font-semibold">
                              <AlertCircle className="h-3 w-3" />
                              {shortCount} item{shortCount !== 1 && 's'} short
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-semibold">
                              <CheckCircle2 className="h-3 w-3" />
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* PO Drill-Down Dialog */}
      <Dialog.Root open={!!selectedPOId} onOpenChange={(open) => !open && setSelectedPOId(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-3xl translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6 max-h-[85vh]">
            {selectedPO && (
              <>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                      Purchase Order Details
                      <span className="font-mono text-sm px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100">{selectedPO.poNumber}</span>
                    </Dialog.Title>
                    <Dialog.Description className="text-sm text-slate-500 mt-1">
                      Requested by <span className="font-medium text-slate-700">{selectedPO.clientName}</span> for delivery on <span className="font-medium text-slate-700">{format(new Date(selectedPO.expectedDeliveryDate), 'PP')}</span>
                    </Dialog.Description>
                  </div>
                  <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <h3 className="font-semibold text-slate-900 text-sm mb-3">Order Items (Material List)</h3>
                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3 font-medium">Product</th>
                          <th className="px-5 py-3 font-medium text-right">Requested Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedPO.items.map(item => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="px-5 py-3 font-medium text-slate-900">{item.productName}</td>
                            <td className="px-5 py-3 text-right font-mono text-slate-700">{item.quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-3">
                   <button 
                     onClick={() => { setSelectedPOId(null); convertPoToSo(selectedPO.id, 'John Smith'); }}
                     className="btn btn-primary"
                   >
                     <ArrowRightLeft className="h-4 w-4 mr-2" />
                     Convert to Sales Order
                   </button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* SO Drill-Down Dialog */}
      <Dialog.Root open={!!selectedSOId} onOpenChange={(open) => !open && setSelectedSOId(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-4xl translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6 max-h-[85vh]">
            {selectedSO && (() => {
              const { hasGaps, gaps } = evaluateReadiness(selectedSO);
              const matchedPO = purchaseOrders.find(p=>p.id===selectedSO.poId);
              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                         Sales Order Details
                         <span className="font-mono text-sm px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md">
                           {selectedSO.soNumber}
                         </span>
                         <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase tracking-wide font-semibold border border-slate-200">
                           PO Ref: {matchedPO?.poNumber || selectedSO.poId}
                         </span>
                      </Dialog.Title>
                      <Dialog.Description className="text-sm text-slate-500 mt-2">
                         Client: <span className="font-medium text-slate-700">{selectedSO.clientName}</span> <span className="mx-2 text-slate-300">•</span> Delivery: <span className="font-medium text-slate-700">{format(new Date(selectedSO.expectedDeliveryDate), 'PP')}</span>
                      </Dialog.Description>
                    </div>
                    <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                      <X className="h-5 w-5" />
                    </Dialog.Close>
                  </div>

                  <div className="flex-1 overflow-y-auto">
                     <div className="flex justify-between items-end mb-3">
                       <h3 className="font-semibold text-slate-900 text-sm">Material List & Inventory Readiness</h3>
                       {hasGaps ? (
                         <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-semibold">
                           <AlertCircle className="h-3.5 w-3.5" />
                           Missing Inventory Detected
                         </span>
                       ) : (
                         <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-semibold">
                           <CheckCircle2 className="h-3.5 w-3.5" />
                           Fulfilment Ready
                         </span>
                       )}
                     </div>
                     
                     <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
                       <table className="w-full text-sm text-left whitespace-nowrap">
                         <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200">
                           <tr>
                             <th className="px-5 py-3 font-medium">Product</th>
                             <th className="px-5 py-3 font-medium">Required Qty</th>
                             <th className="px-5 py-3 font-medium">Available Stock</th>
                             <th className="px-5 py-3 font-medium text-right">Status</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-100">
                           {gaps.map((g, idx) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="px-5 py-4 font-medium text-slate-900">{g.productName}</td>
                                <td className="px-5 py-4 text-slate-700 font-mono">{g.required}</td>
                                <td className="px-5 py-4 font-mono text-slate-600">{g.available}</td>
                                <td className="px-5 py-4 text-right">
                                  {g.isShort ? (
                                      <span className="text-red-700 font-semibold py-1 px-2 border border-red-200 bg-red-50 rounded text-xs">Short by {g.gap}</span>
                                    ) : (
                                      <span className="text-emerald-700 font-semibold py-1 px-2 border border-emerald-200 bg-emerald-50 rounded text-xs">Stocked</span>
                                  )}
                                </td>
                              </tr>
                           ))}
                         </tbody>
                       </table>
                     </div>
                  </div>
                </>
              );
            })()}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}
