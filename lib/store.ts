import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Category = 'Live Seafood' | 'Frozen Products' | 'Chilled Products' | 'Dry Goods';

export interface Batch {
  id: string; // Unique ID
  batchNumber: string; // Visible batch ID
  category: Category;
  supplier: string;
  productName: string;
  locationId: string; // Tank partition / Pallet ID
  initialQuantity: number;
  currentQuantity: number;
  barcode: string; // Generated barcode for the partition/pallet
  status: 'Pending Verification' | 'Active' | 'Depleted';
  createdAt: string;
  sourceBatchId?: string; // Reference to the parent batch if processed
}

export interface ProcessedGood {
  id: string;
  outputBatchId: string; // The batch this item belongs to
  productName: string;
  weight: number;
  instanceBarcode: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  clientName: string;
  expectedDeliveryDate: string;
  status: 'Pending' | 'Converted' | 'Cancelled';
  items: OrderItem[];
  createdAt: string;
}

export interface SalesOrder {
  id: string;
  soNumber: string;
  poId: string;
  clientName: string;
  expectedDeliveryDate: string;
  status: 'Pending Fulfilment' | 'Fulfilled' | 'Cancelled';
  items: OrderItem[];
  createdAt: string;
}

export interface ProductionTask {
  id: string;
  productName: string;
  quantityRequired: number;
  status: 'Pending' | 'In Progress' | 'Completed';
  sourceRecordId?: string;
  createdAt: string;
  selectedBatchId?: string;
  outputSku?: string;
  outputQuantity?: number;
  outputLocation?: string;
  instructions?: string;
}

export interface ProcurementTask {
  id: string;
  productName: string;
  quantityRequired: number;
  status: 'Pending' | 'Ordered' | 'Received';
  sourceRecordId?: string;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  name: string;
  type: 'Freezer/Chiller' | 'Temperature-Control Tank';
  status: 'Idle' | 'En Route' | 'Maintenance';
}

export interface TripStop {
  id: string;
  type: 'Delivery' | 'Pickup';
  relatedRecordId: string; // SO number or Procure Task ID
  address: string;
  expectedTime: string; // ISO String
  actualTime?: string;
  status: 'Pending' | 'Completed' | 'Delayed';
  isDelayed: boolean;
  delayMinutes: number;
}

export interface Trip {
  id: string;
  vehicleId: string;
  driverName: string;
  status: 'Scheduled' | 'In Progress' | 'Completed';
  stops: TripStop[];
  startTime: string; // ISO Date String
  currentStopIndex: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: 'Ingestion_Pending' | 'Ingestion_Verified' | 'Processing_Taken' | 'Processing_Completed' | 'Manual_Adjustment' | 'Sales_PO_Created' | 'Sales_SO_Converted';
  entityType: 'Batch' | 'ProcessedGood' | 'PurchaseOrder' | 'SalesOrder';
  entityId: string;
  details: string;
  user: string;
}

interface AppState {
  batches: Batch[];
  processedGoods: ProcessedGood[];
  purchaseOrders: PurchaseOrder[];
  salesOrders: SalesOrder[];
  productionTasks: ProductionTask[];
  procurementTasks: ProcurementTask[];
  auditLogs: AuditLog[];
  parLevels: Record<string, number>;
  vehicles: Vehicle[];
  trips: Trip[];
  
  ingestBatch: (batch: Omit<Batch, 'id' | 'createdAt' | 'status'>, user: string) => void;
  verifyBatch: (id: string, user: string) => void;
  consumeBatch: (batchId: string, quantity: number, user: string) => void;
  createProcessedGoods: (goods: Omit<ProcessedGood, 'id' | 'createdAt'>[], user: string, sourceBatchId?: string) => void;
  addAuditLog: (log: Omit<AuditLog, 'id' | 'timestamp'>) => void;
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber' | 'status' | 'createdAt'>, user: string) => void;
  convertPoToSo: (poId: string, user: string) => void;
  addProductionTask: (task: Omit<ProductionTask, 'id' | 'createdAt' | 'status'>, user: string) => void;
  updateProductionTaskStatus: (id: string, status: ProductionTask['status'], user: string) => void;
  updateProductionTask: (id: string, updates: Partial<ProductionTask>, user: string) => void;
  addProcurementTask: (task: Omit<ProcurementTask, 'id' | 'createdAt' | 'status'>, user: string) => void;
  updateProcurementTaskStatus: (id: string, status: ProcurementTask['status'], user: string) => void;
  updateParLevel: (productName: string, level: number, user: string) => void;
  evaluateParLevelsToTasks: (user: string) => void;

  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'status'>) => void;
  updateVehicleStatus: (id: string, status: Vehicle['status']) => void;
  createTrip: (trip: Omit<Trip, 'id' | 'status' | 'currentStopIndex'>) => void;
  updateTripStatus: (tripId: string, status: Trip['status']) => void;
  advanceTripStop: (tripId: string) => void;
  reportDelay: (tripId: string, stopId: string, delayMinutes: number) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

const MOCK_DATE = new Date().toISOString();

const generateMockGoods = (): ProcessedGood[] => {
  const goods: ProcessedGood[] = [];
  const add = (batchId: string, count: number, name: string, baseWeight: number, timeShift: number) => {
     for(let i=1; i<=count; i++) {
        goods.push({
           id: `pg_${batchId}_${i}`,
           outputBatchId: batchId,
           productName: name,
           weight: Number((baseWeight + Math.random() * 0.3).toFixed(2)),
           instanceBarcode: `PRD-${name.split(' ')[0].toUpperCase()}-${batchId.replace('b_', '')}-item${i}`,
           createdAt: new Date(Date.now() - timeShift).toISOString()
        });
     }
  };
  add('b_legs_b1', 30, 'King Crab Legs', 1.0, 43100000);
  add('b_meat_b1', 30, 'Crab Meat', 0.6, 43100000);
  add('b_legs_b5', 50, 'King Crab Legs', 1.0, 21600000);
  add('b_meat_b5', 50, 'Crab Meat', 0.6, 21600000);
  return goods;
};

const initialBatches: Batch[] = [
  {
    id: 'b1',
    batchNumber: 'DO-184920-44',
    category: 'Live Seafood',
    supplier: 'Pacific Catch Co.',
    productName: 'Alaskan King Crab (Live)',
    locationId: 'TANK-102',
    initialQuantity: 150,
    currentQuantity: 120, // 30 consumed
    barcode: 'LS-DO-184920-44',
    status: 'Active',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'b2',
    batchNumber: 'DO-847291-12',
    category: 'Frozen Products',
    supplier: 'Nordic Deep',
    productName: 'Premium Atlantic Salmon',
    locationId: 'PALLET-FZ-45',
    initialQuantity: 500,
    currentQuantity: 500,
    barcode: 'FZ-DO-847291-12',
    status: 'Active',
    createdAt: MOCK_DATE
  },
  {
    id: 'b3',
    batchNumber: 'DO-238491-03',
    category: 'Chilled Products',
    supplier: 'Local Harvesters',
    productName: 'Fresh Oysters (Dozen)',
    locationId: 'AREA-03',
    initialQuantity: 200,
    currentQuantity: 200,
    barcode: 'OT-DO-238491-03',
    status: 'Pending Verification',
    createdAt: Math.random() > -1 ? new Date(Date.now() - 3600000).toISOString() : MOCK_DATE // fixed predictable diff
  },
  {
    id: 'b4',
    batchNumber: 'DO-938210-99',
    category: 'Dry Goods',
    supplier: 'Seaweed & Co.',
    productName: 'Dried Kombu Pack',
    locationId: 'AREA-12',
    initialQuantity: 1000,
    currentQuantity: 850,
    barcode: 'OT-DO-938210-99',
    status: 'Active',
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: 'b5',
    batchNumber: 'DO-184920-45',
    category: 'Live Seafood',
    supplier: 'Pacific Catch Co.',
    productName: 'Alaskan King Crab (Live)',
    locationId: 'TANK-103',
    initialQuantity: 100,
    currentQuantity: 50, // 50 consumed
    barcode: 'LS-DO-184920-45',
    status: 'Active',
    createdAt: new Date(Date.now() - 43200000).toISOString()
  },
  // --- Processed Outputs From b1 (30 units consumed) ---
  {
    id: 'b_legs_b1',
    batchNumber: 'PRD-184920-44-LEGS',
    category: 'Chilled Products',
    supplier: 'Internal Production',
    productName: 'King Crab Legs',
    locationId: 'AREA-05-CHILL',
    initialQuantity: 30, // 30 legs batches
    currentQuantity: 30,
    barcode: 'PRD-LEGS-b1',
    status: 'Active',
    createdAt: new Date(Date.now() - 43100000).toISOString(),
    sourceBatchId: 'b1'
  },
  {
    id: 'b_meat_b1',
    batchNumber: 'PRD-184920-44-MEAT',
    category: 'Frozen Products',
    supplier: 'Internal Production',
    productName: 'Crab Meat',
    locationId: 'PALLET-FZ-12',
    initialQuantity: 30,
    currentQuantity: 30,
    barcode: 'PRD-MEAT-b1',
    status: 'Active',
    createdAt: new Date(Date.now() - 43100000).toISOString(),
    sourceBatchId: 'b1'
  },
  // --- Processed Outputs From b5 (50 units consumed) ---
  {
    id: 'b_legs_b5',
    batchNumber: 'PRD-184920-45-LEGS',
    category: 'Chilled Products',
    supplier: 'Internal Production',
    productName: 'King Crab Legs',
    locationId: 'AREA-06-CHILL',
    initialQuantity: 50,
    currentQuantity: 50,
    barcode: 'PRD-LEGS-b5',
    status: 'Active',
    createdAt: new Date(Date.now() - 21600000).toISOString(),
    sourceBatchId: 'b5'
  },
  {
    id: 'b_meat_b5',
    batchNumber: 'PRD-184920-45-MEAT',
    category: 'Frozen Products',
    supplier: 'Internal Production',
    productName: 'Crab Meat',
    locationId: 'PALLET-FZ-14',
    initialQuantity: 50,
    currentQuantity: 50,
    barcode: 'PRD-MEAT-b5',
    status: 'Active',
    createdAt: new Date(Date.now() - 21600000).toISOString(),
    sourceBatchId: 'b5'
  }
];

const initialGoods = generateMockGoods();

const initialPOs: PurchaseOrder[] = [
  {
    id: 'po1',
    poNumber: 'PO-2026-001',
    clientName: 'Oceania Dining Group',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    status: 'Converted',
    items: [{ id: 'item1', productName: 'King Crab Legs', quantity: 20 }],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'po2',
    poNumber: 'PO-2026-002',
    clientName: 'Seaside Markets',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    status: 'Pending',
    items: [
       { id: 'item2', productName: 'Alaskan King Crab (Live)', quantity: 50 },
       { id: 'item3', productName: 'Premium Atlantic Salmon', quantity: 150 }
    ],
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'po3',
    poNumber: 'PO-2026-003',
    clientName: 'Global Distributors Inc',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 10).toISOString().split('T')[0],
    status: 'Pending',
    items: [
       { id: 'item4', productName: 'Premium Atlantic Salmon', quantity: 1000 },
       { id: 'item5', productName: 'King Crab Legs', quantity: 50 }
    ],
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString() // Short on Salmon, enough Crab
  },
  {
    id: 'po4',
    poNumber: 'PO-2026-004',
    clientName: 'Local Fresh Seafood Hub',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    status: 'Converted',
    items: [{ id: 'item6', productName: 'Crab Meat', quantity: 10 }],
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString() // Has enough
  },
  {
    id: 'po5',
    poNumber: 'PO-2026-005',
    clientName: 'Gourmet Express',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
    status: 'Converted',
    items: [
       { id: 'item7', productName: 'Fresh Oysters (Dozen)', quantity: 300 },
       { id: 'item8', productName: 'Crab Meat', quantity: 100 }
    ],
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString() // Short on Oysters, short on Crab Meat
  },
  {
    id: 'po6',
    poNumber: 'PO-2026-006',
    clientName: 'Sushi Master Chain',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 4).toISOString().split('T')[0],
    status: 'Pending',
    items: [
       { id: 'item9', productName: 'Dried Kombu Pack', quantity: 100 },
       { id: 'item10', productName: 'Alaskan King Crab (Live)', quantity: 20 }
    ],
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString() // Fully available
  }
];

const initialSOs: SalesOrder[] = [
  {
    id: 'so1',
    soNumber: 'SO-2026-1001',
    poId: 'po1',
    clientName: 'Oceania Dining Group',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item1', productName: 'King Crab Legs', quantity: 20 }], // We have enough active inventory
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: 'so2',
    soNumber: 'SO-2026-1002',
    poId: 'po4',
    clientName: 'Local Fresh Seafood Hub',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item6', productName: 'Crab Meat', quantity: 10 }],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'so3',
    soNumber: 'SO-2026-1003',
    poId: 'po5',
    clientName: 'Gourmet Express',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [
       { id: 'item7', productName: 'Fresh Oysters (Dozen)', quantity: 300 },
       { id: 'item8', productName: 'Crab Meat', quantity: 100 }
    ],
    createdAt: new Date(Date.now() - 43200000).toISOString()
  },
  {
    id: 'so4',
    soNumber: 'SO-2026-1004',
    poId: 'po6',
    clientName: 'Sunrise Sushi House',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 1).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item9', productName: 'Premium Atlantic Salmon', quantity: 50 }],
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: 'so5',
    soNumber: 'SO-2026-1005',
    poId: 'po7',
    clientName: 'Marina Bay Dining',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 1).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item10', productName: 'Alaskan King Crab (Live)', quantity: 15 }],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'so6',
    soNumber: 'SO-2026-1006',
    poId: 'po8',
    clientName: 'East Coast Grub',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 1).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item11', productName: 'Dried Kombu Pack', quantity: 200 }],
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'so7',
    soNumber: 'SO-2026-1007',
    poId: 'po9',
    clientName: 'Orchard Central Kitchen',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item12', productName: 'Fresh Oysters (Dozen)', quantity: 50 }],
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
  },
  {
    id: 'so8',
    soNumber: 'SO-2026-1008',
    poId: 'po10',
    clientName: 'Sentosa Resorts F&B',
    expectedDeliveryDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    status: 'Pending Fulfilment',
    items: [{ id: 'item13', productName: 'King Crab Legs', quantity: 40 }],
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
  }
];

const initialProductionTasks: ProductionTask[] = [
  {
    id: 'pt1',
    productName: 'Crab Meat',
    quantityRequired: 20,
    status: 'Pending',
    sourceRecordId: 'SO-2026-1003',
    createdAt: new Date(Date.now() - 43200000).toISOString()
  },
  {
    id: 'pt2',
    productName: 'Premium Atlantic Salmon',
    quantityRequired: 150,
    status: 'Pending',
    sourceRecordId: 'Refill to Par',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  }
];

const initialProcurementTasks: ProcurementTask[] = [
  {
    id: 'prc1',
    productName: 'Fresh Oysters (Dozen)',
    quantityRequired: 100,
    status: 'Pending',
    sourceRecordId: 'SO-2026-1003',
    createdAt: new Date(Date.now() - 43200000).toISOString()
  }
];

const initialParLevels: Record<string, number> = {
  'King Crab Legs': 150,
  'Crab Meat': 100,
  'Alaskan King Crab (Live)': 100,
  'Premium Atlantic Salmon': 300,
  'Fresh Oysters (Dozen)': 200,
  'Dried Kombu Pack': 100
};

const initialVehicles: Vehicle[] = [
  { id: 'v1', name: 'FLT-001 (Chiller)', type: 'Freezer/Chiller', status: 'En Route' },
  { id: 'v2', name: 'FLT-002 (Tanker)', type: 'Temperature-Control Tank', status: 'Idle' },
  { id: 'v3', name: 'FLT-003 (Chiller)', type: 'Freezer/Chiller', status: 'Idle' },
  { id: 'v4', name: 'FLT-004 (Chiller)', type: 'Freezer/Chiller', status: 'Idle' },
  { id: 'v5', name: 'FLT-005 (Chiller)', type: 'Freezer/Chiller', status: 'Idle' },
];

const initialTrips: Trip[] = [
  {
    id: 't1',
    vehicleId: 'v1',
    driverName: 'Mike Johnson',
    status: 'In Progress',
    startTime: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    currentStopIndex: 0,
    stops: [
      {
        id: 'ts1',
        type: 'Pickup',
        relatedRecordId: 'Refill to Par',
        address: 'Pacific Catch Co. Hub',
        expectedTime: new Date(Date.now() + 1800000).toISOString(),
        status: 'Pending',
        isDelayed: true,
        delayMinutes: 25
      },
      {
        id: 'ts2',
        type: 'Delivery',
        relatedRecordId: 'SO-2026-1002',
        address: 'Seafood Express Central',
        expectedTime: new Date(Date.now() + 5400000).toISOString(),
        status: 'Pending',
        isDelayed: true,
        delayMinutes: 25
      },
      {
        id: 'ts3',
        type: 'Delivery',
        relatedRecordId: 'SO-2026-1003',
        address: 'Gourmet Express',
        expectedTime: new Date(Date.now() + 9000000).toISOString(), // 2.5 hours from now
        status: 'Pending',
        isDelayed: true,
        delayMinutes: 25
      }
    ]
  }
];

const generateDerivedAuditLogs = (batches: Batch[], goods: ProcessedGood[]): AuditLog[] => {
  const logs: AuditLog[] = [];
  
  // 1. Actions from batch ingestion
  batches.filter(b => !b.sourceBatchId).forEach((batch, index) => {
    // Ingestion Pending
    logs.push({
      id: `a_ingest_${batch.id}`,
      timestamp: new Date(new Date(batch.createdAt).getTime() - 1000 * 60).toISOString(), // 1 min before verified
      action: 'Ingestion_Pending',
      entityType: 'Batch',
      entityId: batch.id,
      details: `Uploaded DO for ${batch.initialQuantity}x ${batch.productName}`,
      user: ['System', 'Sarah Lee'][index % 2]
    });

    if (batch.status === 'Active' || batch.status === 'Depleted') {
      logs.push({
        id: `a_verify_${batch.id}`,
        timestamp: batch.createdAt,
        action: 'Ingestion_Verified',
        entityType: 'Batch',
        entityId: batch.id,
        details: `Verified ${batch.initialQuantity}x ${batch.productName} into ${batch.locationId}`,
        user: ['John Smith', 'Alex Chen'][index % 2]
      });
    }
    
    // Check if goods were consumed (Manual Adjustment) for non-processed things (like b4)
    if (batch.initialQuantity > batch.currentQuantity) {
      const consumedCount = batch.initialQuantity - batch.currentQuantity;
      // We will look at processed outputs to see if it was consumed for processing or just manually
      const derivedFromBatch = batches.find(b => b.sourceBatchId === batch.id);
      if (!derivedFromBatch) {
         logs.push({
           id: `a_manual_${batch.id}`,
           timestamp: new Date(new Date(batch.createdAt).getTime() + 1000 * 3600).toISOString(),
           action: 'Manual_Adjustment',
           entityType: 'Batch',
           entityId: batch.id,
           details: `Manually adjusted quantity by -${consumedCount} units`,
           user: 'John Smith'
         });
      }
    }
  });

  // 2. Actions from processing
  const processingEvents = new Set<string>();
  batches.filter(b => b.sourceBatchId).forEach(derivedBatch => {
    const parentBatch = batches.find(pb => pb.id === derivedBatch.sourceBatchId);
    if (!parentBatch) return;
    
    const eventKey = `${parentBatch.id}_${derivedBatch.createdAt}`;
    if (!processingEvents.has(eventKey)) {
      processingEvents.add(eventKey);
      
      // Calculate how many were consumed at this time
      // For demo, we assume the quantity matches one of the derived batches directly.
      logs.push({
        id: `a_process_${eventKey}`,
        timestamp: new Date(new Date(derivedBatch.createdAt).getTime() - 1000 * 60 * 5).toISOString(),
        action: 'Processing_Taken',
        entityType: 'Batch',
        entityId: parentBatch.id,
        details: `Consumed ${derivedBatch.initialQuantity} units from batch for processing`,
        user: 'Alex Chen'
      });
    }
  });
  
  // 3. Actions from processed goods creation
  goods.forEach((good, idx) => {
    // Creating thousands of logs could be slow, let's limit it to a few to demo the concept or group them? 
    // The previous implementation added one log per good.
    logs.push({
      id: `a_good_${good.id}`,
      timestamp: good.createdAt,
      action: 'Processing_Completed',
      entityType: 'ProcessedGood',
      entityId: good.id,
      details: `Created processed item: ${good.productName} (${good.weight}kg)`,
      user: 'John Smith'
    });
  });

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

const initialAuditLogs = generateDerivedAuditLogs(initialBatches, initialGoods);

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      batches: initialBatches,
      processedGoods: initialGoods,
      purchaseOrders: initialPOs,
      salesOrders: initialSOs,
      productionTasks: initialProductionTasks,
      procurementTasks: initialProcurementTasks,
      auditLogs: initialAuditLogs,
      parLevels: initialParLevels,
      vehicles: initialVehicles,
      trips: initialTrips,
      
      addAuditLog: (log) => set((state) => ({
        auditLogs: [{
          ...log,
          id: generateId(),
          timestamp: new Date().toISOString()
        }, ...state.auditLogs]
      })),

      ingestBatch: (batchData, user) => {
        const id = generateId();
        const newBatch: Batch = {
          ...batchData,
          id,
          status: 'Pending Verification',
          createdAt: new Date().toISOString()
        };
        
        set((state) => ({
          batches: [newBatch, ...state.batches]
        }));
        
        get().addAuditLog({
          action: 'Ingestion_Pending',
          entityType: 'Batch',
          entityId: id,
          details: `Uploaded DO for ${batchData.initialQuantity}x ${batchData.productName}`,
          user
        });
      },

      verifyBatch: (id, user) => {
        set((state) => ({
          batches: state.batches.map(b => b.id === id ? { ...b, status: 'Active' } : b)
        }));
        
        const batch = get().batches.find(b => b.id === id);
        if (batch) {
          get().addAuditLog({
            action: 'Ingestion_Verified',
            entityType: 'Batch',
            entityId: id,
            details: `Verified ${batch.initialQuantity}x ${batch.productName} into ${batch.locationId}`,
            user
          });
        }
      },

      consumeBatch: (batchId, quantity, user) => {
        set((state) => {
          return {
            batches: state.batches.map(b => {
              if (b.id === batchId) {
                const newQuantity = b.currentQuantity - quantity;
                return {
                  ...b,
                  currentQuantity: newQuantity,
                  status: newQuantity <= 0 ? 'Depleted' : b.status
                };
              }
              return b;
            })
          };
        });
        
        get().addAuditLog({
          action: 'Processing_Taken',
          entityType: 'Batch',
          entityId: batchId,
          details: `Consumed ${quantity} units from batch`,
          user
        });

        // Automatically trigger par evaluation upon stock depletion
        get().evaluateParLevelsToTasks('System');
      },

      createProcessedGoods: (goods, user, sourceBatchId) => {
        const newGoods = goods.map(g => ({
          ...g,
          id: generateId(),
          createdAt: new Date().toISOString()
        }));
        
        // Find parent batch if needed
        const parentBatch = sourceBatchId ? get().batches.find(b => b.id === sourceBatchId) : undefined;
        
        // Group new goods to build a Batch if this was from production
        const outputBatchId = goods[0]?.outputBatchId; // We passed exactly one ID from ProductionView
        let newBatches: Batch[] = [];
        
        if (outputBatchId && parentBatch) {
            newBatches.push({
              id: outputBatchId,
              batchNumber: `PRD-${parentBatch.batchNumber}-PR`,
              category: 'Frozen Products',
              supplier: 'Internal Production',
              productName: goods[0].productName,
              locationId: `PALLET-FZ-${Math.floor(Math.random() * 1000)}`,
              initialQuantity: goods.length,
              currentQuantity: goods.length,
              barcode: `PRD-${Date.now()}`,
              status: 'Active',
              createdAt: new Date().toISOString(),
              sourceBatchId: sourceBatchId,
            });
        }
        
        set((state) => ({
          processedGoods: [...newGoods, ...state.processedGoods],
          batches: [...newBatches, ...state.batches]
        }));
        
        newGoods.forEach(g => {
          get().addAuditLog({
            action: 'Processing_Completed',
            entityType: 'ProcessedGood',
            entityId: g.id,
            details: `Created processed item: ${g.productName} (${g.weight}kg)`,
            user
          });
        });
      },

      createPurchaseOrder: (poData, user) => {
        const id = generateId();
        const poNumber = `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const newPo: PurchaseOrder = {
          ...poData,
          id,
          poNumber,
          status: 'Pending',
          createdAt: new Date().toISOString()
        };
        
        set(state => ({ purchaseOrders: [newPo, ...state.purchaseOrders] }));
        
        get().addAuditLog({
          action: 'Sales_PO_Created',
          entityType: 'PurchaseOrder',
          entityId: id,
          details: `Created PO ${poNumber} for ${newPo.clientName}`,
          user
        });
      },

      convertPoToSo: (poId, user) => {
        let createdSo: SalesOrder | null = null;
        let matchedPo: PurchaseOrder | null = null;
        
        set(state => {
           const po = state.purchaseOrders.find(p => p.id === poId);
           if (!po || po.status === 'Converted') return state;
           matchedPo = po;

           const soId = generateId();
           const soNumber = `SO-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
           createdSo = {
              id: soId,
              soNumber: soNumber,
              poId: po.id,
              clientName: po.clientName,
              expectedDeliveryDate: po.expectedDeliveryDate,
              status: 'Pending Fulfilment',
              items: po.items,
              createdAt: new Date().toISOString()
           };

           const newTasksProcess: ProductionTask[] = [];
           const newTasksProcure: ProcurementTask[] = [];

           createdSo.items.forEach(item => {
              const available = state.batches
                 .filter(b => b.productName === item.productName && b.status !== 'Depleted')
                 .reduce((sum, b) => sum + b.currentQuantity, 0);
              const gap = item.quantity - available;
              if (gap > 0) {
                 const isProcessed = ['King Crab Legs', 'Crab Meat'].includes(item.productName);
                 if (isProcessed) {
                    newTasksProcess.push({
                       id: generateId(),
                       productName: item.productName,
                       quantityRequired: gap,
                       status: 'Pending',
                       sourceRecordId: soNumber,
                       createdAt: new Date().toISOString()
                    });
                 } else {
                    newTasksProcure.push({
                       id: generateId(),
                       productName: item.productName,
                       quantityRequired: gap,
                       status: 'Pending',
                       sourceRecordId: soNumber,
                       createdAt: new Date().toISOString()
                    });
                 }
              }
           });

           return {
              purchaseOrders: state.purchaseOrders.map(p => p.id === poId ? { ...p, status: 'Converted' as const } : p),
              salesOrders: [createdSo, ...state.salesOrders],
              productionTasks: [...newTasksProcess, ...state.productionTasks],
              procurementTasks: [...newTasksProcure, ...state.procurementTasks]
           };
        });
        
        if (createdSo && matchedPo) {
           get().addAuditLog({
             action: 'Sales_SO_Converted',
             entityType: 'SalesOrder',
             entityId: (createdSo as SalesOrder).id,
             details: `Converted PO ${(matchedPo as PurchaseOrder).poNumber} to SO ${(createdSo as SalesOrder).soNumber}`,
             user
           });
        }
        
        // After explicit SO orders are met, check and create baseline replenishment tickets
        get().evaluateParLevelsToTasks('System');
      },

      addProductionTask: (task, user) => set(state => ({
        productionTasks: [{ ...task, id: generateId(), status: 'Pending', createdAt: new Date().toISOString() }, ...state.productionTasks]
      })),

      updateProductionTaskStatus: (id, status, user) => set(state => ({
        productionTasks: state.productionTasks.map(t => t.id === id ? { ...t, status } : t)
      })),

      updateProductionTask: (id, updates, user) => set(state => ({
        productionTasks: state.productionTasks.map(t => t.id === id ? { ...t, ...updates } : t)
      })),

      addProcurementTask: (task, user) => set(state => ({
        procurementTasks: [{ ...task, id: generateId(), status: 'Pending', createdAt: new Date().toISOString() }, ...state.procurementTasks]
      })),

      updateProcurementTaskStatus: (id, status, user) => set(state => ({
        procurementTasks: state.procurementTasks.map(t => t.id === id ? { ...t, status } : t)
      })),

      updateParLevel: (productName, level, user) => {
        set(state => ({
          parLevels: { ...state.parLevels, [productName]: level }
        }));
        // Auto resolve and inject tickets immediately after updating limits
        get().evaluateParLevelsToTasks('System');
      },

      evaluateParLevelsToTasks: (user) => {
        set(state => {
          const newTasksProcess: ProductionTask[] = [];
          const newTasksProcure: ProcurementTask[] = [];

          Object.entries(state.parLevels).forEach(([productName, parLevel]) => {
            // Calculate physical stock
            const physicalStock = state.batches
               .filter(b => b.productName === productName && b.status !== 'Depleted')
               .reduce((sum, b) => sum + b.currentQuantity, 0);

            // Calculate incoming stock from tasks
            const incomingProduction = state.productionTasks
               .filter(t => t.productName === productName && t.status !== 'Completed')
               .reduce((sum, t) => sum + t.quantityRequired, 0);
               
            const incomingProcurement = state.procurementTasks
               .filter(t => t.productName === productName && t.status !== 'Received')
               .reduce((sum, t) => sum + t.quantityRequired, 0);

            const totalPipeline = physicalStock + incomingProduction + incomingProcurement;
            const gap = parLevel - totalPipeline;

            if (gap > 0) {
               const isProcessed = ['King Crab Legs', 'Crab Meat'].includes(productName);
               if (isProcessed) {
                  newTasksProcess.push({
                     id: generateId(),
                     productName,
                     quantityRequired: gap,
                     status: 'Pending',
                     sourceRecordId: 'Refill to Par',
                     createdAt: new Date().toISOString()
                  });
               } else {
                  newTasksProcure.push({
                     id: generateId(),
                     productName,
                     quantityRequired: gap,
                     status: 'Pending',
                     sourceRecordId: 'Refill to Par',
                     createdAt: new Date().toISOString()
                  });
               }
            }
          });

          return {
            productionTasks: [...newTasksProcess, ...state.productionTasks],
            procurementTasks: [...newTasksProcure, ...state.procurementTasks]
          };
        });
      },

      addVehicle: (vehicle) => set(state => ({
        vehicles: [...state.vehicles, { ...vehicle, id: generateId(), status: 'Idle' }]
      })),

      updateVehicleStatus: (id, status) => set(state => ({
        vehicles: state.vehicles.map(v => v.id === id ? { ...v, status } : v)
      })),

      createTrip: (trip) => set(state => ({
        trips: [...state.trips, { ...trip, id: generateId(), status: 'Scheduled', currentStopIndex: 0 }]
      })),

      updateTripStatus: (tripId, status) => set(state => ({
        trips: state.trips.map(t => t.id === tripId ? { ...t, status } : t),
        vehicles: state.vehicles.map(v => {
          const trip = state.trips.find(t => t.id === tripId);
          if (trip && trip.vehicleId === v.id) {
             return { ...v, status: status === 'In Progress' ? 'En Route' : 'Idle' };
          }
          return v;
        })
      })),

      advanceTripStop: (tripId) => set(state => ({
        trips: state.trips.map(t => {
          if (t.id === tripId) {
            const newStops = [...t.stops];
            if (t.currentStopIndex < newStops.length) {
               newStops[t.currentStopIndex] = { 
                 ...newStops[t.currentStopIndex], 
                 status: 'Completed', 
                 actualTime: new Date().toISOString(),
                 isDelayed: false
               };
            }
            return {
              ...t,
              currentStopIndex: t.currentStopIndex + 1,
              stops: newStops,
              status: t.currentStopIndex + 1 >= newStops.length ? 'Completed' : t.status
            };
          }
          return t;
        })
      })),

      reportDelay: (tripId, stopId, delayMinutes) => set(state => ({
        trips: state.trips.map(t => {
          if (t.id === tripId) {
            let foundDelay = false;
            const newStops = t.stops.map(s => {
              if (s.id === stopId) foundDelay = true;
              
              if (foundDelay && s.status !== 'Completed') {
                 // Propagate delay to this and all subsequent pending stops
                 const baseTime = new Date(s.expectedTime).getTime();
                 return {
                    ...s,
                    isDelayed: true,
                    delayMinutes: (s.id === stopId ? delayMinutes : s.delayMinutes + delayMinutes),
                    expectedTime: new Date(baseTime + (delayMinutes * 60000)).toISOString()
                 };
              }
              return s;
            });
            return { ...t, stops: newStops };
          }
          return t;
        })
      }))
    }),
    {
      name: 'nautilus-warehouse-storage-v13',
    }
  )
);
