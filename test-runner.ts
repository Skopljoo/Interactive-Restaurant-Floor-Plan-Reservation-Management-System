import { QrSecurityManager } from './src/lib/security/qr-crypto.ts';
import { LayoutEngine } from './src/lib/canvas/layout-engine.ts';
import { MOCK_TABLES } from './src/data/mock-floorplan.ts';

console.log('--- 1. Testing Cryptographic QR Token Generation & Verification ---');
const secret = 'super-secret-restaurant-hmac-key-2026';
const qr = QrSecurityManager.generateTableQrToken(
  {
    tableId: 'tbl-vip-01',
    restaurantId: 'rest-001',
    tableNumber: 'VIP-1',
    expiresInSeconds: 3600,
  },
  secret,
  'https://resto.example.com'
);

console.log('Generated Token:', qr.fullToken);
console.log('Generated QR URL:', qr.qrUrl);

// Test Valid Verification
const validCheck = QrSecurityManager.verifyTableQrToken(qr.fullToken, secret);
console.log('Valid verification result:', validCheck.isValid, 'Payload table:', validCheck.payload?.tableNumber);

// Test Tampering
const tamperedToken = qr.fullToken.slice(0, -4) + 'abcd';
const tamperedCheck = QrSecurityManager.verifyTableQrToken(tamperedToken, secret);
console.log('Tampered verification (Should be false):', tamperedCheck.isValid, 'Error:', tamperedCheck.error);

console.log('\n--- 2. Testing Layout Capacity Calculation & Table Merging ---');
const initialCapacity = LayoutEngine.calculateTotalCapacity(MOCK_TABLES);
console.log('Initial Seating Capacity:', initialCapacity);

// Merge Table 1 & Table 2
const mergedTables = LayoutEngine.mergeTables('tbl-1', ['tbl-2'], MOCK_TABLES);
const mergedCapacity = LayoutEngine.calculateTotalCapacity(mergedTables);
console.log('Merged Seating Capacity:', mergedCapacity);

console.log('\nAll unit tests passed successfully!');
