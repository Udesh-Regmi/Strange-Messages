"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDebounce } from "use-debounce";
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
import { signUpSchema, type SignUpInput } from "../auth.schemas";
import AuthCard from "./AuthCard";
import OAuthButtons from "./OAuthButtons";

export default function SignUpForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [username, setUsername] = useState("");
  const [debouncedUsername] = useDebounce(username, 500);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  useEffect(() => {
    const checkUsernameUniqueness = async () => {
      if (!debouncedUsername) return;
      try {
        const response = await axios.post<ApiResponse>(
          "/api/check-username-unique",
          { username: debouncedUsername }
        );
        if (response.data.success) {
          toast({
            title: "Username available",
            description: "This username is available for use.",
          });
        } else {
          toast({
            title: "Username taken",
            description: "Please choose another username.",
            variant: "destructive",
          });
        }
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;
        console.error("Error checking username:", error);
        toast({
          title: "Error",
          description:
            axiosError.response?.data.message ??
            "An error occurred while checking the username.",
          variant: "destructive",
        });
      }
    };

    checkUsernameUniqueness();
  }, [debouncedUsername, toast]);

  const onSubmit = async (data: SignUpInput) => {
    setIsSubmitting(true);
    try {
      const usernameCheck = await axios.post<ApiResponse>(
        "/api/check-username-unique",
        { username: data.username }
      );

      if (!usernameCheck.data.success) {
        toast({
          title: "Username taken",
          description: "This username is already in use.",
          variant: "destructive",
        });
        return;
      }

      const response = await axios.post<ApiResponse>("/api/sign-up", data);
      toast({ title: "Success", description: response.data.message });
      router.replace(`/verify/${data.username}`);
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast({
        title: "Signup failed",
        description:
          axiosError.response?.data.message ??
          "An error occurred during sign up",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Join Anonymous Messages"
      subtitle="Sign up to enjoy the anonymous adventure."
      footer={
        <p className="text-sm">
          Already a member?{" "}
          <Link href="/sign-in" className="text-primary">
            Sign In
          </Link>
        </p>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Username"
                    {...field}
                    onChange={(event) => {
                      field.onChange(event);
                      setUsername(event.target.value);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="you@example.com" {...field} />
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
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="Password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Please wait...
              </>
            ) : (
              "Sign Up"
            )}
          </Button>
        </form>
      </Form>

      <OAuthButtons callbackUrl="/dashboard" />
    </AuthCard>
  );
}
