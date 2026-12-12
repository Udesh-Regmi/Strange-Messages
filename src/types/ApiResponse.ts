import { Message } from "@/model/User";

export interface ApiResponse {
    success: boolean; 
    message : string; 
    wishId?: string;
    wish?: import("./wish").WishPreviewData;
    isAcceptingMessages?: boolean; 
    messages ?: Array<Message>

}