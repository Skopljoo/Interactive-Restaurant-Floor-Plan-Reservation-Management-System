export interface MenuItem {
  id: string;
  name: string;
  category: 'mains' | 'pizza' | 'salads' | 'drinks' | 'coffee' | 'desserts';
  categoryLabel: string;
  price: number;
  description: string;
  emoji: string;
  tags?: string[];
  isPopular?: boolean;
  preparationTimeMinutes?: number;
}

export interface OrderItem {
  item: MenuItem;
  quantity: number;
  notes?: string;
}

export interface TableOrder {
  id: string;
  tableId: string;
  tableNumber: string;
  items: OrderItem[];
  totalAmount: number;
  notes?: string;
  status: 'RECEIVED' | 'PREPARING' | 'SERVED';
  createdAt: string;
}
