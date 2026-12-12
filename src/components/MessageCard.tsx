"use client";

import axios from "axios";
import { Quote, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { Message } from "@/model/User";
import type { ApiResponse } from "@/types/ApiResponse";
import { copy } from "@/config/copy";
import { cn } from "@/lib/utils";

type MessageCardProps = {
  message: Message;
  onMessageDelete: (messageId: string) => void;
  className?: string;
};

export default function MessageCard({
  message,
  onMessageDelete,
  className,
}: MessageCardProps) {
  const { toast } = useToast();

  const handleDeleteConfirm = async () => {
    try {
      const response = await axios.delete<ApiResponse>(
        `/api/delete-message/${message._id}`
      );

      if (response.data.success) {
        toast({
          title: response.data.message,
          variant: "default",
        });
        onMessageDelete(message._id.toString());
      } else {
        toast({
          title: copy.messageCard.errorTitle,
          description: response.data.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting message:", error);
      toast({
        title: copy.messageCard.errorTitle,
        description: copy.messageCard.errorBody,
        variant: "destructive",
      });
    }
  };

  return (
    <Card
      className={cn(
        "group relative overflow-hidden rounded-lg border-border bg-card p-5 shadow-card card-hover",
        className
      )}
    >
      <Quote className="absolute -right-2 -top-2 size-16 text-foreground/5" aria-hidden />

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-surface-muted text-muted-foreground">
            <Quote className="size-4" />
          </span>
          {copy.messageCard.label}
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={copy.messageCard.deleteLabel}
            >
              <Trash2 className="size-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{copy.messageCard.deleteTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {copy.messageCard.deleteBody}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{copy.common.cancel}</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteConfirm}>
                {copy.common.delete_}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-foreground/90">
        {message.content}
      </p>

      <p className="mt-4 text-xs text-muted-foreground">
        {copy.messageCard.receivedPrefix}{" "}
        {new Date(message.createdAt).toLocaleString("en", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>
    </Card>
  );
}
