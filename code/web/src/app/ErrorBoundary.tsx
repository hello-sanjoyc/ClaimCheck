"use client";

import { Component, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/Button";

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md space-y-3 p-10 text-center">
        <h1 className="text-lg font-bold text-navy">Something broke on this screen</h1>
        <p className="text-sm text-muted">{this.state.error.message}</p>
        <button type="button" className={buttonClass("primary")} onClick={() => this.setState({ error: null })}>
          Try again
        </button>
      </div>
    );
  }
}
