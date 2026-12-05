import { ANONYMOUS_LABEL, type Question } from '../types/question';

export const PRIVATE_NOTICE_TEXT =
  'ท่านใดอยากส่งคำถามเป็นส่วนตัว จะส่งมาที่ไลน์พี่หรือส่งตรงให้คุณหมอก็ได้ค่ะ';

export function formatLineList(
  questions: Question[],
  options?: { title?: string; onlyPending?: boolean }
): string {
  const title = options?.title ?? 'รวบรวมคำถามให้คุณหมอ';
  const filtered = options?.onlyPending
    ? questions.filter((q) => !q.isAnswered)
    : questions;

  const lines: string[] = [
    title,
    '',
    '0.(ชื่อเล่น)……เขียนคำถาม',
    '',
  ];

  filtered.forEach((q, index) => {
    const num = index + 1;
    const displayName = q.isAnonymous ? ANONYMOUS_LABEL : q.studentName;
    const topicPart = q.topicTag ? ` [${q.topicTag}]` : '';
    const statusPart = q.isAnswered ? ' (ตอบแล้ว)' : '';
    lines.push(`${num}. ${displayName}${topicPart}${statusPart}`);
    lines.push(q.questionText.trim());
    if (q.doctorNote && q.doctorNote.trim()) {
      lines.push(`บันทึกของคุณหมอ: ${q.doctorNote.trim()}`);
    }
    lines.push('');
  });

  lines.push(`หมายเหตุ: ${PRIVATE_NOTICE_TEXT}`);
  return lines.join('\n');
}

export function formatPrivateLineMessage(params: {
  studentName: string;
  isAnonymous: boolean;
  topicTag: string;
  questionText: string;
}): string {
  const name = params.isAnonymous
    ? ANONYMOUS_LABEL
    : params.studentName.trim() || ANONYMOUS_LABEL;
  const lines: string[] = ['คำถามส่วนตัวถึงคุณหมอ'];
  lines.push(`ผู้ส่ง: ${name}`);
  if (params.topicTag.trim()) {
    lines.push(`หัวข้อ / คลาส: ${params.topicTag.trim()}`);
  }
  lines.push('');
  lines.push(params.questionText.trim());
  return lines.join('\n');
}

export function formatPrivateDoctorList(privateQuestions: Question[]): string {
  const lines: string[] = [
    'คำถามส่วนตัวถึงคุณหมอ (เห็นเฉพาะในโหมดคุณหมอ)',
    '',
  ];

  privateQuestions.forEach((q, index) => {
    const num = index + 1;
    const displayName = q.isAnonymous ? ANONYMOUS_LABEL : q.studentName;
    const topicPart = q.topicTag ? ` [${q.topicTag}]` : '';
    const statusPart = q.isAnswered ? ' (ตอบแล้ว)' : '';
    lines.push(`ส่วนตัว ${num}. ${displayName}${topicPart}${statusPart}`);
    lines.push(q.questionText.trim());
    if (q.doctorNote && q.doctorNote.trim()) {
      lines.push(`บันทึกของคุณหมอ: ${q.doctorNote.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
