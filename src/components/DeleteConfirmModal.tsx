import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { ANONYMOUS_LABEL, type Question } from '../types/question';

interface DeleteConfirmModalProps {
  target: { question: Question; displayIndex: number } | null;
  onClose: () => void;
  onConfirmDelete: (question: Question) => Promise<void>;
}

export function DeleteConfirmModal({
  target,
  onClose,
  onConfirmDelete,
}: DeleteConfirmModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const authorName = target.question.isAnonymous
    ? ANONYMOUS_LABEL
    : target.question.studentName;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirmDelete(target.question);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#232B27]/40 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm bg-white border border-[#E8E3D9] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FDF2F0] text-[#9F483A] inline-flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </span>
            <h3
              id="delete-modal-title"
              className="text-base font-semibold text-[#232B27]"
            >
              ยืนยันการลบคำถาม
            </h3>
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

        <p className="mt-4 text-sm text-[#5F6862] leading-relaxed">
          ต้องการลบ{target.question.isPrivate ? 'คำถามส่วนตัว' : 'คำถาม'}ข้อที่{' '}
          <span className="font-semibold text-[#232B27] tabular-nums">{target.displayIndex}</span> ของ{' '}
          <span className="font-semibold text-[#232B27]">{authorName}</span> ใช่หรือไม่? การลบนี้ไม่สามารถย้อนกลับได้
        </p>

        <div className="mt-6 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#DDD7CB] bg-white hover:bg-[#FAF9F6] text-sm font-medium text-[#5F6862] transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#9F483A] hover:bg-[#863B2F] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {isDeleting ? 'กำลังลบ...' : 'ลบคำถาม'}
          </button>
        </div>
      </div>
    </div>
  );
}
