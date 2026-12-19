import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Mic, MicOff, Save, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import {
  parseVoiceCommand,
  VOICE_SAMPLE_COMMANDS,
  type ParsedVoiceCommand,
} from '@/utils/voiceParser';
import type { AvailabilityStatus, Product } from '@/types';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function VoiceAssistantPage() {
  const dispatch = useAppDispatch();
  const [products, setProducts] = useState<Product[]>([]);
  const [language, setLanguage] = useState<'kn-IN' | 'en-IN'>('kn-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsed, setParsed] = useState<ParsedVoiceCommand | null>(null);
  const [speechError, setSpeechError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  // Editable confirmation draft (never saved without vendor confirmation!)
  const [targetProductId, setTargetProductId] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editStatus, setEditStatus] = useState<AvailabilityStatus>('AVAILABLE');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    api
      .get('/products/mine')
      .then((res) => setProducts(res.data.data || []))
      .catch(() => {});
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  // Keep targetProductId synced if products finish loading after a command was already parsed
  useEffect(() => {
    if (!parsed || targetProductId || products.length === 0) return;
    const target = parsed.productName?.toLowerCase();
    const matched = products.find(
      (p) =>
        (target && (p.name.toLowerCase() === target || p.name.toLowerCase().includes(target))) ||
        (parsed.productNameKn && p.nameKn === parsed.productNameKn)
    );
    const chosen = matched ?? products[0];
    setTargetProductId(chosen.id);
    if (editPrice === '') setEditPrice(String(chosen.price));
    if (editQuantity === '') setEditQuantity(String(chosen.stockQuantity));
  }, [products, parsed, targetProductId, editPrice, editQuantity]);

  const applyTranscript = (text: string, lang: 'kn-IN' | 'en-IN') => {
    setTranscript(text);
    const result = parseVoiceCommand(text, lang);
    setParsed(result);

    // Match recognized product against vendor's actual products in SQLite
    const matched = products.find((p) => {
      const target = result.productName?.toLowerCase();
      if (!target) return false;
      return (
        p.name.toLowerCase() === target ||
        p.name.toLowerCase().includes(target) ||
        (result.productNameKn && p.nameKn === result.productNameKn)
      );
    });

    if (matched) {
      setTargetProductId(matched.id);
      setEditPrice(result.price !== null ? String(result.price) : String(matched.price));
      setEditQuantity(
        result.quantity !== null ? String(result.quantity) : String(matched.stockQuantity)
      );
      setEditStatus(result.availability ?? matched.availabilityStatus);
    } else {
      setTargetProductId(products[0]?.id || '');
      setEditPrice(result.price !== null ? String(result.price) : '');
      setEditQuantity(result.quantity !== null ? String(result.quantity) : '');
      setEditStatus(result.availability ?? 'AVAILABLE');
    }
  };

  const startListening = () => {
    setSpeechError('');
    setLastSaved(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError(
        'Your browser does not support the Web Speech API. Please use Google Chrome/Edge or enter commands manually below.'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = language;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      recognition.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript || '';
        if (text) {
          applyTranscript(text, language);
        }
      };

      recognition.onerror = (event) => {
        setSpeechError(
          event.error === 'not-allowed'
            ? 'Microphone permission was denied. Allow mic access in browser settings or type your command manually.'
            : `Speech recognition error: ${event.error}. You can use the manual command input below.`
        );
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      setListening(true);
      recognition.start();
    } catch {
      setSpeechError('Could not start microphone recognition. Use manual text fallback below.');
      setListening(false);
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handleConfirmSave = async () => {
    if (!targetProductId) {
      dispatch(addToast({ title: 'Please select a product to update', variant: 'error' }));
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        availabilityStatus: editStatus,
        source: language === 'kn-IN' ? 'VOICE_KN' : 'VOICE_EN',
        note: `Confirmed voice command: "${transcript}"`,
      };
      if (editPrice !== '' && Number(editPrice) > 0) payload.price = Number(editPrice);
      if (editQuantity !== '' && Number(editQuantity) >= 0) payload.stockQuantity = Number(editQuantity);

      const res = await api.patch(`/products/${targetProductId}/availability`, payload);
      const updatedProd = res.data.data as Product;
      setProducts((prev) => prev.map((p) => (p.id === updatedProd.id ? updatedProd : p)));
      setLastSaved(
        `Updated "${updatedProd.name}" → ₹${updatedProd.price}/${updatedProd.unit}, Stock: ${updatedProd.stockQuantity}, Status: ${updatedProd.availabilityStatus}`
      );
      dispatch(
        addToast({
          title: 'Confirmed update saved to database!',
          description: `${updatedProd.name} is now live for customers.`,
          variant: 'success',
        })
      );
    } catch (err) {
      dispatch(addToast({ title: 'Save failed', description: getErrorMessage(err), variant: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === targetProductId);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-secondary mb-2">
          <Sparkles className="h-3.5 w-3.5" />
          ಕನ್ನಡ &amp; English Voice Assistant (Free Web Speech API)
        </span>
        <h1 className="text-2xl font-extrabold text-charcoal">Kannada Voice Inventory Assistant</h1>
        <p className="text-sm text-gray-500">
          Speak naturally in Kannada or English to draft stock, price, and availability updates.
          <strong> Nothing is saved until you review and click Confirm &amp; Save.</strong>
        </p>
      </div>

      {!isSupported && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Browser Speech Recognition Not Supported</p>
            <p className="mt-0.5">
              This browser does not expose the Web Speech API (`SpeechRecognition`). Voice capture
              is best supported in desktop/Android Chrome or Edge. You can still type or click any
              sample command below to test the exact same parser and confirmation workflow.
            </p>
          </div>
        </div>
      )}

      {speechError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {speechError}
        </div>
      )}

      {lastSaved && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{lastSaved}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Step 1: Voice Capture / Manual Input */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">Step 1: Speak or Enter Command</CardTitle>
            <CardDescription>Choose Kannada (`kn-IN`) or English (`en-IN`)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('kn-IN')}
                className={`rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${
                  language === 'kn-IN'
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-300 bg-white text-charcoal hover:bg-gray-50'
                }`}
              >
                ಕನ್ನಡ (kn-IN)
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en-IN')}
                className={`rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${
                  language === 'en-IN'
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-300 bg-white text-charcoal hover:bg-gray-50'
                }`}
              >
                English (en-IN)
              </button>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 py-7 px-4 text-center">
              <button
                type="button"
                onClick={listening ? stopListening : startListening}
                className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 ${
                  listening
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'bg-primary text-white hover:bg-primary-dark'
                }`}
                aria-label={listening ? 'Stop voice recognition' : 'Start voice recognition'}
              >
                {listening ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
              </button>
              <p className="mt-3 text-sm font-bold text-charcoal">
                {listening ? 'Listening... tap to stop' : 'Tap microphone to speak'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {language === 'kn-IN'
                  ? 'ಉದಾಹರಣೆ: "ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ"'
                  : 'Example: "Tomato stock is 20 kilograms"'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="manual-transcript">Recognized / Manual Command Text</Label>
              <div className="flex gap-2">
                <Input
                  id="manual-transcript"
                  className={language === 'kn-IN' ? 'font-kannada' : ''}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder={
                    language === 'kn-IN'
                      ? 'ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ'
                      : 'Tomato stock is 20 kilograms'
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => transcript.trim() && applyTranscript(transcript, language)}
                >
                  Parse
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-500">Sample commands (click to test parser):</p>
              <div className="flex flex-wrap gap-1.5">
                {VOICE_SAMPLE_COMMANDS[language].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => applyTranscript(sample, language)}
                    className={`rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs hover:border-primary hover:bg-accent/50 ${
                      language === 'kn-IN' ? 'font-kannada' : ''
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Structured Preview & Confirmation */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Edit3 className="h-4 w-4 text-primary" />
              Step 2: Review &amp; Confirm Update
            </CardTitle>
            <CardDescription>
              Edit any recognized field before saving to SQLite.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {parsed ? (
              <>
                <div className="rounded-lg bg-slate-900 p-3 text-xs font-mono text-emerald-300 overflow-x-auto">
                  {JSON.stringify(
                    {
                      productName: parsed.productName,
                      quantity: parsed.quantity,
                      unit: parsed.unit,
                      price: parsed.price,
                      availability: parsed.availability,
                    },
                    null,
                    2
                  )}
                </div>

                {parsed.confidenceNotes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.confidenceNotes.map((note, idx) => (
                      <span key={idx} className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-primary-dark">
                        {note}
                      </span>
                    ))}
                  </div>
                )}

                <div className="space-y-3 border-t pt-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="va-product">Target Product in Your Shop</Label>
                    <select
                      id="va-product"
                      value={targetProductId}
                      onChange={(e) => setTargetProductId(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                      {products.length === 0 ? (
                        <option value="">No products yet — add a product first</option>
                      ) : (
                        products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.nameKn ? `(${p.nameKn})` : ''} — ₹{p.price}/{p.unit}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="va-price">
                        Price (₹{selectedProduct ? `/${selectedProduct.unit}` : ''})
                      </Label>
                      <Input
                        id="va-price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="Leave blank to keep"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="va-qty">
                        Stock Quantity ({selectedProduct?.unit || parsed.unit || 'units'})
                      </Label>
                      <Input
                        id="va-qty"
                        type="number"
                        step="0.1"
                        min="0"
                        value={editQuantity}
                        onChange={(e) => setEditQuantity(e.target.value)}
                        placeholder="e.g., 20"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="va-status">Availability Status</Label>
                    <select
                      id="va-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as AvailabilityStatus)}
                      className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                      <option value="AVAILABLE">Available (ಲಭ್ಯವಿದೆ)</option>
                      <option value="LIMITED_STOCK">Limited Stock (ಸೀಮಿತ ಸ್ಟಾಕ್)</option>
                      <option value="OUT_OF_STOCK">Out of Stock (ಲಭ್ಯವಿಲ್ಲ)</option>
                    </select>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleConfirmSave}
                    disabled={saving || !targetProductId}
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving Confirmed Update...' : 'Confirm & Save Update'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-14 text-center text-gray-500">
                <Mic className="h-8 w-8 text-gray-300 mb-2" />
                <p className="text-sm font-medium">No command parsed yet</p>
                <p className="text-xs mt-1 max-w-xs">
                  Speak into the microphone or click any sample Kannada/English command on the left to review the structured update here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
