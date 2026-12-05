import type { Timestamp } from 'firebase/firestore';

export interface Question {
  id: string;
  orderNumber: number;
  studentName: string;
  isAnonymous: boolean;
  topicTag: string;
  questionText: string;
  isAnswered: boolean;
  isPrivate?: boolean;
  doctorNote?: string;
  createdAt: Timestamp | null;
}

export type FilterStatus = 'all' | 'pending' | 'answered' | 'private';

export const ANONYMOUS_LABEL = 'ไม่ประสงค์ออกนาม';

export const TOPIC_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'ทั่วไป / ไม่ระบุคลาส' },
  { value: 'Happier', label: 'Happier' },
  { value: 'ปม 1-3', label: 'ปม 1-3' },
  { value: 'ซาเทียร์ (Satir)', label: 'ซาเทียร์ (Satir)' },
  { value: 'Brainspotting / Bilateral', label: 'Brainspotting / Bilateral' },
  { value: 'สติ / การปฏิบัติธรรม', label: 'สติ / การปฏิบัติธรรม' },
  { value: 'ชีวิตประจำวัน / เกษียณ', label: 'ชีวิตประจำวัน / เกษียณ' },
  { value: 'การเยียวยา / ชีวิตประจำวัน', label: 'การเยียวยา / ชีวิตประจำวัน' },
];

// Validation boundaries synced verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  studentNameMax: 80,
  topicTagMax: 80,
  questionTextMax: 4000,
  doctorNoteMax: 3000,
} as const;
