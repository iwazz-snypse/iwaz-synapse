import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Inbox,
  LoaderCircle,
  LockKeyhole,
  Search,
  X
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Severity, ViewState } from '../types';

export function PageHeader({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-heading__action">{action}</div>}
    </header>
  );
}

export function DetailPageHeader({
  backTo,
  backLabel,
  eyebrow,
  title,
  description,
  status,
  meta,
  action
}: {
  backTo: string;
  backLabel: string;
  eyebrow: string;
  title: string;
  description?: string;
  status?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
}) {
  const visibleEyebrow = eyebrow.startsWith('워크스페이스') ? eyebrow.replace('워크스페이스', 'AI 워크스페이스') : eyebrow;
  return (
    <header className="detail-page-header">
      <Link className="detail-back-link" to={backTo}><ArrowLeft/> {backLabel}</Link>
      <div className="detail-page-header__row">
        <div>
          <p className="eyebrow">{visibleEyebrow}</p>
          <div className="detail-page-header__title"> <h1>{title}</h1>{status}</div>
          {description && <p>{description}</p>}
          {meta && <div className="detail-page-header__meta">{meta}</div>}
        </div>
        {action && <div className="detail-page-header__action">{action}</div>}
      </div>
    </header>
  );
}

export function SectionCard({
  title,
  description,
  action,
  className = '',
  children
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`section-card ${className}`}>
      {(title || description || action) && (
        <div className="section-card__header">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricCard({
  label,
  value,
  helper,
  tone = 'info'
}: {
  label: string;
  value: string | number;
  helper: string;
  tone?: Severity;
}) {
  return (
    <article className={`metric-card metric-card--${tone}`}>
      <span className="metric-card__label">{label}</span>
      <strong>{value}</strong>
      <small>{helper}</small>
    </article>
  );
}

export function StatusBadge({
  tone = 'info',
  children
}: {
  tone?: Severity;
  children: ReactNode;
}) {
  return <span className={`status-badge status-badge--${tone}`}>{children}</span>;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label = '검색'
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label?: string;
}) {
  return (
    <label className="search-input">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="검색어 지우기">
          <X size={16} />
        </button>
      )}
    </label>
  );
}

export function Tabs({
  items,
  value,
  onChange
}: {
  items: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="tabs" role="tablist" aria-label="페이지 하위 메뉴">
      {items.map((item) => (
        <button
          type="button"
          role="tab"
          aria-selected={value === item}
          className={value === item ? 'is-active' : ''}
          key={item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function PageState({
  state,
  emptyTitle = '표시할 데이터가 없습니다.',
  children
}: {
  state: ViewState;
  emptyTitle?: string;
  children: ReactNode;
}) {
  if (state === 'normal') return <>{children}</>;
  const stateMap = {
    loading: { icon: <LoaderCircle className="spin" />, title: '데이터를 불러오는 중입니다.', body: '잠시만 기다려 주세요.' },
    empty: { icon: <Inbox />, title: emptyTitle, body: '필터를 변경하거나 새로운 항목을 추가해 보세요.' },
    error: { icon: <AlertCircle />, title: '정보를 불러오지 못했습니다.', body: '연결 상태를 확인한 뒤 다시 시도해 주세요.' },
    forbidden: { icon: <LockKeyhole />, title: '접근 권한이 없습니다.', body: '필요한 경우 시스템 관리자에게 권한을 요청하세요.' }
  };
  const content = stateMap[state];
  return (
    <div className={`state-panel state-panel--${state}`} role={state === 'error' ? 'alert' : 'status'}>
      {content.icon}
      <h2>{content.title}</h2>
      <p>{content.body}</p>
      {state === 'error' && <button className="button button--secondary">다시 시도</button>}
    </div>
  );
}

export function ProgressBar({ label, value, tone = 'info' }: { label: string; value: number; tone?: Severity }) {
  return (
    <div className="progress-row">
      <div><span>{label}</span><strong>{value}%</strong></div>
      <div className="progress-track"><span className={`progress-fill progress-fill--${tone}`} style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export function Modal({
  title,
  open,
  onClose,
  children,
  footer
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="모달 닫기"><X /></button></header>
        <div className="modal__body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </section>
    </div>
  );
}

export function Drawer({
  title,
  open,
  onClose,
  children,
  wide = false
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="overlay overlay--drawer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className={`drawer ${wide ? 'drawer--wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header><h2 id="drawer-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="드로어 닫기"><X /></button></header>
        <div className="drawer__body">{children}</div>
      </aside>
    </div>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="toast" role="status">
      <CheckCircle2 size={18} />
      <span>{message}</span>
      <button className="icon-button" onClick={onClose} aria-label="알림 닫기"><X size={16} /></button>
    </div>
  );
}

export function DetailLink({ children }: { children: ReactNode }) {
  return <span className="detail-link">{children}<ChevronRight size={15} /></span>;
}
