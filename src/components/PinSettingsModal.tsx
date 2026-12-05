import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';

interface PinSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChangePin: (currentPin: string, newPin: string) => Promise<void>;
}

export function PinSettingsModal({
  isOpen,
  onClose,
  onChangePin,
}: PinSettingsModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setError('');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentPin.trim()) {
      setError('กรุณากรอกรหัส PIN ปัจจุบัน');
      return;
    }
    if (newPin.trim().length < 4 || newPin.trim().length > 12) {
      setError('รหัส PIN ใหม่ควรมีความยาว 4–12 หลัก');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setError('รหัส PIN ใหม่และยืนยันรหัสไม่ตรงกัน');
      return;
    }

    setIsSaving(true);
    try {
      await onChangePin(currentPin.trim(), newPin.trim());
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'ไม่สามารถเปลี่ยนรหัส PIN ได้ กรุณาลองใหม่'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-settings-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#232B27]/40 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white border border-[#E8E3D9] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EDF3F0] text-[#3D6B59] inline-flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h3
                id="pin-settings-title"
                className="text-base font-semibold text-[#232B27]"
              >
                ตั้งค่ารหัส PIN โหมดคุณหมอ
              </h3>
              <p className="text-xs text-[#5F6862]">
                เปลี่ยนรหัสสำหรับผู้จัดคลาสหรือคุณหมอ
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="current-pin"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              รหัส PIN ปัจจุบัน
            </label>
            <input
              id="current-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDD7CB] text-sm text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          <div>
            <label
              htmlFor="new-pin"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              รหัส PIN ใหม่ (4–12 หลัก)
            </label>
            <input
              id="new-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDD7CB] text-sm text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-pin"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              ยืนยันรหัส PIN ใหม่
            </label>
            <input
              id="confirm-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDD7CB] text-sm text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#A64B3C]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#DDD7CB] bg-white hover:bg-[#FAF9F6] text-sm font-medium text-[#5F6862] transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#3D6B59] hover:bg-[#315849] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกรหัสใหม่'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
