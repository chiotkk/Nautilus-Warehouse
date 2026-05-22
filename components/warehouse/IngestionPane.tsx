'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { UploadCloud, CheckCircle2, FileText, AlertCircle, Loader2, Image as ImageIcon, X, Printer } from 'lucide-react';
import { useStore, Batch, Category } from '@/lib/store';
import { GoogleGenAI, Type } from '@google/genai';
import { format } from 'date-fns';

export default function IngestionPane() {
  const { ingestBatch, batches, verifyBatch } = useStore();
  const pendingBatches = batches.filter(b => b.status === 'Pending Verification');
  
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchToConfirm, setBatchToConfirm] = useState<Batch | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(f);
    }
  };

  const processDO = async () => {
    if (!preview) return;
    setIsProcessing(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      // Remove data:image/jpeg;base64, prefix
      const base64Data = preview.split(',')[1];
      const mimeType = preview.split(';')[0].split(':')[1];

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: [
          { inlineData: { data: base64Data, mimeType } },
          { text: "Extract the delivery order details. Identify each item's product name, initial quantity, and categorize it strictly into one of: 'Live Seafood', 'Frozen Products', 'Chilled Products', or 'Dry Goods'. Determine the supplier name." }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              supplierName: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    productName: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    category: { 
                      type: Type.STRING,
                      description: "Must be 'Live Seafood', 'Frozen Products', 'Chilled Products', or 'Dry Goods'"
                    }
                  },
                  required: ["productName", "quantity", "category"]
                }
              }
            },
            required: ["supplierName", "items"]
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      
      if (parsed && parsed.items) {
        parsed.items.forEach((item: any) => {
          let locationId = '';
          let prefix = '';
          if (item.category === 'Live Seafood') {
            locationId = `TANK-${Math.floor(Math.random() * 1000)}`;
            prefix = 'LS';
          } else if (item.category === 'Frozen Products') {
            locationId = `PALLET-FZ-${Math.floor(Math.random() * 1000)}`;
            prefix = 'FZ';
          } else {
            locationId = `AREA-${Math.floor(Math.random() * 100)}`;
            prefix = 'OT';
          }
           
          const batchNumber = `DO-${Date.now().toString().slice(-6)}-${Math.floor(Math.random()*100)}`;

          ingestBatch({
            batchNumber,
            category: (item.category as Category) || 'Dry Goods',
            supplier: parsed.supplierName || 'Unknown Supplier',
            productName: item.productName || '',
            locationId: locationId,
            initialQuantity: item.quantity || 0,
            currentQuantity: item.quantity || 0,
            barcode: `${prefix}-${batchNumber}`
          }, 'John Smith');
        });
      }
    } catch (err) {
      console.error(err);
      alert('Error parsing Delivery Order');
    } finally {
      setIsProcessing(false);
      setFile(null);
      setPreview(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full overflow-hidden">
      {/* Upload Zone (Top, Compact) */}
      <div className="card p-4 shrink-0 flex flex-col md:flex-row items-center gap-4 border border-slate-200">
        <div className="flex-1 w-full">
          {!preview ? (
            <div className="border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 transition-colors w-full cursor-pointer relative">
              <input 
                type="file" 
                accept="image/*"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                onChange={handleFileUpload}
              />
              <div className="flex items-center gap-3">
                <UploadCloud className="h-8 w-8 text-slate-400" />
                <div className="text-left">
                  <p className="text-sm font-medium text-slate-700">Click or drag DO image</p>
                  <p className="text-xs text-slate-500">PNG, JPG, PDF</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-slate-50 w-full p-2 gap-4 items-center h-[90px]">
              <div className="h-full w-[80px] shrink-0 rounded overflow-hidden relative bg-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="DO Preview" className="h-full w-full object-cover" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900 truncate">{file?.name || 'Uploaded File'}</p>
                <p className="text-xs text-slate-500 mt-0.5">Ready for AI processing</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button className="btn btn-secondary h-9 px-3 text-sm py-0" onClick={() => { setFile(null); setPreview(null); }}>
                  Clear
                </button>
                <button 
                  className="btn btn-primary h-9 px-4 text-sm py-0" 
                  onClick={processDO}
                  disabled={isProcessing}
                >
                  {isProcessing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin"/> Parsing...</> : 'Process DO'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pending Confirmation Table */}
      <div className="card flex-1 p-0 border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Pending Visual Confirmation</h2>
            <p className="text-sm text-slate-500">Items newly extracted from DOs requiring physical tag-and-scan confirmation.</p>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {pendingBatches.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8">
              <CheckCircle2 className="h-12 w-12 mb-4 opacity-20" />
              <p>No pending ingestions.</p>
              <p className="text-sm mt-1">Upload a DO above to start.</p>
            </div>
          ) : (
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium">Batch No.</th>
                  <th className="px-4 py-3 font-medium">Product Name</th>
                  <th className="px-4 py-3 font-medium">Qty Extracted</th>
                  <th className="px-4 py-3 font-medium">Category / Zone</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingBatches.map(batch => (
                  <tr key={batch.id} className="bg-white hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline decoration-indigo-300 underline-offset-2 transition-colors cursor-pointer">
                        {batch.batchNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{batch.productName}</td>
                    <td className="px-4 py-3 text-slate-700">{batch.initialQuantity} units</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {batch.category}
                        </span>
                        <span className="text-xs text-slate-500">→ {batch.locationId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button 
                        className="btn btn-primary h-8 text-xs py-0 px-3"
                        onClick={() => setBatchToConfirm(batch)}
                      >
                        Confirm & Store
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Dialog.Root open={!!batchToConfirm} onOpenChange={(open) => !open && setBatchToConfirm(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6">
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="text-lg font-semibold text-slate-900 tracking-tight">Print Location Barcode?</Dialog.Title>
              <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            
            <Dialog.Description className="text-sm text-slate-600 mb-6 leading-relaxed">
              Batch <span className="font-mono font-medium text-slate-900">{batchToConfirm?.batchNumber}</span> has been confirmed. Would you like to print a physical location barcode for this item now?
            </Dialog.Description>
            
            <div className="flex flex-col gap-3">
              <button 
                className="btn btn-primary w-full justify-center"
                onClick={() => {
                  if (batchToConfirm) {
                    verifyBatch(batchToConfirm.id, 'John Smith');
                    // In a real app we would call a print handler here.
                    alert(`Printing barcode ${batchToConfirm.barcode} to assigned printer...`);
                    setBatchToConfirm(null);
                  }
                }}
              >
                <Printer className="h-4 w-4 mr-2" /> Print Barcode
              </button>
              <button 
                className="btn btn-secondary w-full justify-center"
                onClick={() => {
                  if (batchToConfirm) {
                    verifyBatch(batchToConfirm.id, 'John Smith');
                    setBatchToConfirm(null);
                  }
                }}
              >
                Skip Printing
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}
