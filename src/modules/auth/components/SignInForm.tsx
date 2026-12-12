"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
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
import { signInSchema, type SignInInput } from "../auth.schemas";
import { copy } from "@/config/copy";
import AuthCard from "./AuthCard";
import OAuthButtons from "./OAuthButtons";

export default function SignInForm({
  callbackUrl = "/dashboard",
}: {
  callbackUrl?: string;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = async (data: SignInInput) => {
    setIsSubmitting(true);
    try {
      const result = await signIn("credentials", {
        redirect: false,
        identifier: data.identifier,
        password: data.password,
        callbackUrl,
      });

      if (!result || result.error) {
        toast({
          title: copy.auth.signIn.failedTitle,
          description:
            copy.auth.signIn.failedBody,
          variant: "destructive",
        });
        return;
      }

      router.push(result.url ?? "/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Sign in error", error);
      toast({
        title: copy.auth.signIn.failedTitle,
        description: copy.auth.signIn.errorBody,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title={copy.auth.signIn.title}
      subtitle={copy.auth.signIn.subtitle}
      footer={
        <div className="space-y-2 text-sm">
          <p>
            <Link
              href="/forgot-password"
              className="font-medium text-primary hover:underline"
            >
              {copy.auth.signIn.forgot}
            </Link>
          </p>
          <p>
            {copy.auth.signIn.notMember}{" "}
            <Link
              href="/sign-up"
              className="font-medium text-primary hover:underline"
            >
              {copy.auth.signIn.signUpLink}
            </Link>
          </p>
        </div>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{copy.auth.signIn.identifierLabel}</FormLabel>
                <FormControl>
                  <Input placeholder="you@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{copy.auth.signIn.passwordLabel}</FormLabel>
                <FormControl>
                  <Input type="password" placeholder={copy.auth.signIn.passwordPlaceholder} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {copy.auth.signIn.submitting}
              </>
            ) : (
              copy.auth.signIn.submit
            )}
          </Button>
        </form>
      </Form>

      <OAuthButtons callbackUrl={callbackUrl} />
    </AuthCard>
  );
}
