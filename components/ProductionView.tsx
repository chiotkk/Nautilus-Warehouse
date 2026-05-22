'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useStore, ProductionTask } from '@/lib/store';
import { 
  Factory, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  CheckCircle2, 
  Zap, 
  AlertCircle,
  Calendar,
  FileText,
  Plus,
  X
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

export default function ProductionView() {
  const { 
    productionTasks, 
    salesOrders, 
    batches,
    updateProductionTaskStatus,
    updateProductionTask,
    addProductionTask 
  } = useStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [productName, setProductName] = useState('');
  const [quantityRequired, setQuantityRequired] = useState<number | ''>('');
  const [sourceRecordId, setSourceRecordId] = useState('');
  const [selectedCreateBatchId, setSelectedCreateBatchId] = useState('');
  
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const handleCreateTask = () => {
    if (!productName || !quantityRequired || quantityRequired <= 0) {
      alert("Please fill all required fields correctly.");
      return;
    }
    
    addProductionTask({
      productName,
      quantityRequired: Number(quantityRequired),
      sourceRecordId: sourceRecordId || undefined,
      selectedBatchId: selectedCreateBatchId || undefined
    }, 'John Smith');
    
    setIsCreateOpen(false);
    setProductName('');
    setQuantityRequired('');
    setSourceRecordId('');
    setSelectedCreateBatchId('');
  };

  const pendingTasks = productionTasks.filter(t => t.status === 'Pending');
  const inProgressTasks = productionTasks.filter(t => t.status === 'In Progress');
  const completedTasks = productionTasks.filter(t => t.status === 'Completed');

  // Estimation Logic
  const TASK_RATES: Record<string, number> = {
    'Crab Meat': 2.5, // average mins per unit
    'King Crab Legs': 1.5,
    'default': 2.0
  };

  const calculateEstTime = (task: ProductionTask) => {
    const rate = TASK_RATES[task.productName] || TASK_RATES['default'];
    return Math.ceil(task.quantityRequired * rate);
  };

  const formatEstTime = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  // Priority & Suggestion Logic
  const getTaskUrgency = (task: ProductionTask) => {
    if (!task.sourceRecordId) return { timestamp: Infinity, urgent: false, text: 'No associated deadline' };
    const so = salesOrders.find(s => s.soNumber === task.sourceRecordId);
    if (!so) return { timestamp: Infinity, urgent: false, text: 'Unknown deadline' };
    
    const deliveryDate = new Date(so.expectedDeliveryDate);
    const daysAway = differenceInDays(deliveryDate, new Date());
    
    return {
      timestamp: deliveryDate.getTime(),
      urgent: daysAway <= 3,
      text: `Due in ${daysAway} day${daysAway !== 1 ? 's' : ''}`
    };
  };

  const sortedPending = [...pendingTasks].sort((a, b) => getTaskUrgency(a).timestamp - getTaskUrgency(b).timestamp);
  const recommendedTask = sortedPending.length > 0 ? sortedPending[0] : null;

  const renderTaskCard = (task: ProductionTask, isRecommended = false) => {
    const estMins = calculateEstTime(task);
    const urgency = getTaskUrgency(task);

    return (
      <div 
        key={task.id} 
        className={`bg-white rounded-xl p-4 shadow-sm border ${
          isRecommended ? 'border-amber-400 ring-1 ring-amber-400 shadow-amber-100' : 'border-slate-200'
        } transition-all`}
      >
        {isRecommended && (
          <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded w-max mb-3 tracking-wider">
            <Zap className="h-3 w-3" fill="currentColor" /> System Recommended Next
          </div>
        )}
        
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-slate-900 flex-1 pr-2">{task.productName}</h3>
        </div>
        
        <div className="flex items-center gap-4 text-xs mt-1 mb-4">
          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            Est: {formatEstTime(estMins)}
          </div>
          <div className={`flex items-center gap-1.5 font-medium ${urgency.urgent ? 'text-red-600' : 'text-slate-600'}`}>
            <Calendar className="h-3.5 w-3.5 opacity-70" />
            {urgency.text}
          </div>
        </div>

        {task.sourceRecordId && (
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mb-4 px-2 py-1 bg-slate-50 rounded border border-slate-100">
            <FileText className="h-3 w-3 text-slate-400" />
            Fulfils <strong>{task.sourceRecordId}</strong>
          </div>
        )}
        
        {task.status === 'Completed' && task.outputSku && (
          <div className="mt-3 mb-2 px-3 py-2 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800 text-xs shadow-sm">
            <div className="font-medium flex items-center gap-1 mb-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Output Generated
            </div>
            <div className="font-mono">{task.outputSku} x {task.outputQuantity}</div>
            <div className="text-emerald-600/80 mt-0.5">Location: {task.outputLocation}</div>
          </div>
        )}
        
        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
          {task.status === 'Pending' && (
            <div className="col-span-2 space-y-3">
               <div className="flex items-center justify-between gap-3">
                 <label className="text-xs font-medium text-slate-600 shrink-0">Qty Required:</label>
                 <input type="number" 
                   className="input py-1 px-2 h-8 text-sm" 
                   value={task.quantityRequired} 
                   onChange={(e) => updateProductionTask(task.id, { quantityRequired: Number(e.target.value) }, 'John Smith')} />
               </div>
               
               <div className="flex flex-col gap-1">
                 <label className="text-xs font-medium text-slate-600">Source Batch Selection:</label>
                 <select 
                   className="input py-1 px-2 h-8 text-sm bg-slate-50"
                   value={task.selectedBatchId || ''}
                   onChange={(e) => updateProductionTask(task.id, { selectedBatchId: e.target.value }, 'John Smith')}
                 >
                   <option value="">(Opt) Unspecified batch</option>
                   {batches.filter(b => b.productName === task.productName && (b.status === 'Active')).map(b => (
                     <option key={b.id} value={b.id}>{b.batchNumber} - {b.currentQuantity} in {b.locationId}</option>
                   ))}
                 </select>
               </div>
               
              <button 
               onClick={() => updateProductionTaskStatus(task.id, 'In Progress', 'John Smith')}
               className="w-full flex items-center justify-center gap-1.5 text-sm py-2 font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors shadow-sm"
              >
                Start Task <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {task.status === 'In Progress' && (
            <>
              <button 
               onClick={() => setSelectedJobId(task.id)}
               className="col-span-2 flex items-center justify-center gap-1.5 text-sm py-2 mb-1 font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors shadow-sm"
              >
                View Job Details
              </button>
              <button 
               onClick={() => updateProductionTaskStatus(task.id, 'Pending', 'John Smith')}
               className="flex items-center justify-center gap-1 text-xs py-2 font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Revert
              </button>
              <button 
               onClick={() => {
                 // Mock generating output
                 updateProductionTask(task.id, {
                   outputSku: task.productName + ' processed',
                   outputQuantity: task.quantityRequired,
                   outputLocation: 'Aisle B - Section 2'
                 }, 'John Smith');
                 updateProductionTaskStatus(task.id, 'Completed', 'John Smith');
               }}
               className="flex items-center justify-center gap-1 text-xs py-2 font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors shadow-sm"
              >
                Complete <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {task.status === 'Completed' && (
            <button 
             onClick={() => updateProductionTaskStatus(task.id, 'In Progress', 'John Smith')}
             className="col-span-2 flex items-center justify-center gap-1 text-xs py-1.5 font-medium text-slate-500 hover:text-slate-700 bg-transparent hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Move back to active
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Production Tickets</h1>
          <p className="text-slate-500 mt-1">Manage processing queue, estimate workloads, and prioritize based on sales deadlines.</p>
        </div>
        
        <Dialog.Root open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <Dialog.Trigger asChild>
            <button className="btn btn-primary font-semibold flex items-center gap-2 w-max">
              <Plus className="h-4 w-4" />
              Create Ticket
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
            <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <div>
                  <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight">
                    Manual Production Ticket
                  </Dialog.Title>
                  <Dialog.Description className="text-sm text-slate-500 mt-1">
                    Directly queue an item for processing or repacking.
                  </Dialog.Description>
                </div>
                <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <X className="h-5 w-5" />
                </Dialog.Close>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Product Name / SKU</label>
                  <input 
                    type="text" 
                    className="input w-full" 
                    placeholder="e.g. King Crab Legs"
                    value={productName}
                    onChange={e => setProductName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Quantity Required</label>
                  <input 
                    type="number" 
                    className="input w-full" 
                    placeholder="e.g. 150"
                    min="1"
                    value={quantityRequired}
                    onChange={e => setQuantityRequired(parseInt(e.target.value, 10) || '')}
                  />
                </div>
                <div className="border-t border-slate-100 pt-4">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Source Batch (Optional)</label>
                  <select
                    className="input w-full bg-slate-50"
                    value={selectedCreateBatchId}
                    onChange={(e) => setSelectedCreateBatchId(e.target.value)}
                  >
                    <option value="">Any available</option>
                    {batches.filter(b => b.status === 'Active').map(b => (
                      <option key={b.id} value={b.id}>{b.batchNumber} - {b.productName} ({b.currentQuantity} remaining)</option>
                    ))}
                  </select>
                </div>
                
                <div className="border-t border-slate-100 pt-4">
                  <label className="text-sm font-medium text-slate-700 block mb-1">Source Reference (Optional)</label>
                  <input 
                    type="text" 
                    className="input w-full" 
                    placeholder="e.g. SO-2026-1044 or Refill to Par"
                    value={sourceRecordId}
                    onChange={e => setSourceRecordId(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-4 pt-5 border-t border-slate-100">
                <Dialog.Close asChild>
                  <button className="btn btn-secondary">Cancel</button>
                </Dialog.Close>
                <button 
                  className="btn btn-primary" 
                  onClick={handleCreateTask}
                  disabled={!productName || !quantityRequired}
                >
                  Create Ticket
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        
        {/* Job Details Modal */}
        <Dialog.Root open={!!selectedJobId} onOpenChange={(open) => !open && setSelectedJobId(null)}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 transition-opacity" />
            <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-xl border border-slate-200 focus:outline-none flex flex-col p-6 max-h-[90vh] overflow-y-auto">
              {(() => {
                const job = productionTasks.find(t => t.id === selectedJobId);
                if (!job) return null;
                const jobBatch = job.selectedBatchId ? batches.find(b => b.id === job.selectedBatchId) : null;
                return (
                  <>
                    <div className="flex items-center justify-between mb-4 shrink-0">
                      <div>
                        <Dialog.Title className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                          Production Job Details
                        </Dialog.Title>
                        <Dialog.Description className="text-sm text-slate-500 mt-1">
                           Reference ID: {job.id}
                        </Dialog.Description>
                      </div>
                      <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                        <X className="h-5 w-5" />
                      </Dialog.Close>
                    </div>

                    <div className="space-y-4 text-sm mb-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <label className="text-xs font-medium text-slate-500 block mb-1">Product required</label>
                          <div className="font-semibold text-slate-900">{job.productName}</div>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <label className="text-xs font-medium text-slate-500 block mb-1">Quantity</label>
                          <div className="font-semibold text-slate-900">{job.quantityRequired}</div>
                        </div>
                      </div>

                      {job.sourceRecordId && (
                        <div className="flex items-center gap-2 text-indigo-700 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                           <FileText className="h-4 w-4 shrink-0" />
                           <span className="font-medium">Fulfils Order: {job.sourceRecordId}</span>
                        </div>
                      )}
                      
                      {jobBatch ? (
                         <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm mt-4">
                           <h4 className="font-semibold text-slate-800 flex items-center gap-2 mb-3">
                             <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Source Batch Selected
                           </h4>
                           <div className="grid grid-cols-2 gap-y-2 text-sm">
                             <div className="text-slate-500">Batch Number:</div>
                             <div className="font-medium text-slate-900 text-right">{jobBatch.batchNumber}</div>
                             <div className="text-slate-500">Current Qty:</div>
                             <div className="font-medium text-slate-900 text-right">{jobBatch.currentQuantity} remaining</div>
                             <div className="text-slate-500 font-semibold mt-2 pt-2 border-t border-slate-100">Current Location:</div>
                             <div className="font-semibold text-indigo-700 text-right mt-2 pt-2 border-t border-slate-100">{jobBatch.locationId}</div>
                           </div>
                         </div>
                      ) : (
                         <div className="bg-amber-50 p-4 rounded-lg border border-amber-200 shadow-sm mt-4 text-amber-800 flex gap-3">
                           <AlertCircle className="h-5 w-5 shrink-0" />
                           <div className="text-sm">
                             <span className="font-semibold block mb-1">No source batch specified</span>
                             You can withdraw any active stock of <strong>{job.productName}</strong>. Please ensure you update the inventory quantities manually or via standard batch deduction after processing.
                           </div>
                         </div>
                      )}
                      
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <label className="text-sm font-semibold text-slate-800 block mb-2">Instructions</label>
                        <p className="text-slate-600 bg-slate-50 p-3 rounded text-sm italic leading-relaxed">
                          Retrieve {job.quantityRequired} units{jobBatch ? ` from ${jobBatch.locationId}` : ''}.<br/>
                          Proceed to the processing station to prepare the goods. Once complete, click "Complete" on the task card to log the output and generate a new put-away location.
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                      <Dialog.Close asChild>
                        <button className="btn btn-primary">Close</button>
                      </Dialog.Close>
                    </div>
                  </>
                );
              })()}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      <div className="flex-1 min-h-[500px] bg-slate-50 rounded-2xl border border-slate-200 p-4 md:p-6 overflow-x-auto">
        <div className="flex flex-row gap-6 min-w-[900px] h-full">
          
          {/* Pending / To-Do */}
          <div className="flex-1 flex flex-col w-1/3">
            <h2 className="font-semibold text-slate-800 flex items-center justify-between mb-4 px-2">
              <span className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-400"></div> To-Do (Pending)
              </span>
              <span className="bg-slate-200/70 text-slate-700 text-xs px-2.5 py-0.5 rounded-full font-bold">{pendingTasks.length}</span>
            </h2>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-8">
              {recommendedTask && renderTaskCard(recommendedTask, true)}
              {sortedPending.filter(t => t.id !== recommendedTask?.id).map(t => renderTaskCard(t))}
              
              {pendingTasks.length === 0 && (
                <div className="h-32 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                  <span className="text-sm">Queue is empty</span>
                </div>
              )}
            </div>
          </div>

          {/* In Progress */}
          <div className="flex-1 flex flex-col w-1/3">
            <h2 className="font-semibold text-slate-800 flex items-center justify-between mb-4 px-2">
              <span className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-blue-500"></div> In Progress
              </span>
              <span className="bg-slate-200/70 text-slate-700 text-xs px-2.5 py-0.5 rounded-full font-bold">{inProgressTasks.length}</span>
            </h2>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-8">
              {inProgressTasks.map(t => renderTaskCard(t))}
              
              {inProgressTasks.length === 0 && (
                <div className="h-32 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl bg-white/50">
                   <span className="text-sm">No active tasks</span>
                </div>
              )}
            </div>
          </div>

          {/* Completed */}
          <div className="flex-1 flex flex-col w-1/3">
            <h2 className="font-semibold text-slate-800 flex items-center justify-between mb-4 px-2">
              <span className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500"></div> Completed
              </span>
              <span className="bg-slate-200/70 text-slate-700 text-xs px-2.5 py-0.5 rounded-full font-bold">{completedTasks.length}</span>
            </h2>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-8">
              {completedTasks.map(t => (
                 <div key={t.id} className="opacity-75 hover:opacity-100 transition-opacity">
                    {renderTaskCard(t)}
                 </div>
              ))}
              
              {completedTasks.length === 0 && (
                <div className="h-32 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                   <span className="text-sm">Nothing completed yet</span>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
