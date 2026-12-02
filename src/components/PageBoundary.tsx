import { Component, type ErrorInfo, type ReactNode } from 'react';
import { IconHeart } from './Icons';

interface Props {
  children: ReactNode;
  onRecover: () => void;
}

interface State {
  error: string | null;
}

/**
 * Nothing in this house is allowed to leave a blank screen.
 * Any render crash inside the page slot lands here, and the person
 * still gets the navbar, a soft card, and two ways out.
 */
export class PageBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(err: unknown): State {
    const message = err instanceof Error ? err.message : String(err);
    return { error: message || 'unknown' };
  }

  componentDidCatch(err: unknown, info: ErrorInfo): void {
    console.error('[heartspace] page crash', err, info?.componentStack ?? '');
  }

  private retry = () => this.setState({ error: null });

  render(): ReactNode {
    if (this.state.error === null) return this.props.children;

    return (
      <div className="page-slot-fallback">
        <div className="glass panel empty">
          <b>ei page ta ektu atke geche</b>
          <p style={{ marginTop: 8, opacity: 0.75 }}>
            kichu ekta gonda hoye geche, kintu amra hari ni. abar cheshta koro, othoba ghore firo.
          </p>
          <div className="fallback-actions">
            <button className="btn-ghost" onClick={this.retry}>
              <IconHeart width={13} height={13} />
              abar cheshta
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                this.setState({ error: null });
                this.props.onRecover();
              }}
            >
              ghore firo
            </button>
          </div>
        </div>
      </div>
    );
  }
}
