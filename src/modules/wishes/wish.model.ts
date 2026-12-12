import mongoose, { Document } from 'mongoose';

import { legacyCollections } from '@/config/naming';

export const wishVisibilities = ["private", "unlisted", "community"] as const;
export type WishVisibility = (typeof wishVisibilities)[number];

export const senderDisplayModes = ["named", "nickname", "secret"] as const;
export type SenderDisplayMode = (typeof senderDisplayModes)[number];

export interface IWishDocument extends Document {
    recipientName: string;
    dateOfBirth: Date;
    description: string;
    relationship: string;
    occassion: string;
    imageUrls: string[];
    createdBy: string;
    createdAt: Date;
    wishId: string;
    /** Set by the safety layer when reports pass the auto-hide threshold, or by moderators. */
    isHiddenByReports: boolean;
    /** Missing on legacy docs — treated as "unlisted" everywhere (safe migration). */
    visibility: WishVisibility;
    scheduledFor?: Date;
    deliveredAt?: Date;
    /** Random public identifier for community surfaces. Never derived from wishId. */
    publicId?: string;
    /** Link view only: show the relationship line when true. */
    showRelationOnLink: boolean;
    /** Public view: include the occasion label when true (default on). */
    includeOccasionInPublic: boolean;
    /** Public view: include a photo when true (default off — photos can identify). */
    includePhotoInPublic: boolean;
    senderDisplayMode: SenderDisplayMode;
    lovesCount: number;
    opensCount: number;
    songNote?: string;
    /** Resolved on the server from occasion+relationship at write time. */
    celebrationPresetId?: string;
    /** Owner opted into a yearly "send another wish" reminder. */
    yearlyReminder: boolean;
}



const WishSchema = new mongoose.Schema({
    recipientName: {
        type: String,
        required: true,
    },
    dateOfBirth: {
        type: Date,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    relationship: {
        type: String,
        required: true,
    },
    occassion: {
        type: String,
        required: true,
    },
    imageUrls: [{
        type: String,
    }],
    wishId: {
        type: String,
        required: true,
        unique: true,
    },
    createdBy: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    isHiddenByReports: {
        type: Boolean,
        default: false,
    },
    visibility: {
        type: String,
        enum: wishVisibilities,
        default: "unlisted",
    },
    scheduledFor: {
        type: Date,
    },
    deliveredAt: {
        type: Date,
    },
    publicId: {
        type: String,
        unique: true,
        sparse: true,
    },
    showRelationOnLink: {
        type: Boolean,
        default: true,
    },
    includeOccasionInPublic: {
        type: Boolean,
        default: true,
    },
    includePhotoInPublic: {
        type: Boolean,
        default: false,
    },
    senderDisplayMode: {
        type: String,
        enum: senderDisplayModes,
        default: "named",
    },
    lovesCount: {
        type: Number,
        default: 0,
        min: 0,
    },
    opensCount: {
        type: Number,
        default: 0,
        min: 0,
    },
    songNote: {
        type: String,
        maxlength: 200,
    },
    celebrationPresetId: {
        type: String,
    },
    yearlyReminder: {
        type: Boolean,
        default: false,
    },
}, { collection: legacyCollections.wishes });

WishSchema.index({ visibility: 1, isHiddenByReports: 1, createdAt: -1 });
WishSchema.index({ visibility: 1, lovesCount: -1, createdAt: -1 });

const Wish = mongoose.models.Wish || mongoose.model<IWishDocument>('Wish', WishSchema);

export default Wish; 