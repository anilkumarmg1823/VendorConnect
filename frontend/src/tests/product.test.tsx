import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/store/authSlice';
import locationReducer from '@/store/locationSlice';
import uiReducer from '@/store/uiSlice';
import { ProductCard } from '@/components/ProductCard';
import { EnquiryModal } from '@/components/EnquiryModal';
import { formatCurrency, formatDistance, formatTimeRemaining } from '@/lib/utils';
import type { Product } from '@/types';

describe('ProductCard, EnquiryModal & Utility Edge Cases', () => {
  it('renders active discount offer, Kannada name, and safely escapes XSS strings', () => {
    const product: Product = {
      id: 'p-xss',
      vendorId: 'v1',
      categoryId: 'c1',
      name: "<img src=x onerror=alert(1)> Tomato",
      nameKn: 'ಟೊಮೇಟೊ',
      unit: 'kg',
      price: 40,
      stockQuantity: 10,
      availabilityStatus: 'LIMITED_STOCK',
      isActive: true,
      updatedAt: new Date().toISOString(),
      vendor: { id: 'v1', shopName: 'Safe Shop' },
      activeOffer: {
        id: 'off1',
        vendorId: 'v1',
        productId: 'p-xss',
        originalPrice: 40,
        discountedPrice: 28,
        discountPercentage: 30,
        quantityAvailable: 5,
        startTime: new Date().toISOString(),
        expiryTime: new Date(Date.now() + 3600000).toISOString(),
        isActive: true,
      },
    };

    const onEnquire = vi.fn();
    const { container } = render(
      <MemoryRouter>
        <ProductCard product={product} language="kn" onEnquire={onEnquire} />
      </MemoryRouter>
    );

    // Must NOT inject an actual <img> element for XSS payload
    expect(container.querySelector('img[onerror]')).toBeNull();
    expect(screen.getByText('30% OFF')).toBeInTheDocument();
    expect(screen.getByText('₹28')).toBeInTheDocument();
    expect(screen.getByText('ಸೀಮಿತ ಸ್ಟಾಕ್')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Enquire/i }));
    expect(onEnquire).toHaveBeenCalledWith(product);
  });

  it('EnquiryModal prompts unauthenticated users to sign in', () => {
    const anonStore = configureStore({
      reducer: { auth: authReducer, location: locationReducer, ui: uiReducer },
    });

    render(
      <Provider store={anonStore}>
        <MemoryRouter>
          <EnquiryModal open onClose={() => {}} vendorId="v1" vendorName="Kaveri Greens" />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText(/Please sign in with a customer account/i)).toBeInTheDocument();
  });

  it('formats currencies, distances, and expired times safely', () => {
    expect(formatCurrency(0)).toBe('₹0');
    expect(formatCurrency(45.5)).toBe('₹45.50');
    expect(formatDistance(0.25)).toBe('250 m');
    expect(formatDistance(5.67)).toBe('5.7 km');
    expect(formatDistance(undefined)).toBe('—');
    expect(formatTimeRemaining(new Date(Date.now() - 5000).toISOString())).toBe('Expired');
    expect(formatTimeRemaining(new Date(Date.now() + 90 * 60000).toISOString())).toMatch(/1h \d+m left/);
  });
});
