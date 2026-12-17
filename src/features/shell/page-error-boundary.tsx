import { Component, type ErrorInfo, type ReactNode } from "react";
import { errorMessage } from "@/lib/utils";

interface PageErrorBoundaryProps {
  children: ReactNode;
  fallback: (detail: string, reset: () => void) => ReactNode;
  /** Changing it (e.g. the sub-page id) clears a caught error. */
  resetKey: string;
}

interface PageErrorBoundaryState {
  detail: string | null;
  resetKey: string;
}

/** Keeps a page that throws while rendering from taking the whole window down. */
export class PageErrorBoundary extends Component<
  PageErrorBoundaryProps,
  PageErrorBoundaryState
> {
  state: PageErrorBoundaryState = {
    detail: null,
    resetKey: this.props.resetKey,
  };

  static getDerivedStateFromError(error: unknown) {
    return { detail: errorMessage(error, "Unknown error") };
  }

  static getDerivedStateFromProps(
    props: PageErrorBoundaryProps,
    state: PageErrorBoundaryState
  ) {
    return props.resetKey === state.resetKey
      ? null
      : { detail: null, resetKey: props.resetKey };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("Page crashed", error, info.componentStack);
  }

  reset = () => this.setState({ detail: null });

  render() {
    return this.state.detail === null
      ? this.props.children
      : this.props.fallback(this.state.detail, this.reset);
  }
}
