import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { DoctorPinModal } from './components/DoctorPinModal';
import { EditQuestionModal } from './components/EditQuestionModal';
import { Header } from './components/Header';
import { PinSettingsModal } from './components/PinSettingsModal';
import { QuestionCard } from './components/QuestionCard';
import { QuestionForm } from './components/QuestionForm';
import { QuestionsToolbar } from './components/QuestionsToolbar';
import { SummaryStats } from './components/SummaryStats';
import { Toast, type ToastState } from './components/Toast';
import { DOCTOR_SESSION_STORAGE_KEY } from './config/doctorConfig';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatLineList,
  formatPrivateDoctorList,
} from './lib/formatters';
import {
  createPrivateQuestion,
  createQuestion,
  deleteQuestionById,
  ensureInitialQuestionsSeeded,
  subscribeToPrivateQuestions,
  subscribeToQuestions,
  toggleQuestionAnswered,
  updateDoctorNote,
  updateDoctorPin,
  updateQuestionDetails,
  verifyDoctorPin,
} from './services/questionsService';
import type { FilterStatus, Question } from './types/question';

export default function App() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [privateQuestions, setPrivateQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isDoctorMode, setIsDoctorMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DOCTOR_SESSION_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isPinSettingsOpen, setIsPinSettingsOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<{
    question: Question;
    displayIndex: number;
  } | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // One-time initial seeding + real-time public Firestore subscription
  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | null = null;

    async function init() {
      try {
        await ensureInitialQuestionsSeeded();
      } catch (err) {
        console.error('Initial seeding error:', err);
      }

      if (!isMounted) return;

      unsubscribe = subscribeToQuestions(
        (items) => {
          if (!isMounted) return;
          setQuestions(items);
          setIsLoading(false);
          setLoadError(null);
        },
        (err) => {
          if (!isMounted) return;
          setIsLoading(false);
          setLoadError(err.message);
        }
      );
    }

    void init();

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Real-time subscription for confidential private questions ONLY when Doctor Mode is unlocked
  useEffect(() => {
    if (!isDoctorMode) {
      setPrivateQuestions([]);
      return;
    }

    let isMounted = true;
    const unsubscribe = subscribeToPrivateQuestions(
      (items) => {
        if (!isMounted) return;
        setPrivateQuestions(items);
      },
      (err) => {
        console.error('Private questions listener error:', err);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isDoctorMode]);

  // Combine visible questions: public only for students, public + private for Doctor Mode
  const allVisibleQuestions = useMemo(() => {
    if (!isDoctorMode) return questions;
    return [...questions, ...privateQuestions];
  }, [isDoctorMode, questions, privateQuestions]);

  const counts = useMemo(() => {
    const answered = allVisibleQuestions.filter((q) => q.isAnswered).length;
    const total = allVisibleQuestions.length;
    return {
      all: total,
      pending: total - answered,
      answered,
      privateCount: isDoctorMode ? privateQuestions.length : 0,
    };
  }, [allVisibleQuestions, isDoctorMode, privateQuestions.length]);

  // Separate sequential numbering for public questions (1..N) and private questions (1..M)
  const indexedPublic = useMemo(
    () =>
      questions.map((question, idx) => ({
        question,
        displayIndex: idx + 1,
      })),
    [questions]
  );

  const indexedPrivate = useMemo(
    () =>
      isDoctorMode
        ? privateQuestions.map((question, idx) => ({
            question,
            displayIndex: idx + 1,
          }))
        : [],
    [isDoctorMode, privateQuestions]
  );

  const filterItem = useCallback(
    (question: Question) => {
      if (filterStatus === 'pending' && question.isAnswered) return false;
      if (filterStatus === 'answered' && !question.isAnswered) return false;
      if (filterStatus === 'private' && !question.isPrivate) return false;
      const needle = searchQuery.trim().toLowerCase();
      if (!needle) return true;
      const haystack = [
        question.studentName,
        question.topicTag,
        question.questionText,
        question.doctorNote ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    },
    [filterStatus, searchQuery]
  );

  const filteredPublic = useMemo(
    () =>
      filterStatus === 'private'
        ? []
        : indexedPublic.filter(({ question }) => filterItem(question)),
    [filterStatus, indexedPublic, filterItem]
  );

  const filteredPrivate = useMemo(
    () =>
      isDoctorMode
        ? indexedPrivate.filter(({ question }) => filterItem(question))
        : [],
    [isDoctorMode, indexedPrivate, filterItem]
  );

  const totalDisplayed = filteredPublic.length + filteredPrivate.length;

  const handleSubmitQuestion = async (data: {
    studentName: string;
    isAnonymous: boolean;
    isPrivate: boolean;
    topicTag: string;
    questionText: string;
  }) => {
    if (data.isPrivate) {
      await createPrivateQuestion({
        studentName: data.studentName,
        isAnonymous: data.isAnonymous,
        topicTag: data.topicTag,
        questionText: data.questionText,
      });
      showToast(
        'ส่งคำถามส่วนตัวถึงคุณหมอเรียบร้อยแล้วค่ะ (ไม่แสดงในกลุ่ม)',
        'success'
      );
      return;
    }

    const maxOrder = questions.reduce(
      (max, q) => (q.orderNumber > max ? q.orderNumber : max),
      0
    );
    await createQuestion({
      studentName: data.studentName,
      isAnonymous: data.isAnonymous,
      topicTag: data.topicTag,
      questionText: data.questionText,
      nextOrderNumber: maxOrder + 1,
    });
    showToast('ส่งคำถามเข้ากลุ่มเรียบร้อยแล้วค่ะ', 'success');
  };

  const handleVerifyPin = async (pin: string): Promise<boolean> => {
    const valid = await verifyDoctorPin(pin);
    if (valid) {
      setIsDoctorMode(true);
      try {
        sessionStorage.setItem(DOCTOR_SESSION_STORAGE_KEY, 'true');
      } catch {
        // Ignore storage restrictions
      }
      setIsPinModalOpen(false);
      showToast('ปลดล็อกโหมดคุณหมอเรียบร้อยแล้ว', 'success');
    }
    return valid;
  };

  const handleLockDoctorMode = () => {
    setIsDoctorMode(false);
    setPrivateQuestions([]);
    setEditingQuestion(null);
    setDeletingTarget(null);
    setIsPinSettingsOpen(false);
    if (filterStatus === 'private') {
      setFilterStatus('all');
    }
    try {
      sessionStorage.removeItem(DOCTOR_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    showToast('ล็อกหน้าจอกลับสู่โหมดผู้เรียนแล้ว', 'info');
  };

  const handleChangePin = async (currentPin: string, newPin: string) => {
    await updateDoctorPin(currentPin, newPin);
    showToast('เปลี่ยนรหัส PIN โหมดคุณหมอเรียบร้อยแล้ว', 'success');
  };

  const handleToggleAnswered = async (question: Question) => {
    try {
      const next = !question.isAnswered;
      await toggleQuestionAnswered(question.id, next, question.isPrivate);
      showToast(
        next ? 'ทำเครื่องหมายว่าตอบแล้ว' : 'เปลี่ยนสถานะเป็นรอคำตอบแล้ว',
        'success'
      );
    } catch {
      showToast('ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่', 'error');
    }
  };

  const handleSaveDoctorNote = async (question: Question, note: string) => {
    try {
      await updateDoctorNote(question.id, note, question.isPrivate);
      showToast('บันทึกโน้ตของคุณหมอเรียบร้อยแล้ว', 'success');
    } catch {
      showToast('ไม่สามารถบันทึกโน้ตได้ กรุณาลองใหม่', 'error');
    }
  };

  const handleSaveEdit = async (
    questionId: string,
    updates: {
      studentName: string;
      isAnonymous: boolean;
      topicTag: string;
      questionText: string;
      doctorNote: string;
    }
  ) => {
    await updateQuestionDetails(questionId, updates, editingQuestion?.isPrivate);
    showToast('บันทึกการแก้ไขคำถามเรียบร้อยแล้ว', 'success');
  };

  const handleConfirmDelete = async (question: Question) => {
    try {
      await deleteQuestionById(question.id, question.isPrivate);
      showToast('ลบคำถามเรียบร้อยแล้ว', 'info');
    } catch {
      showToast('ไม่สามารถลบคำถามได้ กรุณาลองใหม่', 'error');
    }
  };

  // Group LINE copy ALWAYS excludes private questions to prevent accidental leaks
  const handleCopyAllLine = async () => {
    if (questions.length === 0) {
      showToast('ยังไม่มีคำถามในกลุ่มให้คัดลอก', 'info');
      return;
    }
    const text = formatLineList(questions);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast('คัดลอกรายการคำถามกลุ่มสำหรับส่งไลน์แล้วค่ะ', 'success');
    } else {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลองใหม่', 'error');
    }
  };

  const handleCopyPendingLine = async () => {
    const pendingList = questions.filter((q) => !q.isAnswered);
    if (pendingList.length === 0) {
      showToast('ไม่มีคำถามกลุ่มที่รอคำตอบในขณะนี้', 'info');
      return;
    }
    const text = formatLineList(questions, {
      title: 'รวบรวมคำถามให้คุณหมอ (เฉพาะที่รอคำตอบ)',
      onlyPending: true,
    });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast(`คัดลอกคำถามที่รอคำตอบ ${pendingList.length} ข้อแล้วค่ะ`, 'success');
    } else {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลองใหม่', 'error');
    }
  };

  const handleCopyPrivateForDoctor = async () => {
    if (!isDoctorMode || privateQuestions.length === 0) {
      showToast('ยังไม่มีคำถามส่วนตัวถึงคุณหมอ', 'info');
      return;
    }
    const text = formatPrivateDoctorList(privateQuestions);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast(`คัดลอกคำถามส่วนตัว ${privateQuestions.length} ข้อแล้วค่ะ`, 'success');
    } else {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลองใหม่', 'error');
    }
  };

  const handleDownloadTxt = () => {
    if (questions.length === 0) {
      showToast('ยังไม่มีคำถามสำหรับดาวน์โหลด', 'info');
      return;
    }
    const text = formatLineList(questions);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`รวบรวมคำถามให้คุณหมอ-${dateStamp}.txt`, text);
    showToast('ดาวน์โหลดไฟล์ข้อความ (.txt) เรียบร้อยแล้ว', 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="top" className="min-h-screen bg-[#F7F5F0] text-[#232B27] flex flex-col">
      <Header
        isDoctorMode={isDoctorMode}
        onOpenPinModal={() => setIsPinModalOpen(true)}
        onLockDoctorMode={handleLockDoctorMode}
        onOpenPinSettings={() => setIsPinSettingsOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Quiet Intro Header */}
        <section className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#232B27] tracking-tight text-balance">
            รวบรวมคำถามให้คุณหมอ
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5F6862] max-w-2xl">
            พื้นที่ฝากคำถามและแบ่งปันประสบการณ์สำหรับผู้เรียนคลาสสติและจิตวิทยา
            (ซาเทียร์ · Brainspotting · Happier)
          </p>
        </section>

        {/* Summary Stats Bar */}
        <SummaryStats
          total={counts.all}
          pending={counts.pending}
          answered={counts.answered}
          isDoctorMode={isDoctorMode}
          privateCount={counts.privateCount}
        />

        {/* Responsive 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Student Submission Form */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <QuestionForm
              onSubmitQuestion={handleSubmitQuestion}
              onNotify={showToast}
            />
          </div>

          {/* Right Column: Filter, Search, Exports & Live Questions Feed */}
          <div className="lg:col-span-7 space-y-4">
            <QuestionsToolbar
              filterStatus={filterStatus}
              onFilterChange={setFilterStatus}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              isDoctorMode={isDoctorMode}
              counts={counts}
              onCopyAllLine={handleCopyAllLine}
              onCopyPendingLine={handleCopyPendingLine}
              onCopyPrivateForDoctor={handleCopyPrivateForDoctor}
              onDownloadTxt={handleDownloadTxt}
              onPrint={handlePrint}
            />

            {/* Print-Only Summary Header */}
            <div className="hidden print-only pb-2 border-b border-[#D6D3CB]">
              <p className="text-sm text-[#5F6862]">
                จำนวนคำถามที่แสดง: {totalDisplayed} ข้อ (ทั้งหมด {counts.all} · รอคำตอบ{' '}
                {counts.pending} · ตอบแล้ว {counts.answered})
              </p>
            </div>

            {isLoading ? (
              <div className="space-y-4" aria-busy="true" aria-label="กำลังโหลดคำถาม">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-3 animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-[#EFECE5]" />
                      <div className="h-4 w-36 rounded bg-[#EFECE5]" />
                    </div>
                    <div className="pl-10 space-y-2">
                      <div className="h-3.5 w-full rounded bg-[#F3F0EA]" />
                      <div className="h-3.5 w-5/6 rounded bg-[#F3F0EA]" />
                      <div className="h-3.5 w-2/3 rounded bg-[#F3F0EA]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 text-center space-y-2">
                <p className="text-sm font-medium text-[#9F483A]">
                  ไม่สามารถโหลดรายการคำถามได้ในขณะนี้
                </p>
                <p className="text-xs text-[#5F6862]">
                  กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองรีเฟรชหน้าเว็บอีกครั้ง
                </p>
              </div>
            ) : totalDisplayed === 0 ? (
              <div className="bg-white border border-[#E8E3D9] rounded-2xl p-10 text-center space-y-2">
                <p className="text-[15px] font-medium text-[#232B27]">
                  {searchQuery.trim()
                    ? 'ไม่พบคำถามที่ตรงกับคำค้นหา'
                    : filterStatus === 'private'
                      ? 'ยังไม่มีคำถามส่วนตัวส่งถึงคุณหมอ'
                      : filterStatus === 'answered'
                        ? 'ยังไม่มีคำถามที่ทำเครื่องหมายว่าตอบแล้ว'
                        : filterStatus === 'pending'
                          ? 'ตอบครบทุกคำถามแล้วค่ะ'
                          : 'ยังไม่มีคำถามในรายการ'}
                </p>
                <p className="text-sm text-[#5F6862]">
                  {searchQuery.trim()
                    ? 'ลองเปลี่ยนคำค้นหาหรือเลือกแสดงคำถามทั้งหมด'
                    : filterStatus === 'private'
                      ? 'เมื่อผู้เรียนเลือก "ส่งส่วนตัวถึงคุณหมอ" คำถามจะปรากฏเฉพาะที่นี่ค่ะ'
                      : 'ผู้เรียนสามารถฝากคำถามใหม่ได้จากแบบฟอร์มด้านข้างค่ะ'}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Confidential Doctor-Only Private Questions Section (Only visible when Doctor Mode is unlocked) */}
                {isDoctorMode && filteredPrivate.length > 0 && (
                  <section aria-label="คำถามส่วนตัวถึงคุณหมอ" className="space-y-3">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#3D6B59]">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>คำถามส่วนตัวถึงคุณหมอ (เห็นเฉพาะในโหมดคุณหมอ)</span>
                      </div>
                      <span className="text-xs text-[#5F6862] tabular-nums">
                        {filteredPrivate.length} ข้อ
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {filteredPrivate.map(({ question, displayIndex }) => (
                        <QuestionCard
                          key={question.id}
                          question={question}
                          displayIndex={displayIndex}
                          isDoctorMode={isDoctorMode}
                          onToggleAnswered={handleToggleAnswered}
                          onSaveDoctorNote={handleSaveDoctorNote}
                          onOpenEdit={(q) => setEditingQuestion(q)}
                          onOpenDelete={(q) =>
                            setDeletingTarget({ question: q, displayIndex })
                          }
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Public Classroom Questions */}
                {filteredPublic.length > 0 && (
                  <section aria-label="คำถามในกลุ่ม" className="space-y-3.5">
                    {isDoctorMode && filteredPrivate.length > 0 && (
                      <div className="flex items-center justify-between gap-2 px-1 pt-2 border-t border-[#E8E3D9]">
                        <span className="text-xs font-semibold text-[#5F6862]">
                          คำถามรวมในกลุ่ม
                        </span>
                        <span className="text-xs text-[#5F6862] tabular-nums">
                          {filteredPublic.length} ข้อ
                        </span>
                      </div>
                    )}

                    {filteredPublic.map(({ question, displayIndex }) => (
                      <QuestionCard
                        key={question.id}
                        question={question}
                        displayIndex={displayIndex}
                        isDoctorMode={isDoctorMode}
                        onToggleAnswered={handleToggleAnswered}
                        onSaveDoctorNote={handleSaveDoctorNote}
                        onOpenEdit={(q) => setEditingQuestion(q)}
                        onOpenDelete={(q) =>
                          setDeletingTarget({ question: q, displayIndex })
                        }
                      />
                    ))}
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="no-print mt-12 border-t border-[#E8E3D9]/80 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-[#8A918C]">
          พื้นที่เรียนรู้และดูแลใจร่วมกัน · คลาสสติและจิตวิทยา
        </div>
      </footer>

      {/* Modals & Toast */}
      <DoctorPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onVerifyPin={handleVerifyPin}
      />

      <PinSettingsModal
        isOpen={isPinSettingsOpen}
        onClose={() => setIsPinSettingsOpen(false)}
        onChangePin={handleChangePin}
      />

      <EditQuestionModal
        question={editingQuestion}
        onClose={() => setEditingQuestion(null)}
        onSave={handleSaveEdit}
      />

      <DeleteConfirmModal
        target={deletingTarget}
        onClose={() => setDeletingTarget(null)}
        onConfirmDelete={handleConfirmDelete}
      />

      <Toast toast={toast} />
    </div>
  );
}
