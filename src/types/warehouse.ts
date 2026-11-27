export type UserRole = 'admin' | 'auditor' | 'technician';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_by_username: string;
  loaded_at: string;
}

export type LocationStatus = 'TRANSFER_POINT' | 'FREE' | 'OCCUPIED';

export interface StorageLocation {
  code: string;
  col: 'A' | 'B' | 'C' | 'D' | 'E';
  row: number;
  is_transfer_point: boolean;
  status: LocationStatus;
  pallet: Pallet | null;
}

export interface Shuttle {
  identifier: string;
  name: string;
  status: 'IDLE' | 'ACTIVE' | 'CHARGING' | 'MAINTENANCE';
  battery_percentage: number;
  current_location: string;
  last_operation: string;
  updated_at: string;
}

export interface WarehouseSummary {
  total_storage: number;
  occupied_count: number;
  free_count: number;
  occupancy_percentage: number;
}

export interface WarehouseState {
  grid: {
    cols: string[];
    rows: number[];
    transfer_point: string;
  };
  summary: WarehouseSummary;
  locations: StorageLocation[];
  shuttle: Shuttle;
  server_time: string;
  message?: string;
}

export interface LoadPalletPayload {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
}

export interface DailyOccupancyPoint {
  date: string;
  label: string;
  occupied_count: number;
  free_count: number;
  total_capacity: number;
  occupancy_percentage: number;
  is_live_today: boolean;
  is_historical_sample: boolean;
  note: string;
}

export interface MovementLogEntry {
  id: number;
  action: 'LOAD' | 'UNLOAD';
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  performed_by_username: string;
  created_at: string;
}

export interface AuditorDashboardData {
  summary: {
    total_capacity: number;
    occupied_count: number;
    free_count: number;
    occupancy_percentage: number;
    total_units: number;
    unique_skus: number;
  };
  history_definition: string;
  history_7_days: DailyOccupancyPoint[];
  pallets: Pallet[];
  recent_movements: MovementLogEntry[];
}

export interface CreateUserPayload {
  username: string;
  password: string;
  role: UserRole;
  email?: string;
  first_name?: string;
  last_name?: string;
  is_active?: boolean;
}

export interface UpdateUserPayload {
  role?: UserRole;
  is_active?: boolean;
  email?: string;
  first_name?: string;
  last_name?: string;
}
