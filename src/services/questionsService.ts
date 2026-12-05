import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_DOCTOR_PIN, hashPin } from '../config/doctorConfig';
import { INITIAL_QUESTIONS } from '../data/initialQuestions';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ANONYMOUS_LABEL, FIELD_LIMITS, type Question } from '../types/question';

const QUESTIONS_COLLECTION = 'questions';
const PRIVATE_QUESTIONS_COLLECTION = 'privateQuestions';
const SETTINGS_DOC_PATH = 'appSettings/doctor';
const SEED_META_PATH = 'meta/seed';
const PRIVATE_EPOCH_FLOOR = Timestamp.fromDate(new Date('2020-01-01T00:00:00Z'));

let seedCheckPromise: Promise<void> | null = null;

function generateSafeDocId(prefix = 'q'): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

function getCollectionName(isPrivate?: boolean): string {
  return isPrivate ? PRIVATE_QUESTIONS_COLLECTION : QUESTIONS_COLLECTION;
}

/**
 * Automatically seeds the 6 initial classroom questions once on first load
 * if the `questions` collection is empty and seeding has not previously completed.
 * Guarded by both an in-memory promise and a Firestore sentinel doc (`meta/seed`).
 */
export function ensureInitialQuestionsSeeded(): Promise<void> {
  if (seedCheckPromise) return seedCheckPromise;

  seedCheckPromise = (async () => {
    try {
      const seedMetaRef = doc(db, 'meta', 'seed');
      const seedSnap = await getDoc(seedMetaRef);
      if (seedSnap.exists()) {
        return;
      }

      const existingQuery = query(
        collection(db, QUESTIONS_COLLECTION),
        where('orderNumber', '>=', 1),
        limit(1)
      );
      const existingSnap = await getDocs(existingQuery);

      const batch = writeBatch(db);
      if (existingSnap.empty) {
        for (const item of INITIAL_QUESTIONS) {
          const ref = doc(db, QUESTIONS_COLLECTION, item.docId);
          batch.set(ref, {
            orderNumber: item.orderNumber,
            studentName: item.studentName,
            isAnonymous: item.isAnonymous,
            topicTag: item.topicTag,
            questionText: item.questionText,
            isAnswered: false,
            doctorNote: item.doctorNote,
            createdAt: serverTimestamp(),
          });
        }
      }

      batch.set(seedMetaRef, {
        seeded: true,
        seededAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      seedCheckPromise = null;
      handleFirestoreError(error, OperationType.WRITE, SEED_META_PATH);
    }
  })();

  return seedCheckPromise;
}

export function subscribeToQuestions(
  onData: (questions: Question[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, QUESTIONS_COLLECTION),
    where('orderNumber', '>=', 1),
    orderBy('orderNumber', 'asc'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Question[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          orderNumber: typeof data.orderNumber === 'number' ? data.orderNumber : 1,
          studentName: typeof data.studentName === 'string' ? data.studentName : ANONYMOUS_LABEL,
          isAnonymous: Boolean(data.isAnonymous),
          topicTag: typeof data.topicTag === 'string' ? data.topicTag : '',
          questionText: typeof data.questionText === 'string' ? data.questionText : '',
          isAnswered: Boolean(data.isAnswered),
          isPrivate: false,
          doctorNote: typeof data.doctorNote === 'string' ? data.doctorNote : '',
          createdAt: data.createdAt ?? null,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, QUESTIONS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Real-time subscription for confidential Doctor-only questions.
 * Only attached when Doctor Mode is unlocked.
 */
export function subscribeToPrivateQuestions(
  onData: (questions: Question[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, PRIVATE_QUESTIONS_COLLECTION),
    where('createdAt', '>', PRIVATE_EPOCH_FLOOR),
    orderBy('createdAt', 'asc'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Question[] = snapshot.docs.map((docSnap, idx) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          orderNumber: idx + 1,
          studentName: typeof data.studentName === 'string' ? data.studentName : ANONYMOUS_LABEL,
          isAnonymous: Boolean(data.isAnonymous),
          topicTag: typeof data.topicTag === 'string' ? data.topicTag : '',
          questionText: typeof data.questionText === 'string' ? data.questionText : '',
          isAnswered: Boolean(data.isAnswered),
          isPrivate: true,
          doctorNote: typeof data.doctorNote === 'string' ? data.doctorNote : '',
          createdAt: data.createdAt ?? null,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PRIVATE_QUESTIONS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createQuestion(input: {
  studentName: string;
  isAnonymous: boolean;
  topicTag: string;
  questionText: string;
  nextOrderNumber: number;
}): Promise<string> {
  const docId = generateSafeDocId('q');
  const path = `${QUESTIONS_COLLECTION}/${docId}`;

  const cleanName = input.isAnonymous
    ? ANONYMOUS_LABEL
    : input.studentName.trim().slice(0, FIELD_LIMITS.studentNameMax);
  const cleanTopic = input.topicTag.trim().slice(0, FIELD_LIMITS.topicTagMax);
  const cleanText = input.questionText.trim().slice(0, FIELD_LIMITS.questionTextMax);
  const safeOrderNumber = Math.max(1, Math.min(100000, Math.floor(input.nextOrderNumber)));

  if (!cleanName || !cleanText) {
    throw new Error('กรุณากรอกชื่อและคำถามให้ครบถ้วน');
  }

  try {
    await setDoc(doc(db, QUESTIONS_COLLECTION, docId), {
      orderNumber: safeOrderNumber,
      studentName: cleanName,
      isAnonymous: input.isAnonymous,
      topicTag: cleanTopic,
      questionText: cleanText,
      isAnswered: false,
      doctorNote: '',
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createPrivateQuestion(input: {
  studentName: string;
  isAnonymous: boolean;
  topicTag: string;
  questionText: string;
}): Promise<string> {
  const docId = generateSafeDocId('pq');
  const path = `${PRIVATE_QUESTIONS_COLLECTION}/${docId}`;

  const cleanName = input.isAnonymous
    ? ANONYMOUS_LABEL
    : input.studentName.trim().slice(0, FIELD_LIMITS.studentNameMax);
  const cleanTopic = input.topicTag.trim().slice(0, FIELD_LIMITS.topicTagMax);
  const cleanText = input.questionText.trim().slice(0, FIELD_LIMITS.questionTextMax);

  if (!cleanName || !cleanText) {
    throw new Error('กรุณากรอกชื่อและคำถามให้ครบถ้วน');
  }

  try {
    await setDoc(doc(db, PRIVATE_QUESTIONS_COLLECTION, docId), {
      studentName: cleanName,
      isAnonymous: input.isAnonymous,
      topicTag: cleanTopic,
      questionText: cleanText,
      isAnswered: false,
      isPrivate: true,
      doctorNote: '',
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleQuestionAnswered(
  questionId: string,
  isAnswered: boolean,
  isPrivate?: boolean
): Promise<void> {
  const col = getCollectionName(isPrivate);
  const path = `${col}/${questionId}`;
  try {
    await updateDoc(doc(db, col, questionId), {
      isAnswered,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDoctorNote(
  questionId: string,
  doctorNote: string,
  isPrivate?: boolean
): Promise<void> {
  const col = getCollectionName(isPrivate);
  const path = `${col}/${questionId}`;
  const cleanNote = doctorNote.trim().slice(0, FIELD_LIMITS.doctorNoteMax);
  try {
    await updateDoc(doc(db, col, questionId), {
      doctorNote: cleanNote,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateQuestionDetails(
  questionId: string,
  updates: {
    studentName: string;
    isAnonymous: boolean;
    topicTag: string;
    questionText: string;
    doctorNote: string;
  },
  isPrivate?: boolean
): Promise<void> {
  const col = getCollectionName(isPrivate);
  const path = `${col}/${questionId}`;
  const cleanName = updates.isAnonymous
    ? ANONYMOUS_LABEL
    : updates.studentName.trim().slice(0, FIELD_LIMITS.studentNameMax);
  const cleanTopic = updates.topicTag.trim().slice(0, FIELD_LIMITS.topicTagMax);
  const cleanText = updates.questionText.trim().slice(0, FIELD_LIMITS.questionTextMax);
  const cleanNote = updates.doctorNote.trim().slice(0, FIELD_LIMITS.doctorNoteMax);

  if (!cleanName || !cleanText) {
    throw new Error('กรุณากรอกชื่อและคำถามให้ครบถ้วน');
  }

  try {
    await updateDoc(doc(db, col, questionId), {
      studentName: cleanName,
      isAnonymous: updates.isAnonymous,
      topicTag: cleanTopic,
      questionText: cleanText,
      doctorNote: cleanNote,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuestionById(
  questionId: string,
  isPrivate?: boolean
): Promise<void> {
  const col = getCollectionName(isPrivate);
  const path = `${col}/${questionId}`;
  try {
    await deleteDoc(doc(db, col, questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function getStoredPinHash(): Promise<string> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'doctor'));
    if (snap.exists()) {
      const data = snap.data();
      if (typeof data.pinHash === 'string' && /^[a-f0-9]{64}$/.test(data.pinHash)) {
        return data.pinHash;
      }
    }
    return await hashPin(DEFAULT_DOCTOR_PIN);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, SETTINGS_DOC_PATH);
  }
}

export async function verifyDoctorPin(inputPin: string): Promise<boolean> {
  const [expectedHash, actualHash] = await Promise.all([
    getStoredPinHash(),
    hashPin(inputPin),
  ]);
  return expectedHash === actualHash;
}

export async function updateDoctorPin(
  currentPin: string,
  newPin: string
): Promise<void> {
  const valid = await verifyDoctorPin(currentPin);
  if (!valid) {
    throw new Error('รหัส PIN ปัจจุบันไม่ถูกต้อง');
  }
  const trimmedNew = newPin.trim();
  if (trimmedNew.length < 4 || trimmedNew.length > 12) {
    throw new Error('รหัส PIN ใหม่ต้องมีความยาว 4–12 หลัก');
  }
  const newHash = await hashPin(trimmedNew);
  try {
    await setDoc(doc(db, 'appSettings', 'doctor'), {
      pinHash: newHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SETTINGS_DOC_PATH);
  }
}
