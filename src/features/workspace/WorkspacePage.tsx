import { AlertTriangle, ArrowRight, BarChart3, Clock3, FileText, History, Send, Workflow } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Drawer, MetricCard, PageHeader, ProgressBar, SearchInput, SectionCard, StatusBadge, Tabs, Toast } from '../../components/ui';
import { useAppData, type RequestDraft } from '../../providers/AppDataProvider';
import { activityDate, activitySummary, dailyMinutes, filterActivities, formatMinutes, groupMinutes } from '../../services/workActivityDataProvider';
import type { Severity } from '../../types';
import type { AutomationCandidateRecord, WorkIssue } from '../../types/workspace';

const views = ['candidates', 'request', 'history', 'insights', 'activity', 'issues'] as const;
const labels = ['자동화 후보', '자동화 요청', '요청 이력', '업무 인사이트', '활동 분석', '이슈 분석'];
const statusTone = (status: string): Severity => ['적용 완료', '요청 전환', '완료'].includes(status) ? 'normal' : ['반려', '제외', '미해결'].includes(status) ? 'danger' : ['분석 중', '설계 중', '개발 중', '테스트 중', '보류'].includes(status) ? 'warning' : 'info';

function EmptyPanel({ title, description }: { title: string; description: string }) {
  return <div className="operational-empty"><FileText/><h3>{title}</h3><p>{description}</p></div>;
}

function Distribution({ items, tone = 'info' }: { items: Array<{ label: string; minutes: number }>; tone?: Severity }) {
  const total = items.reduce((sum, item) => sum + item.minutes, 0);
  return <div className="analysis-bars">{items.map((item) => <ProgressBar key={item.label} label={`${item.label} · ${formatMinutes(item.minutes)}`} value={total ? Math.round(item.minutes / total * 100) : 0} tone={tone}/>)}</div>;
}

function TrendChart({ items, unit = '분' }: { items: Array<{ date: string; minutes: number }>; unit?: string }) {
  const max = Math.max(...items.map((item) => item.minutes), 1);
  return <div className="bar-chart">{items.map((item) => <div key={item.date}><span style={{ height: `${Math.max(5, item.minutes / max * 100)}%` }}/><strong>{item.minutes}{unit}</strong><small>{item.date.slice(5)}</small></div>)}</div>;
}

function DailyInsights({ onMove }: { onMove: (view: string) => void }) {
  const { activities, issues, candidates } = useAppData();
  const dates = [...new Set(activities.map(activityDate))].sort().reverse();
  const [date, setDate] = useState(dates[0]);
  const daily = activities.filter((item) => activityDate(item) === date).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const summary = activitySummary(daily);
  const previousDate = dates[dates.indexOf(date) + 1];
  const previousMinutes = previousDate ? activitySummary(activities.filter((item) => activityDate(item) === previousDate)).totalMinutes : 0;
  const change = previousMinutes ? Math.round((summary.totalMinutes - previousMinutes) / previousMinutes * 100) : 0;
  const dailyIssues = issues.filter((issue) => issue.relatedActivityIds.some((id) => daily.some((item) => item.id === id)));
  const dailyCandidates = candidates.filter((candidate) => candidate.activityIds.some((id) => daily.some((item) => item.id === id)) && candidate.status !== '제외');
  const saved = dailyCandidates.reduce((sum, item) => sum + item.estimatedSavingMinutes, 0);
  return <>
    <div className="insight-date-bar"><label><span>업무 날짜</span><input type="date" value={date} min={dates.at(-1)} max={dates[0]} onChange={(event) => setDate(event.target.value)}/></label><span>전일 대비 <strong className={change > 0 ? 'positive' : ''}>{change > 0 ? '+' : ''}{change}%</strong></span></div>
    {!daily.length ? <EmptyPanel title="해당 날짜의 업무 기록이 없습니다" description="기록이 있는 다른 날짜를 선택해 주세요."/> : <>
      <SectionCard title="오늘의 업무 요약" description={`${daily[0].user} · ${date}`} className="daily-narrative"><p>{daily.filter((item) => item.status === '완료').length}개 작업을 완료했고, 총 {formatMinutes(summary.totalMinutes)} 동안 {groupMinutes(daily, 'project').slice(0, 2).map((item) => item.label).join(', ')} 업무를 진행했습니다. {dailyIssues.length ? `${dailyIssues.length}개의 이슈가 기록되어 확인이 필요합니다.` : '새로 기록된 이슈는 없습니다.'} 반복 업무를 기준으로 {dailyCandidates.length}개의 자동화 가능 업무를 확인할 수 있습니다.</p></SectionCard>
      <div className="insight-metrics"><MetricCard label="총 업무 시간" value={formatMinutes(summary.totalMinutes)} helper={`집중 업무 ${formatMinutes(summary.focusedMinutes)}`} tone="info"/><MetricCard label="완료 작업" value={summary.completed} helper={`진행·대기 ${daily.length - summary.completed}`} tone="normal"/><MetricCard label="발생 / 해결 오류" value={`${dailyIssues.length} / ${dailyIssues.filter((item) => item.resolved).length}`} helper="업무 기록 기준" tone={dailyIssues.some((item) => !item.resolved) ? 'warning' : 'normal'}/><MetricCard label="예상 절감" value={`${saved}분`} helper={`자동화 가능 ${dailyCandidates.length}건`} tone="normal"/></div>
      <div className="two-column-grid"><SectionCard title="시간대별 주요 활동"><div className="work-list">{daily.map((item) => <article key={item.id}><time>{item.occurredAt.slice(11, 16)}</time><span><StatusBadge tone={item.status === '완료' ? 'normal' : item.status === '중단' ? 'danger' : 'warning'}>{item.status}</StatusBadge><strong>{item.title}</strong><small>{item.program} · {item.project} · {item.durationMinutes}분<br/>{item.description}</small></span></article>)}</div></SectionCard><div className="stacked-cards"><SectionCard title="프로그램별 활동"><Distribution items={groupMinutes(daily, 'program')}/></SectionCard><SectionCard title="프로젝트별 활동"><Distribution items={groupMinutes(daily, 'project')} tone="normal"/></SectionCard></div></div>
      <div className="two-column-grid"><SectionCard title="발견된 이슈" action={<button className="text-button" onClick={() => onMove('issues')}>이슈 분석 <ArrowRight/></button>}>{dailyIssues.length ? <div className="issue-list">{dailyIssues.map((issue) => <article key={issue.id}><AlertTriangle/><span><strong>{issue.title}</strong><small>{issue.message} · 지연 {issue.delayMinutes}분</small></span><StatusBadge tone={issue.resolved ? 'normal' : 'danger'}>{issue.resolved ? '해결' : '미해결'}</StatusBadge></article>)}</div> : <EmptyPanel title="발견된 이슈가 없습니다" description="선택한 날짜에 연결된 오류가 없습니다."/>}</SectionCard><SectionCard title="업무 개선 제안" action={<button className="text-button" onClick={() => onMove('candidates')}>자동화 후보 <ArrowRight/></button>}>{dailyCandidates.length ? <div className="compact-list">{dailyCandidates.map((candidate) => <article key={candidate.id}><Workflow/><span><strong>{candidate.name}</strong><small>{candidate.evidence} · 예상 절감 {candidate.estimatedSavingMinutes}분</small></span></article>)}</div> : <EmptyPanel title="자동화 후보가 없습니다" description="선택한 날짜의 반복 업무에서 등록된 후보가 없습니다."/>}</SectionCard></div>
    </>}
  </>;
}

function ActivityAnalysis() {
  const { activities, issues, candidates } = useAppData();
  const dates = [...new Set(activities.map(activityDate))].sort();
  const [from, setFrom] = useState(dates.at(-7) || dates[0]);
  const [to, setTo] = useState(dates.at(-1));
  const [project, setProject] = useState('전체 프로젝트');
  const [program, setProgram] = useState('전체 프로그램');
  const [type, setType] = useState('전체 유형');
  const filtered = filterActivities(activities, { dateFrom: from, dateTo: to, project, program, type });
  const summary = activitySummary(filtered);
  const filteredIssueIds = new Set(filtered.flatMap((item) => item.issueId ? [item.issueId] : []));
  const filteredIssues = issues.filter((item) => filteredIssueIds.has(item.id));
  const automationIds = new Set(filtered.flatMap((item) => item.automationCandidateId ? [item.automationCandidateId] : []));
  const saving = candidates.filter((item) => automationIds.has(item.id)).reduce((sum, item) => sum + item.estimatedSavingMinutes, 0);
  const projects = [...new Set(activities.map((item) => item.project))];
  const programs = [...new Set(activities.map((item) => item.program))];
  const types = [...new Set(activities.map((item) => item.type))];
  const resolutionRate = filteredIssues.length ? Math.round(filteredIssues.filter((item) => item.resolved).length / filteredIssues.length * 100) : 0;
  const filteredDates = [...new Set(filtered.map(activityDate))].sort();
  const issueTrend = filteredDates.map((date) => ({ date, minutes: filteredIssues.filter((issue) => issue.firstOccurredAt.startsWith(date)).length }));
  const repeatTrend = filteredDates.map((date) => ({ date, minutes: filtered.filter((item) => activityDate(item) === date && item.repeatCount >= 3).length }));
  return <>
    <div className="filter-bar analysis-filter"><label><span>시작일</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)}/></label><label><span>종료일</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)}/></label><select value={project} onChange={(event) => setProject(event.target.value)} aria-label="프로젝트 필터"><option>전체 프로젝트</option>{projects.map((item) => <option key={item}>{item}</option>)}</select><select value={program} onChange={(event) => setProgram(event.target.value)} aria-label="프로그램 필터"><option>전체 프로그램</option>{programs.map((item) => <option key={item}>{item}</option>)}</select><select value={type} onChange={(event) => setType(event.target.value)} aria-label="업무 유형 필터"><option>전체 유형</option>{types.map((item) => <option key={item}>{item}</option>)}</select></div>
    <div className="analysis-metrics"><MetricCard label="총 업무 시간" value={formatMinutes(summary.totalMinutes)} helper={`집중 ${formatMinutes(summary.focusedMinutes)}`} tone="info"/><MetricCard label="완료 작업" value={summary.completed} helper={`전체 ${filtered.length}건`} tone="normal"/><MetricCard label="오류 / 해결률" value={`${filteredIssues.length} / ${resolutionRate}%`} helper="선택 기간" tone={resolutionRate < 70 && filteredIssues.length ? 'warning' : 'normal'}/><MetricCard label="반복 작업" value={summary.repeatCount} helper="3회 이상" tone="warning"/><MetricCard label="자동화 가능" value={summary.automationCount} helper={`예상 절감 ${saving}분`} tone="normal"/></div>
    {!filtered.length ? <EmptyPanel title="해당 기간의 업무 기록이 없습니다" description="기간 또는 필터를 변경해 주세요."/> : <div className="analytics-grid"><SectionCard title="날짜별 업무 시간 추이"><TrendChart items={dailyMinutes(filtered)}/></SectionCard><SectionCard title="프로그램별 업무 시간"><Distribution items={groupMinutes(filtered, 'program')}/></SectionCard><SectionCard title="프로젝트별 업무 비중"><Distribution items={groupMinutes(filtered, 'project')} tone="normal"/></SectionCard><SectionCard title="업무 유형별 분포"><Distribution items={groupMinutes(filtered, 'type')} tone="warning"/></SectionCard><SectionCard title="오류 발생 추이"><TrendChart items={issueTrend} unit="건"/></SectionCard><SectionCard title="반복 업무 추이"><TrendChart items={repeatTrend} unit="건"/></SectionCard></div>}
  </>;
}

function IssueAnalysis() {
  const { issues } = useAppData();
  const [selected, setSelected] = useState<WorkIssue | null>(null);
  const typeCounts = [...new Set(issues.map((item) => item.type))].map((label) => ({ label, minutes: issues.filter((item) => item.type === label).reduce((sum, item) => sum + item.repeatCount, 0) }));
  const averageResolution = Math.round(issues.filter((item) => item.resolved).reduce((sum, item) => sum + item.delayMinutes, 0) / Math.max(issues.filter((item) => item.resolved).length, 1));
  return <>
    <div className="analysis-metrics"><MetricCard label="오류 발생" value={issues.reduce((sum, item) => sum + item.repeatCount, 0)} helper="반복 포함" tone="warning"/><MetricCard label="반복 오류" value={issues.filter((item) => item.repeatCount >= 3).length} helper="3회 이상" tone="danger"/><MetricCard label="미해결 / 해결" value={`${issues.filter((item) => !item.resolved).length} / ${issues.filter((item) => item.resolved).length}`} helper="현재 상태" tone="warning"/><MetricCard label="평균 해결 시간" value={`${averageResolution}분`} helper="해결된 오류 기준" tone="info"/><MetricCard label="수작업 개입" value={issues.reduce((sum, item) => sum + item.manualInterventions, 0)} helper="전체 이슈" tone="warning"/></div>
    <div className="two-column-grid"><SectionCard title="오류 유형별 발생 횟수"><Distribution items={typeCounts} tone="danger"/></SectionCard><SectionCard title="업무 지연 원인"><div className="compact-list">{[...issues].sort((a, b) => b.delayMinutes - a.delayMinutes).map((issue) => <article key={issue.id}><Clock3/><span><strong>{issue.title}</strong><small>{issue.project} · 지연 {issue.delayMinutes}분 · {issue.program}</small></span></article>)}</div></SectionCard></div>
    <SectionCard title="프로젝트·프로그램별 이슈"><div className="issue-list">{issues.map((issue) => <button key={issue.id} onClick={() => setSelected(issue)}><AlertTriangle/><span><strong>{issue.title}</strong><small>{issue.project} · {issue.program} · 최근 {issue.lastOccurredAt.slice(0, 16).replace('T', ' ')}</small></span><StatusBadge tone={issue.resolved ? 'normal' : 'danger'}>{issue.resolved ? '해결' : '미해결'}</StatusBadge></button>)}</div></SectionCard>
    <Drawer title={selected?.title || '이슈 상세'} open={!!selected} onClose={() => setSelected(null)} wide>{selected && <div className="detail-stack"><StatusBadge tone={selected.resolved ? 'normal' : 'danger'}>{selected.resolved ? '해결' : '미해결'}</StatusBadge><p className="drawer-lead">{selected.message}</p><dl className="detail-grid"><div><dt>프로그램 / 프로젝트</dt><dd>{selected.program} / {selected.project}</dd></div><div><dt>오류 유형</dt><dd>{selected.type}</dd></div><div><dt>최초 발생</dt><dd>{selected.firstOccurredAt.slice(0, 16).replace('T', ' ')}</dd></div><div><dt>최근 발생</dt><dd>{selected.lastOccurredAt.slice(0, 16).replace('T', ' ')}</dd></div><div><dt>반복 / 개입</dt><dd>{selected.repeatCount}회 / {selected.manualInterventions}회</dd></div><div><dt>업무 지연</dt><dd>{selected.delayMinutes}분</dd></div></dl><SectionCard title="해결 내용"><p className="plain-copy">{selected.resolution || '등록된 해결 내용이 없습니다.'}</p></SectionCard><div className="button-row">{selected.relatedDeveloperPostId && <Link className="button button--secondary" to={`/developer-support/errors/${selected.relatedDeveloperPostId}`}>유사 해결 사례 보기</Link>}<Link className="button button--primary" to={`/developer-support/errors/new?issue=${selected.id}`}>에러 공유 작성</Link></div></div>}</Drawer>
  </>;
}

function CandidateList({ onRequest }: { onRequest: () => void }) {
  const { candidates, prepareRequest, excludeCandidate } = useAppData();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('전체 상태');
  const [priority, setPriority] = useState('전체 우선순위');
  const [project, setProject] = useState('전체 프로젝트');
  const [selected, setSelected] = useState<AutomationCandidateRecord | null>(null);
  const projects = [...new Set(candidates.map((item) => item.project))];
  const filtered = candidates.filter((item) => `${item.name} ${item.evidence} ${item.project}`.toLowerCase().includes(query.toLowerCase()) && (status === '전체 상태' || item.status === status) && (priority === '전체 우선순위' || item.priority === priority) && (project === '전체 프로젝트' || item.project === project));
  const convert = (candidate: AutomationCandidateRecord) => { prepareRequest(candidate.id); setSelected(null); onRequest(); };
  return <><SectionCard><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="후보명, 근거, 프로젝트 검색"/><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="후보 상태"><option>전체 상태</option><option>검토 대기</option><option>요청 전환</option><option>제외</option></select><select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="우선순위"><option>전체 우선순위</option><option>높음</option><option>보통</option><option>낮음</option></select><select value={project} onChange={(event) => setProject(event.target.value)} aria-label="프로젝트"><option>전체 프로젝트</option>{projects.map((item) => <option key={item}>{item}</option>)}</select></div><div className="candidate-grid">{filtered.map((item) => <article className="automation-candidate" key={item.id}><div className="candidate-card__head"><StatusBadge tone={statusTone(item.status)}>{item.status}</StatusBadge><StatusBadge tone={item.priority === '높음' ? 'danger' : 'info'}>우선순위 {item.priority}</StatusBadge></div><h2>{item.name}</h2><p>{item.evidence}</p><div className="candidate-stats"><span><small>현재 소요</small><strong>{item.currentMinutes}분</strong></span><span><small>예상 절감</small><strong>{item.estimatedSavingMinutes}분</strong></span><span><small>난이도</small><strong>{item.difficulty}</strong></span><span><small>위험도</small><strong>{item.risk}</strong></span></div><div className="button-row"><button className="button button--secondary" onClick={() => setSelected(item)}>상세 보기</button>{item.status === '검토 대기' && <><button className="button button--secondary" onClick={() => excludeCandidate(item.id)}>제외</button><button className="button button--primary" onClick={() => convert(item)}>자동화 요청</button></>}</div></article>)}</div>{!filtered.length && <EmptyPanel title="조건에 맞는 자동화 후보가 없습니다" description="검색어나 필터를 변경해 주세요."/>}</SectionCard><Drawer title={selected?.name || '자동화 후보 상세'} open={!!selected} onClose={() => setSelected(null)} wide>{selected && <div className="detail-stack"><div className="drawer-badges"><StatusBadge tone={statusTone(selected.status)}>{selected.status}</StatusBadge><StatusBadge tone="info">{selected.project}</StatusBadge></div><SectionCard title="발견 근거"><p className="plain-copy">{selected.evidence}</p></SectionCard><dl className="detail-grid"><div><dt>관련 업무</dt><dd>{selected.activityType}</dd></div><div><dt>반복 빈도</dt><dd>{selected.repeatFrequency}</dd></div><div><dt>현재 / 절감 시간</dt><dd>{selected.currentMinutes}분 / {selected.estimatedSavingMinutes}분</dd></div><div><dt>추천 방식</dt><dd>{selected.recommendation}</dd></div><div><dt>발견일</dt><dd>{selected.detectedAt}</dd></div><div><dt>관련 기록</dt><dd>{selected.activityIds.length}건</dd></div></dl>{selected.status === '검토 대기' && <button className="button button--primary" onClick={() => convert(selected)}>자동화 요청으로 전환</button>}</div>}</Drawer></>;
}

function RequestForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { requestDraft, clearRequestDraft, createRequest } = useAppData();
  const empty: RequestDraft = { name: '', project: '', currentProcess: '', repeatFrequency: '', problem: '', expectedEffect: '', estimatedSavingMinutes: 0, priority: '보통' };
  const [form, setForm] = useState<RequestDraft>(empty);
  useEffect(() => { if (requestDraft) setForm(requestDraft); }, [requestDraft]);
  const set = (field: keyof typeof form, value: string | number) => setForm((current) => ({ ...current, [field]: value }));
  const submit = () => { if (!form.name.trim() || !form.currentProcess.trim()) return; const id = createRequest({ ...form, candidateId: requestDraft?.candidateId }); setForm(empty); onCreated(id); };
  return <SectionCard title="자동화 요청" description="현재 업무 절차와 기대 효과를 검토한 뒤 요청합니다.">{requestDraft && <div className="source-notice"><Workflow/><span><strong>{requestDraft.name} 후보에서 가져온 내용</strong><small>관련 업무와 예상 절감 시간을 확인한 후 필요한 내용을 보완해 주세요.</small></span><button className="text-button" onClick={() => { clearRequestDraft(); setForm(empty); }}>내용 비우기</button></div>}<div className="form-grid"><label className="field"><span>요청명</span><input value={form.name} onChange={(event) => set('name', event.target.value)}/></label><label className="field"><span>관련 프로젝트</span><input value={form.project} onChange={(event) => set('project', event.target.value)}/></label><label className="field field--wide"><span>현재 업무 절차</span><textarea rows={4} value={form.currentProcess} onChange={(event) => set('currentProcess', event.target.value)}/></label><label className="field"><span>반복 빈도</span><input value={form.repeatFrequency} onChange={(event) => set('repeatFrequency', event.target.value)}/></label><label className="field"><span>예상 절감 시간(분)</span><input type="number" min="0" value={form.estimatedSavingMinutes} onChange={(event) => set('estimatedSavingMinutes', Number(event.target.value))}/></label><label className="field field--wide"><span>문제점</span><textarea rows={3} value={form.problem} onChange={(event) => set('problem', event.target.value)}/></label><label className="field field--wide"><span>기대 효과</span><textarea rows={3} value={form.expectedEffect} onChange={(event) => set('expectedEffect', event.target.value)}/></label><label className="field"><span>우선순위</span><select value={form.priority} onChange={(event) => set('priority', event.target.value)}><option>높음</option><option>보통</option><option>낮음</option></select></label><label className="field"><span>첨부 자료</span><input type="file"/></label></div><button className="button button--primary" disabled={!form.name.trim() || !form.currentProcess.trim()} onClick={submit}><Send/> 요청 접수</button></SectionCard>;
}

function RequestHistory() {
  const { requests } = useAppData();
  return <SectionCard title="요청 이력" description="자동화 요청의 현재 상태와 전체 처리 과정을 확인합니다."><div className="request-table">{requests.map((request) => <Link key={request.id} to={`/workspace/requests/${request.id}`}><History/><span><strong>{request.name}</strong><small>{request.requester} · {request.project} · 등록 {request.createdAt}</small></span><span><StatusBadge tone={statusTone(request.status)}>{request.status}</StatusBadge><small>최근 {request.updatedAt} · 절감 {request.estimatedSavingMinutes}분</small></span></Link>)}</div></SectionCard>;
}

export function WorkspacePage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('view');
  const view = requested && views.includes(requested as typeof views[number]) ? requested as typeof views[number] : 'candidates';
  const [toast, setToast] = useState('');
  const move = (next: string) => setParams({ view: next });
  return <><PageHeader eyebrow="업무 개선 · AI 워크스페이스" title="AI 워크스페이스" description="업무 기록부터 자동화 실행 결과까지 연관 정보를 따라 확인합니다."/><Tabs items={labels} value={labels[views.indexOf(view)]} onChange={(label) => move(views[labels.indexOf(label)])}/>{view === 'candidates' && <CandidateList onRequest={() => move('request')}/>} {view === 'request' && <RequestForm onCreated={(id) => { setToast(`${id} 요청이 접수되었습니다.`); move('history'); }}/>} {view === 'history' && <RequestHistory/>} {view === 'insights' && <DailyInsights onMove={move}/>} {view === 'activity' && <ActivityAnalysis/>} {view === 'issues' && <IssueAnalysis/>}{toast && <Toast message={toast} onClose={() => setToast('')}/>}</>;
}
