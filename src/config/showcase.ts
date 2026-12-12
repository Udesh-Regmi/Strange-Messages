import type { PublicWishView } from "@/types/wish";

/**
 * Fallback showcase used only when there are no community wishes yet.
 * These are already in PUBLIC shape: no names, no relationship, no share
 * ids — exactly what /api/feed returns for real wishes.
 */
export const showcaseWishes: PublicWishView[] = [
  {
    audience: "public",
    publicId: "showcase-birthday",
    description:
      "Another year of your laugh filling every room. You make ordinary days feel like celebrations.",
    occassionLabel: "Birthday",
    imageUrls: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=1000&auto=format&fit=crop&q=70",
    ],
    celebrationPresetId: "birthday-default",
    lovesCount: 12,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    audience: "public",
    publicId: "showcase-love",
    description:
      "Some people feel like home. You are the calm after every loud day and my favourite hello.",
    occassionLabel: "Anniversary",
    imageUrls: [
      "https://images.unsplash.com/photo-1529636798458-92182e662485?w=1000&auto=format&fit=crop&q=70",
    ],
    celebrationPresetId: "anniversary-default",
    lovesCount: 9,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
  {
    audience: "public",
    publicId: "showcase-friend",
    description:
      "From terrible jokes to the best memories, life is easier with you a call away. Happy birthday, legend.",
    occassionLabel: "Birthday",
    imageUrls: [
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&auto=format&fit=crop&q=70",
    ],
    celebrationPresetId: "birthday-bestfriend",
    lovesCount: 7,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
  },
];

export const sampleMessages = [
  {
    content:
      "You explain things with so much patience. I hope you know how much that helped me.",
    time: "2m ago",
  },
  {
    content:
      "I still remember the way you encouraged me on my worst day. Thank you, stranger.",
    time: "18m ago",
  },
  {
    content:
      "You are doing better than you think. Keep going, quietly brilliant human.",
    time: "1h ago",
  },
];
