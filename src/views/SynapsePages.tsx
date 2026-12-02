import { AlertTriangle, ArrowRight, BookOpenText, ChevronLeft, ChevronRight, Code2, FileText, Lightbulb, Server, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MetricCard, Modal, PageHeader, ProgressBar, SearchInput, SectionCard, StatusBadge, Tabs, Toast } from '../components/ui';
import { InfrastructurePage } from '../features/infrastructure/InfrastructurePage';
import { useWikiData } from '../features/wiki/WikiDataProvider';
import { WikiChatPanel } from '../features/wiki/WikiChatPanel';
import { compactPageItems, filterWikiDocuments, paginateWikiDocuments, selectDocumentsForYear, selectRecentDocuments, sortWikiDocuments } from '../features/wiki/wikiSelectors';
import { WorkspacePage } from '../features/workspace/WorkspacePage';
import { developmentSupportPosts } from '../mocks/developerKnowledge.mock';
import { useAppData } from '../providers/AppDataProvider';
import { activityDate, activitySummary, formatMinutes } from '../services/workActivityDataProvider';
import { categoryOptions, filterDevelopmentSupportPosts, getAllPosts, getCategoryLabel, getDevelopmentSupportStats, getFrequentPosts, getMyPosts, getResolvedPosts, normalizeCategory } from '../services/developmentSupport';
import type { Theme } from '../hooks/useTheme';
import type { NotificationItem } from '../types';

function useView(defaultView: string, allowed: readonly string[]) {
  const [params, setParams] = useSearchParams();
  const requested = params.get('view');
  const view = requested && allowed.includes(requested) ? requested : defaultView;
  return [view, (next: string) => {
    const updated = new URLSearchParams(params);
    if (next === defaultView) updated.delete('view');
    else updated.set('view', next);
    setParams(updated);
  }] as const;
}

function EmptyPanel({ title, description }: { title: string; description: string }) {
  return <div className="operational-empty"><FileText/><h3>{title}</h3><p>{description}</p></div>;
}

export function DashboardPageV2() {
  const { servers, activities, issues, candidates, requests } = useAppData();
  const { repository: wikiRepository } = useWikiData();
  const latestDate = [...new Set(activities.map(activityDate))].sort().at(-1)!;
  const today = activities.filter((item) => activityDate(item) === latestDate);
  const summary = activitySummary(today);
  const activeCandidates = candidates.filter((item) => item.status === '검토 대기');
  const attentionServers = servers
    .filter((item) => !['AVAILABLE', 'NORMAL'].includes(item.resourceStatus))
    .sort((a, b) => {
      const priority = { UNAVAILABLE: 0, OVERLOADED: 1, WARNING: 2 } as const;
      return (priority[a.resourceStatus as keyof typeof priority] ?? 3) - (priority[b.resourceStatus as keyof typeof priority] ?? 3);
    });
  const visibleAttentionServers = attentionServers.slice(0, 3);
  const additionalAttentionCount = Math.max(0, attentionServers.length - visibleAttentionServers.length);
  const recentWikiDocuments = selectRecentDocuments(wikiRepository.getCurrentDocuments(), 3);
  return <>
    <PageHeader eyebrow="IWaz Synapse · 업무 현황" title="대시보드" description="오늘 확인할 업무, 서버 자원과 자동화 진행 상황을 한눈에 봅니다."/>
    <div className="insight-metrics"><MetricCard label="오늘 업무" value={today.length} helper={formatMinutes(summary.totalMinutes)} tone="info"/><MetricCard label="자동화 검토" value={activeCandidates.length} helper={`전체 요청 ${requests.length}건`} tone="normal"/><MetricCard label="서버 자산" value={servers.length} helper={`과부하 ${servers.filter((item) => item.resourceStatus === 'OVERLOADED').length}대`} tone="warning"/><MetricCard label="미해결 이슈" value={issues.filter((item) => !item.resolved).length} helper="업무 기록 기준" tone="danger"/></div>
    <div className="dashboard-grid">
      <div className="dashboard-column">
        <SectionCard title="오늘의 업무 흐름" description={`${latestDate} 기록`} action={<Link className="text-button" to="/workspace?view=insights">업무 인사이트 <ArrowRight/></Link>}><div className="work-list">{today.slice(0, 5).map((item) => <article key={item.id}><time>{item.occurredAt.slice(11, 16)}</time><span><StatusBadge tone={item.status === '완료' ? 'normal' : 'warning'}>{item.status}</StatusBadge><strong>{item.title}</strong><small>{item.program} · {item.project} · {item.durationMinutes}분</small></span></article>)}</div></SectionCard>
        <SectionCard title="최근 위키 업데이트" action={<Link className="text-button" to="/wiki">위키 보기 <ArrowRight/></Link>}><div className="compact-list">{recentWikiDocuments.map((doc) => <Link to={`/wiki/documents/${doc.documentId}`} key={doc.documentId}><BookOpenText/><span><strong>{doc.title}</strong><small>{doc.category} · v{doc.version} · {doc.publishedAt}</small></span></Link>)}</div></SectionCard>
      </div>
      <div className="dashboard-column">
        <SectionCard className="infrastructure-summary-card" title="인프라 현황" description="현재 자원 상태를 5초 간격으로 갱신합니다." action={<Link className="text-button" to="/infrastructure?view=status&mode=resources">자원 현황 <ArrowRight/></Link>}>
          <div className="server-summary-row"><span><i className="dot dot--normal"/> 여유·보통 <strong>{servers.filter((s) => ['AVAILABLE', 'NORMAL'].includes(s.resourceStatus)).length}</strong></span><span><i className="dot dot--warning"/> 주의 <strong>{servers.filter((s) => s.resourceStatus === 'WARNING').length}</strong></span><span><i className="dot dot--danger"/> 과부하·측정 불가 <strong>{servers.filter((s) => ['OVERLOADED', 'UNAVAILABLE'].includes(s.resourceStatus)).length}</strong></span></div>
          <div className="compact-list infrastructure-summary-list">
            {visibleAttentionServers.map((server) => <Link to={`/infrastructure/servers/${server.id}`} key={server.id}><AlertTriangle/><span><strong>{server.equipmentName}</strong><small>{server.resourceStatus === 'UNAVAILABLE' ? '자원 측정 불가' : server.resourceStatus === 'OVERLOADED' ? '현재 자원 사용률 확인 필요' : '자원 상태 주의'} · {server.primaryOwner}</small></span></Link>)}
            {visibleAttentionServers.length === 0 && <p className="infrastructure-summary-empty">현재 확인이 필요한 서버가 없습니다.</p>}
            {additionalAttentionCount > 0 && <Link className="infrastructure-summary-more" to="/infrastructure?view=status&mode=resources">추가 {additionalAttentionCount}건 더 보기 <ArrowRight/></Link>}
          </div>
        </SectionCard>
        <SectionCard title="자동화 검토" action={<Link className="text-button" to="/workspace?view=candidates">후보 보기 <ArrowRight/></Link>}><div className="compact-list">{activeCandidates.slice(0, 3).map((item) => <Link to="/workspace?view=candidates" key={item.id}><Workflow/><span><strong>{item.name}</strong><small>{item.project} · 예상 절감 {item.estimatedSavingMinutes}분</small></span></Link>)}</div></SectionCard>
      </div>
    </div>
  </>;
}

export function InfrastructurePageV2() { return <InfrastructurePage/>; }

const wikiViews = ['documents', 'chat'] as const;
export function WikiPageV2() {
  const [view, setView] = useView('documents', wikiViews);
  const [params, setParams] = useSearchParams();
  const { repository, status, error, retry } = useWikiData();
  const query = params.get('q') ?? '';
  const category = params.get('category') ?? '전체';
  const department = params.get('department') ?? '전체 부서';
  const requestedYear = Number(params.get('year'));
  const year: 'ALL' | number = Number.isInteger(requestedYear) && requestedYear > 0 ? requestedYear : 'ALL';
  const scope: 'current' | 'all' = params.get('scope') === 'all' || year !== 'ALL' ? 'all' : 'current';
  const audience = params.get('audience') === 'NEW_HIRE' ? 'NEW_HIRE' as const : undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const updateFilters = (changes: Record<string, string | undefined>, resetPage = true) => {
    const updated = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (!value) updated.delete(key);
      else updated.set(key, value);
    });
    if (resetPage) updated.delete('page');
    setParams(updated);
  };
  const allDocuments = repository.getAllDocuments();
  const departments = [...new Set(allDocuments.map((doc) => doc.department))].sort();
  const sourceDocuments = year === 'ALL'
    ? (scope === 'current' ? repository.getCurrentDocuments() : allDocuments)
    : selectDocumentsForYear(allDocuments, year).filter((document) => scope === 'all' || document.status === 'CURRENT');
  const filtered = sortWikiDocuments(filterWikiDocuments(sourceDocuments, { query, category, department, audience }), audience);
  const pagination = paginateWikiDocuments(filtered, requestedPage);
  const pageItems = compactPageItems(pagination.currentPage, pagination.totalPages);
  const latestDocuments = selectRecentDocuments(repository.getCurrentDocuments());
  const featuredDocuments = selectRecentDocuments(repository.getCurrentDocuments(), 3);
  const changeYear = (next: string) => {
    if (next === 'ALL') {
      updateFilters({ year: undefined, scope: undefined });
    } else {
      updateFilters({ year: next, scope: 'all' });
    }
  };
  const changeCategory = (next: string) => {
    if (next === '신입사원 안내') updateFilters({ category: undefined, audience: 'NEW_HIRE' });
    else updateFilters({ category: next === '전체' ? undefined : next, audience: undefined });
  };
  const changePage = (nextPage: number) => updateFilters({ page: nextPage > 1 ? String(nextPage) : undefined }, false);
  return <>
    <PageHeader eyebrow="사내 지식" title="사내 위키" description="업무에 필요한 공지, 규정과 매뉴얼을 검색하고 근거와 함께 확인합니다."/>
    <Tabs items={['위키', '챗봇']} value={view === 'documents' ? '위키' : '챗봇'} onChange={(label) => setView(label === '위키' ? 'documents' : 'chat')}/>
    {view === 'documents' ? status === 'loading' ? <SectionCard><div className="operational-empty"><BookOpenText/><h3>위키 데이터를 불러오는 중입니다</h3><p>문서 목록과 버전 정보를 준비하고 있습니다.</p></div></SectionCard> : status === 'error' ? <SectionCard><div className="operational-empty"><AlertTriangle/><h3>{error}</h3><p>잠시 후 다시 시도해 주세요.</p><button className="button button--primary" onClick={retry}>다시 시도</button></div></SectionCard> : <>
      <SectionCard className="wiki-search-hero">
        <div><p className="eyebrow">CONNECTED KNOWLEDGE</p><h2>업무 지식을 한 번에 찾으세요.</h2><p>제목, 부서, 키워드와 요약을 검색하고 최신 적용 버전을 확인할 수 있습니다.</p></div>
        <SearchInput value={query} onChange={(next) => updateFilters({ q: next || undefined })} placeholder="제목 · 부서 · 키워드 · 요약 검색"/>
      </SectionCard>
      <div className="wiki-explorer-bar">
        <div className="category-pills" aria-label="위키 분류">{['전체', ...repository.categories, '신입사원 안내'].map((item) => { const active = item === '신입사원 안내' ? audience === 'NEW_HIRE' : !audience && category === item; return <button type="button" className={active ? 'is-active' : ''} aria-pressed={active} key={item} onClick={() => changeCategory(item)}>{item}</button>; })}</div>
        <div className="wiki-filter-selects"><select value={year} onChange={(event) => changeYear(event.target.value)} aria-label="위키 연도 필터"><option value="ALL">전체 연도</option>{repository.years.map((item) => <option key={item} value={item}>{item}년</option>)}</select><select value={scope} onChange={(event) => updateFilters({ scope: event.target.value === 'all' ? 'all' : undefined })} aria-label="위키 문서 범위"><option value="current">현재 적용</option><option value="all">전체 문서</option></select><select value={department} onChange={(event) => updateFilters({ department: event.target.value === '전체 부서' ? undefined : event.target.value })} aria-label="위키 부서 필터"><option>전체 부서</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></div>
      </div>
      <div className="wiki-layout">
        <SectionCard title="위키 문서" description={`검색 결과 ${filtered.length}건${filtered.length > 10 ? ` · ${pagination.rangeStart}-${pagination.rangeEnd} 표시` : ''} · ${scope === 'current' ? '현재 적용 문서' : year === 'ALL' ? '전체 문서' : `${year}년 문서`}`}>
          <div className="document-list">{pagination.items.map((doc) => <Link key={doc.documentId} to={`/wiki/documents/${doc.documentId}`}><span className="document-icon"><FileText/></span><span><span className="document-meta"><StatusBadge tone={doc.status === 'CURRENT' ? 'normal' : 'info'}>{doc.category}</StatusBadge>{doc.audiences.includes('NEW_HIRE') && <StatusBadge tone="info">신입사원 안내</StatusBadge>}v{doc.version} · {doc.status === 'CURRENT' ? '현재' : '이전 버전'} · 게시 {doc.publishedAt}</span><strong>{doc.title}</strong><p>{doc.summary}</p><em>{doc.department} · 시행 {doc.effectiveAt}</em></span><ArrowRight/></Link>)}</div>
          {!filtered.length && <EmptyPanel title="검색 결과가 없습니다" description="검색어나 부서·카테고리 필터를 변경해 보세요."/>}
          {pagination.totalPages > 1 && <nav className="wiki-pagination" aria-label="위키 문서 페이지"><button type="button" onClick={() => changePage(pagination.currentPage - 1)} disabled={pagination.currentPage === 1} aria-label="이전 페이지"><ChevronLeft/></button>{pageItems.map((item, index) => item === 'ellipsis' ? <span className="wiki-pagination__ellipsis" key={`ellipsis-${index}`}>…</span> : <button type="button" className={item === pagination.currentPage ? 'is-active' : ''} aria-current={item === pagination.currentPage ? 'page' : undefined} onClick={() => changePage(item)} key={item}>{item}</button>)}<button type="button" onClick={() => changePage(pagination.currentPage + 1)} disabled={pagination.currentPage === pagination.totalPages} aria-label="다음 페이지"><ChevronRight/></button></nav>}
        </SectionCard>
        <aside className="wiki-sidebar">
          <SectionCard title="주요 위키"><div className="mini-list">{featuredDocuments.map((doc) => <Link key={doc.documentId} to={`/wiki/documents/${doc.documentId}`}><strong>{doc.title}</strong><small>{doc.category} · v{doc.version}</small></Link>)}</div></SectionCard>
          <SectionCard title="최신 개정"><div className="mini-list">{latestDocuments.map((doc) => <Link key={doc.documentId} to={`/wiki/documents/${doc.documentId}`}><strong>{doc.title}</strong><small>{doc.publishedAt} · {doc.department}</small></Link>)}</div></SectionCard>
        </aside>
      </div>
    </> : <div className="wiki-chat-layout"><WikiChatPanel/></div>}
  </>;
}

const developerViews = ['errors', 'resolved', 'frequent', 'mine'] as const;
export function DeveloperSupportPageV2() {
  const [params, setParams] = useSearchParams();
  const requestedView = params.get('view');
  const view = requestedView && developerViews.includes(requestedView as typeof developerViews[number]) ? requestedView : 'errors';
  const category = normalizeCategory(params.get('category'));
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('전체 심각도');
  const allPosts = getAllPosts(developmentSupportPosts);
  const resolvedPosts = getResolvedPosts(allPosts);
  const frequentPosts = getFrequentPosts(allPosts);
  const myPosts = getMyPosts(allPosts);
  const stats = getDevelopmentSupportStats(allPosts);
  const currentPosts = view === 'errors' ? allPosts : view === 'resolved' ? resolvedPosts : view === 'frequent' ? frequentPosts : myPosts;
  const filtered = filterDevelopmentSupportPosts(currentPosts, { category, severity: severity === '전체 심각도' ? 'ALL' : severity as '낮음' | '보통' | '높음' | '긴급', query });
  const tabLabels = ['코드 에러 공유', '해결 사례', '자주 발생하는 오류', '내 등록 내역'];
  const statusTone = (status: string) => status === '해결 완료' ? 'normal' as const : status === '보류' ? 'info' as const : 'warning' as const;
  const updateCategory = (next: string) => { const normalized = normalizeCategory(next); setParams({ view, ...(normalized === 'ALL' ? {} : { category: normalized }) }); };
  const updateView = (nextView: string) => setParams({ view: nextView, ...(category === 'ALL' ? {} : { category }) });
  return <><PageHeader eyebrow="개발 지식" title="개발 지원" description="오류 원인과 해결 사례를 기술 환경별로 검색하고 공유합니다." action={<Link className="button button--primary" to="/developer-support/errors/new">오류 등록</Link>}/><div className="developer-stats"><span>전체 <strong>{stats.total}</strong></span><span>해결 중 <strong>{stats.resolving}</strong></span><span>해결 완료 <strong>{stats.resolved}</strong></span><span>자주 발생 <strong>{stats.frequent}</strong></span><span>내 등록 <strong>{stats.mine}</strong></span></div><Tabs items={tabLabels} value={tabLabels[developerViews.indexOf(view as typeof developerViews[number])]} onChange={(label) => updateView(developerViews[tabLabels.indexOf(label)])}/><SectionCard><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="오류 메시지, 기술, 태그 검색"/><select value={category} onChange={(event) => updateCategory(event.target.value)} aria-label="카테고리 필터">{categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><select value={severity} onChange={(event) => setSeverity(event.target.value)} aria-label="심각도 필터"><option>전체 심각도</option><option>낮음</option><option>보통</option><option>높음</option><option>긴급</option></select><StatusBadge tone="info">검색 결과 {filtered.length}건</StatusBadge></div><div className="developer-list">{filtered.map((post) => <Link key={post.id} to={`/developer-support/errors/${post.id}`}><span className="code-icon"><Code2/></span><span><strong>{post.title}</strong><small>{post.message}</small><em>{getCategoryLabel(post.category)} · {post.stack.join(' · ')} · 조회 {post.viewCount} · 반복 {post.occurrenceCount}회 · {post.updatedAt}</em></span><span className="developer-list__status"><StatusBadge tone={post.severity === '긴급' ? 'danger' : post.severity === '높음' ? 'warning' : 'info'}>{post.severity}</StatusBadge><StatusBadge tone={statusTone(post.status)}>{post.status}</StatusBadge></span></Link>)}</div>{!filtered.length && <EmptyPanel title="조건에 맞는 게시글이 없습니다" description="검색어나 카테고리, 심각도 조건을 변경해 보세요."/>}</SectionCard></>;
}

export function WorkspacePageV2() { return <WorkspacePage/>; }
export function NotificationsPageV2({ notifications, onMarkRead, onMarkAllRead }: { notifications: NotificationItem[]; onMarkRead: (id: number) => void; onMarkAllRead: () => void }) { return <><PageHeader title="전체 알림" description="업무지원 서비스에서 전달된 변경과 확인 요청을 관리합니다." action={<button className="button button--secondary" onClick={onMarkAllRead}>모두 읽음</button>}/><SectionCard><div className="notification-page-list">{notifications.map((item) => <article key={item.id} className={item.read ? '' : 'is-unread'}><span className={`notification-dot notification-dot--${item.severity}`}/><div><strong>{item.title}</strong><p>{item.description}</p><small>{item.type} · {item.time}</small></div>{!item.read && <button className="text-button" onClick={() => onMarkRead(item.id)}>읽음 처리</button>}</article>)}</div></SectionCard></>; }
export function MyPageV2({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const { requests, activities, issues, candidates, currentUser, assignedServers, recentWikiQuestions } = useAppData();
  const activityDates = [...new Set(activities.map(activityDate))].sort();
  const latest = activityDates.at(-1)!;
  const [date, setDate] = useState(latest);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [toast, setToast] = useState('');
  const selectedActivities = activities.filter((item) => activityDate(item) === date);
  const summary = activitySummary(selectedActivities);
  const myRequests = requests.filter((item) => item.requester === currentUser.requesterName);
  const unresolvedIssues = issues.filter((item) => !item.resolved);
  const activeCandidates = candidates.filter((item) => item.status === '검토 대기');
  const myPosts = getMyPosts(developmentSupportPosts);
  const categoryMinutes = Object.entries(selectedActivities.reduce<Record<string, number>>((result, item) => {
    result[item.type] = (result[item.type] || 0) + item.durationMinutes;
    return result;
  }, {})).sort(([, a], [, b]) => b - a);
  const maxDuration = Math.max(...selectedActivities.map((item) => item.durationMinutes), 1);
  const selectedDateIndex = activityDates.indexOf(date);
  const analysisCompletedAt = selectedActivities.length ? new Date(Math.max(...selectedActivities.map((item) => new Date(item.occurredAt).getTime() + item.durationMinutes * 60000))).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '-';
  const moveDate = (direction: -1 | 1) => {
    const next = activityDates[selectedDateIndex + direction];
    if (next) setDate(next);
  };
  const timeRange = (occurredAt: string, durationMinutes: number) => {
    const start = new Date(occurredAt);
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const time = (value: Date) => value.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${time(start)}-${time(end)}`;
  };
  return <>
    <PageHeader title="마이페이지" description="개인 업무 흐름과 AI 분석 결과, 자동화 현황을 확인합니다."/>
    <div className="profile-layout">
      <SectionCard className="profile-card my-page-profile-card">
        <div className="profile-avatar">김</div><h2>{currentUser.displayName}</h2><p>{currentUser.department}</p><StatusBadge tone="info">{currentUser.role}</StatusBadge><small>{currentUser.responsibility}</small>
        <dl><div><dt>이메일</dt><dd>{currentUser.email}</dd></div><div><dt>직급</dt><dd>{currentUser.position}</dd></div><div><dt>소속 부서</dt><dd>{currentUser.department}</dd></div></dl>
        <button className="button button--secondary button--full" onClick={() => setFeedbackOpen(true)}>분석 내용 수정 요청</button>
      </SectionCard>
      <div className="profile-main">
        <div className="my-page-filter-bar"><div className="date-navigator"><button onClick={() => moveDate(-1)} disabled={selectedDateIndex <= 0} aria-label="이전 업무일"><ChevronLeft/></button><input type="date" aria-label="업무일 선택" value={date} onChange={(event) => setDate(event.target.value)}/><button onClick={() => moveDate(1)} disabled={selectedDateIndex === activityDates.length - 1} aria-label="다음 업무일"><ChevronRight/></button></div><select aria-label="소속 부서" value={currentUser.department} disabled><option>{currentUser.department}</option></select><select aria-label="사용자" value={currentUser.name} disabled><option>{currentUser.name}</option></select></div>
        <SectionCard title="오늘의 업무 요약" description={`분석 완료 ${analysisCompletedAt}`}><p className="insight-summary-copy">{selectedActivities.length ? `${date}에는 ${selectedActivities.length}건의 업무를 ${formatMinutes(summary.totalMinutes)} 동안 수행했고, 완료 ${summary.completed}건과 진행·대기 ${selectedActivities.length - summary.completed}건이 확인되었습니다.` : '선택한 날짜의 업무 활동이 없습니다.'}</p><div className="my-summary-feed">{selectedActivities.map((item) => <article key={item.id}><time>{item.occurredAt.slice(11, 16)}</time><span className={`activity-marker activity-marker--${item.status === '완료' ? 'normal' : 'warning'}`}/><div><span><StatusBadge tone={item.status === '완료' ? 'normal' : item.status === '진행 중' ? 'warning' : 'info'}>{item.status}</StatusBadge><strong>{item.title}</strong></span><p>{item.description}</p><small>{item.program} · {item.project} · {item.durationMinutes}분</small></div></article>)}</div></SectionCard>
        <div className="two-column-grid"><SectionCard title="활동 구간 타임라인"><div className="activity-timeline">{selectedActivities.map((item) => <article key={item.id}><time>{timeRange(item.occurredAt, item.durationMinutes)}</time><span className="activity-timeline__line"><i style={{ width: `${Math.max(28, item.durationMinutes / maxDuration * 100)}%` }}/></span><div><strong>{item.type}</strong><small>{item.title} · {item.durationMinutes}분</small></div></article>)}</div></SectionCard><SectionCard title="업무 카테고리별 소요 시간"><div className="category-distribution">{categoryMinutes.map(([category, minutes]) => <ProgressBar key={category} label={category} value={Math.round(minutes / Math.max(summary.totalMinutes, 1) * 100)} tone="info"/>)}</div></SectionCard></div>
        <div className="profile-insight-grid"><MetricCard label="완료 작업" value={summary.completed} helper="선택 업무일 기준" tone="normal"/><MetricCard label="진행 중 작업" value={selectedActivities.filter((item) => item.status === '진행 중' || item.status === '대기').length} helper="후속 확인" tone="warning"/><MetricCard label="자동화 후보" value={activeCandidates.length} helper="검토 대기" tone="info"/><MetricCard label="발생 이슈" value={issues.length} helper={`미해결 ${unresolvedIssues.length}건`} tone={unresolvedIssues.length ? 'danger' : 'normal'}/></div>
        <SectionCard title="내 업무 자산과 요청"><div className="activity-grid"><Link to="/workspace?view=candidates"><Lightbulb/><span><strong>자동화 추천 {activeCandidates.length}건</strong><small>내 요청 {myRequests.length}건 · 검토 대기</small></span><ArrowRight/></Link><Link to="/infrastructure?view=status&mode=overview"><Server/><span><strong>담당 서버 {assignedServers.length}대</strong><small>현재 상태 확인</small></span><ArrowRight/></Link><Link to="/wiki?view=chat"><BookOpenText/><span><strong>최근 위키 질문 {recentWikiQuestions.length}건</strong><small>근거 문서 확인</small></span><ArrowRight/></Link><Link to="/developer-support?view=mine"><Code2/><span><strong>개발 지식 {myPosts.length}건</strong><small>내 등록 내역</small></span><ArrowRight/></Link></div></SectionCard>
        <SectionCard title="화면 설정" description="업무 화면의 색상 테마를 선택합니다."><div className="setting-row"><span><strong>라이트·다크 테마</strong><small>현재 {theme === 'dark' ? '다크 모드' : '라이트 모드'}</small></span><button className="button button--secondary" onClick={onToggleTheme}>테마 전환</button></div></SectionCard>
      </div>
    </div>
    <Modal title="분석 내용 수정 요청" open={feedbackOpen} onClose={() => setFeedbackOpen(false)} footer={<div className="button-row"><button className="button button--secondary" onClick={() => setFeedbackOpen(false)}>취소</button><button className="button button--primary" onClick={() => { setFeedbackOpen(false); setToast('수정 요청이 접수되었습니다.'); }}>요청 제출</button></div>}><label className="field"><span>수정이 필요한 내용</span><textarea rows={6} placeholder="수정이 필요한 업무 기록이나 분석 내용을 입력하세요."/></label></Modal>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
  </>;
}
