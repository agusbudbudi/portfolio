// Form validation logic for QA Mentoring Booking

export interface FormData {
  date: string;
  topics: string[];
  mentorId: string;
  time: string;
  introduction: string;
  /** Mentoring product (plan) id; optional, older drafts have none. */
  productId?: string;
}

export interface ValidationErrors {
  date: string | null;
  topics: string | null;
  mentorId: string | null;
  time: string | null;
  introduction: string | null;
}

const MAX_INTRODUCTION_LENGTH = 2000;

/**
 * Validates all form fields and returns a map of field → error message (null if valid).
 * `maxTopics` follows bookingRules.maxTopicsSelectable from the mentoring config.
 */
export function validateForm(data: FormData, maxTopics: number = 2): ValidationErrors {
  const errors: ValidationErrors = {
    date: null,
    topics: null,
    mentorId: null,
    time: null,
    introduction: null,
  };

  // Date
  if (!data.date) {
    errors.date = 'Tanggal harus dipilih';
  }

  // Topics
  if (!data.topics || data.topics.length === 0) {
    errors.topics = 'Minimal pilih 1 topik';
  } else if (data.topics.length > maxTopics) {
    errors.topics = `Maksimal ${maxTopics} topik dapat dipilih`;
  }

  // Mentor
  if (!data.mentorId) {
    errors.mentorId = 'Mentor harus dipilih untuk melanjutkan';
  }

  // Time
  if (!data.time) {
    errors.time = 'Waktu harus dipilih';
  }

  // Introduction
  const trimmed = (data.introduction || '').trim();
  if (!trimmed) {
    errors.introduction = 'Deskripsi tidak boleh kosong';
  } else if (trimmed.length > MAX_INTRODUCTION_LENGTH) {
    errors.introduction = `Deskripsi terlalu panjang (maksimal ${MAX_INTRODUCTION_LENGTH} karakter)`;
  }

  return errors;
}
