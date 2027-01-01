import { create } from 'zustand';

interface BookingState {
  date: string;
  selectedTopics: string[];
  mentorId: string;
  time: string;
  introduction: string;
  /** Mentoring product (plan) id, '' = not chosen yet (the wizard shows the first plan). */
  productId: string;

  setDate: (date: string) => void;
  setSelectedTopics: (topics: string[]) => void;
  setMentorId: (mentorId: string) => void;
  setTime: (time: string) => void;
  setIntroduction: (introduction: string) => void;
  setProductId: (productId: string) => void;
  restoreDraft: (draft: { date?: string; topics?: string[]; mentorId?: string; time?: string; introduction?: string; productId?: string }) => void;
  resetForm: (defaultDate: string) => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  date: '',
  selectedTopics: [],
  mentorId: '',
  time: '',
  introduction: '',
  productId: '',

  setDate: (date) => set(() => ({ date, time: '' })),
  // Mentor comes first in the wizard and topics are limited to their
  // expertise, so changing topics keeps the mentor (and the slot).
  setSelectedTopics: (topics) => set(() => ({ selectedTopics: topics })),
  setMentorId: (mentorId) => set(() => ({ mentorId, time: '' })),
  setTime: (time) => set({ time }),
  setIntroduction: (introduction) => set({ introduction }),
  setProductId: (productId) => set({ productId }),

  restoreDraft: (draft) => set({
    date: draft.date || '',
    selectedTopics: draft.topics || [],
    mentorId: draft.mentorId || '',
    time: draft.time || '',
    introduction: draft.introduction || '',
    productId: draft.productId || '',
  }),

  resetForm: (defaultDate) => set({
    date: defaultDate,
    selectedTopics: [],
    mentorId: '',
    time: '',
    introduction: '',
    productId: '',
  }),
}));
