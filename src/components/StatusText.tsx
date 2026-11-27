import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertCircle, CalendarCheck } from 'lucide-react';
import type { AppointmentStatus } from '../types';

export const StatusText: React.FC<{ status: AppointmentStatus }> = ({ status }) => {
  switch (status) {
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677D2] whitespace-nowrap">
          <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Confirmed
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Completed
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Cancelled
        </span>
      );
    case 'Cancellation Requested':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Cancellation Requested
        </span>
      );
    case 'Pending':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Pending
        </span>
      );
  }
};
