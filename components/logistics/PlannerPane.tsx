'use client';

import { useStore } from '@/lib/store';
import { Route, Save, Plus, ArrowRight, Trash2, Zap, LogOut, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';

interface DraftTrip {
  id: string;
  vehicleId: string;
  driverName: string;
  stops: { type: 'Delivery'|'Pickup', relatedRecordId: string, address: string, expectedTime: string }[];
}

export default function PlannerPane() {
  const { salesOrders, procurementTasks, vehicles, createTrip, trips } = useStore();
  
  const pendingSOs = salesOrders.filter(so => so.status === 'Pending Fulfilment');
  const pendingPickups = procurementTasks.filter(pt => pt.status === 'Pending' || pt.status === 'Ordered');
  const availableVehicles = vehicles.filter(v => v.status === 'Idle');

  const [drafts, setDrafts] = useState<DraftTrip[]>([{ id: 'draft-1', vehicleId: '', driverName: '', stops: [] }]);
  const [activeDraftId, setActiveDraftId] = useState<string>('draft-1');

  const allDraftStops = drafts.flatMap(d => d.stops);
  
  // also filter out tasks that are already scheduled or in progress in the live trips
  const activeRoutedStops = trips.filter(t => t.status !== 'Completed').flatMap(t => t.stops);
  
  const unassignedSOs = pendingSOs.filter(so => 
    !allDraftStops.some(s => s.relatedRecordId === so.soNumber) &&
    !activeRoutedStops.some(s => s.relatedRecordId === so.soNumber)
  );
  
  const unassignedPickups = pendingPickups.filter(pt => 
    !allDraftStops.some(s => s.relatedRecordId === pt.id) &&
    !activeRoutedStops.some(s => s.relatedRecordId === pt.id)
  );

  const handleAutoPlan = () => {
    const items = [
      ...unassignedSOs.map(so => ({ type: 'Delivery' as const, id: so.soNumber, address: so.clientName })),
      ...unassignedPickups.map(pt => ({ type: 'Pickup' as const, id: pt.id, address: 'Supplier Hub' }))
    ];
    if (items.length === 0) return alert('No pending items to route.');

    const numRoutes = Math.max(1, Math.min(availableVehicles.length, 4, items.length));
    const newDrafts: DraftTrip[] = [];
    
    // Quick driver pool
    const driverPool = ["Ahmad", "Marcus", "Seng", "David"];
    // Quick zone mocking for realism based on index
    const zoneNames = ["North Zone", "East Zone", "West Zone", "South/Central Zone"];

    for (let i = 0; i < numRoutes; i++) {
       newDrafts.push({
          id: `auto-draft-${Date.now()}-${i}`,
          vehicleId: availableVehicles[i]?.id || '',
          driverName: driverPool[i] || 'Auto-Assigned',
          stops: []
       });
    }

    // distribute items
    items.forEach((item, index) => {
       const draftIndex = index % numRoutes;
       const expectedTime = new Date(Date.now() + (newDrafts[draftIndex].stops.length + 1) * 3600000).toISOString().slice(0, 16);
       
       let addr = item.address;
       if (item.type === 'Delivery') {
          addr = `${item.address} (${zoneNames[draftIndex]})`;
       }

       newDrafts[draftIndex].stops.push({
          type: item.type,
          relatedRecordId: item.id,
          address: addr,
          expectedTime
       });
    });

    setDrafts(newDrafts);
    setActiveDraftId(newDrafts[0].id);
  };

  const handleAddStop = (type: 'Delivery'|'Pickup', recordId: string) => {
    const activeDraftIndex = drafts.findIndex(d => d.id === activeDraftId);
    if(activeDraftIndex === -1) return;
    
    const newDrafts = [...drafts];
    const defaultAddress = type === 'Delivery' ? 'Client Location' : 'Supplier Hub';
    const defaultTime = new Date(Date.now() + (newDrafts[activeDraftIndex].stops.length + 1) * 3600000).toISOString().slice(0, 16);
    
    newDrafts[activeDraftIndex].stops.push({
       type, relatedRecordId: recordId, address: defaultAddress, expectedTime: defaultTime
    });
    setDrafts(newDrafts);
  };

  const handleRemoveStop = (draftId: string, stopIndex: number) => {
    const newDrafts = drafts.map(d => {
       if(d.id === draftId) {
          const newStops = [...d.stops];
          newStops.splice(stopIndex, 1);
          return { ...d, stops: newStops };
       }
       return d;
    });
    setDrafts(newDrafts);
  };

  const activeDraft = drafts.find(d => d.id === activeDraftId);

  const handleDispatchActive = () => {
    if(!activeDraft || !activeDraft.vehicleId || !activeDraft.driverName || activeDraft.stops.length === 0) {
      return alert('Fill all trip details for this active route.');
    }
    
    // Simulate instantaneous dispatch transition so UI feels interactive
    const tripId = `${Date.now()}`;
    createTrip({
      id: tripId, // Pass generating ID down (to spoof server response delay)
      vehicleId: activeDraft.vehicleId,
      driverName: activeDraft.driverName,
      startTime: new Date().toISOString(),
      status: 'Scheduled', // Must be scheduled first
      currentStopIndex: 0,
      stops: activeDraft.stops.map(s => ({
         id: Math.random().toString(36).substring(2, 9),
         ...s,
         expectedTime: new Date(s.expectedTime).toISOString(),
         status: 'Pending',
         isDelayed: false,
         delayMinutes: 0
      }))
    } as any); // Type assertion for overriding internally generated ID/status if needed but store handles

    const newDrafts = drafts.filter(d => d.id !== activeDraftId);
    if(newDrafts.length === 0) {
       newDrafts.push({ id: `draft-${Date.now()}`, vehicleId: '', driverName: '', stops: [] });
    }
    setDrafts(newDrafts);
    setActiveDraftId(newDrafts[0].id);
  };

  const handleDispatchAll = () => {
    const validDrafts = drafts.filter(d => d.vehicleId && d.driverName && d.stops.length > 0);
    if(validDrafts.length === 0) return alert('No valid configured trips to dispatch.');
    
    validDrafts.forEach(draft => {
       createTrip({
          vehicleId: draft.vehicleId,
          driverName: draft.driverName,
          startTime: new Date().toISOString(),
          stops: draft.stops.map(s => ({
             id: Math.random().toString(36).substring(2, 9),
             ...s,
             expectedTime: new Date(s.expectedTime).toISOString(),
             status: 'Pending',
             isDelayed: false,
             delayMinutes: 0
          }))
       } as any);
    });

    setDrafts([{ id: `draft-${Date.now()}`, vehicleId: '', driverName: '', stops: [] }]);
    setActiveDraftId(drafts[0]?.id || `draft-${Date.now()}`); // fallback
  };

  return (
    <div className="flex flex-col md:flex-row h-full gap-6">
      
      {/* Left: Unassigned Queue */}
      <div className="w-full md:w-[320px] bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <h2 className="font-semibold text-slate-800">Unassigned</h2>
          {unassignedSOs.length + unassignedPickups.length > 0 && (
             <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-xs font-bold">
               {unassignedSOs.length + unassignedPickups.length}
             </span>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
           
           <div>
             <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Deliveries ({unassignedSOs.length})</h3>
             <div className="space-y-2">
               {unassignedSOs.length === 0 && <p className="text-sm text-slate-400">All deliveries assigned.</p>}
               {unassignedSOs.map(so => (
                 <div key={so.id} className="border border-slate-200 rounded p-3 text-sm flex justify-between items-center bg-white hover:border-indigo-300 transition-colors group">
                    <div>
                      <div className="font-medium text-slate-900">{so.soNumber}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[150px]">{so.clientName}</div>
                    </div>
                    <button 
                      onClick={() => handleAddStop('Delivery', so.soNumber)}
                      className="p-1.5 bg-indigo-50 text-indigo-600 rounded hover:bg-indigo-100 transition-colors"
                      title="Add to active draft"
                    >
                       <Plus className="h-4 w-4" />
                    </button>
                 </div>
               ))}
             </div>
           </div>

           <div>
             <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Pickups ({unassignedPickups.length})</h3>
             <div className="space-y-2">
               {unassignedPickups.length === 0 && <p className="text-sm text-slate-400">All pickups assigned.</p>}
               {unassignedPickups.map(pt => (
                 <div key={pt.id} className="border border-slate-200 rounded p-3 text-sm flex justify-between items-center bg-white hover:border-indigo-300 transition-colors group">
                    <div>
                      <div className="font-medium text-slate-900">{pt.productName}</div>
                      <div className="text-xs text-slate-500">{pt.sourceRecordId || 'Refill Task'}</div>
                    </div>
                    <button 
                      onClick={() => handleAddStop('Pickup', pt.id)}
                      className="p-1.5 bg-indigo-50 text-indigo-600 rounded hover:bg-indigo-100 transition-colors"
                      title="Add to active draft"
                    >
                       <Plus className="h-4 w-4" />
                    </button>
                 </div>
               ))}
             </div>
           </div>
        </div>
      </div>

      {/* Right: Draft Routes Builder */}
      <div className="w-full flex-1 bg-slate-50 rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        
        {/* Top Header & Auto-Plan */}
        <div className="p-4 border-b border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Route className="h-4 w-4" /> Route Planner
            </h2>
            <p className="text-xs text-slate-500 mt-1">Configure multiple delivery trips before dispatching.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleAutoPlan} className="btn bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-100 text-sm h-9">
               <Zap className="h-4 w-4 mr-2" /> Auto-Plan Routes
            </button>
            <button onClick={handleDispatchAll} className="btn btn-primary text-sm h-9">
               <CheckCircle2 className="h-4 w-4 mr-2" /> Dispatch All Valid
            </button>
          </div>
        </div>

        {/* Draft Tabs */}
        <div className="bg-white border-b border-slate-200 flex overflow-x-auto padding-x relative z-10">
           {drafts.map((d, i) => {
              const isActive = d.id === activeDraftId;
              const title = d.driverName ? `Route ${i+1}: ${d.driverName}` : `Draft Route ${i+1}`;
              return (
                 <button 
                   key={d.id}
                   onClick={() => setActiveDraftId(d.id)}
                   className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                     isActive ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                   }`}
                 >
                   {title}
                   <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100'}`}>
                     {d.stops.length}
                   </span>
                 </button>
              );
           })}
           <button 
             onClick={() => {
                const newId = `draft-${Date.now()}`;
                setDrafts([...drafts, { id: newId, vehicleId: '', driverName: '', stops: [] }]);
                setActiveDraftId(newId);
             }}
             className="px-4 py-3 text-sm font-medium text-slate-500 hover:text-slate-800 flex items-center"
           >
             <Plus className="h-4 w-4 mr-1" /> New Route
           </button>
        </div>

        {/* Active Draft Content */}
        {activeDraft ? (
           <div className="flex-1 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-slate-100 bg-white flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assign Asset / Vehicle</label>
                  <select 
                    className="input w-full" 
                    value={activeDraft.vehicleId} 
                    onChange={e => {
                       const newDrafts = [...drafts];
                       const target = newDrafts.find(d => d.id === activeDraftId);
                       if(target) target.vehicleId = e.target.value;
                       setDrafts(newDrafts);
                    }}
                  >
                    <option value="">Select an available vehicle...</option>
                    {vehicles.filter(v => v.status === 'Idle' || drafts.some(d => d.vehicleId === v.id)).map(v => {
                       const assignedToOther = drafts.find(d => d.vehicleId === v.id && d.id !== activeDraftId);
                       return (
                         <option key={v.id} value={v.id} disabled={!!assignedToOther}>
                           {v.name} ({v.type}) {assignedToOther ? ` - Assigned to ${assignedToOther.driverName || 'another route'}` : ''}
                         </option>
                       );
                    })}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assign Driver</label>
                  <input 
                    type="text" 
                    className="input w-full" 
                    placeholder="Enter driver name..." 
                    value={activeDraft.driverName} 
                    onChange={e => {
                       const newDrafts = [...drafts];
                       const target = newDrafts.find(d => d.id === activeDraftId);
                       if(target) target.driverName = e.target.value;
                       setDrafts(newDrafts);
                    }} 
                  />
                </div>
             </div>

             <div className="flex-1 p-6 overflow-y-auto">
               {activeDraft.stops.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                   <div className="w-16 h-16 bg-white border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-4">
                      <Route className="h-6 w-6 text-slate-300" />
                   </div>
                   Click &quot;+&quot; on unassigned items to add them to this route.
                 </div>
               ) : (
                 <div className="space-y-4 relative max-w-2xl mx-auto">
                    <div className="absolute top-4 bottom-4 left-[27px] w-0.5 bg-indigo-100"></div>
                    {activeDraft.stops.map((stop, idx) => (
                      <div key={idx} className="relative z-10 flex gap-4 items-start">
                         <div className={`w-14 shrink-0 flex flex-col items-center pt-2`}>
                            <div className="text-xs font-bold text-slate-400 mb-1">#{idx+1}</div>
                            <div className={`h-4 w-4 rounded-full border-[3px] border-white ring-1 ring-slate-300 ${stop.type === 'Delivery' ? 'bg-indigo-500' : 'bg-amber-500'}`}></div>
                         </div>
                         <div className="flex-1 bg-white border border-slate-200 rounded-lg p-4 shadow-sm relative group hover:border-indigo-300 hover:shadow-md transition-all">
                            <button 
                              onClick={() => handleRemoveStop(activeDraft.id, idx)} 
                              className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-red-500 bg-white opacity-0 group-hover:opacity-100 transition-opacity rounded-md"
                              title="Remove and unassign"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${stop.type === 'Delivery' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'}`}>
                                {stop.type}
                              </span>
                              <span className="font-mono text-sm font-medium text-slate-900">{stop.relatedRecordId}</span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3 mt-3">
                               <div>
                                 <label className="block text-[10px] uppercase text-slate-500 mb-0.5 font-semibold">Location</label>
                                 <input type="text" className="input w-full h-8 text-sm px-2" value={stop.address} onChange={(e) => {
                                   const newDrafts = [...drafts];
                                   newDrafts.find(d=>d.id===activeDraftId)!.stops[idx].address = e.target.value;
                                   setDrafts(newDrafts);
                                 }} />
                               </div>
                               <div>
                                 <label className="block text-[10px] uppercase text-slate-500 mb-0.5 font-semibold">Expected Arrival</label>
                                 <input type="datetime-local" className="input w-full h-8 text-sm px-2" value={stop.expectedTime} onChange={(e) => {
                                   const newDrafts = [...drafts];
                                   newDrafts.find(d=>d.id===activeDraftId)!.stops[idx].expectedTime = e.target.value;
                                   setDrafts(newDrafts);
                                 }} />
                               </div>
                            </div>
                         </div>
                      </div>
                    ))}
                 </div>
               )}
             </div>

             {/* Footer Actions for Draft */}
             <div className="p-4 border-t border-slate-200 bg-white flex justify-between items-center">
                <p className="text-xs text-slate-500">Route has {activeDraft.stops.length} stops configured.</p>
                <div className="flex items-center gap-2">
                   {drafts.length > 1 && (
                     <button 
                       onClick={() => setDrafts(drafts.filter(d => d.id !== activeDraftId))}
                       className="btn text-red-600 hover:bg-red-50 text-sm h-9 px-3"
                     >
                       Delete Draft
                     </button>
                   )}
                   <button 
                     onClick={handleDispatchActive} 
                     disabled={activeDraft.stops.length === 0}
                     className="btn bg-slate-900 hover:bg-slate-800 text-white text-sm h-9 px-4 disabled:opacity-50"
                   >
                      Dispatch This Route
                   </button>
                </div>
             </div>
           </div>
        ) : null}
      </div>
    </div>
  );
}
