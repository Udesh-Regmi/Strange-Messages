"use client";
import React, { useState } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Send } from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import { apiPost } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { messageSchema } from '@/schemas/messageSchema';

interface DynamicUserProps {
  params: Promise<{
    username: string;
  }>;
}

/**
 * Legacy anonymous-message page (canonical profile + Q&A live at /u/[username]).
 * Kept working, but no longer a security/UX embarrassment: real textarea,
 * immediate submit (the server rate-limits now — no fake 5s client delay),
 * shared api-client, inline success state.
 */
const DynamicUser: React.FC<DynamicUserProps> = ({ params }) => {
  const { username } = React.use(params);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const { toast } = useToast();

  const form = useForm<z.infer<typeof messageSchema>>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      content: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof messageSchema>) => {
    if (!username || isSubmitting) return;
    setIsSubmitting(true);
    setSent(false);
    try {
      const res = await apiPost("/api/send-message", {
        username,
        content: data.content,
      });
      if (!res.ok) {
        toast({ title: "Could not send", description: res.message, variant: "destructive" });
        return;
      }
      form.reset();
      setSent(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background">
      <main className="container-page flex min-h-[70vh] items-center justify-center py-12">
        <Card className="w-full max-w-md rounded-lg shadow-card">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-center font-display text-h2">
              Send Anonymous Message to <span className="text-primary">{username}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="py-6">
            {sent ? (
              <div className="space-y-4 py-4 text-center" role="status">
                <CheckCircle2 className="mx-auto size-10 text-primary" aria-hidden />
                <p className="text-small leading-6 text-muted-foreground">
                  Sent. They will never know it was you.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-md"
                  onClick={() => setSent(false)}
                >
                  Send another
                </Button>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Type your message here (10–400 characters)"
                            rows={5}
                            maxLength={400}
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Anonymous — your name is never attached. Be kind.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full rounded-md"
                    disabled={isSubmitting}
                  >
                    <Send className="size-4" aria-hidden />
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default DynamicUser;
