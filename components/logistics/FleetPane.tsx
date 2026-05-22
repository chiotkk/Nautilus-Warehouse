'use client';

import { useStore } from '@/lib/store';
import { Truck, Thermometer, Box, Zap, Settings } from 'lucide-react';
import { useState } from 'react';

export default function FleetPane() {
  const { vehicles, addVehicle, updateVehicleStatus } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'Freezer/Chiller' | 'Temperature-Control Tank'>('Freezer/Chiller');

  const handleAdd = () => {
    if (newName.trim()) {
      addVehicle({ name: newName, type: newType });
      setNewName('');
      setShowAdd(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <h2 className="font-semibold text-slate-800">Fleet Roster</h2>
        <button onClick={() => setShowAdd(!showAdd)} className="btn btn-primary text-sm h-8">
          {showAdd ? 'Cancel' : 'Add Vehicle'}
        </button>
      </div>

      {showAdd && (
        <div className="p-5 bg-indigo-50/50 border-b border-indigo-100 flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-indigo-900 mb-1">Vehicle Identifier / Plate</label>
            <input 
              type="text" 
              className="input w-full" 
              placeholder="e.g. TRK-9924"
              value={newName}
              onChange={e => setNewName(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-indigo-900 mb-1">Equipment Type</label>
            <select 
              className="input w-full"
              value={newType}
              onChange={e => setNewType(e.target.value as any)}
            >
              <option value="Freezer/Chiller">Freezer/Chiller (Processed/Frozen)</option>
              <option value="Temperature-Control Tank">Temperature-Control Tank (Live Stock)</option>
            </select>
          </div>
          <button onClick={handleAdd} className="btn bg-indigo-600 hover:bg-indigo-700 text-white h-10">
            Register Asset
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 overflow-y-auto">
        {vehicles.map(v => (
          <div key={v.id} className="border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-900">{v.name}</h3>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 inline-flex mt-1 items-center gap-1">
                  {v.type === 'Freezer/Chiller' ? <Thermometer className="h-3 w-3" /> : <Box className="h-3 w-3" />}
                  {v.type}
                </span>
              </div>
              <div>
                <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md ${
                  v.status === 'Idle' ? 'bg-slate-100 text-slate-500' :
                  v.status === 'En Route' ? 'bg-emerald-100 text-emerald-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {v.status}
                </span>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Asset ID: {v.id.toUpperCase()}</span>
              {v.status === 'Idle' ? (
                <button 
                  onClick={() => updateVehicleStatus(v.id, 'Maintenance')}
                  className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1"
                >
                  <Settings className="h-3 w-3" /> Flag Maintenance
                </button>
              ) : v.status === 'Maintenance' ? (
                <button 
                  onClick={() => updateVehicleStatus(v.id, 'Idle')}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1"
                >
                  <Zap className="h-3 w-3" /> Mark Ready
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
