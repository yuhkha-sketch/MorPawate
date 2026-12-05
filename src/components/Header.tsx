import { Lock, Settings, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  isDoctorMode: boolean;
  onOpenPinModal: () => void;
  onLockDoctorMode: () => void;
  onOpenPinSettings: () => void;
}

export function Header({
  isDoctorMode,
  onOpenPinModal,
  onLockDoctorMode,
  onOpenPinSettings,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-[#F7F5F0]/90 backdrop-blur-md border-b border-[#E8E3D9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <a
          href="#top"
          className="text-base sm:text-lg font-semibold tracking-tight text-[#232B27] whitespace-nowrap shrink-0 truncate"
        >
          รวบรวมคำถามให้คุณหมอ
        </a>

        <div className="flex items-center gap-2 shrink-0">
          {isDoctorMode ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EDF3F0] text-[#3D6B59] text-xs font-medium whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">โหมดคุณหมอ (ปลดล็อกแล้ว)</span>
                <span className="sm:hidden">ปลดล็อกแล้ว</span>
              </span>

              <button
                type="button"
                onClick={onOpenPinSettings}
                aria-label="ตั้งค่ารหัส PIN"
                title="ตั้งค่ารหัส PIN"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#5F6862] hover:text-[#232B27] hover:bg-white/80 transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onLockDoctorMode}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8D2C5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#232B27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#5F6862]" />
                <span>ล็อกหน้าจอ</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenPinModal}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#5F6862] hover:text-[#232B27] hover:bg-white/80 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>โหมดคุณหมอ</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
