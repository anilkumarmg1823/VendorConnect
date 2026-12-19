import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AvailabilityStatus, EnquiryStatus, VendorStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `₹${Number(amount).toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

export function formatDistance(distanceKm?: number | null): string {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(distanceKm)) {
    return '—';
  }
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTimeRemaining(expiryIso: string): string {
  const diffMs = new Date(expiryIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h left`;
  }
  if (hrs > 0) return `${hrs}h ${mins}m left`;
  return `${mins}m left`;
}

export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function getAvailabilityMeta(status: AvailabilityStatus) {
  switch (status) {
    case 'AVAILABLE':
      return { label: 'Available', labelKn: 'ಲಭ್ಯವಿದೆ', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'LIMITED_STOCK':
      return { label: 'Limited Stock', labelKn: 'ಸೀಮಿತ ಸ್ಟಾಕ್', className: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'OUT_OF_STOCK':
      return { label: 'Out of Stock', labelKn: 'ಲಭ್ಯವಿಲ್ಲ', className: 'bg-red-100 text-red-800 border-red-200' };
    default:
      return { label: status, labelKn: status, className: 'bg-gray-100 text-gray-800 border-gray-200' };
  }
}

export function getVendorStatusMeta(status: VendorStatus) {
  switch (status) {
    case 'APPROVED':
      return { label: 'Approved', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'PENDING':
      return { label: 'Pending Review', className: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'REJECTED':
      return { label: 'Rejected', className: 'bg-red-100 text-red-800 border-red-200' };
  }
}

export function getEnquiryStatusMeta(status: EnquiryStatus) {
  switch (status) {
    case 'PENDING':
      return { label: 'Pending', className: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'RESPONDED':
      return { label: 'Responded', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'CLOSED':
      return { label: 'Closed', className: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}
