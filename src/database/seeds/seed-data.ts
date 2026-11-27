import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentMethod, PaymentStatus } from '../../common/enums/payment.enum';

export const ADMIN_PASSWORD = 'Admin@123';
export const CUSTOMER_PASSWORD = 'Customer@123';

export const administrators = [
  { firstName: 'Ramon', lastName: 'Garcia', email: 'admin@hardwarestore.com', role: 'Store Manager' },
  { firstName: 'Liza', lastName: 'Mendoza', email: 'inventory@hardwarestore.com', role: 'Inventory Clerk' },
];

export const customers = [
  { firstName: 'Juan', lastName: 'Dela Cruz', email: 'juan@example.com', phoneNumber: '09171234567', address: 'Imus, Cavite' },
  { firstName: 'Maria', lastName: 'Santos', email: 'maria@example.com', phoneNumber: '09181234567', address: 'Bacoor, Cavite' },
  { firstName: 'Pedro', lastName: 'Reyes', email: 'pedro@example.com', phoneNumber: '09191234567', address: 'Dasmarinas, Cavite' },
  { firstName: 'Ana', lastName: 'Villanueva', email: 'ana@example.com', phoneNumber: '09201234567', address: 'General Trias, Cavite' },
  { firstName: 'Mark', lastName: 'Bautista', email: 'mark@example.com', phoneNumber: null, address: null },
];

export const products = [
  { productName: 'Portland Cement', category: 'Construction', description: '40 kg bag of Type 1 Portland cement', price: 275.0, stockQuantity: 100 },
  { productName: 'Hollow Block 4"', category: 'Construction', description: 'Standard 4-inch concrete hollow block', price: 14.5, stockQuantity: 2000 },
  { productName: 'Deformed Steel Bar 10mm', category: 'Construction', description: '10mm x 6m deformed rebar, Grade 33', price: 185.0, stockQuantity: 300 },
  { productName: 'Washed Sand', category: 'Construction', description: 'Washed sand per sack (approx. 40 kg)', price: 95.0, stockQuantity: 150 },
  { productName: 'Marine Plywood 1/2"', category: 'Lumber', description: '4ft x 8ft marine plywood, 1/2 inch thick', price: 980.0, stockQuantity: 40 },
  { productName: 'Coco Lumber 2x2x10', category: 'Lumber', description: 'Coco lumber 2in x 2in x 10ft', price: 120.0, stockQuantity: 120 },
  { productName: 'Common Wire Nail 2"', category: 'Fasteners', description: 'Common wire nails, 2 inch, per kilo', price: 85.0, stockQuantity: 250 },
  { productName: 'Concrete Nail 3"', category: 'Fasteners', description: 'Hardened concrete nails, 3 inch, per kilo', price: 140.0, stockQuantity: 80 },
  { productName: 'PVC Pipe 1/2"', category: 'Plumbing', description: 'PVC pipe for water lines, 1/2 inch x 3m', price: 150.0, stockQuantity: 50 },
  { productName: 'PVC Elbow 1/2"', category: 'Plumbing', description: '90-degree PVC elbow fitting, 1/2 inch', price: 18.0, stockQuantity: 400 },
  { productName: 'Teflon Tape', category: 'Plumbing', description: 'Thread seal tape, 1/2 inch x 10m', price: 25.0, stockQuantity: 300 },
  { productName: 'THHN Wire 3.5mm', category: 'Electrical', description: 'THHN stranded wire 3.5mm, per meter', price: 32.0, stockQuantity: 1000 },
  { productName: 'Circuit Breaker 20A', category: 'Electrical', description: 'Plug-in circuit breaker, 20 ampere', price: 420.0, stockQuantity: 35 },
  { productName: 'LED Bulb 9W', category: 'Electrical', description: 'Daylight LED bulb, 9 watts, E27 base', price: 95.0, stockQuantity: 200 },
  { productName: 'Latex Paint White 4L', category: 'Paint', description: 'Interior/exterior acrylic latex paint, gloss white, 4 liters', price: 780.0, stockQuantity: 60 },
  { productName: 'Quick Dry Enamel Black 1L', category: 'Paint', description: 'Quick-drying enamel paint, black, 1 liter', price: 265.0, stockQuantity: 45 },
  { productName: 'Paint Brush 2"', category: 'Painting Tools', description: 'Standard paint brush, 2 inch', price: 85.0, stockQuantity: 30 },
  { productName: 'Paint Roller 7"', category: 'Painting Tools', description: 'Paint roller with frame, 7 inch', price: 150.0, stockQuantity: 25 },
  { productName: 'Claw Hammer 16oz', category: 'Hand Tools', description: 'Steel claw hammer with rubber grip, 16 oz', price: 320.0, stockQuantity: 20 },
  { productName: 'Measuring Tape 5m', category: 'Hand Tools', description: 'Retractable steel measuring tape, 5 meters', price: 175.0, stockQuantity: 40 },
  { productName: 'Cordless Drill 12V', category: 'Power Tools', description: '12V cordless drill/driver with 2 batteries', price: 2850.0, stockQuantity: 8 },
  { productName: 'Angle Grinder 4"', category: 'Power Tools', description: '4-inch angle grinder, 710W', price: 1950.0, stockQuantity: 0 },
];

export interface SeedOrder {
  customerEmail: string;
  daysAgo: number;
  status: OrderStatus;
  deliveryAddress?: string;
  items: { productName: string; quantity: number }[];
  payments: {
    method: PaymentMethod;
    status: PaymentStatus;
    reference: string | null;
    amount?: number;
  }[];
}

export const orders: SeedOrder[] = [
  {
    customerEmail: 'juan@example.com',
    daysAgo: 20,
    status: OrderStatus.COMPLETED,
    items: [
      { productName: 'Portland Cement', quantity: 2 },
      { productName: 'Washed Sand', quantity: 4 },
    ],
    payments: [{ method: PaymentMethod.ONLINE, status: PaymentStatus.PAID, reference: 'PAY-20261105-01' }],
  },
  {
    customerEmail: 'juan@example.com',
    daysAgo: 3,
    status: OrderStatus.PENDING,
    items: [
      { productName: 'PVC Pipe 1/2"', quantity: 3 },
      { productName: 'PVC Elbow 1/2"', quantity: 6 },
      { productName: 'Teflon Tape', quantity: 2 },
    ],
    payments: [],
  },
  {
    customerEmail: 'maria@example.com',
    daysAgo: 10,
    status: OrderStatus.SHIPPED,
    deliveryAddress: 'Molino III, Bacoor, Cavite',
    items: [
      { productName: 'Latex Paint White 4L', quantity: 2 },
      { productName: 'Paint Roller 7"', quantity: 1 },
      { productName: 'Paint Brush 2"', quantity: 2 },
    ],
    payments: [{ method: PaymentMethod.GCASH, status: PaymentStatus.PAID, reference: 'GC-20261115-7781' }],
  },
  {
    customerEmail: 'pedro@example.com',
    daysAgo: 6,
    status: OrderStatus.PROCESSING,
    items: [
      { productName: 'THHN Wire 3.5mm', quantity: 50 },
      { productName: 'Circuit Breaker 20A', quantity: 2 },
      { productName: 'LED Bulb 9W', quantity: 6 },
    ],
    payments: [
      { method: PaymentMethod.CREDIT_CARD, status: PaymentStatus.FAILED, reference: 'CC-20261119-0001' },
      { method: PaymentMethod.BANK_TRANSFER, status: PaymentStatus.PAID, reference: 'BT-20261119-0042' },
    ],
  },
  {
    customerEmail: 'ana@example.com',
    daysAgo: 2,
    status: OrderStatus.PENDING,
    items: [
      { productName: 'Cordless Drill 12V', quantity: 1 },
      { productName: 'Measuring Tape 5m', quantity: 1 },
    ],
    payments: [{ method: PaymentMethod.CASH_ON_DELIVERY, status: PaymentStatus.PENDING, reference: null }],
  },
  {
    customerEmail: 'maria@example.com',
    daysAgo: 15,
    status: OrderStatus.CANCELLED,
    items: [{ productName: 'Claw Hammer 16oz', quantity: 1 }],
    payments: [],
  },
];
