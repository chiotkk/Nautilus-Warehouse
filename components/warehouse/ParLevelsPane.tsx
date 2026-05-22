'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Settings2, TrendingUp, RefreshCw, AlertTriangle, Zap, CheckCircle2 } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

export default function ParLevelsPane() {
  const { 
    parLevels, 
    batches, 
    productionTasks, 
    procurementTasks, 
    updateParLevel, 
    evaluateParLevelsToTasks 
  } = useStore();

  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const handleEditClick = (productName: string, currentPar: number) => {
    setEditingProduct(productName);
    setEditValue(currentPar.toString());
  };

  const handleSavePar = () => {
    if (editingProduct && editValue) {
      const val = parseInt(editValue, 10);
      if (!isNaN(val) && val >= 0) {
        updateParLevel(editingProduct, val, 'John Smith');
      }
    }
    setEditingProduct(null);
    setEditValue('');
  };

  const handleGenerateRestock = () => {
    evaluateParLevelsToTasks('John Smith');
    alert("Par levels evaluated. Any required restock tickets have been injected into Production and Procurement queues.");
  };

  // Helper to calculate theoretical ideal par (mock logic based on a multiple)
  const calculateSuggestedPar = (productName: string) => {
     // A naive mock suggestion algorithm:
     // If it's popular processed goods, suggest higher.
     if (['King Crab Legs', 'Crab Meat'].includes(productName)) return 300;
     if (['Fresh Oysters (Dozen)', 'Premium Atlantic Salmon'].includes(productName)) return 400;
     return 150;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border border-slate-200 rounded-xl flex-1 flex flex-col overflow-hidden shadow-sm">
        
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-indigo-600" />
              SKU Par Level Management
            </h2>
            <p className="text-sm text-slate-500 mt-1">Maintain thresholds. Replenishment tickets drop automatically behind-the-scenes upon limit breaches.</p>
          </div>
        </div>

        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">SKU / Product Name</th>
                <th className="px-6 py-4 font-medium">Physical Stock</th>
                <th className="px-6 py-4 font-medium">Incoming (Pipeline)</th>
                <th className="px-6 py-4 font-medium">System Suggestion</th>
                <th className="px-6 py-4 font-medium">Current Par Level</th>
                <th className="px-6 py-4 font-medium text-right">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(parLevels).map(([productName, parLevel]) => {
                
                const physicalStock = batches
                   .filter(b => b.productName === productName && b.status !== 'Depleted')
                   .reduce((sum, b) => sum + b.currentQuantity, 0);

                const incomingProd = productionTasks
                   .filter(t => t.productName === productName && t.status !== 'Completed')
                   .reduce((sum, t) => sum + t.quantityRequired, 0);
                   
                const incomingProcure = procurementTasks
                   .filter(t => t.productName === productName && t.status !== 'Received')
                   .reduce((sum, t) => sum + t.quantityRequired, 0);
                   
                const incoming = incomingProd + incomingProcure;
                const totalPipeline = physicalStock + incoming;
                const gap = parLevel - totalPipeline;
                const suggestedPar = calculateSuggestedPar(productName);

                return (
                  <tr key={productName} className="hover:bg-slate-50 transition-colors bg-white">
                    <td className="px-6 py-4 font-medium text-slate-900">{productName}</td>
                    <td className="px-6 py-4 font-mono text-slate-600">{physicalStock}</td>
                    <td className="px-6 py-4 font-mono text-blue-600">+{incoming}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-500">{suggestedPar}</span>
                        {suggestedPar > parLevel && (
                          <span className="text-[10px] uppercase font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded flex items-center gap-1 border border-amber-200">
                            <TrendingUp className="h-3 w-3" /> Consider Raising
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {editingProduct === productName ? (
                        <div className="flex items-center gap-2">
                          <input 
                            type="number" 
                            className="input w-24 text-sm py-1 px-2 h-8"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            autoFocus
                          />
                          <button onClick={handleSavePar} className="text-emerald-600 hover:text-emerald-700 font-medium text-xs bg-emerald-50 px-2 py-1 rounded border border-emerald-200">Save</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-800 text-base">{parLevel}</span>
                          <button 
                            onClick={() => handleEditClick(productName, parLevel)}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {gap > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Short by {gap}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Met
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
