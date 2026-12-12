'use client';

import { useRef, useState } from 'react';
import { Clock, Check, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import {
  formatJamRange,
  formatTimePoint,
  isValidTimeRange,
  pad2,
  type TimeRangeValue,
} from '../lib/schedule-format';

interface AnalogTimeRangePickerProps {
  value: TimeRangeValue;
  onChange: (next: TimeRangeValue) => void;
}

type ActiveEndpoint = 'start' | 'end';
type DialMode = 'hour' | 'minute';

const DIAL_SIZE = 236;
const CENTER = DIAL_SIZE / 2;
const OUTER_RADIUS = 92;
const INNER_RADIUS = 60;
const RING_THRESHOLD = 76;

const OUTER_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INNER_HOURS = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const MINUTE_TICKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function polarToCartesian(angleDeg: number, radius: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad),
  };
}

export function AnalogTimeRangePicker({ value, onChange }: AnalogTimeRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [endpoint, setEndpoint] = useState<ActiveEndpoint>('start');
  const [dialMode, setDialMode] = useState<DialMode>('hour');
  const [isDragging, setIsDragging] = useState(false);
  const dialRef = useRef<HTMLDivElement>(null);

  const currentHour = endpoint === 'start' ? value.startHour : value.endHour;
  const currentMinute = endpoint === 'start' ? value.startMinute : value.endMinute;
  const validRange = isValidTimeRange(value);

  const updateCurrentPoint = (nextHour: number, nextMinute: number) => {
    if (endpoint === 'start') {
      onChange({ ...value, startHour: nextHour, startMinute: nextMinute });
    } else {
      onChange({ ...value, endHour: nextHour, endMinute: nextMinute });
    }
  };

  const computeFromPointer = (clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = clientX - rect.left - rect.width / 2;
    const dy = clientY - rect.top - rect.height / 2;
    const angleRad = Math.atan2(dx, -dy);
    const angleDeg = ((angleRad * 180) / Math.PI + 360) % 360;
    const dist = Math.hypot(dx, dy);

    if (dialMode === 'hour') {
      const slot = Math.round(angleDeg / 30) % 12;
      const useInner = dist < RING_THRESHOLD;
      const pickedHour = useInner ? INNER_HOURS[slot] : OUTER_HOURS[slot];
      updateCurrentPoint(pickedHour, currentMinute);
    } else {
      const pickedMinute = Math.round(angleDeg / 6) % 60;
      updateCurrentPoint(currentHour, pickedMinute);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    computeFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    computeFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Abaikan jika pointer capture sudah lepas
    }

    if (dialMode === 'hour') {
      setDialMode('minute');
    } else if (endpoint === 'start') {
      setEndpoint('end');
      setDialMode('hour');
    }
  };

  const isInnerHour = currentHour === 0 || currentHour >= 13;
  const handAngleDeg = dialMode === 'hour' ? (currentHour % 12) * 30 : currentMinute * 6;
  const handRadius =
    dialMode === 'hour' ? (isInnerHour ? INNER_RADIUS : OUTER_RADIUS) : OUTER_RADIUS;
  const tipPos = polarToCartesian(handAngleDeg, handRadius);

  const openForEndpoint = (target: ActiveEndpoint) => {
    if (open && endpoint === target) {
      setOpen(false);
      return;
    }
    setEndpoint(target);
    setDialMode('hour');
    setOpen(true);
  };

  return (
    <div className="space-y-2.5">
      {/* Trigger Row: Jam Mulai – Jam Selesai */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button
          type="button"
          onClick={() => openForEndpoint('start')}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left min-h-11 transition-colors ${
            open && endpoint === 'start'
              ? 'border-brand ring-2 ring-brand/25 bg-brand-surface'
              : 'border-gray-300 bg-white hover:border-gray-400'
          }`}
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
              Mulai
            </span>
            <span className="font-mono text-sm font-extrabold text-gray-900">
              {formatTimePoint(value.startHour, value.startMinute)}
            </span>
          </div>
          <Clock className="w-4 h-4 text-brand shrink-0" />
        </button>

        <span className="text-sm font-bold text-gray-500 px-0.5">&ndash;</span>

        <button
          type="button"
          onClick={() => openForEndpoint('end')}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left min-h-11 transition-colors ${
            open && endpoint === 'end'
              ? 'border-brand ring-2 ring-brand/25 bg-brand-surface'
              : 'border-gray-300 bg-white hover:border-gray-400'
          }`}
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
              Selesai
            </span>
            <span className="font-mono text-sm font-extrabold text-gray-900">
              {formatTimePoint(value.endHour, value.endMinute)}
            </span>
          </div>
          <Clock className="w-4 h-4 text-brand shrink-0" />
        </button>
      </div>

      {/* Format Output Badge + Toggle */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-xs">
        <span className="text-gray-600">
          Format tersimpan:{' '}
          <strong className="font-mono text-gray-900">{formatJamRange(value)}</strong>
        </span>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 font-bold text-brand hover:underline shrink-0"
        >
          <span>{open ? 'Tutup Jam' : 'Atur Jam Analog'}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!validRange && (
        <div
          role="alert"
          className="flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Jam selesai harus lebih akhir daripada jam mulai.</span>
        </div>
      )}

      {/* Interactive Analog Clock Dial */}
      {open && (
        <div className="p-4 rounded-xl bg-gray-50 border border-brand/30 shadow-inner space-y-3.5">
          {/* Endpoint Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEndpoint('start');
                setDialMode('hour');
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                endpoint === 'start'
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              Jam Mulai ({formatTimePoint(value.startHour, value.startMinute)})
            </button>
            <button
              type="button"
              onClick={() => {
                setEndpoint('end');
                setDialMode('hour');
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                endpoint === 'end'
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              Jam Selesai ({formatTimePoint(value.endHour, value.endMinute)})
            </button>
          </div>

          {/* Digital Display Selector: Jam . Menit */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setDialMode('hour')}
              className={`px-3.5 py-1.5 rounded-lg font-mono text-2xl font-extrabold transition-colors ${
                dialMode === 'hour'
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-100'
              }`}
              aria-label="Pilih jam pada jam analog"
            >
              {pad2(currentHour)}
            </button>
            <span className="text-2xl font-extrabold text-gray-500">.</span>
            <button
              type="button"
              onClick={() => setDialMode('minute')}
              className={`px-3.5 py-1.5 rounded-lg font-mono text-2xl font-extrabold transition-colors ${
                dialMode === 'minute'
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-100'
              }`}
              aria-label="Pilih menit pada jam analog"
            >
              {pad2(currentMinute)}
            </button>
            <span className="text-xs font-bold text-gray-600 ml-1">WITA</span>
          </div>

          <p className="text-center text-[11px] font-semibold text-gray-600">
            {dialMode === 'hour'
              ? 'Ketuk atau putar jarum untuk memilih Jam (luar: 01–12, dalam: 13–23 & 00)'
              : 'Ketuk atau putar jarum untuk memilih Menit (00–59)'}
          </p>

          {/* 24-Hour Analog Clock Face */}
          <div className="flex justify-center">
            <div
              ref={dialRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => setIsDragging(false)}
              style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
              className="relative rounded-full bg-white border-2 border-gray-200 shadow-sm select-none touch-none cursor-pointer"
              role="slider"
              aria-label={
                dialMode === 'hour' ? 'Pemilih jam analog 24 jam' : 'Pemilih menit analog'
              }
              aria-valuemin={0}
              aria-valuemax={dialMode === 'hour' ? 23 : 59}
              aria-valuenow={dialMode === 'hour' ? currentHour : currentMinute}
            >
              {/* Subtle Inner Ring Guide for Hour Mode */}
              {dialMode === 'hour' && (
                <div
                  className="absolute rounded-full border border-dashed border-gray-200 pointer-events-none"
                  style={{
                    width: INNER_RADIUS * 2,
                    height: INNER_RADIUS * 2,
                    left: CENTER - INNER_RADIUS,
                    top: CENTER - INNER_RADIUS,
                  }}
                />
              )}

              {/* Clock Hand SVG */}
              <svg
                width={DIAL_SIZE}
                height={DIAL_SIZE}
                className="absolute inset-0 pointer-events-none"
              >
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={tipPos.x}
                  y2={tipPos.y}
                  stroke="#1F6B4A"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <circle cx={CENTER} cy={CENTER} r={4.5} fill="#1F6B4A" />
                <circle cx={tipPos.x} cy={tipPos.y} r={16} fill="#1F6B4A" />
                {dialMode === 'minute' && currentMinute % 5 !== 0 && (
                  <circle cx={tipPos.x} cy={tipPos.y} r={3} fill="#FFFFFF" />
                )}
              </svg>

              {/* Numbers on Dial */}
              {dialMode === 'hour' ? (
                <>
                  {OUTER_HOURS.map((hr, idx) => {
                    const pos = polarToCartesian(idx * 30, OUTER_RADIUS);
                    const selected = currentHour === hr;
                    return (
                      <span
                        key={`out-${hr}`}
                        style={{
                          left: pos.x - 16,
                          top: pos.y - 16,
                          width: 32,
                          height: 32,
                        }}
                        className={`absolute flex items-center justify-center rounded-full text-xs font-bold pointer-events-none transition-colors ${
                          selected ? 'text-white' : 'text-gray-800'
                        }`}
                      >
                        {pad2(hr)}
                      </span>
                    );
                  })}
                  {INNER_HOURS.map((hr, idx) => {
                    const pos = polarToCartesian(idx * 30, INNER_RADIUS);
                    const selected = currentHour === hr;
                    return (
                      <span
                        key={`in-${hr}`}
                        style={{
                          left: pos.x - 14,
                          top: pos.y - 14,
                          width: 28,
                          height: 28,
                        }}
                        className={`absolute flex items-center justify-center rounded-full text-[11px] font-semibold pointer-events-none transition-colors ${
                          selected ? 'text-white font-bold' : 'text-gray-500'
                        }`}
                      >
                        {pad2(hr)}
                      </span>
                    );
                  })}
                </>
              ) : (
                <>
                  {MINUTE_TICKS.map((m, idx) => {
                    const pos = polarToCartesian(idx * 30, OUTER_RADIUS);
                    const selected = currentMinute === m;
                    return (
                      <span
                        key={`min-${m}`}
                        style={{
                          left: pos.x - 16,
                          top: pos.y - 16,
                          width: 32,
                          height: 32,
                        }}
                        className={`absolute flex items-center justify-center rounded-full text-xs font-bold pointer-events-none transition-colors ${
                          selected ? 'text-white' : 'text-gray-800'
                        }`}
                      >
                        {pad2(m)}
                      </span>
                    );
                  })}
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-gray-500">Zona waktu: WITA (GMT+8)</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Selesai Atur Jam</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
