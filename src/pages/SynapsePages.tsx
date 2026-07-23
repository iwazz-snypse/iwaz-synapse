import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpenText,
  Bot,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Code2,
  Copy,
  FileText,
  Gauge,
  History,
  Lightbulb,
  ListChecks,
  MessageSquareText,
  Network,
  Plus,
  RefreshCw,
  Send,
  Server,
  ShieldAlert,
  Sparkles,
  Star,
  UserRound,
  X
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DemoStateControl,
  Drawer,
  MetricCard,
  Modal,
  PageHeader,
  PageState,
  ProgressBar,
  SearchInput,
  SectionCard,
  StatusBadge,
  Tabs,
  Toast
} from '../components/ui';
import { activitySegments } from '../mocks/activitySegments.mock';
import { automationCandidatesV2 } from '../mocks/automationCandidates.mock';
import { dailySummaryItems, dailyWorkSummaries } from '../mocks/dailyWorkSummaries.mock';
import { developerPosts } from '../mocks/developerKnowledge.mock';
import { employees } from '../mocks/employees.mock';
import { issueEvents } from '../mocks/issueEvents.mock';
import { scheduleCandidates as initialScheduleCandidates } from '../mocks/scheduleCandidates.mock';
import { serverLogs } from '../mocks/serverLogs.mock';
import { servers } from '../mocks/servers.mock';
import { sampleUser } from '../mocks/users.mock';
import { wikiCategories, wikiDocuments } from '../mocks/wiki.mock';
import type { Theme } from '../hooks/useTheme';
import type { DemoState, DeveloperPost, NotificationItem, ServerItem, Severity, WikiDocument } from '../types';
import type {
  ActivitySegment,
  AutomationCandidate,
  DailySummaryItem,
  IssueEvent,
  ReviewStatus,
  ScheduleCandidate,
  SummarySectionCode
} from '../types/workSummary';
import { ScheduleCalendarPage } from '../features/calendar/ScheduleCalendarPage';

const sectionMeta: Record<SummarySectionCode, { label: string; tone: Severity }> = {
  SUMMARY: { label: '주요 작업', tone: 'info' },
  COMPLETED: { label: '완료', tone: 'normal' },
  IN_PROGRESS: { label: '진행 중', tone: 'warning' },
  ISSUE: { label: '이슈', tone: 'danger' },
  SCHEDULE: { label: '일정 감지', tone: 'info' },
  AUTOMATION: { label: '자동화 추천', tone: 'normal' },
  NOTE: { label: 'AI 메모', tone: 'warning' }
};

const reviewLabel: Record<ReviewStatus, string> = {
  DETECTED: '감지됨',
  REVIEWING: '검토 중',
  APPROVED: '승인',
  REJECTED: '거절',
  REQUESTED: '요청 완료'
};

const toneForReview = (status: ReviewStatus): Severity =>
  status === 'APPROVED' || status === 'REQUESTED' ? 'normal' :
    status === 'REJECTED' ? 'danger' :
      status === 'REVIEWING' ? 'warning' : 'info';

function StateAction({ state, onChange }: { state: DemoState; onChange: (state: DemoState) => void }) {
  return <DemoStateControl value={state} onChange={onChange} />;
}

function SummaryFilters({
  date,
  onDate,
  department,
  onDepartment,
  employee,
  onEmployee
}: {
  date: string;
  onDate: (date: string) => void;
  department: string;
  onDepartment: (department: string) => void;
  employee: string;
  onEmployee: (employee: string) => void;
}) {
  const moveDay = (delta: number) => {
    const next = new Date(`${date}T00:00:00`);
    next.setDate(next.getDate() + delta);
    onDate(next.toISOString().slice(0, 10));
  };
  return (
    <div className="summary-filter-bar">
      <div className="date-navigator">
        <button onClick={() => moveDay(-1)} aria-label="이전 날짜"><ArrowLeft /></button>
        <input type="date" value={date} onChange={(event) => onDate(event.target.value)} aria-label="업무 요약 날짜" />
        <button onClick={() => moveDay(1)} aria-label="다음 날짜"><ArrowRight /></button>
      </div>
      <select value={department} onChange={(event) => onDepartment(event.target.value)} aria-label="부서 필터">
        <option>전체 부서</option>
        {[...new Set(employees.map((item) => item.departmentName))].map((item) => <option key={item}>{item}</option>)}
      </select>
      <select value={employee} onChange={(event) => onEmployee(event.target.value)} aria-label="사용자 필터">
        <option>전체 사용자</option>
        {employees.map((item) => <option key={item.id}>{item.name}</option>)}
      </select>
    </div>
  );
}

function WorkSummaryFeed({
  items,
  compact = false,
  onOpenIssue,
  onOpenSchedule,
  onOpenAutomation
}: {
  items: DailySummaryItem[];
  compact?: boolean;
  onOpenIssue?: (issue: IssueEvent) => void;
  onOpenSchedule?: (candidate: ScheduleCandidate) => void;
  onOpenAutomation?: (candidate: AutomationCandidate) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>(items.map((item) => item.id));
  const toggle = (id: string) => setExpanded((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  const visible = compact ? items.slice(0, 4) : items;
  const handleRelated = (item: DailySummaryItem) => {
    if (item.sectionCode === 'ISSUE') {
      const issue = issueEvents.find((event) => event.id === item.relatedEntityId);
      if (issue) onOpenIssue?.(issue);
    }
    if (item.sectionCode === 'SCHEDULE') {
      const candidate = initialScheduleCandidates.find((event) => event.id === item.relatedEntityId);
      if (candidate) onOpenSchedule?.(candidate);
    }
    if (item.sectionCode === 'AUTOMATION') {
      const candidate = automationCandidatesV2.find((event) => event.id === item.relatedEntityId);
      if (candidate) onOpenAutomation?.(candidate);
    }
  };
  return (
    <div className="summary-feed">
      {visible.map((item, index) => {
        const meta = sectionMeta[item.sectionCode];
        const isExpanded = expanded.includes(item.id);
        const hasRelated = ['ISSUE', 'SCHEDULE', 'AUTOMATION'].includes(item.sectionCode);
        return (
          <article className={`summary-message summary-message--${item.sectionCode.toLowerCase()}`} key={item.id}>
            <span className="summary-message__time">{String(9 + index).padStart(2, '0')}:{index % 2 ? '35' : '10'}</span>
            <span className={`summary-message__dot summary-message__dot--${meta.tone}`} />
            <div className="summary-message__bubble">
              <button className="summary-message__head" onClick={() => toggle(item.id)} aria-expanded={isExpanded}>
                <span><StatusBadge tone={meta.tone}>{meta.label}</StatusBadge><strong>{item.title}</strong></span>
                <ChevronDown className={isExpanded ? 'is-rotated' : ''} />
              </button>
              {isExpanded && (
                <div className="summary-message__body">
                  {item.detailText && <p>{item.detailText}</p>}
                  <div className="summary-message__meta">
                    {item.durationMin && <span><Clock3 /> {item.durationMin}분</span>}
                    {hasRelated && <button onClick={() => handleRelated(item)}>관련 상세 열기 <ChevronRight /></button>}
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function ActivityTimeline({ segments, compact = false }: { segments: ActivitySegment[]; compact?: boolean }) {
  const max = Math.max(...segments.map((segment) => segment.durationMin));
  return (
    <div className={`activity-timeline ${compact ? 'activity-timeline--compact' : ''}`}>
      {segments.map((segment) => (
        <article key={segment.id}>
          <time>{segment.startedAt.slice(11, 16)}–{segment.endedAt.slice(11, 16)}</time>
          <span className="activity-timeline__line"><i style={{ width: `${Math.max(18, segment.durationMin / max * 100)}%` }} /></span>
          <div><strong>{segment.label}</strong><small>{segment.description} · {segment.durationMin}분</small></div>
        </article>
      ))}
    </div>
  );
}

function RelatedDrawers({
  issue,
  schedule,
  automation,
  onClose
}: {
  issue: IssueEvent | null;
  schedule: ScheduleCandidate | null;
  automation: AutomationCandidate | null;
  onClose: () => void;
}) {
  return (
    <>
      <Drawer title="감지된 이슈 상세" open={!!issue} onClose={onClose} wide>
        {issue && <><StatusBadge tone={issue.severity === 'WARN' ? 'warning' : 'danger'}>{issue.severity}</StatusBadge><h2 className="drawer-title">{issue.title}</h2><p className="drawer-lead">{issue.detailText}</p><dl className="detail-grid"><div><dt>발생 시각</dt><dd>{issue.occurredAt.replace('T', ' ').slice(0, 16)}</dd></div><div><dt>검토 상태</dt><dd>{issue.status}</dd></div><div><dt>영향 시간</dt><dd>{issue.durationMin}분</dd></div><div><dt>유형</dt><dd>{issue.issueTypeCode}</dd></div></dl></>}
      </Drawer>
      <Drawer title="일정 후보 상세" open={!!schedule} onClose={onClose} wide>
        {schedule && <><div className="drawer-badges"><StatusBadge tone="info">{schedule.source}</StatusBadge><StatusBadge tone={schedule.duplicateRisk === 'LOW' ? 'normal' : 'warning'}>중복 {schedule.duplicateRisk}</StatusBadge></div><h2 className="drawer-title">{schedule.title}</h2><p className="drawer-lead">{schedule.description}</p><dl className="detail-grid"><div><dt>시작</dt><dd>{schedule.startsAt.replace('T', ' ').slice(0, 16)}</dd></div><div><dt>종료</dt><dd>{schedule.endsAt.replace('T', ' ').slice(0, 16)}</dd></div><div><dt>부서</dt><dd>{schedule.departmentName}</dd></div><div><dt>참석자</dt><dd>{schedule.attendees.join(', ')}</dd></div></dl><SectionCard title="추출 근거 요약"><p className="plain-copy">{schedule.evidenceSummary}</p></SectionCard></>}
      </Drawer>
      <Drawer title="자동화 후보 상세" open={!!automation} onClose={onClose} wide>
        {automation && <><StatusBadge tone={toneForReview(automation.reviewStatus)}>{reviewLabel[automation.reviewStatus]}</StatusBadge><h2 className="drawer-title">{automation.title}</h2><p className="drawer-lead">{automation.recommendationReason}</p><div className="candidate-score-grid"><MetricCard label="자동화 적합도" value={`${automation.suitabilityScore}점`} helper={automation.repeatFrequency} tone="normal" /><MetricCard label="우선순위" value={`${automation.priorityScore}점`} helper={`월 ${automation.monthlyMinutes}분`} tone="info" /></div><p className="saving-highlight">예상 절감 시간 <strong>월 {automation.estimatedSavingMinutes}분</strong></p></>}
      </Drawer>
    </>
  );
}

export function DashboardPageV2() {
  const [state, setState] = useState<DemoState>('normal');
  const [date, setDate] = useState('2026-07-23');
  const [department, setDepartment] = useState('전체 부서');
  const [employee, setEmployee] = useState('전체 사용자');
  const [issue, setIssue] = useState<IssueEvent | null>(null);
  const [schedule, setSchedule] = useState<ScheduleCandidate | null>(null);
  const [automation, setAutomation] = useState<AutomationCandidate | null>(null);
  const summary = dailyWorkSummaries[0];
  const durationTotal = activitySegments.reduce((sum, item) => sum + item.durationMin, 0);
  return (
    <>
      <PageHeader eyebrow="IWaz Synapse · 업무 인사이트" title="오늘의 업무 흐름" description="업무 흐름을 스스로 학습하고 연결하는 지능형 자동화 플랫폼" action={<StateAction state={state} onChange={setState} />} />
      <PageState state={state} emptyTitle="선택한 날짜의 업무 요약이 없습니다.">
        <SummaryFilters date={date} onDate={setDate} department={department} onDepartment={setDepartment} employee={employee} onEmployee={setEmployee} />
        <div className="synapse-dashboard">
          <SectionCard className="daily-summary-hero">
            <div className="daily-summary-hero__top"><span className="ai-orb"><Sparkles /></span><div><p className="eyebrow">TODAY’S AI WORK SUMMARY</p><h2>오늘의 AI 업무 요약</h2></div>{summary.isNew && <StatusBadge tone="info">새 요약 도착</StatusBadge>}</div>
            <p className="daily-summary-hero__copy">{summary.overallSummaryText}</p>
            <div className="daily-summary-hero__meta"><span><UserRound /> 김가상 · 가상 제품개발팀</span><span><Clock3 /> 분석 완료 {summary.analysisCompletedAt.slice(11, 16)}</span></div>
          </SectionCard>
          <div className="insight-metrics">
            <MetricCard label="업무 활동" value={`${Math.floor(durationTotal / 60)}시간 ${durationTotal % 60}분`} helper="구조화된 활동 구간" tone="info" />
            <MetricCard label="감지된 이슈" value={issueEvents.length} helper="검토 필요 1건" tone="danger" />
            <MetricCard label="일정 승인 대기" value={initialScheduleCandidates.filter((item) => item.reviewStatus !== 'APPROVED').length} helper="자동 확정되지 않음" tone="warning" />
            <MetricCard label="자동화 후보" value={automationCandidatesV2.length} helper="담당자 검토 필요" tone="normal" />
          </div>
          <SectionCard title="최근 업무 요약 피드" description="AI가 구조화한 업무 항목을 시간순으로 표시합니다." action={<Link className="text-button" to="/ai-workspace">전체 인사이트</Link>}>
            <WorkSummaryFeed items={dailySummaryItems} compact onOpenIssue={setIssue} onOpenSchedule={setSchedule} onOpenAutomation={setAutomation} />
          </SectionCard>
          <SectionCard title="주요 활동 타임라인" description="원본 화면이 아닌 업무 카테고리와 시간 구간만 표시합니다.">
            <ActivityTimeline segments={activitySegments} compact />
          </SectionCard>
          <SectionCard title="업무 카테고리별 소요 시간" description="전체 6시간 48분">
            <div className="category-distribution">{activitySegments.map((item) => <ProgressBar key={item.id} label={item.label} value={Math.round(item.durationMin / durationTotal * 100)} tone={item.activityCategoryCode === 'SUPPORT' ? 'warning' : 'info'} />)}</div>
          </SectionCard>
          <SectionCard title="서버 상태 요약" description="별도 모니터링 수집원의 Mock 데이터입니다." action={<Link className="text-button" to="/infrastructure">인프라 관리</Link>}>
            <div className="server-summary-row"><span><i className="dot dot--normal" /> 정상 <strong>{servers.filter((item) => item.status === 'normal').length}</strong></span><span><i className="dot dot--warning" /> 주의 <strong>{servers.filter((item) => item.status === 'warning').length}</strong></span><span><i className="dot dot--danger" /> 위험 <strong>{servers.filter((item) => item.status === 'danger').length}</strong></span></div>
            <div className="log-preview">{serverLogs.slice(0, 2).map((log) => <p key={log.id}><StatusBadge tone={log.level === 'INFO' ? 'normal' : log.level === 'WARN' ? 'warning' : 'danger'}>{log.level}</StatusBadge><span>{log.summary}</span><time>{log.occurredAt.slice(11)}</time></p>)}</div>
          </SectionCard>
          <SectionCard title="최근 지식 업데이트" description="위키와 검수된 개발 지식">
            <div className="knowledge-columns"><div><h3><BookOpenText /> 사내위키</h3>{wikiDocuments.slice(0, 2).map((doc) => <Link to="/wiki" key={doc.id}><strong>{doc.title}</strong><small>{doc.department} · {doc.version}</small></Link>)}</div><div><h3><Code2 /> 개발 해결 사례</h3>{developerPosts.slice(0, 2).map((post) => <Link to="/developer-support" key={post.id}><strong>{post.title}</strong><small>{post.stack.join(' · ')} · {post.review}</small></Link>)}</div></div>
          </SectionCard>
        </div>
      </PageState>
      <RelatedDrawers issue={issue} schedule={schedule} automation={automation} onClose={() => { setIssue(null); setSchedule(null); setAutomation(null); }} />
    </>
  );
}

export function SchedulePageV2() {
  return <ScheduleCalendarPage />;
}

export function InfrastructurePageV2() {
  const tabs = ['서버 현황', '상태 모니터링', '서버 로그', '점검 일정', '인증서·만료 관리', '인프라 알림'];
  const [tab, setTab] = useState(tabs[0]);
  const [state, setState] = useState<DemoState>('normal');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ServerItem | null>(null);
  const [confirmAction, setConfirmAction] = useState('');
  const [toast, setToast] = useState('');
  const filtered = servers.filter((server) => `${server.name} ${server.purpose}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeader title="인프라 관리" description="서버 로그와 모니터링 수집원에서 전달될 구조화 데이터를 읽기 전용으로 확인합니다." action={<StateAction state={state} onChange={setState} />} />
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <PageState state={state} emptyTitle="표시할 인프라 데이터가 없습니다.">
        {tab !== '서버 로그' ? <SectionCard title={tab} description="직원 업무 요약과 분리된 별도 인프라 Mock 데이터입니다."><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="서버명 또는 용도 검색" /><StatusBadge tone="info">읽기 전용</StatusBadge></div><div className="server-grid">{filtered.map((server) => <button className="server-card" key={server.id} onClick={() => setSelected(server)}><div className="server-card__head"><span className={`server-icon server-icon--${server.status}`}><Server /></span><StatusBadge tone={server.status}>{server.status === 'normal' ? '정상' : server.status === 'warning' ? '주의' : '위험'}</StatusBadge></div><h3>{server.name}</h3><p>{server.purpose}</p><div className="server-metrics"><span>CPU <strong>{server.cpu}%</strong></span><span>MEM <strong>{server.memory}%</strong></span><span>DISK <strong>{server.disk}%</strong></span></div><small>최근 로그: {serverLogs.find((log) => log.serverId === server.id)?.summary || '특이사항 없음'}</small></button>)}</div></SectionCard> :
          <SectionCard title="최근 서버 로그" description="실제 로그 원문이 아닌 구조화된 Mock 요약입니다."><div className="server-log-table">{serverLogs.map((log) => <article key={log.id}><StatusBadge tone={log.level === 'INFO' ? 'normal' : log.level === 'WARN' ? 'warning' : 'danger'}>{log.level}</StatusBadge><time>{log.occurredAt}</time><strong>{servers.find((server) => server.id === log.serverId)?.name}</strong><p>{log.summary}</p></article>)}</div></SectionCard>}
      </PageState>
      <Drawer title={selected?.name || '서버 상세'} open={!!selected} onClose={() => setSelected(null)} wide>{selected && <><div className="drawer-summary"><StatusBadge tone={selected.status}>{selected.status === 'normal' ? '정상 운영' : selected.status === 'warning' ? '주의 확인' : '위험 상태'}</StatusBadge><h3>{selected.purpose}</h3><p>{selected.department} · 담당 {selected.owner}</p></div><SectionCard title="자원 사용률" description="실시간 수치가 아닌 Mock 모니터링 값입니다."><ProgressBar label="CPU" value={selected.cpu} tone={selected.cpu > 85 ? 'danger' : selected.cpu > 70 ? 'warning' : 'normal'} /><ProgressBar label="메모리" value={selected.memory} tone={selected.memory > 85 ? 'danger' : selected.memory > 70 ? 'warning' : 'normal'} /><ProgressBar label="디스크" value={selected.disk} tone={selected.disk > 85 ? 'danger' : selected.disk > 70 ? 'warning' : 'normal'} /></SectionCard><SectionCard title="최근 로그"><div className="mini-log-list">{serverLogs.filter((log) => log.serverId === selected.id).map((log) => <p key={log.id}><StatusBadge tone={log.level === 'INFO' ? 'normal' : log.level === 'WARN' ? 'warning' : 'danger'}>{log.level}</StatusBadge><span>{log.summary}</span><time>{log.occurredAt}</time></p>)}</div></SectionCard><div className="security-notice"><ShieldAlert /><span><strong>Mock 제어 요청</strong>실제 서버 제어는 관리자 권한과 연동 정책 확정 후 제공됩니다.</span></div><div className="button-row"><button className="button button--secondary" onClick={() => setConfirmAction('프로세스 점검')}>프로세스 점검 요청</button><button className="button button--danger" onClick={() => setConfirmAction('재시작')}>재시작 요청</button></div></>}</Drawer>
      <Modal title="관리자 확인" open={!!confirmAction} onClose={() => setConfirmAction('')} footer={<div className="button-row"><button className="button button--secondary" onClick={() => setConfirmAction('')}>취소</button><button className="button button--primary" onClick={() => { setConfirmAction(''); setSelected(null); setToast('Mock 요청만 기록했습니다. 실제 서버 작업은 수행되지 않았습니다.'); }}>Mock 요청 확인</button></div>}><div className="sample-warning"><AlertTriangle /> {confirmAction} 요청은 실제 서버로 전송되지 않습니다.</div><p className="plain-copy">실제 서버 제어는 관리자 권한과 연동 정책 확정 후 제공됩니다.</p></Modal>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </>
  );
}

export function WikiPageV2() {
  const [state, setState] = useState<DemoState>('normal');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const [department, setDepartment] = useState('전체 부서');
  const [selected, setSelected] = useState<WikiDocument | null>(null);
  const results = wikiDocuments.filter((doc) => `${doc.title} ${doc.summary} ${doc.body}`.toLowerCase().includes(query.toLowerCase()) && (category === '전체' || doc.category === category) && (department === '전체 부서' || doc.department === department));
  return (
    <>
      <PageHeader title="사내위키" description="과제별 업무 단절과 반복 문의를 줄이는 가상 규정·매뉴얼·기술 지식 검색입니다." action={<StateAction state={state} onChange={setState} />} />
      <PageState state={state} emptyTitle="등록된 가상 지식 문서가 없습니다.">
        <SectionCard className="wiki-search-hero"><div><p className="eyebrow">CONNECTED KNOWLEDGE</p><h2>업무 지식을 한 번에 찾으세요.</h2><p>실제 사내 규정 원문이 아닌 가상 예시만 표시합니다.</p></div><SearchInput value={query} onChange={setQuery} placeholder="제목·본문 통합 검색" /></SectionCard>
        <div className="filter-bar"><div className="category-pills">{['전체', ...wikiCategories.filter((item) => item !== '전체'), '업무 매뉴얼'].map((item) => <button key={item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div><select value={department} onChange={(event) => setDepartment(event.target.value)}><option>전체 부서</option>{[...new Set(wikiDocuments.map((item) => item.department))].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="wiki-layout"><SectionCard title="검색 결과" description={`${results.length}개의 가상 문서`}>{results.length ? <div className="document-list">{results.map((doc) => <button key={doc.id} onClick={() => setSelected(doc)}><span className="document-icon"><FileText /></span><span><span className="document-meta"><StatusBadge tone="info">{doc.category}</StatusBadge><small>{doc.version} · {doc.revisedAt}</small></span><strong>{doc.title}</strong><p>{doc.summary}</p><em>{doc.tags.map((tag) => `#${tag}`).join(' ')}</em></span><ArrowRight /></button>)}</div> : <div className="state-panel state-panel--empty"><BookOpenText /><h2>검색 결과가 없습니다.</h2><p>검색어나 부서·카테고리 필터를 변경해 보세요.</p></div>}</SectionCard><aside className="wiki-sidebar"><SectionCard title="최근 개정 문서"><div className="mini-list">{wikiDocuments.slice(0, 3).map((doc) => <button key={doc.id} onClick={() => setSelected(doc)}><strong>{doc.title}</strong><small>{doc.department} · {doc.version}</small></button>)}</div></SectionCard><SectionCard title="AI 질문으로 연결"><p className="plain-copy">선택한 문서의 범위 안에서 근거 기반 질문을 시작합니다.</p><Link className="button button--secondary button--full" to="/ai-workspace"><Bot /> 사내 LLM 열기</Link></SectionCard></aside></div>
      </PageState>
      <Drawer title="문서 상세" open={!!selected} onClose={() => setSelected(null)} wide>{selected && <article className="document-detail"><div className="document-meta"><StatusBadge tone="info">{selected.category}</StatusBadge><StatusBadge tone="normal">{selected.visibility}</StatusBadge></div><h2>{selected.title}</h2><p className="document-lead">{selected.summary}</p><dl className="detail-grid"><div><dt>작성 부서</dt><dd>{selected.department}</dd></div><div><dt>버전</dt><dd>{selected.version}</dd></div><div><dt>최근 개정</dt><dd>{selected.revisedAt}</dd></div><div><dt>공개 범위</dt><dd>{selected.visibility}</dd></div></dl><div className="document-body"><p>{selected.body}</p><div className="sample-warning"><AlertTriangle /> 실제 회사 규정이 아닌 UI 검증용 가상 문서입니다.</div></div><Link className="button button--primary button--full" to="/ai-workspace"><MessageSquareText /> 이 문서로 AI 질문하기</Link></article>}</Drawer>
    </>
  );
}

export function AiWorkspacePageV2() {
  const tabs = ['사내 LLM', '오늘의 업무 인사이트', '업무 활동 분석', '이슈 분석', '자동화 후보', '자동화 요청', '요청 이력'];
  const [tab, setTab] = useState(tabs[0]);
  const [state, setState] = useState<DemoState>('normal');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; grounded?: boolean }[]>([]);
  const [automation, setAutomation] = useState(automationCandidatesV2);
  const [toast, setToast] = useState('');
  const ask = () => {
    if (!question.trim()) return;
    const grounded = /회의|일정|보안|서버|개발/.test(question);
    setMessages((items) => [...items, { role: 'user', text: question }, { role: 'assistant', text: grounded ? '가상 위키 문서에 따르면 일정은 사용자가 내용을 확인하고 승인한 후 등록해야 합니다.' : '현재 등록된 사내 문서에서 확인할 수 없습니다.', grounded }]);
    setQuestion('');
  };
  const updateAutomation = (id: string, status: ReviewStatus) => {
    setAutomation((items) => items.map((item) => item.id === id ? { ...item, reviewStatus: status } : item));
    setToast(`자동화 후보 상태를 ${reviewLabel[status]}(으)로 변경했습니다.`);
  };
  return (
    <>
      <PageHeader title="AI 워크스페이스" description="사내 LLM과 업무 인사이트, 자동화 후보 검토를 하나의 흐름으로 연결합니다." action={<StateAction state={state} onChange={setState} />} />
      <div className="security-banner"><ShieldAlert /><span><strong>실제 AI·UiPath와 연결되지 않은 Mock 화면입니다.</strong>근거 문서와 구조화된 업무 요약 데이터만을 가정하며 민감정보 입력을 금지합니다.</span></div>
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <PageState state={state} emptyTitle="표시할 업무 인사이트가 없습니다.">
        {tab === '사내 LLM' && <SectionCard className="llm-workspace"><div className="chat-messages">{messages.length ? messages.map((message, index) => <div className={`chat-message chat-message--${message.role}`} key={index}><span>{message.role === 'assistant' ? <Bot /> : <UserRound />}</span><div><p>{message.text}</p>{message.role === 'assistant' && message.grounded && <div className="sources"><strong>근거 문서</strong><button><FileText /> [샘플] 회의록 작성 체크리스트 <small>v1.0</small></button><button><FileText /> [샘플] 정보보호 기본 가이드 <small>v1.4</small></button></div>}</div></div>) : <div className="chat-welcome"><span><Sparkles /></span><h2>근거가 있는 사내 지식만 안내합니다.</h2><p>“일정 승인 절차를 알려줘”처럼 가상 문서를 바탕으로 질문해 보세요.</p></div>}</div><div className="chat-composer"><select aria-label="데이터 등급"><option>INTERNAL</option><option>PUBLIC</option><option>CONFIDENTIAL (차단)</option></select><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="사내 지식에 관해 질문하세요." rows={2} /><button className="button button--primary" onClick={ask} aria-label="질문 보내기"><Send /></button></div></SectionCard>}
        {tab === '오늘의 업무 인사이트' && <div className="two-column-grid"><SectionCard title="오늘의 전체 업무 요약" description={`AI 분석 완료 ${dailyWorkSummaries[0].analysisCompletedAt.slice(11, 16)}`}><p className="insight-summary-copy">{dailyWorkSummaries[0].overallSummaryText}</p><WorkSummaryFeed items={dailySummaryItems} /></SectionCard><div className="stacked-cards"><SectionCard title="업무별 소요 시간">{activitySegments.map((item) => <ProgressBar key={item.id} label={item.label} value={Math.round(item.durationMin / 408 * 100)} tone="info" />)}</SectionCard><SectionCard title="예상 절감 시간"><p className="saving-highlight">자동화 후보 적용 시 <strong>월 21시간</strong></p></SectionCard></div></div>}
        {tab === '업무 활동 분석' && <div className="two-column-grid"><SectionCard title="활동 구간 타임라인" description="시간순 구조화 데이터"><ActivityTimeline segments={activitySegments} /></SectionCard><SectionCard title="카테고리 분포">{activitySegments.map((item) => <ProgressBar key={item.id} label={item.label} value={Math.round(item.durationMin / 408 * 100)} tone={item.activityCategoryCode === 'SUPPORT' ? 'warning' : 'info'} />)}</SectionCard></div>}
        {tab === '이슈 분석' && <SectionCard title="감지된 이슈" description="업무 지연과 병목을 구조화한 Mock 이벤트"><div className="issue-list">{issueEvents.map((issue) => <article key={issue.id}><StatusBadge tone={issue.severity === 'WARN' ? 'warning' : 'danger'}>{issue.severity}</StatusBadge><div><strong>{issue.title}</strong><p>{issue.detailText}</p><small>{issue.occurredAt.replace('T', ' ').slice(0, 16)} · 영향 {issue.durationMin}분</small></div><StatusBadge tone={issue.status === 'RESOLVED' ? 'normal' : 'warning'}>{issue.status}</StatusBadge></article>)}</div></SectionCard>}
        {tab === '자동화 후보' && <div className="candidate-grid">{automation.map((candidate) => <SectionCard key={candidate.id} className="automation-candidate"><div className="candidate-score"><span>적합도</span><strong>{candidate.suitabilityScore}</strong></div><StatusBadge tone={toneForReview(candidate.reviewStatus)}>{reviewLabel[candidate.reviewStatus]}</StatusBadge><h2>{candidate.title}</h2><p>{candidate.recommendationReason}</p><div className="candidate-stats"><span><small>대상 부서</small><strong>{candidate.departmentName}</strong></span><span><small>반복 빈도</small><strong>{candidate.repeatFrequency}</strong></span><span><small>우선순위</small><strong>{candidate.priorityScore}점</strong></span><span><small>예상 절감</small><strong>{candidate.estimatedSavingMinutes}분/월</strong></span></div><div className="button-row"><button className="button button--danger" onClick={() => updateAutomation(candidate.id, 'REJECTED')}>거절</button><button className="button button--secondary" onClick={() => updateAutomation(candidate.id, 'REVIEWING')}>검토 시작</button><button className="button button--primary" onClick={() => updateAutomation(candidate.id, 'REQUESTED')}>자동화 요청</button></div></SectionCard>)}</div>}
        {tab === '자동화 요청' && <SectionCard title="업무 자동화 요청" description="실제 UiPath를 호출하지 않는 Mock 등록입니다."><form className="form-grid" onSubmit={(event) => { event.preventDefault(); setToast('Mock 자동화 요청을 등록했습니다.'); }}><label className="field"><span>업무명</span><input required placeholder="[샘플] 반복 업무명" /></label><label className="field"><span>대상 부서</span><select><option>가상 제품개발팀</option><option>가상 인프라팀</option></select></label><label className="field"><span>반복 주기</span><input placeholder="예: 매주 1회" /></label><label className="field"><span>월간 소요 시간</span><input type="number" min="1" /></label><label className="field field--wide"><span>추천 사유와 기대 효과</span><textarea rows={5} /></label><div className="form-actions field--wide"><button className="button button--primary"><Plus /> Mock 요청 등록</button></div></form></SectionCard>}
        {tab === '요청 이력' && <SectionCard title="자동화 요청 이력"><div className="data-table-wrap"><table className="data-table"><thead><tr><th>후보 업무</th><th>대상 부서</th><th>우선순위</th><th>상태</th></tr></thead><tbody>{automation.map((item) => <tr key={item.id}><td>{item.title}</td><td>{item.departmentName}</td><td>{item.priorityScore}점</td><td><StatusBadge tone={toneForReview(item.reviewStatus)}>{reviewLabel[item.reviewStatus]}</StatusBadge></td></tr>)}</tbody></table></div></SectionCard>}
      </PageState>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </>
  );
}

export function DeveloperSupportPageV2() {
  const tabs = ['오류·해결 사례', 'AI 감지 후보', '개발 노하우', '표준 코드', '기술 태그', '내가 작성한 글'];
  const [tab, setTab] = useState('AI 감지 후보');
  const [state, setState] = useState<DemoState>('normal');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<DeveloperPost | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [toast, setToast] = useState('');
  const posts = developerPosts.filter((post) => `${post.title} ${post.message} ${post.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeader title="개발 지식 허브" description="개발 오류와 해결 노하우를 사용자 검토 후 디지털 자산으로 전환합니다." action={<StateAction state={state} onChange={setState} />} />
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <PageState state={state} emptyTitle="표시할 개발 지식이 없습니다.">
        <SectionCard title={tab} description={tab === 'AI 감지 후보' ? '업무 요약의 이슈 데이터에서 생성된 가상 공유 후보입니다. 자동 게시되지 않습니다.' : '검수된 가상 개발 지식입니다.'}><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="오류, 기술 스택, 해결 방법 검색" /></div>{tab === 'AI 감지 후보' ? <div className="detected-candidate"><div className="detected-candidate__flow"><span><Sparkles /> 업무 요약 감지</span><ArrowRight /><span><AlertCircle /> 오류 공유 후보</span><ArrowRight /><span><ShieldAlert /> 민감정보 확인</span><ArrowRight /><span><CheckCircle2 /> 사용자 등록</span></div><article><div><StatusBadge tone="warning">사용자 검토 필요</StatusBadge><h2>[샘플] 상태 필터 초기화 처리 누락</h2><p>업무 요약의 개발 이슈 항목에서 오류 공유 후보가 생성되었습니다.</p><div className="tag-row"><span>#React</span><span>#상태관리</span><span>#UI</span></div></div><button className="button button--primary" onClick={() => setReviewOpen(true)}>내용 확인·등록</button></article></div> : <div className="developer-list developer-list--card">{posts.map((post) => <article className="developer-card" key={post.id}><div className="developer-card__top"><StatusBadge tone={post.review === '검수 완료' ? 'normal' : 'warning'}>{post.review}</StatusBadge><Star /></div><button className="developer-card__body" onClick={() => setSelected(post)}><span className="developer-meta">{post.errorType} · {post.project}</span><h2>{post.title}</h2><p>{post.message}</p><div className="tag-row">{post.stack.map((tag) => <span key={tag}>#{tag}</span>)}</div><small>{post.author} · {post.date} · {post.visibility}</small></button></article>)}</div>}</SectionCard>
      </PageState>
      <Modal title="AI 감지 후보 검토" open={reviewOpen} onClose={() => setReviewOpen(false)} footer={<div className="button-row"><button className="button button--secondary" onClick={() => setReviewOpen(false)}>나중에 검토</button><button className="button button--primary" onClick={() => { setReviewOpen(false); setToast('사용자 확인 후 Mock 개발 지식으로 등록했습니다.'); }}>검토 후 등록</button></div>}><div className="form-grid"><label className="field field--wide"><span>오류 제목</span><input defaultValue="[샘플] 상태 필터 초기화 처리 누락" /></label><label className="field"><span>공개 범위</span><select><option>개발 직군</option><option>전사</option><option>담당 부서</option></select></label><label className="field"><span>검수 상태</span><select><option>검수 요청</option><option>초안 저장</option></select></label><label className="field field--wide"><span>발생 상황·추정 원인</span><textarea rows={4} defaultValue="가상 UI 테스트에서 필터 초기화 시 태그 값이 남는 현상이 감지되었습니다." /></label><label className="field field--wide"><span>해결 방법</span><textarea rows={4} defaultValue="각 필터 상태를 동일한 초기화 함수에서 명시적으로 복원합니다." /></label><label className="review-check field--wide"><input type="checkbox" /> 실제 소스코드, API 키, IP, 고객사명과 개인정보가 없음을 확인했습니다.</label></div></Modal>
      <Drawer title="개발 지식 상세" open={!!selected} onClose={() => setSelected(null)} wide>{selected && <article className="developer-detail"><StatusBadge tone="normal">{selected.review}</StatusBadge><h2>{selected.title}</h2><p className="document-lead">{selected.message}</p><SectionCard title="발생 상황·원인"><p className="plain-copy">{selected.cause}</p></SectionCard><SectionCard title="해결 방법"><p className="plain-copy">{selected.solution}</p></SectionCard><div className="code-block"><div><span>가상 예시 코드</span><button onClick={() => { navigator.clipboard?.writeText(selected.code); setToast('가상 예시 코드를 복사했습니다.'); }}><Copy /> 복사</button></div><pre><code>{selected.code}</code></pre></div></article>}</Drawer>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </>
  );
}

export function NotificationsPageV2({ notifications, onMarkRead, onMarkAllRead }: { notifications: NotificationItem[]; onMarkRead: (id: number) => void; onMarkAllRead: () => void }) {
  const [state, setState] = useState<DemoState>('normal');
  const [readFilter, setReadFilter] = useState('전체');
  const [typeFilter, setTypeFilter] = useState('전체 유형');
  const types = [...new Set(notifications.map((item) => item.type))];
  const filtered = notifications.filter((item) => (readFilter === '전체' || !item.read) && (typeFilter === '전체 유형' || item.type === typeFilter));
  return (
    <>
      <PageHeader title="알림 센터" description="업무 요약, 일정 후보, 인프라 로그와 자동화 검토 알림을 확인합니다." action={<StateAction state={state} onChange={setState} />} />
      <PageState state={state} emptyTitle="새로운 알림이 없습니다."><SectionCard title="전체 알림" action={<button className="text-button" onClick={onMarkAllRead}>모두 읽음 처리</button>}><div className="filter-bar"><div className="segmented-control"><button className={readFilter === '전체' ? 'is-active' : ''} onClick={() => setReadFilter('전체')}>전체</button><button className={readFilter === '읽지 않음' ? 'is-active' : ''} onClick={() => setReadFilter('읽지 않음')}>읽지 않음</button></div><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option>전체 유형</option>{types.map((type) => <option key={type}>{type}</option>)}</select></div><div className="notification-page-list">{filtered.map((item) => <button key={item.id} className={item.read ? '' : 'is-unread'} onClick={() => onMarkRead(item.id)}><span className={`notification-icon notification-icon--${item.severity}`}><Bell /></span><span><em>{item.type}</em><strong>{item.title}</strong><p>{item.description}</p><small>{item.time}</small></span>{!item.read && <StatusBadge tone="info">새 알림</StatusBadge>}</button>)}</div></SectionCard></PageState>
    </>
  );
}

export function MyPageV2({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const [state, setState] = useState<DemoState>('normal');
  const [date, setDate] = useState('2026-07-23');
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [toast, setToast] = useState('');
  return (
    <>
      <PageHeader title="마이페이지" description="개인 업무 흐름과 AI 분석 결과, 자동화 현황을 확인합니다." action={<StateAction state={state} onChange={setState} />} />
      <PageState state={state} emptyTitle="선택한 날짜의 개인 업무 요약이 없습니다.">
        <div className="profile-layout">
          <SectionCard className="profile-card"><div className="profile-avatar">김</div><h2>{sampleUser.name} 선임</h2><p>{sampleUser.department}</p><StatusBadge tone="info">{sampleUser.role}</StatusBadge><small>{sampleUser.note}</small><dl><div><dt>이메일</dt><dd>{sampleUser.email}</dd></div><div><dt>직급</dt><dd>{sampleUser.position}</dd></div><div><dt>소속 부서</dt><dd>{sampleUser.department}</dd></div></dl><button className="button button--secondary button--full" onClick={() => setFeedbackOpen(true)}>분석 내용 수정 요청</button></SectionCard>
          <div className="profile-main">
            <SummaryFilters date={date} onDate={setDate} department={sampleUser.department} onDepartment={() => {}} employee={sampleUser.name} onEmployee={() => {}} />
            <SectionCard title="오늘의 업무 요약" description={`분석 완료 ${dailyWorkSummaries[0].analysisCompletedAt.slice(11, 16)}`}><p className="insight-summary-copy">{dailyWorkSummaries[0].overallSummaryText}</p><WorkSummaryFeed items={dailySummaryItems} compact /></SectionCard>
            <div className="two-column-grid"><SectionCard title="활동 구간 타임라인"><ActivityTimeline segments={activitySegments} compact /></SectionCard><SectionCard title="업무 카테고리별 소요 시간">{activitySegments.map((item) => <ProgressBar key={item.id} label={item.label} value={Math.round(item.durationMin / 408 * 100)} tone="info" />)}</SectionCard></div>
            <div className="profile-insight-grid"><MetricCard label="완료 작업" value={dailySummaryItems.filter((item) => item.sectionCode === 'COMPLETED').length} helper="오늘 기준" tone="normal" /><MetricCard label="진행 중 작업" value={dailySummaryItems.filter((item) => item.sectionCode === 'IN_PROGRESS').length} helper="후속 확인" tone="warning" /><MetricCard label="일정 후보" value={initialScheduleCandidates.length} helper="사용자 승인 필요" tone="info" /><MetricCard label="발생 이슈" value={issueEvents.length} helper="해결 1건" tone="danger" /></div>
            <SectionCard title="내 업무 자산과 요청"><div className="activity-grid"><Link to="/ai-workspace"><Lightbulb /><span><strong>자동화 추천 {automationCandidatesV2.length}건</strong><small>요청 전 검토 필요</small></span><ArrowRight /></Link><Link to="/infrastructure"><Server /><span><strong>담당 서버 3대</strong><small>주의·위험 2대</small></span><ArrowRight /></Link><Link to="/wiki"><BookOpenText /><span><strong>작성 위키 3건</strong><small>최근 개정 1건</small></span><ArrowRight /></Link><Link to="/developer-support"><Code2 /><span><strong>개발 지식 5건</strong><small>AI 감지 후보 1건</small></span><ArrowRight /></Link></div></SectionCard>
            <SectionCard title="화면 설정" description="테마 선택만 브라우저 localStorage에 저장됩니다."><div className="setting-row"><span><strong>라이트·다크 테마</strong><small>현재 {theme === 'dark' ? '다크 모드' : '라이트 모드'}</small></span><button className="button button--secondary" onClick={onToggleTheme}>테마 전환</button></div></SectionCard>
          </div>
        </div>
      </PageState>
      <Modal title="분석 내용 수정 요청" open={feedbackOpen} onClose={() => setFeedbackOpen(false)} footer={<div className="button-row"><button className="button button--secondary" onClick={() => setFeedbackOpen(false)}>취소</button><button className="button button--primary" onClick={() => { setFeedbackOpen(false); setToast('Mock 피드백을 남겼습니다.'); }}>피드백 제출</button></div>}><label className="field"><span>수정이 필요한 내용</span><textarea rows={6} placeholder="실제 개인정보나 민감정보를 입력하지 마세요." /></label></Modal>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </>
  );
}
