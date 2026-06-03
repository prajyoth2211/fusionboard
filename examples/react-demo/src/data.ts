export interface SalesRow {
  id: string;
  product: string;
  region: string;
  revenue: number;
  quantity: number;
  date: string;
  category: string;
}

export const salesData: SalesRow[] = [
  { id: '1', product: 'Widget A', region: 'North', revenue: 12500, quantity: 250, date: '2024-01-15', category: 'Widgets' },
  { id: '2', product: 'Widget B', region: 'South', revenue: 8900, quantity: 178, date: '2024-01-20', category: 'Widgets' },
  { id: '3', product: 'Gadget X', region: 'East', revenue: 15600, quantity: 312, date: '2024-02-01', category: 'Gadgets' },
  { id: '4', product: 'Gadget Y', region: 'West', revenue: 9200, quantity: 184, date: '2024-02-10', category: 'Gadgets' },
  { id: '5', product: 'Tool Alpha', region: 'North', revenue: 22000, quantity: 440, date: '2024-02-15', category: 'Tools' },
  { id: '6', product: 'Tool Beta', region: 'South', revenue: 18500, quantity: 370, date: '2024-03-01', category: 'Tools' },
  { id: '7', product: 'Widget C', region: 'East', revenue: 7600, quantity: 152, date: '2024-03-05', category: 'Widgets' },
  { id: '8', product: 'Gadget Z', region: 'West', revenue: 13400, quantity: 268, date: '2024-03-12', category: 'Gadgets' },
  { id: '9', product: 'Tool Gamma', region: 'North', revenue: 28000, quantity: 560, date: '2024-03-20', category: 'Tools' },
  { id: '10', product: 'Widget D', region: 'South', revenue: 11200, quantity: 224, date: '2024-04-01', category: 'Widgets' },
  { id: '11', product: 'Gadget W', region: 'East', revenue: 16800, quantity: 336, date: '2024-04-10', category: 'Gadgets' },
  { id: '12', product: 'Tool Delta', region: 'West', revenue: 24500, quantity: 490, date: '2024-04-15', category: 'Tools' },
];
