import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';

interface DoctorPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerifyPin: (pin: string) => Promise<boolean>;
}

export function DoctorPinModal({
  isOpen,
  onClose,
  onVerifyPin,
}: DoctorPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPin('');
    setError('');
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setError('กรุณากรอกรหัส PIN');
      return;
    }
    setIsChecking(true);
    setError('');
    try {
      const ok = await onVerifyPin(pin);
      if (!ok) {
        setError('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
        setPin('');
        inputRef.current?.focus();
      }
    } catch {
      setError('ไม่สามารถตรวจสอบรหัสได้ กรุณาลองใหม่');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#232B27]/40 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white border border-[#E8E3D9] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EDF3F0] text-[#3D6B59] inline-flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <h3
                id="pin-modal-title"
                className="text-base font-semibold text-[#232B27]"
              >
                เข้าสู่โหมดคุณหมอ
              </h3>
              <p className="text-xs text-[#5F6862]">
                สำหรับจัดการสถานะคำถามและบันทึกของคุณหมอ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#8A918C] hover:text-[#232B27] hover:bg-[#F7F5F0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="doctor-pin-input"
              className="block text-sm font-medium text-[#232B27] mb-1.5"
            >
              รหัส PIN
            </label>
            <input
              ref={inputRef}
              id="doctor-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="กรอกรหัส PIN"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-white text-center text-lg tracking-[0.35em] text-[#232B27] placeholder:tracking-normal placeholder:text-sm placeholder:text-[#969D98] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#A64B3C] text-center">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#DDD7CB] bg-white hover:bg-[#FAF9F6] text-sm font-medium text-[#5F6862] transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isChecking}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#3D6B59] hover:bg-[#315849] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isChecking ? 'กำลังตรวจสอบ...' : 'ปลดล็อก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
