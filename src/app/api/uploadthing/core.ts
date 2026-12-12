import { createUploadthing, type FileRouter } from "uploadthing/next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ensureUploadThingSecret } from "@/lib/uploadthing-env";

ensureUploadThingSecret();

const f = createUploadthing();

export const ourFileRouter = {
    wishImageUploader: f({
        image: {
            maxFileSize: "8MB",
            maxFileCount: 5
        }
    })
    .middleware(async () => {
        const session = await getServerSession(authOptions);
        if (!session) throw new Error("Unauthorized");

        return { userId: session.user._id };
    })
    .onUploadComplete(async ({  file }) => {
        return { url: file.url };
    })
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter; 