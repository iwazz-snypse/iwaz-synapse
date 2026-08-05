import { AlertTriangle, ArrowRight, BookOpenText, Bot, Code2, FileText, Lightbulb, Send, UserRound, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MetricCard, PageHeader, SearchInput, SectionCard, StatusBadge, Tabs } from '../components/ui';
import { InfrastructurePage } from '../features/infrastructure/InfrastructurePage';
import { WorkspacePage } from '../features/workspace/WorkspacePage';
import { developmentSupportPosts } from '../mocks/developerKnowledge.mock';
import { knowledgeAnswers, wikiCategories, wikiDocuments } from '../mocks/wiki.mock';
import { useAppData } from '../providers/AppDataProvider';
import { activityDate, activitySummary, formatMinutes } from '../services/workActivityDataProvider';
import { categoryOptions, getAllPosts, getCategoryLabel, getFrequentPosts, getMyPosts, getPostsByCategory, getResolvedPosts, normalizeCategory } from '../services/developmentSupport';
import type { Theme } from '../hooks/useTheme';
import type { NotificationItem } from '../types';

function useView(defaultView: string, allowed: readonly string[]) {
  const [params, setParams] = useSearchParams();
  const requested = params.get('view');
  const view = requested && allowed.includes(requested) ? requested : defaultView;
  return [view, (next: string) => setParams({ view: next })] as const;
}

function EmptyPanel({ title, description }: { title: string; description: string }) {
  return <div className="operational-empty"><FileText/><h3>{title}</h3><p>{description}</p></div>;
}

export function DashboardPageV2() {
  const { servers, activities, issues, candidates, requests } = useAppData();
  const latestDate = [...new Set(activities.map(activityDate))].sort().at(-1)!;
  const today = activities.filter((item) => activityDate(item) === latestDate);
  const summary = activitySummary(today);
  const activeCandidates = candidates.filter((item) => item.status === '검토 대기');
  return <>
    <PageHeader eyebrow="IWaz Synapse · 업무 현황" title="대시보드" description="오늘 확인할 업무, 서버 자원과 자동화 진행 상황을 한눈에 봅니다."/>
    <div className="insight-metrics"><MetricCard label="오늘 업무" value={today.length} helper={formatMinutes(summary.totalMinutes)} tone="info"/><MetricCard label="자동화 검토" value={activeCandidates.length} helper={`전체 요청 ${requests.length}건`} tone="normal"/><MetricCard label="서버 자산" value={servers.length} helper={`과부하 ${servers.filter((item) => item.resourceStatus === 'OVERLOADED').length}대`} tone="warning"/><MetricCard label="미해결 이슈" value={issues.filter((item) => !item.resolved).length} helper="업무 기록 기준" tone="danger"/></div>
    <div className="two-column-grid dashboard-grid"><SectionCard title="오늘의 업무 흐름" description={`${latestDate} 기록`} action={<Link className="text-button" to="/workspace?view=insights">업무 인사이트 <ArrowRight/></Link>}><div className="work-list">{today.slice(0, 5).map((item) => <article key={item.id}><time>{item.occurredAt.slice(11, 16)}</time><span><StatusBadge tone={item.status === '완료' ? 'normal' : 'warning'}>{item.status}</StatusBadge><strong>{item.title}</strong><small>{item.program} · {item.project} · {item.durationMinutes}분</small></span></article>)}</div></SectionCard><SectionCard title="인프라 현황" description="현재 자원 상태를 5초 간격으로 갱신합니다." action={<Link className="text-button" to="/infrastructure?view=status&mode=resources">자원 현황 <ArrowRight/></Link>}><div className="server-summary-row"><span><i className="dot dot--normal"/> 여유·보통 <strong>{servers.filter((s) => ['AVAILABLE', 'NORMAL'].includes(s.resourceStatus)).length}</strong></span><span><i className="dot dot--warning"/> 주의 <strong>{servers.filter((s) => s.resourceStatus === 'WARNING').length}</strong></span><span><i className="dot dot--danger"/> 과부하·측정 불가 <strong>{servers.filter((s) => ['OVERLOADED', 'UNAVAILABLE'].includes(s.resourceStatus)).length}</strong></span></div><div className="compact-list">{servers.filter((item) => ['OVERLOADED', 'UNAVAILABLE'].includes(item.resourceStatus)).slice(0, 3).map((server) => <Link to={`/infrastructure/servers/${server.id}`} key={server.id}><AlertTriangle/><span><strong>{server.equipmentName}</strong><small>{server.resourceStatus === 'UNAVAILABLE' ? '자원 측정 불가' : '현재 자원 사용률 확인 필요'} · {server.primaryOwner}</small></span></Link>)}</div></SectionCard><SectionCard title="최근 위키 업데이트" action={<Link className="text-button" to="/wiki">위키 보기 <ArrowRight/></Link>}><div className="compact-list">{wikiDocuments.slice(0, 3).map((doc) => <Link to={`/wiki/documents/${doc.id}`} key={doc.id}><BookOpenText/><span><strong>{doc.title}</strong><small>{doc.category} · {doc.version} · {doc.revisedAt}</small></span></Link>)}</div></SectionCard><SectionCard title="자동화 검토" action={<Link className="text-button" to="/workspace?view=candidates">후보 보기 <ArrowRight/></Link>}><div className="compact-list">{activeCandidates.slice(0, 3).map((item) => <Link to="/workspace?view=candidates" key={item.id}><Workflow/><span><strong>{item.name}</strong><small>{item.project} · 예상 절감 {item.estimatedSavingMinutes}분</small></span></Link>)}</div></SectionCard></div>
  </>;
}

export function InfrastructurePageV2() { return <InfrastructurePage/>; }

const wikiViews = ['documents', 'chat'] as const;
export function WikiPageV2() {
  const [view, setView] = useView('documents', wikiViews);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const [question, setQuestion] = useState('');
  const [answerKey, setAnswerKey] = useState<string | null>(null);
  const filtered = wikiDocuments.filter((doc) => (category === '전체' || doc.category === category) && `${doc.title} ${doc.summary} ${doc.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const ask = () => { const key = Object.keys(knowledgeAnswers).find((item) => question.includes(item)); setAnswerKey(key || 'none'); };
  const answer = answerKey && answerKey !== 'none' ? knowledgeAnswers[answerKey] : null;
  return <><PageHeader eyebrow="사내 지식" title="사내 위키" description="사내 공지, 규정과 업무 매뉴얼을 확인합니다."/><Tabs items={['위키', '챗봇']} value={view === 'documents' ? '위키' : '챗봇'} onChange={(label) => setView(label === '위키' ? 'documents' : 'chat')}/>{view === 'documents' ? <SectionCard><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="위키 제목, 내용, 태그 검색"/><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="위키 분류">{wikiCategories.map((item) => <option key={item}>{item}</option>)}</select><StatusBadge tone="info">위키 {filtered.length}건</StatusBadge></div><div className="wiki-grid">{filtered.map((doc) => <Link className="wiki-card" key={doc.id} to={`/wiki/documents/${doc.id}`}><div><StatusBadge tone={doc.category === '공지' ? 'info' : 'normal'}>{doc.category}</StatusBadge><span>{doc.version}</span></div><h3>{doc.title}</h3><p>{doc.summary}</p><small>{doc.department} · 개정 {doc.revisedAt}</small></Link>)}</div>{!filtered.length && <EmptyPanel title="검색 결과가 없습니다" description="검색어나 위키 분류를 변경해 보세요."/>}</SectionCard> : <SectionCard title="챗봇" description="사내 위키를 기반으로 규정과 업무 절차를 안내합니다."><div className="chat-shell"><div className="chat-message chat-message--assistant"><Bot/><div><strong>지식 도우미</strong><p>보안, 개발 환경, 서버 자산 관리 기준을 질문해 주세요.</p></div></div>{answerKey && <div className="chat-message chat-message--assistant"><Bot/><div><strong>지식 도우미</strong><StatusBadge tone={answer ? 'normal' : 'warning'}>{answer ? '답변 가능' : '근거 부족'}</StatusBadge><p>{answer?.answer || '관련 위키에서 확인할 수 없습니다. 질문 범위를 조금 더 구체적으로 입력한 후 최신 적용 여부는 담당 부서에 문의해 주세요.'}</p>{answer && <div className="source-list"><small>아래 위키를 기준으로 안내합니다.</small>{answer.sourceIds.map((id) => { const doc = wikiDocuments.find((item) => item.id === id)!; return <Link key={id} to={`/wiki/documents/${doc.id}`}><FileText/><span><strong>{doc.title} · {doc.version}</strong><small>시행 {doc.effectiveAt} · {doc.department} · 원문 보기</small></span></Link>; })}</div>}</div></div>}<div className="chat-input"><input value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && question.trim() && ask()} placeholder="위키에서 찾거나 질문을 입력하세요" aria-label="질문 입력"/><button className="button button--primary" disabled={!question.trim()} onClick={ask}><Send/> 질문하기</button></div></div></SectionCard>}</>;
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
  const currentPosts = view === 'errors' ? allPosts : view === 'resolved' ? resolvedPosts : view === 'frequent' ? frequentPosts : myPosts;
  const filtered = getPostsByCategory(currentPosts, category).filter((post) => (severity === '전체 심각도' || post.severity === severity) && `${post.title} ${post.message} ${post.stack.join(' ')} ${post.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const tabLabels = ['코드 에러 공유', '해결 사례', '자주 발생하는 오류', '내 등록 내역'];
  const statusTone = (status: string) => status === '해결 완료' ? 'normal' as const : status === '보류' ? 'info' as const : 'warning' as const;
  const updateCategory = (next: string) => { const normalized = normalizeCategory(next); setParams({ view, ...(normalized === 'ALL' ? {} : { category: normalized }) }); };
  const updateView = (nextView: string) => setParams({ view: nextView, ...(category === 'ALL' ? {} : { category }) });
  return <><PageHeader eyebrow="개발 지식" title="개발 지원" description="오류 원인과 해결 사례를 기술 환경별로 검색하고 공유합니다." action={<Link className="button button--primary" to="/developer-support/errors/new">오류 등록</Link>}/><div className="developer-stats"><span>전체 <strong>{allPosts.length}</strong></span><span>해결 중 <strong>{allPosts.filter((post) => post.status === '해결 중').length}</strong></span><span>해결 완료 <strong>{resolvedPosts.length}</strong></span><span>자주 발생 <strong>{frequentPosts.length}</strong></span><span>내 등록 <strong>{myPosts.length}</strong></span></div><Tabs items={tabLabels} value={tabLabels[developerViews.indexOf(view as typeof developerViews[number])]} onChange={(label) => updateView(developerViews[tabLabels.indexOf(label)])}/><SectionCard><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="오류 메시지, 기술, 태그 검색"/><select value={category} onChange={(event) => updateCategory(event.target.value)} aria-label="카테고리 필터">{categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><select value={severity} onChange={(event) => setSeverity(event.target.value)} aria-label="심각도 필터"><option>전체 심각도</option><option>낮음</option><option>보통</option><option>높음</option><option>긴급</option></select><StatusBadge tone="info">검색 결과 {filtered.length}건</StatusBadge></div><div className="developer-list">{filtered.map((post) => <Link key={post.id} to={`/developer-support/errors/${post.id}`}><span className="code-icon"><Code2/></span><span><strong>{post.title}</strong><small>{post.message}</small><em>{getCategoryLabel(post.category)} · {post.stack.join(' · ')} · 조회 {post.viewCount} · 반복 {post.occurrenceCount}회 · {post.updatedAt}</em></span><span className="developer-list__status"><StatusBadge tone={post.severity === '긴급' ? 'danger' : post.severity === '높음' ? 'warning' : 'info'}>{post.severity}</StatusBadge><StatusBadge tone={statusTone(post.status)}>{post.status}</StatusBadge></span></Link>)}</div>{!filtered.length && <EmptyPanel title="조건에 맞는 게시글이 없습니다" description="검색어나 카테고리, 심각도 조건을 변경해 보세요."/>}</SectionCard></>;
}

export function WorkspacePageV2() { return <WorkspacePage/>; }
export function NotificationsPageV2({ notifications, onMarkRead, onMarkAllRead }: { notifications: NotificationItem[]; onMarkRead: (id: number) => void; onMarkAllRead: () => void }) { return <><PageHeader title="전체 알림" description="업무지원 서비스에서 전달된 변경과 확인 요청을 관리합니다." action={<button className="button button--secondary" onClick={onMarkAllRead}>모두 읽음</button>}/><SectionCard><div className="notification-page-list">{notifications.map((item) => <article key={item.id} className={item.read ? '' : 'is-unread'}><span className={`notification-dot notification-dot--${item.severity}`}/><div><strong>{item.title}</strong><p>{item.description}</p><small>{item.type} · {item.time}</small></div>{!item.read && <button className="text-button" onClick={() => onMarkRead(item.id)}>읽음 처리</button>}</article>)}</div></SectionCard></>; }
export function MyPageV2({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) { const { requests, activities } = useAppData(); const latest = [...new Set(activities.map(activityDate))].sort().at(-1)!; const summary = activitySummary(activities.filter((item) => activityDate(item) === latest)); return <><PageHeader eyebrow="개인 업무" title="마이페이지" description="내 업무 현황과 작성한 지식, 화면 환경을 관리합니다."/><SectionCard className="profile-hero"><div className="profile-avatar"><UserRound/></div><div><h2>사용자</h2><p>제품개발팀 · 개발 직군</p><span>업무지원 포털 이용자</span></div></SectionCard><div className="profile-insight-grid"><MetricCard label="내 자동화 요청" value={requests.filter((item) => item.requester === '사용자').length} helper={`${requests.filter((item) => item.status === '적용 완료').length}건 적용 완료`} tone="normal"/><MetricCard label="최근 업무 분석" value={formatMinutes(summary.totalMinutes)} helper={`${latest} · ${summary.completed}건 완료`} tone="info"/><MetricCard label="내 등록 내역" value={getMyPosts(developmentSupportPosts).length} helper="개발 지원 지식" tone="info"/></div><div className="two-column-grid"><SectionCard title="내 업무 바로가기"><div className="compact-list"><Link to="/workspace?view=history"><Workflow/><span><strong>자동화 요청 현황</strong><small>처리 상태와 실행 결과 확인</small></span></Link><Link to="/workspace?view=insights"><Lightbulb/><span><strong>최근 업무 분석</strong><small>일별 업무 흐름 확인</small></span></Link></div></SectionCard><SectionCard title="화면 설정"><div className="setting-row"><span><strong>색상 테마</strong><small>현재 {theme === 'dark' ? '다크 모드' : '라이트 모드'}</small></span><button className="button button--secondary" onClick={onToggleTheme}>테마 전환</button></div></SectionCard></div></>; }
