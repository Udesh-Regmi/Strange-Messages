/** Loose shape of a Wish document as the presenter consumes it. */
export type WishShape = {
  wishId: string;
  publicId?: string | null;
  recipientName: string;
  createdBy: string;
  relationship?: string;
  occassion?: string;
  description: string;
  imageUrls?: string[];
  visibility?: string;
  isHiddenByReports?: boolean;
  scheduledFor?: Date | string | null;
  createdAt?: Date | string | null;
  dateOfBirth?: Date | string | null;
  showRelationOnLink?: boolean;
  includeOccasionInPublic?: boolean;
  includePhotoInPublic?: boolean;
  senderDisplayMode?: string;
  celebrationPresetId?: string;
  lovesCount?: number;
  opensCount?: number;
  savesCount?: number;
  yearlyReminder?: boolean;
  songNote?: string;
};
