"use client";

import { Component, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
  /** Plain, readable fallback shown if the wrapped feature crashes. */
  fallback: ReactNode;
  label?: string;
};

/** Catches render errors in heavy client features and shows a calm fallback. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    // No personal data in logs: feature label + error name only.
    console.error(`[error-boundary:${this.props.label ?? "feature"}] ${error.name}`);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
