"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import Link from "next/link";
import axios, { AxiosError } from "axios";
import { Loader2 } from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ApiResponse } from "@/types/ApiResponse";
import { forgotPasswordSchema } from "../auth.schemas";
import AuthCard from "./AuthCard";

type ForgotValues = { email: string };

export default function ForgotPasswordForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotValues) => {
    setIsSubmitting(true);
    try {
      const response = await axios.post<ApiResponse>(
        "/api/forgot-password",
        data
      );
      setIsSent(true);
      toast({
        title: "Check your email",
        description: response.data.message,
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast({
        title: "Request failed",
        description:
          axiosError.response?.data.message ??
          "Could not process your request",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Forgot password?"
      subtitle="Enter your account email and we will send a reset link."
      footer={
        <p className="text-sm">
          Remembered it?{" "}
          <Link href="/sign-in" className="text-primary">
            Back to sign in
          </Link>
        </p>
      }
    >
      {isSent ? (
        <div className="space-y-4 text-center text-sm text-gray-700">
          <p>
            If an account exists for that email, a reset link has been sent.
            The link expires in 30 minutes.
          </p>
          <Button variant="outline" className="w-full" asChild>
            <Link href="/sign-in">Return to sign in</Link>
          </Button>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          </form>
        </Form>
      )}
    </AuthCard>
  );
}
