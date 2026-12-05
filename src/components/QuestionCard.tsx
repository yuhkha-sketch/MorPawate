import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  FilePenLine,
  Lock,
  MessageSquarePlus,
  Trash2,
  X,
} from 'lucide-react';
import { ANONYMOUS_LABEL, FIELD_LIMITS, type Question } from '../types/question';

interface QuestionCardProps {
  question: Question;
  displayIndex: number;
  isDoctorMode: boolean;
  onToggleAnswered: (question: Question) => Promise<void>;
  onSaveDoctorNote: (question: Question, note: string) => Promise<void>;
  onOpenEdit: (question: Question) => void;
  onOpenDelete: (question: Question) => void;
}

export function QuestionCard({
  question,
  displayIndex,
  isDoctorMode,
  onToggleAnswered,
  onSaveDoctorNote,
  onOpenEdit,
  onOpenDelete,
}: QuestionCardProps) {
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(question.doctorNote ?? '');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const authorName = question.isAnonymous ? ANONYMOUS_LABEL : question.studentName;
  const hasNote = Boolean(question.doctorNote && question.doctorNote.trim().length > 0);
  const isPrivate = Boolean(question.isPrivate);

  const handleToggle = async () => {
    setIsToggling(true);
    try {
      await onToggleAnswered(question);
    } finally {
      setIsToggling(false);
    }
  };

  const handleStartNote = () => {
    setNoteDraft(question.doctorNote ?? '');
    setIsEditingNote(true);
  };

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    try {
      await onSaveDoctorNote(question, noteDraft);
      setIsEditingNote(false);
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <article
      className={`print-card border rounded-2xl p-5 sm:p-6 transition-colors ${
        isPrivate
          ? 'bg-[#FAFCFB] border-[#CFE0D7]'
          : 'bg-white border-[#E8E3D9]'
      }`}
    >
      {/* Card Header: Number + Author + Unboxed Metadata */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            aria-label={isPrivate ? `คำถามส่วนตัวที่ ${displayIndex}` : `คำถามที่ ${displayIndex}`}
            className={`mt-0.5 w-7 h-7 rounded-full text-sm font-semibold inline-flex items-center justify-center shrink-0 tabular-nums ${
              isPrivate
                ? 'bg-[#3D6B59] text-white'
                : 'bg-[#F2EFE8] text-[#3D6B59]'
            }`}
          >
            {displayIndex}
          </span>

          <div className="min-w-0">
            <h3 className="text-[15.5px] font-semibold text-[#232B27] leading-snug">
              {authorName}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5F6862]">
              {isPrivate && (
                <>
                  <span className="inline-flex items-center gap-1 text-[#3D6B59] font-medium">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>ส่วนตัว · เห็นเฉพาะคุณหมอ</span>
                  </span>
                  <span aria-hidden="true" className="text-[#C2BCB0]">
                    ·
                  </span>
                </>
              )}
              {question.topicTag && (
                <>
                  <span>{question.topicTag}</span>
                  <span aria-hidden="true" className="text-[#C2BCB0]">
                    ·
                  </span>
                </>
              )}
              {question.isAnswered ? (
                <span className="inline-flex items-center gap-1 text-[#3D6B59] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>ตอบแล้ว</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#B47B38] font-medium">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>รอคำตอบ</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Question Body preserving all line breaks */}
      <div className="mt-4 pl-0 sm:pl-10">
        <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.85] text-[#2B332E]">
          {question.questionText}
        </p>

        {/* Doctor's Note Read View */}
        {hasNote && !isEditingNote && (
          <div className="mt-4 rounded-xl bg-[#F4F7F5] px-4 py-3.5">
            <p className="text-xs font-semibold text-[#3D6B59] mb-1">
              บันทึกของคุณหมอ
            </p>
            <p className="whitespace-pre-wrap break-words text-sm leading-[1.75] text-[#2B332E]">
              {question.doctorNote}
            </p>
          </div>
        )}

        {/* Doctor's Note Inline Editor (Doctor Mode Only) */}
        {isDoctorMode && isEditingNote && (
          <div className="no-print mt-4 rounded-xl bg-[#F4F7F5] p-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor={`note-${question.id}`}
                className="text-xs font-semibold text-[#3D6B59]"
              >
                บันทึกของคุณหมอ
              </label>
              <span className="text-xs text-[#7D8781] tabular-nums">
                {noteDraft.length.toLocaleString()} / {FIELD_LIMITS.doctorNoteMax.toLocaleString()}
              </span>
            </div>
            <textarea
              id={`note-${question.id}`}
              rows={3}
              value={noteDraft}
              maxLength={FIELD_LIMITS.doctorNoteMax}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="พิมพ์สรุปประเด็นหรือแนวทางตอบสำหรับคลาสนี้..."
              className="w-full px-3 py-2.5 rounded-lg border border-[#D4DFD9] bg-white text-sm leading-relaxed text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingNote(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#5F6862] hover:bg-white transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>ยกเลิก</span>
              </button>
              <button
                type="button"
                disabled={isSavingNote}
                onClick={handleSaveNote}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#3D6B59] hover:bg-[#315849] disabled:opacity-60 text-white text-xs font-medium transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingNote ? 'กำลังบันทึก...' : 'บันทึกโน้ต'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Doctor / Admin Controls (Strictly hidden in Student View) */}
      {isDoctorMode && (
        <div className="no-print mt-5 pt-3.5 border-t border-[#ECE7DE] pl-0 sm:pl-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isToggling}
              onClick={handleToggle}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                question.isAnswered
                  ? 'bg-[#F7F5F0] text-[#B47B38] hover:bg-[#EFEBE2]'
                  : 'bg-[#EDF3F0] text-[#3D6B59] hover:bg-[#E1ECE6]'
              }`}
            >
              {question.isAnswered ? (
                <>
                  <Clock className="w-3.5 h-3.5" />
                  <span>เปลี่ยนเป็นรอคำตอบ</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>ทำเครื่องหมายว่าตอบแล้ว</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStartNote}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E5E0D5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#232B27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#3D6B59]" />
              <span>{hasNote ? 'แก้ไขบันทึกของคุณหมอ' : 'เพิ่มบันทึกของคุณหมอ'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenEdit(question)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#5F6862] hover:text-[#232B27] hover:bg-[#F7F5F0] inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FilePenLine className="w-3.5 h-3.5" />
              <span>แก้ไข</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDelete(question)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#9F483A] hover:bg-[#FDF2F0] inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ลบ</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
