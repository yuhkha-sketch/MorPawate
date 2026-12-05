import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  ANONYMOUS_LABEL,
  FIELD_LIMITS,
  TOPIC_OPTIONS,
  type Question,
} from '../types/question';

interface EditQuestionModalProps {
  question: Question | null;
  onClose: () => void;
  onSave: (
    questionId: string,
    updates: {
      studentName: string;
      isAnonymous: boolean;
      topicTag: string;
      questionText: string;
      doctorNote: string;
    }
  ) => Promise<void>;
}

export function EditQuestionModal({
  question,
  onClose,
  onSave,
}: EditQuestionModalProps) {
  const [studentName, setStudentName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [topicTag, setTopicTag] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [doctorNote, setDoctorNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!question) return;
    setStudentName(question.isAnonymous ? ANONYMOUS_LABEL : question.studentName);
    setIsAnonymous(question.isAnonymous);
    setTopicTag(question.topicTag);
    setQuestionText(question.questionText);
    setDoctorNote(question.doctorNote ?? '');
    setError('');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [question, onClose]);

  if (!question) return null;

  const hasCustomTopic =
    topicTag !== '' && !TOPIC_OPTIONS.some((opt) => opt.value === topicTag);

  const handleAnonymousChange = (checked: boolean) => {
    setIsAnonymous(checked);
    if (checked) {
      setStudentName(ANONYMOUS_LABEL);
    } else if (studentName === ANONYMOUS_LABEL) {
      setStudentName('');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const effectiveName = isAnonymous ? ANONYMOUS_LABEL : studentName.trim();
    const trimmedQuestion = questionText.trim();

    if (!effectiveName) {
      setError('กรุณาระบุชื่อผู้ถาม');
      return;
    }
    if (!trimmedQuestion) {
      setError('กรุณาระบุข้อความคำถาม');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await onSave(question.id, {
        studentName: effectiveName,
        isAnonymous,
        topicTag,
        questionText: trimmedQuestion,
        doctorNote: doctorNote.trim(),
      });
      onClose();
    } catch {
      setError('ไม่สามารถบันทึกการแก้ไขได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#232B27]/40 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#E8E3D9] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3
            id="edit-modal-title"
            className="text-base font-semibold text-[#232B27]"
          >
            แก้ไขคำถาม
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#8A918C] hover:text-[#232B27] hover:bg-[#F7F5F0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-student-name"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              ชื่อ / ชื่อเล่น
            </label>
            <input
              id="edit-student-name"
              type="text"
              value={studentName}
              disabled={isAnonymous}
              readOnly={isAnonymous}
              maxLength={FIELD_LIMITS.studentNameMax}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDD7CB] text-sm text-[#232B27] disabled:bg-[#F3F1EC] disabled:text-[#5F6862] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => handleAnonymousChange(e.target.checked)}
                className="w-4 h-4 rounded accent-[#3D6B59] cursor-pointer"
              />
              <span className="text-xs text-[#5F6862]">ไม่ประสงค์ออกนาม</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="edit-topic"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              หัวข้อ / คลาสเรียน
            </label>
            <select
              id="edit-topic"
              value={topicTag}
              onChange={(e) => setTopicTag(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDD7CB] bg-white text-sm text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15 cursor-pointer"
            >
              {TOPIC_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {hasCustomTopic && <option value={topicTag}>{topicTag}</option>}
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-question-text"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              คำถาม
            </label>
            <textarea
              id="edit-question-text"
              rows={6}
              value={questionText}
              maxLength={FIELD_LIMITS.questionTextMax}
              onChange={(e) => setQuestionText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD7CB] text-sm leading-relaxed text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          <div>
            <label
              htmlFor="edit-doctor-note"
              className="block text-sm font-medium text-[#232B27] mb-1"
            >
              บันทึกของคุณหมอ
            </label>
            <textarea
              id="edit-doctor-note"
              rows={3}
              value={doctorNote}
              maxLength={FIELD_LIMITS.doctorNoteMax}
              onChange={(e) => setDoctorNote(e.target.value)}
              placeholder="บันทึกเพิ่มเติมของคุณหมอ (ไม่บังคับ)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD7CB] text-sm leading-relaxed text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#A64B3C]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDD7CB] bg-white hover:bg-[#FAF9F6] text-sm font-medium text-[#5F6862] transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#3D6B59] hover:bg-[#315849] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
