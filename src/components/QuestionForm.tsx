import { useState, type FormEvent } from 'react';
import { Copy, Lock, Send, Users } from 'lucide-react';
import {
  copyTextToClipboard,
  formatPrivateLineMessage,
  PRIVATE_NOTICE_TEXT,
} from '../lib/formatters';
import { ANONYMOUS_LABEL, FIELD_LIMITS, TOPIC_OPTIONS } from '../types/question';

interface QuestionFormProps {
  onSubmitQuestion: (data: {
    studentName: string;
    isAnonymous: boolean;
    isPrivate: boolean;
    topicTag: string;
    questionText: string;
  }) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function QuestionForm({ onSubmitQuestion, onNotify }: QuestionFormProps) {
  const [studentName, setStudentName] = useState('');
  const [savedRealName, setSavedRealName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [topicTag, setTopicTag] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleAnonymousToggle = (checked: boolean) => {
    setIsAnonymous(checked);
    setValidationError('');
    if (checked) {
      setSavedRealName(studentName);
      setStudentName(ANONYMOUS_LABEL);
    } else {
      setStudentName(savedRealName === ANONYMOUS_LABEL ? '' : savedRealName);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');

    const effectiveName = isAnonymous ? ANONYMOUS_LABEL : studentName.trim();
    const trimmedQuestion = questionText.trim();

    if (!effectiveName) {
      setValidationError('กรุณาระบุชื่อหรือชื่อเล่น (หรือเลือกไม่ประสงค์ออกนาม)');
      return;
    }

    if (!trimmedQuestion) {
      setValidationError('กรุณาเขียนคำถามที่ต้องการเรียนถามคุณหมอ');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitQuestion({
        studentName: effectiveName,
        isAnonymous,
        isPrivate,
        topicTag,
        questionText: trimmedQuestion,
      });

      setQuestionText('');
      setTopicTag('');
      if (!isAnonymous) {
        setStudentName('');
        setSavedRealName('');
      }
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'ไม่สามารถบันทึกคำถามได้ กรุณาลองใหม่อีกครั้ง';
      onNotify(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyPrivate = async () => {
    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion) {
      setValidationError('กรุณาเขียนคำถามก่อนคัดลอกเพื่อส่งส่วนตัว');
      return;
    }
    setValidationError('');
    const formatted = formatPrivateLineMessage({
      studentName: isAnonymous ? ANONYMOUS_LABEL : studentName,
      isAnonymous,
      topicTag,
      questionText: trimmedQuestion,
    });
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      onNotify('คัดลอกคำถามแล้ว สามารถนำไปวางในไลน์ส่วนตัวได้เลยค่ะ', 'success');
    } else {
      onNotify('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกข้อความด้วยตนเอง', 'error');
    }
  };

  return (
    <section
      aria-labelledby="submit-question-heading"
      className="no-print bg-white border border-[#E8E3D9] rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="submit-question-heading"
          className="text-lg font-semibold text-[#232B27] tracking-tight"
        >
          ฝากคำถามถึงคุณหมอ
        </h2>
        <p className="mt-1 text-sm text-[#5F6862]">
          เลือกส่งเข้ากลุ่ม หรือส่งเป็นส่วนตัวให้เห็นเฉพาะคุณหมอได้ค่ะ
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Visibility selector: Public Group vs Private to Doctor */}
        <div>
          <span className="block text-sm font-medium text-[#232B27] mb-1.5">
            รูปแบบการส่งคำถาม
          </span>
          <div
            role="radiogroup"
            aria-label="รูปแบบการส่งคำถาม"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFECE5]"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!isPrivate}
              onClick={() => setIsPrivate(false)}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                !isPrivate
                  ? 'bg-white text-[#232B27] shadow-xs'
                  : 'text-[#5F6862] hover:text-[#232B27]'
              }`}
            >
              <Users className="w-4 h-4 shrink-0 text-[#3D6B59]" />
              <span>ส่งเข้ากลุ่ม</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isPrivate}
              onClick={() => setIsPrivate(true)}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                isPrivate
                  ? 'bg-white text-[#3D6B59] shadow-xs'
                  : 'text-[#5F6862] hover:text-[#232B27]'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0 text-[#3D6B59]" />
              <span>ส่งส่วนตัวถึงคุณหมอ</span>
            </button>
          </div>

          {isPrivate && (
            <p className="mt-2 rounded-xl bg-[#EDF3F0] px-3.5 py-2.5 text-xs leading-relaxed text-[#315849]">
              คำถามนี้จะถูกส่งตรงเข้าโหมดคุณหมอเท่านั้น เพื่อนร่วมคลาสในกลุ่มจะมองไม่เห็นค่ะ
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="student-name"
            className="block text-sm font-medium text-[#232B27] mb-1.5"
          >
            ชื่อ / ชื่อเล่น
          </label>
          <input
            id="student-name"
            type="text"
            value={studentName}
            disabled={isAnonymous}
            readOnly={isAnonymous}
            maxLength={FIELD_LIMITS.studentNameMax}
            onChange={(e) => {
              setStudentName(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="เช่น น้อยหน่า, ครูต้อม"
            className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#DDD7CB] bg-white text-[15px] text-[#232B27] placeholder:text-[#969D98] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15 disabled:bg-[#F3F1EC] disabled:text-[#5F6862] disabled:cursor-not-allowed transition-colors"
          />

          <label className="mt-2 inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => handleAnonymousToggle(e.target.checked)}
              className="w-4 h-4 rounded border-[#C8C2B6] accent-[#3D6B59] cursor-pointer"
            />
            <span className="text-sm text-[#5F6862]">ไม่ประสงค์ออกนาม</span>
          </label>
        </div>

        <div>
          <label
            htmlFor="topic-tag"
            className="block text-sm font-medium text-[#232B27] mb-1.5"
          >
            หัวข้อ / คลาสเรียน <span className="font-normal text-[#8A918C]">(ไม่บังคับ)</span>
          </label>
          <select
            id="topic-tag"
            value={topicTag}
            onChange={(e) => setTopicTag(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#DDD7CB] bg-white text-[15px] text-[#232B27] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15 transition-colors cursor-pointer"
          >
            {TOPIC_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label
              htmlFor="question-text"
              className="block text-sm font-medium text-[#232B27]"
            >
              คำถามของคุณ
            </label>
            <span className="text-xs text-[#8A918C] tabular-nums">
              {questionText.length.toLocaleString()} / {FIELD_LIMITS.questionTextMax.toLocaleString()}
            </span>
          </div>
          <textarea
            id="question-text"
            rows={5}
            value={questionText}
            maxLength={FIELD_LIMITS.questionTextMax}
            onChange={(e) => {
              setQuestionText(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder={
              isPrivate
                ? 'เขียนคำถามส่วนตัวถึงคุณหมอได้เลยค่ะ (ไม่แสดงในรายการกลุ่ม)...'
                : 'เล่าบริบทหรือสิ่งที่อยากเรียนถามคุณหมอได้เลยค่ะ...'
            }
            className="w-full px-3.5 py-3 rounded-xl border border-[#DDD7CB] bg-white text-[15px] leading-[1.75] text-[#232B27] placeholder:text-[#969D98] focus:outline-none focus:border-[#3D6B59] focus:ring-2 focus:ring-[#3D6B59]/15 transition-colors resize-y"
          />
        </div>

        {validationError && (
          <p role="alert" className="text-sm text-[#A64B3C]">
            {validationError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#3D6B59] hover:bg-[#315849] disabled:opacity-60 text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
        >
          {isPrivate ? (
            <Lock className="w-4 h-4 shrink-0" />
          ) : (
            <Send className="w-4 h-4 shrink-0" />
          )}
          <span>
            {isSubmitting
              ? 'กำลังบันทึกคำถาม...'
              : isPrivate
                ? 'ส่งคำถามส่วนตัวถึงคุณหมอ'
                : 'เพิ่มคำถามเข้ากลุ่ม'}
          </span>
        </button>

        <div className="rounded-xl bg-[#F7F5F0] p-4 space-y-3">
          <p className="text-xs sm:text-[13px] leading-relaxed text-[#5F6862]">
            {PRIVATE_NOTICE_TEXT}
          </p>
          <button
            type="button"
            onClick={handleCopyPrivate}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-[#DDD7CB] hover:border-[#3D6B59]/40 text-xs font-medium text-[#3D6B59] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>คัดลอกส่งส่วนตัวทางไลน์</span>
          </button>
        </div>
      </form>
    </section>
  );
}
