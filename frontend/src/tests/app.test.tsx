import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/store';
import { parseVoiceCommand } from '@/utils/voiceParser';
import { ProductCard } from '@/components/ProductCard';
import { LoginPage } from '@/pages/auth/LoginPage';
import { formatCurrency, formatDistance } from '@/lib/utils';
import type { Product } from '@/types';

describe('Kannada & English Voice Command Parser', () => {
  it('parses Kannada stock command: ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ', () => {
    const result = parseVoiceCommand('ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ', 'kn-IN');
    expect(result.productName).toBe('Tomato');
    expect(result.quantity).toBe(20);
    expect(result.unit).toBe('kg');
    expect(result.availability).toBe('AVAILABLE');
  });

  it('parses Kannada unavailable command: ಈರುಳ್ಳಿ ಇಂದು ಲಭ್ಯವಿಲ್ಲ', () => {
    const result = parseVoiceCommand('ಈರುಳ್ಳಿ ಇಂದು ಲಭ್ಯವಿಲ್ಲ', 'kn-IN');
    expect(result.productName).toBe('Onion');
    expect(result.availability).toBe('OUT_OF_STOCK');
    expect(result.quantity).toBe(0);
  });

  it('parses Kannada price command: ಆಲೂಗಡ್ಡೆ ಬೆಲೆ 30 ರೂಪಾಯಿ', () => {
    const result = parseVoiceCommand('ಆಲೂಗಡ್ಡೆ ಬೆಲೆ 30 ರೂಪಾಯಿ', 'kn-IN');
    expect(result.productName).toBe('Potato');
    expect(result.price).toBe(30);
  });

  it('parses Kannada digits correctly', () => {
    const result = parseVoiceCommand('ಟೊಮೇಟೊ ಸ್ಟಾಕ್ ೧೫ ಕೆಜಿ ಇದೆ', 'kn-IN');
    expect(result.quantity).toBe(15);
    expect(result.unit).toBe('kg');
  });

  it('parses English stock, price, and unavailable commands', () => {
    const stock = parseVoiceCommand('Tomato stock is 20 kilograms', 'en-IN');
    expect(stock.productName).toBe('Tomato');
    expect(stock.quantity).toBe(20);
    expect(stock.unit).toBe('kg');
    expect(stock.availability).toBe('AVAILABLE');

    const unavail = parseVoiceCommand('Onions are unavailable today', 'en-IN');
    expect(unavail.productName).toBe('Onion');
    expect(unavail.availability).toBe('OUT_OF_STOCK');

    const price = parseVoiceCommand('Potato price is 30 rupees', 'en-IN');
    expect(price.productName).toBe('Potato');
    expect(price.price).toBe(30);
  });
});

describe('Formatting Utilities', () => {
  it('formats INR currency properly', () => {
    expect(formatCurrency(30)).toBe('₹30');
    expect(formatCurrency(24.5)).toBe('₹24.50');
  });

  it('formats distances in meters and kilometers', () => {
    expect(formatDistance(0.45)).toBe('450 m');
    expect(formatDistance(2.34)).toBe('2.3 km');
    expect(formatDistance(null)).toBe('—');
  });
});

describe('UI Components', () => {
  it('renders ProductCard with Kannada name, price, status, and compare link', () => {
    const sample: Product = {
      id: 'p1',
      vendorId: 'v1',
      categoryId: 'c1',
      name: 'Tomato',
      nameKn: 'ಟೊಮೇಟೊ',
      unit: 'kg',
      price: 28,
      stockQuantity: 45,
      availabilityStatus: 'AVAILABLE',
      isActive: true,
      updatedAt: new Date().toISOString(),
      vendor: { id: 'v1', shopName: 'Kaveri Fresh Greens' },
      distanceKm: 1.4,
    };

    render(
      <MemoryRouter>
        <ProductCard product={sample} />
      </MemoryRouter>
    );

    expect(screen.getByText('Tomato')).toBeInTheDocument();
    expect(screen.getByText('ಟೊಮೇಟೊ')).toBeInTheDocument();
    expect(screen.getByText('₹28')).toBeInTheDocument();
    expect(screen.getByText('Kaveri Fresh Greens')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
    expect(screen.getByText('Compare')).toBeInTheDocument();
  });

  it('renders LoginPage with email/password inputs and quick demo buttons', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText('Sign in to VendorConnect')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByText('Customer Demo')).toBeInTheDocument();
    expect(screen.getByText('Vendor Demo')).toBeInTheDocument();
    expect(screen.getByText('Admin Demo')).toBeInTheDocument();
  });
});
