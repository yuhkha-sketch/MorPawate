import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  Download,
  FileText,
  Lock,
  Printer,
  Search,
  X,
} from 'lucide-react';
import type { FilterStatus } from '../types/question';

interface QuestionsToolbarProps {
  filterStatus: FilterStatus;
  onFilterChange: (status: FilterStatus) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isDoctorMode: boolean;
  counts: {
    all: number;
    pending: number;
    answered: number;
    privateCount: number;
  };
  onCopyAllLine: () => void;
  onCopyPendingLine: () => void;
  onCopyPrivateForDoctor: () => void;
  onDownloadTxt: () => void;
  onPrint: () => void;
}

export function QuestionsToolbar({
  filterStatus,
  onFilterChange,
  searchQuery,
  onSearchChange,
  isDoctorMode,
  counts,
  onCopyAllLine,
  onCopyPendingLine,
  onCopyPrivateForDoctor,
  onDownloadTxt,
  onPrint,
}: QuestionsToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const tabs: { key: FilterStatus; label: string; count: number; icon?: boolean }[] = [
    { key: 'all', label: 'ทั้งหมด', count: counts.all },
    { key: 'pending', label: 'รอคำตอบ', count: counts.pending },
    { key: 'answered', label: 'ตอบแล้ว', count: counts.answered },
    ...(isDoctorMode
      ? [
          {
            key: 'private' as const,
            label: 'ส่วนตัว',
            count: counts.privateCount,
            icon: true,
          },
        ]
      : []),
  ];

  return (
    <div className="no-print space-y-3">
      {/* Row 1: Section Title + LINE & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[#232B27] tracking-tight">
          รายการคำถามในคลาส
        </h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyAllLine}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#3D6B59] text-xs sm:text-sm font-medium text-[#3D6B59] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-4 h-4 shrink-0" />
            <span>คัดลอกส่งไลน์</span>
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#3D6B59]/60 text-xs sm:text-sm font-medium text-[#232B27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#5F6862] shrink-0" />
              <span>ส่งออก</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#5F6862] transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-[#E8E3D9] shadow-lg shadow-[#232B27]/8 py-1.5 z-20"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onCopyPendingLine();
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2 text-left text-sm text-[#232B27] hover:bg-[#F7F5F0] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#B47B38] shrink-0" />
                  <span>คัดลอกเฉพาะคำถามที่รอคำตอบ</span>
                </button>

                {isDoctorMode && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onCopyPrivateForDoctor();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left text-sm text-[#232B27] hover:bg-[#F7F5F0] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-[#3D6B59] shrink-0" />
                    <span>คัดลอกคำถามส่วนตัว (คุณหมอ)</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDownloadTxt();
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2 text-left text-sm text-[#232B27] hover:bg-[#F7F5F0] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#3D6B59] shrink-0" />
                  <span>ดาวน์โหลดไฟล์ .txt</span>
                </button>

                <div className="my-1 border-t border-[#ECE7DE]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onPrint();
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2 text-left text-sm text-[#232B27] hover:bg-[#F7F5F0] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#5F6862] shrink-0" />
                  <span>พิมพ์สำหรับใช้ในคลาส</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Segmented Filter Tabs + Search Input */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div
          role="tablist"
          aria-label="กรองตามสถานะคำถาม"
          className="inline-flex items-center p-1 rounded-xl bg-[#EDE9E0] w-full sm:w-auto overflow-x-auto"
        >
          {tabs.map((tab) => {
            const active = filterStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange(tab.key)}
                className={`flex-1 sm:flex-initial min-h-[38px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-white text-[#232B27] shadow-xs'
                    : 'text-[#5F6862] hover:text-[#232B27]'
                }`}
              >
                {tab.icon && <Lock className="w-3.5 h-3.5 text-[#3D6B59] shrink-0" />}
                <span>{tab.label}</span>
                <span className="text-xs opacity-70 tabular-nums">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8A918C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาตามชื่อ หัวข้อ หรือคำสำคัญ..."
            aria-label="ค้นหาคำถาม"
            className="w-full min-h-[46px] pl-10 pr-10 py-2 rounded-xl border border-[#DDD7CB] bg-white text-sm text-[#232B27] placeholder:text-[#969D98] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="ล้างคำค้นหา"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#8A918C] hover:text-[#232B27] hover:bg-[#F7F5F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
