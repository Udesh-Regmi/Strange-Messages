import "next-auth";
import { DefaultSession } from "next-auth";

declare module 'next-auth' {
    interface User {
        _id?: string;
        isVerified?: boolean;
        isAcceptingMessages?: boolean;
        username?: string;
        ageConfirmedAt?: string | null;
        role?: string;
        bannedAt?: string | null;
    }
    
    interface Session {
        user: {
            _id?: string;
            isVerified?: boolean;
            isAcceptingMessages?: boolean;
            username?: string;
            ageConfirmedAt?: string | null;
            role?: string;
            bannedAt?: string | null;
        } & DefaultSession['user']
    }
}

declare module 'next-auth/jwt' {
    interface JWT {
        _id?: string;
        isVerified?: boolean;
        isAcceptingMessages?: boolean;
        username?: string;
        ageConfirmedAt?: string | null;
        role?: string;
        bannedAt?: string | null;
    }
}
