'use client';

import { useStore } from '@/lib/store';
import { MapPin, Navigation, Clock, AlertTriangle, CheckCircle2, ChevronRight, PlayCircle, Siren, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { format, formatDistanceToNow, isPast } from 'date-fns';

export default function TrackingPane() {
  const { trips, vehicles, advanceTripStop, reportDelay } = useStore();
  
  const activeTrips = trips.filter(t => t.status === 'In Progress' || t.status === 'Scheduled');
  const [selectedTripId, setSelectedTripId] = useState<string>(activeTrips[0]?.id || '');

  const trip = trips.find(t => t.id === selectedTripId);
  const vehicle = trip ? vehicles.find(v => v.id === trip.vehicleId) : null;

  return (
    <div className="flex flex-col md:flex-row h-full gap-6">
      {/* Active Trip Sidebar */}
      <div className="w-full md:w-[320px] bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden shrink-0">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="font-semibold text-slate-800">Active Field Trips</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {activeTrips.length === 0 ? (
             <div className="text-center text-slate-400 text-sm mt-10 p-4">No trips currently en route.</div>
          ) : activeTrips.map(t => {
            const v = vehicles.find(x => x.id === t.vehicleId);
            const totalStops = t.stops.length;
            const completed = t.stops.filter(s => s.status === 'Completed').length;
            const isDelayed = t.stops.some(s => s.isDelayed && s.status !== 'Completed');

            return (
              <div 
                key={t.id} 
                onClick={() => setSelectedTripId(t.id)}
                className={`border rounded-lg p-3 cursor-pointer transition-all ${
                  selectedTripId === t.id ? 'border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/30' : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                   <div className="font-medium text-slate-900 text-sm">{v?.name || t.vehicleId}</div>
                   {isDelayed ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                        <AlertTriangle className="h-3 w-3" /> Delayed
                      </span>
                   ) : t.status === 'Scheduled' ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        <Clock className="h-3 w-3" /> Scheduled
                      </span>
                   ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        <Navigation className="h-3 w-3" /> Ontime
                      </span>
                   )}
                </div>
                <div className="text-xs text-slate-500 flex justify-between items-center">
                   <span>Driver: {t.driverName}</span>
                   <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{completed} / {totalStops} stops</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Tracking View */}
      {trip && vehicle ? (
        <div className="w-full flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden relative">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div>
               <h2 className="font-semibold text-slate-800 flex items-center gap-2 text-lg">
                 {trip.status === 'Scheduled' ? 'Upcoming Run:' : 'Current Run:'} {vehicle.name} <span className="text-slate-400 font-normal">|</span> {trip.driverName}
               </h2>
               <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                 <span>
                   {trip.status === 'Scheduled' ? 'Scheduled for:' : 'Started:'} {format(new Date(trip.startTime), 'p')}
                 </span>
                 <span>•</span>
                 <span>{trip.stops.length} Total Waypoints</span>
               </div>
            </div>
            {/* Simulation controls to play through delays */}
            <div className="flex gap-2">
               <button onClick={() => reportDelay(trip.id, trip.stops[trip.currentStopIndex]?.id, 15)} className="btn bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 text-xs h-8 px-3">
                 <Siren className="h-3 w-3 mr-1.5" /> Inject +15m Traffic Delay
               </button>
               <button onClick={() => advanceTripStop(trip.id)} className="btn btn-primary text-xs h-8 px-3" disabled={trip.currentStopIndex >= trip.stops.length}>
                 <PlayCircle className="h-3 w-3 mr-1.5" /> Fast-Forward Stop Completion
               </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Live Map Mockup */}
            <div className="h-[250px] shrink-0 border-b border-slate-200 relative overflow-hidden flex items-center justify-center bg-[#f0f4f8]">
               {/* Abstract CSS City Map Grid pattern */}
               <div className="absolute inset-0 opacity-40 pointer-events-none" style={{
                 backgroundImage: `
                   linear-gradient(#e0e7ff 2px, transparent 2px),
                   linear-gradient(90deg, #e0e7ff 2px, transparent 2px),
                   linear-gradient(#cbd5e1 1px, transparent 1px),
                   linear-gradient(90deg, #cbd5e1 1px, transparent 1px)
                 `,
                 backgroundSize: '100px 100px, 100px 100px, 20px 20px, 20px 20px',
                 backgroundPosition: '-2px -2px, -2px -2px, -1px -1px, -1px -1px',
                 transform: 'perspective(500px) rotateX(30deg) scale(2) translateY(-10%)'
               }}></div>
               
               {/* Map "Terrain" Blobs */}
               <div className="absolute w-64 h-64 bg-emerald-200/40 rounded-full blur-3xl -top-10 -left-10"></div>
               <div className="absolute w-80 h-32 bg-blue-200/40 rounded-full blur-3xl top-20 right-0 transform -rotate-12"></div>
               
               {/* Map Nodes Layer */}
               <div className="z-10 w-full h-full relative max-w-2xl mx-auto">
                 {/* Fake SVG Path connecting nodes */}
                 <svg className="absolute inset-0 w-full h-full drop-shadow-sm" preserveAspectRatio="none">
                   <polyline 
                     points={trip.stops.map((_, i) => `${15 + (i * 25)}%, ${50 + (i % 2 === 0 ? -20 : 20)}%`).join(' ')} 
                     fill="none" 
                     stroke="#6366f1" 
                     strokeWidth="4" 
                     strokeDasharray="8 8"
                     strokeLinecap="round"
                     strokeLinejoin="round"
                   />
                 </svg>

                 {trip.stops.map((stop, idx) => {
                   const isCompleted = stop.status === 'Completed';
                   const isNext = idx === trip.currentStopIndex;
                   const posX = 15 + (idx * 25);
                   const posY = 50 + (idx % 2 === 0 ? -20 : 20);

                   return (
                     <div 
                        key={stop.id} 
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-in-out"
                        style={{ left: `${posX}%`, top: `${posY}%` }}
                     >
                       {/* Truck Marker (only shows on the next stop, mimicking movement) */}
                       {isNext && (
                          <div className="absolute -top-12 -left-4 animate-bounce z-20">
                            <div className="bg-indigo-600 rounded-lg p-2 flex items-center justify-center shadow-lg relative border-2 border-white">
                               <Navigation className="h-5 w-5 text-white fill-current transform rotate-45" />
                               <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-indigo-600"></div>
                            </div>
                          </div>
                       )}
                       
                       {/* Node Marker */}
                       <div className={`h-5 w-5 rounded-full border-[3px] shadow flex items-center justify-center z-10 relative ${
                          isCompleted ? 'bg-indigo-500 border-white' : 
                          isNext ? 'bg-white border-indigo-500 ring-4 ring-indigo-200' : 
                          'bg-white border-slate-400'
                       }`}>
                       </div>
                       <div className="absolute top-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-white px-2 py-1 rounded shadow-md text-[10px] font-bold text-slate-700 border border-slate-200/50">
                         {stop.relatedRecordId}
                       </div>
                     </div>
                   );
                 })}
               </div>
               
               {/* Overlay Status */}
               <div className="absolute top-4 left-4 bg-white/95 backdrop-blur border border-slate-200 shadow-sm rounded-lg py-1.5 px-3 text-xs font-bold tracking-wide text-slate-700 flex items-center gap-2">
                 <div className="flex h-2 w-2 relative">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                 </div>
                 LIVE TELEMETRY
               </div>
            </div>             {/* Timeline View */}
            <div className="flex-1 bg-slate-50 p-6">
              <div className="max-w-2xl mx-auto space-y-0 relative">
               
               {trip.stops.map((stop, idx) => {
                 const isCompleted = stop.status === 'Completed';
                 const isNext = idx === trip.currentStopIndex;
                 const isFuture = idx > trip.currentStopIndex;
                 const expectedDate = new Date(stop.expectedTime);

                 return (
                   <div key={stop.id} className="relative flex gap-6 pb-8">
                     {/* Connecting Line */}
                     {idx < trip.stops.length - 1 && (
                        <div className={`absolute left-3 top-8 bottom-0 w-0.5 -ml-px ${
                          isCompleted ? 'bg-indigo-500' : 'bg-slate-200'
                        }`} />
                     )}
                     
                     {/* Stop Marker */}
                     <div className="relative z-10 w-6 flex flex-col items-center mt-1">
                        <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border-2 ${
                           isCompleted ? 'bg-indigo-500 border-indigo-500 text-white' : 
                           isNext ? 'bg-white border-indigo-500 ring-4 ring-indigo-50' : 
                           'bg-white border-slate-300'
                        }`}>
                           {isCompleted ? <CheckCircle2 className="h-3.5 w-3.5" /> : (
                             <div className={`h-2.5 w-2.5 rounded-full ${isNext ? 'bg-indigo-500' : 'bg-slate-300'}`} />
                           )}
                        </div>
                     </div>

                     {/* Stop Details */}
                     <div className={`flex-1 rounded-xl p-4 border transition-all ${
                        isNext ? 'bg-white border-indigo-200 shadow-md ring-1 ring-indigo-50 scale-[1.02] transform' : 
                        isCompleted ? 'bg-slate-50 border-slate-200 opacity-60' : 
                        'bg-white border-slate-200'
                     }`}>
                        <div className="flex justify-between items-start mb-1">
                           <div className="flex items-center gap-2">
                             <div className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                               stop.type === 'Delivery' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                             }`}>
                               {stop.type === 'Pickup' ? <ArrowRight className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                               {stop.type}
                             </div>
                             {isNext && (
                                <span className="-ml-1 bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm animate-pulse">
                                  ACTIVE EN ROUTE
                                </span>
                             )}
                           </div>
                           <div className="text-right">
                             <div className={`text-sm font-bold flex items-center gap-1.5 justify-end ${stop.isDelayed ? 'text-red-600' : 'text-slate-900'}`}>
                               <Clock className={`h-3.5 w-3.5 ${stop.isDelayed ? 'text-red-500' : 'text-slate-400'}`} /> 
                               {format(expectedDate, 'h:mm a')}
                             </div>
                             {stop.isDelayed && (
                               <div className="text-xs text-red-500 font-medium">+{stop.delayMinutes}m delay</div>
                             )}
                           </div>
                        </div>
                        
                        <h3 className={`font-semibold mt-2 ${isNext ? 'text-slate-900 text-base' : 'text-slate-700 text-sm'}`}>
                          {stop.address}
                        </h3>
                        <p className="text-slate-500 text-xs mt-1 font-mono">Record REF: {stop.relatedRecordId}</p>

                        {isCompleted && stop.actualTime && (
                          <div className="mt-3 pt-3 border-t border-slate-200/60 text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                             <CheckCircle2 className="h-3.5 w-3.5" /> 
                             Arrived at {format(new Date(stop.actualTime), 'h:mm a')}
                          </div>
                        )}
                        
                        {stop.isDelayed && !isCompleted && (
                          <div className="mt-3 bg-red-50 border border-red-100 p-2 rounded flex gap-2 items-start">
                             <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                             <div>
                               <div className="text-xs font-bold text-red-700">Cascading Delay Detected</div>
                               <div className="text-[10px] text-red-600 mt-0.5">Remediation action advised. Supplier/Client may require notification of ETA slip.</div>
                             </div>
                          </div>
                        )}
                     </div>
                   </div>
                 );
               })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-500 bg-slate-50/50">
           <Navigation className="h-10 w-10 text-slate-300 mb-3" />
           <p>Select an active trip from the sidebar to view live transit location.</p>
        </div>
      )}
    </div>
  );
}
