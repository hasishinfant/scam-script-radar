import { Component, type ReactNode } from 'react';

const RELOADED_AT_KEY = 'ssr-reloaded-after-update-at';
/** Reload again only if the last automatic reload was longer ago than this, so a broken deploy cannot loop. */
const RELOAD_COOLDOWN_MS = 60_000;

/** True when a lazily loaded screen file could not be downloaded, usually because a newer version was deployed. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk/i.test(message);
}

interface Props {
  children: ReactNode;
  onHome: () => void;
}

interface State {
  failed: boolean;
}

/**
 * Catches any crash inside a screen so the app never goes blank. If a screen's
 * file is missing after a new deploy, it reloads to get the new version (at most
 * once a minute, so a broken deploy cannot cause a reload loop).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    try {
      const last = Number(sessionStorage.getItem(RELOADED_AT_KEY)) || 0;
      if (isChunkLoadError(error) && Date.now() - last > RELOAD_COOLDOWN_MS) {
        sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
        window.location.reload();
      }
    } catch {
      /* storage unavailable: show the message below */
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section role="alert" className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-4xl" aria-hidden="true">🔄</p>
        <h1 className="mt-2 text-2xl font-black text-slate-900">Something went wrong</h1>
        <p className="mt-2 text-lg text-slate-600">
          Please reload the page. If you are on a suspicious call right now: hang up, and call 1930 or your family.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-14 rounded-2xl bg-blue-600 px-5 text-lg font-bold text-white hover:bg-blue-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={() => {
              this.setState({ failed: false });
              this.props.onHome();
            }}
            className="min-h-14 rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            Go to home
          </button>
        </div>
      </section>
    );
  }
}
