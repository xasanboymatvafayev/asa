
export type Role = 'admin' | 'waiter' | 'kitchen' | 'cashier';

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: Role;
  stats: {
    tablesServed?: number;
    billsProcessed?: number;
    dishesPrepared?: number;
    totalRevenue?: number;
  };
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

export type OrderItemStatus = 'pending' | 'preparing' | 'ready' | 'served';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  qty: number;
  status: OrderItemStatus;
  timestamp: number;
}

export interface TableOrder {
  tableId: number;
  items: OrderItem[];
  status: 'active' | 'billing' | 'paid';
  waiterId: string;
  startTime: number;
}

export interface SaleRecord {
  id: string;
  date: string;
  tableId: number;
  total: number;
  items: OrderItem[];
  waiterId: string;
  cashierId: string;
}
