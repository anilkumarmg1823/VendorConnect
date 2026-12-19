import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from '@/store';
import { parseVoiceCommand } from '@/utils/voiceParser';
import { VoiceAssistantPage } from '@/pages/vendor/VoiceAssistantPage';
import { api } from '@/services/api';

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(),
    patch: vi.fn(),
  },
  getErrorMessage: (e: Error) => e?.message || 'Error',
}));

describe('Kannada & English Voice Command Parser (Comprehensive)', () => {
  it('parses Kannada stock command', () => {
    const r = parseVoiceCommand('ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ', 'kn-IN');
    expect(r.productName).toBe('Tomato');
    expect(r.quantity).toBe(20);
    expect(r.unit).toBe('kg');
    expect(r.availability).toBe('AVAILABLE');
  });

  it('parses Kannada unavailable command', () => {
    const r = parseVoiceCommand('ಈರುಳ್ಳಿ ಇಂದು ಲಭ್ಯವಿಲ್ಲ', 'kn-IN');
    expect(r.productName).toBe('Onion');
    expect(r.availability).toBe('OUT_OF_STOCK');
    expect(r.quantity).toBe(0);
  });

  it('parses Kannada price command and Kannada digits', () => {
    expect(parseVoiceCommand('ಆಲೂಗಡ್ಡೆ ಬೆಲೆ 30 ರೂಪಾಯಿ', 'kn-IN')).toMatchObject({
      productName: 'Potato',
      price: 30,
    });
    expect(parseVoiceCommand('ಟೊಮೇಟೊ ಸ್ಟಾಕ್ ೧೫ ಕೆಜಿ ಇದೆ', 'kn-IN')).toMatchObject({
      productName: 'Tomato',
      quantity: 15,
      unit: 'kg',
    });
  });

  it('parses mixed Kannada + English command', () => {
    const r = parseVoiceCommand('ಟೊಮೇಟೊ stock is 12 kg available', 'kn-IN');
    expect(r.productName).toBe('Tomato');
    expect(r.quantity).toBe(12);
    expect(r.unit).toBe('kg');
    expect(r.availability).toBe('AVAILABLE');
  });

  it('handles empty, whitespace, unknown product, and XSS input safely', () => {
    expect(parseVoiceCommand('   ', 'en-IN').productName).toBeNull();
    expect(parseVoiceCommand('dragonfruit 5 kg', 'en-IN').productName).toBeNull();
    expect(parseVoiceCommand("<script>alert('xss')</script>", 'en-IN').productName).toBeNull();
  });

  it('does NOT turn negative stock or price into positive numbers (BUG-009 regression)', () => {
    const negQty = parseVoiceCommand('Tomato stock -5 kg', 'en-IN');
    expect(negQty.quantity).toBeNull();

    const negPrice = parseVoiceCommand('Potato price -30 rupees', 'en-IN');
    expect(negPrice.price).toBeNull();
  });
});

describe('VoiceAssistantPage Interactive Confirmation Workflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        data: [
          {
            id: 'prod-tomato',
            name: 'Tomato',
            nameKn: 'ಟೊಮೇಟೊ',
            unit: 'kg',
            price: 28,
            stockQuantity: 45,
            availabilityStatus: 'AVAILABLE',
          },
        ],
      },
    });
    (api.patch as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        data: {
          id: 'prod-tomato',
          name: 'Tomato',
          nameKn: 'ಟೊಮೇಟೊ',
          unit: 'kg',
          price: 28,
          stockQuantity: 20,
          availabilityStatus: 'AVAILABLE',
        },
      },
    });
  });

  it('shows unsupported browser fallback and NEVER saves before explicit Confirm & Save click', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <VoiceAssistantPage />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText(/Browser Speech Recognition Not Supported/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/Recognized \/ Manual Command Text/i);
    fireEvent.change(input, { target: { value: 'ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));

    // Wait for confirm button to be enabled once products load, and confirm api.patch was NOT called yet
    const confirmBtn = await screen.findByRole('button', { name: /Confirm & Save Update/i });
    await waitFor(() => {
      expect(confirmBtn).not.toBeDisabled();
    });
    expect(api.patch).not.toHaveBeenCalled();

    // Now vendor explicitly confirms
    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        '/products/prod-tomato/availability',
        expect.objectContaining({
          stockQuantity: 20,
          availabilityStatus: 'AVAILABLE',
          source: 'VOICE_KN',
        })
      );
    });
  });
});
