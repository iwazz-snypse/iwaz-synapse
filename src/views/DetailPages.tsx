import { AlertTriangle, Check, CheckCircle2, Clipboard, Cpu, FileText, Network, Send, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DetailPageHeader, MetricCard, ProgressBar, SectionCard, StatusBadge } from '../components/ui';
import { developmentSupportPosts } from '../mocks/developerKnowledge.mock';
import { useAppData } from '../providers/AppDataProvider';
import { useWikiData } from '../features/wiki/WikiDataProvider';
import { categoryOptions, getCategoryLabel } from '../services/developmentSupport';
import { getRelatedWikiDocuments, getWikiDocument } from '../services/wikiKnowledge';
import type { Severity } from '../types';
import type { AutomationRequestStatus } from '../types/workspace';

const assetLabels = { IN_USE: '사용 중', UNUSED: '미사용', MAINTENANCE: '점검 중', BROKEN: '고장' } as const;
const operationLabels = { RUNNING: '가동', IDLE: '대기', STOPPED: '중지', CHECK_REQUIRED: '확인 필요' } as const;
const resourceLabels = { AVAILABLE: '여유', NORMAL: '보통', WARNING: '주의', OVERLOADED: '과부하', UNAVAILABLE: '측정 불가' } as const;
const requestActions: Partial<Record<AutomationRequestStatus, AutomationRequestStatus[]>> = {
  '검토 대기': ['수락', '거절'], '수락': ['분석 중', '취소'], '분석 중': ['설계 중', '취소'],
  '설계 중': ['개발 중', '취소'], '개발 중': ['테스트 중', '취소'], '테스트 중': ['적용 완료', '개발 중', '취소'],
  '적용 완료': ['확인 완료']
};
const tone = (value: string): Severity => ['BROKEN', 'OVERLOADED', 'UNAVAILABLE', '거절', '취소'].includes(value) ? 'danger' : ['MAINTENANCE', 'CHECK_REQUIRED', 'WARNING', '검토 대기', '분석 중', '설계 중', '개발 중', '테스트 중'].includes(value) ? 'warning' : ['IN_USE', 'RUNNING', 'AVAILABLE', 'NORMAL', '적용 완료', '확인 완료'].includes(value) ? 'normal' : 'info';
const objectParticle = (word: string) => {
  const code = word.charCodeAt(word.length - 1);
  const hasFinalConsonant = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return hasFinalConsonant ? '을' : '를';
};

function MissingDetail({ backTo, label }: { backTo: string; label: string }) {
  return <><DetailPageHeader backTo={backTo} backLabel="목록으로" eyebrow="상세 정보" title={`${label}${objectParticle(label)} 찾을 수 없습니다`} description="주소를 확인하거나 목록에서 항목을 다시 선택해 주세요."/><SectionCard><div className="operational-empty"><AlertTriangle/><h3>존재하지 않는 항목입니다</h3><p>목록 데이터가 변경되었거나 잘못된 주소로 접근했습니다.</p><Link className="button button--primary" to={backTo}>목록으로 돌아가기</Link></div></SectionCard></>;
}

function ResourceValue({ label, value, status }: { label: string; value: number | null; status: string }) {
  return value === null ? <div className="resource-unavailable"><span>{label}</span><strong>측정 불가</strong></div> : <ProgressBar label={label} value={value} tone={tone(status)}/>;
}

export function ServerDetailPage() {
  const { serverId } = useParams();
  const { servers, projects, programs, serverHistory } = useAppData();
  const server = servers.find((item) => item.id === serverId);
  if (!server) return <MissingDetail backTo="/infrastructure?view=servers" label="서버"/>;
  const assigned = projects.filter((item) => server.projectIds.includes(item.id));
  const running = programs.filter((item) => server.programIds.includes(item.id));
  return <div className="infrastructure-page infrastructure-detail-page">
    <DetailPageHeader backTo="/infrastructure?view=servers" backLabel="서버 목록" eyebrow="인프라 · 서버 상세" title={server.equipmentName} description={`${server.manufacturer} ${server.model} · ${server.department}`} status={<StatusBadge tone={tone(server.resourceStatus)}>{resourceLabels[server.resourceStatus]}</StatusBadge>} meta={<><span>담당 {server.primaryOwner}</span><span>{server.ipMasked}</span><span>업데이트 {server.updatedAt.slice(0, 16).replace('T', ' ')}</span></>}/>
    <div className="detail-summary-grid"><MetricCard label="자산 상태" value={assetLabels[server.assetStatus]} helper={server.location} tone={tone(server.assetStatus)}/><MetricCard label="가동 상태" value={operationLabels[server.operationalStatus]} helper={`사용자 ${server.currentUsers.length}명`} tone={tone(server.operationalStatus)}/><MetricCard label="할당 과제" value={assigned.length} helper={assigned[0]?.name || '미할당'} tone={assigned.length ? 'normal' : 'warning'}/><MetricCard label="실행 프로그램" value={running.length} helper={running[0]?.name || '실행 정보 없음'} tone="info"/></div>
    {server.note && <div className="source-notice source-notice--danger"><AlertTriangle/><span><strong>장비 특이사항</strong><small>{server.note}</small></span></div>}
    <div className="detail-content-grid"><SectionCard title="자산 기본정보"><dl className="detail-grid"><div><dt>CPU</dt><dd>{server.cpuSpec}</dd></div><div><dt>RAM / 저장장치</dt><dd>{server.ramGb ?? '-'}GB / {server.storage}</dd></div><div><dt>GPU</dt><dd>{server.gpuModel || '없음'} {server.gpuCount ? `× ${server.gpuCount}` : ''}</dd></div><div><dt>GPU 메모리</dt><dd>{server.gpuMemoryGb ? `${server.gpuMemoryGb}GB` : '-'}</dd></div><div><dt>위치</dt><dd>{server.location}</dd></div><div><dt>주·부 담당</dt><dd>{server.primaryOwner}{server.secondaryOwner ? ` / ${server.secondaryOwner}` : ''}</dd></div></dl></SectionCard><SectionCard title="현재 자원 사용률"><ResourceValue label="CPU" value={server.cpuUsage} status={server.resourceStatus}/><ResourceValue label="RAM" value={server.memoryUsage} status={server.resourceStatus}/>{server.gpuCount ? <><ResourceValue label="GPU" value={server.gpuUsage} status={server.resourceStatus}/><ResourceValue label="GPU 메모리" value={server.gpuMemoryUsage} status={server.resourceStatus}/></> : null}<ResourceValue label="디스크" value={server.diskUsage} status={server.resourceStatus}/></SectionCard></div>
    <div className="detail-content-grid"><SectionCard title="할당 과제"><div className="compact-list">{assigned.length ? assigned.map((item) => <article key={item.id}><Network/><span><strong>{item.name}</strong><small>{item.department} · 담당 {item.owner} · {item.period}</small><em>{item.purpose}</em></span></article>) : <p className="plain-copy">현재 할당된 과제가 없습니다.</p>}</div></SectionCard><SectionCard title="실행 프로그램"><div className="compact-list">{running.length ? running.map((item) => <article key={item.id}><Cpu/><span><strong>{item.name} {item.version}</strong><small>담당 {item.owner}</small><em>{item.purpose}</em></span><StatusBadge tone={tone(item.status)}>{operationLabels[item.status]}</StatusBadge></article>) : <p className="plain-copy">현재 실행 프로그램 정보가 없습니다.</p>}</div></SectionCard></div>
    <SectionCard title="최근 자원 추이" description="최근 수집된 CPU 사용률을 표시합니다."><div className="mini-trend mini-trend--detail">{(serverHistory[server.id] || []).map((entry, index) => <span key={`${entry.at}-${index}`} style={{ height: `${Math.max(entry.cpu || 0, 4)}%` }} title={`${entry.at.slice(0, 16).replace('T', ' ')} · CPU ${entry.cpu ?? '-'}%`}/>)}</div></SectionCard>
  </div>;
}

export function WikiDocumentDetailPage() {
  const { documentId } = useParams();
  const { repository, status, error, retry } = useWikiData();
  if (status === 'loading') return <SectionCard><div className="operational-empty"><FileText/><h3>위키 문서를 불러오는 중입니다</h3><p>문서와 버전 정보를 준비하고 있습니다.</p></div></SectionCard>;
  if (status === 'error') return <SectionCard><div className="operational-empty"><AlertTriangle/><h3>{error}</h3><button className="button button--primary" onClick={retry}>다시 시도</button></div></SectionCard>;
  const doc = getWikiDocument(documentId ?? '');
  if (!doc) return <MissingDetail backTo="/wiki?view=documents" label="위키"/>;
  const related = getRelatedWikiDocuments(doc);
  const versions = repository.getVersionsByGroup(doc.versionGroupId);
  const current = repository.getCurrentVersion(doc.versionGroupId);
  const previous = doc.supersedesId ? repository.getDocumentById(doc.supersedesId) : undefined;
  const formatDate = (value: string) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(`${value}T00:00:00`));
  return <>
    <DetailPageHeader backTo="/wiki?view=documents" backLabel="위키 목록" eyebrow={`사내 위키 · ${doc.category}`} title={doc.title} description={doc.summary} status={<StatusBadge tone={doc.status === 'CURRENT' ? 'normal' : 'info'}>{doc.status === 'CURRENT' ? '현재' : '이전 버전'}</StatusBadge>} meta={<><span>v{doc.version}</span><span>{doc.department}</span><span>게시 {formatDate(doc.publishedAt)}</span><span>시행 {formatDate(doc.effectiveAt)}</span></>}/>
    <div className="detail-reading-layout">
      <article className="document-body wiki-document-body">
        <div className="wiki-content-sections">{doc.content.sections.map((section, sectionIndex) => <section key={`${section.title}-${sectionIndex}`}><h2>{sectionIndex + 1}. {section.title}</h2><div className="wiki-content-blocks">{section.blocks.map((block, blockIndex) => {
          const key = `${block.type}-${blockIndex}`;
          if (block.type === 'table') return <div className="wiki-content-table-wrap" key={key}><table className="wiki-content-table"><thead><tr>{block.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{block.rows.map((row, rowIndex) => <tr key={`${key}-${rowIndex}`}>{row.map((cell, cellIndex) => <td key={`${key}-${rowIndex}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody></table></div>;
          if (block.type === 'paragraph') return <p key={key}>{block.text}</p>;
          if (block.type === 'callout') return <div className="wiki-content-callout" key={key}>{block.text}</div>;
          return <div className={`wiki-content-item wiki-content-item--${block.type}`} key={key}><span>{block.type === 'step' ? `${blockIndex + 1}` : '•'}</span><p>{block.text}</p></div>;
        })}</div></section>)}</div>
        {versions.length > 1 && <><h2>버전 이력</h2><div className="history-timeline wiki-version-history">{[...versions].reverse().map((version) => <article key={version.documentId}><span/><div><strong><Link to={`/wiki/documents/${version.documentId}`}>v{version.version} · {version.year} · {version.status === 'CURRENT' ? '현재' : '이전 버전'}</Link></strong><small>게시 {formatDate(version.publishedAt)} · 시행 {formatDate(version.effectiveAt)}</small><p>{version.changeNote}</p></div></article>)}</div></>}
      </article>
      <aside className="detail-aside">
        <SectionCard title="문서 정보"><dl className="detail-grid detail-grid--single"><div><dt>문서 ID</dt><dd>{doc.documentId}</dd></div><div><dt>카테고리</dt><dd>{doc.category}</dd></div><div><dt>담당 부서</dt><dd>{doc.department}</dd></div><div><dt>게시일</dt><dd>{formatDate(doc.publishedAt)}</dd></div><div><dt>시행일</dt><dd>{formatDate(doc.effectiveAt)}</dd></div><div><dt>키워드</dt><dd>{doc.keywords.join(', ')}</dd></div></dl></SectionCard>
        <SectionCard title="원본 및 첨부 정보"><div className="wiki-source-file"><span><FileText/>게시글 {doc.sourcePostId} · {(doc.fileSizeBytes / 1024).toFixed(0)}KB</span><dl className="detail-grid detail-grid--single"><div><dt>작성자</dt><dd>{doc.author}</dd></div><div><dt>원본 참조</dt><dd>{doc.sourceHtmlPath}</dd></div></dl>{doc.attachments.length > 0 && <div className="wiki-source-attachments"><strong>첨부파일 {doc.attachments.length}건</strong><ul>{doc.attachments.map((attachment) => <li key={attachment.attachmentId}><strong>{attachment.name}</strong><small>{(attachment.size / 1024).toFixed(0)}KB · {attachment.searchable ? '본문 검색 포함' : '메타데이터만 제공'}</small></li>)}</ul></div>}<small>원본과 첨부파일은 외부 승인 저장소에 보관되며 브라우저에서 직접 열지 않습니다.</small></div></SectionCard>
        {previous && <SectionCard title="직전 버전"><div className="compact-list"><Link to={`/wiki/documents/${previous.documentId}`}><FileText/><span><strong>v{previous.version} · {previous.year}</strong><small>{previous.changeNote}</small></span></Link></div></SectionCard>}
        {doc.status === 'SUPERSEDED' && current && <SectionCard title="현재 적용 버전"><div className="compact-list"><Link to={`/wiki/documents/${current.documentId}`}><FileText/><span><strong>v{current.version} · 현재</strong><small>{current.department} · 시행 {formatDate(current.effectiveAt)}</small></span></Link></div></SectionCard>}
        <SectionCard title="관련 위키"><div className="compact-list">{related.length ? related.map((item) => <Link key={item.documentId} to={`/wiki/documents/${item.documentId}`}><FileText/><span><strong>{item.title}</strong><small>v{item.version} · {item.department}</small></span></Link>) : <p>관련 위키가 없습니다.</p>}</div></SectionCard>
      </aside>
    </div>
  </>;
}

export function DeveloperPostDetailPage() {
  const { postId } = useParams();
  const [copied, setCopied] = useState(false);
  const post = developmentSupportPosts.find((item) => item.id === Number(postId));
  if (!post) return <MissingDetail backTo="/developer-support?view=errors" label="개발 지원 글"/>;
  const relatedPosts = developmentSupportPosts.filter((item) => post.relatedPostIds.includes(item.id));
  const statusTone = post.status === '해결 완료' ? 'normal' : post.status === '보류' ? 'info' : 'warning';
  const copyCode = async () => { await navigator.clipboard?.writeText(post.code); setCopied(true); window.setTimeout(() => setCopied(false), 1500); };
  return <><DetailPageHeader backTo="/developer-support?view=errors" backLabel="글 목록" eyebrow={`개발 지원 · ${getCategoryLabel(post.category)}`} title={post.title} description={post.message} status={<StatusBadge tone={statusTone}>{post.status}</StatusBadge>} meta={<><span>{post.project}</span><span>{post.author}</span><span>수정 {post.updatedAt}</span></>}/><div className="detail-summary-strip"><span><small>카테고리</small><strong>{getCategoryLabel(post.category)}</strong></span><span><small>기술 환경</small><strong>{post.stack.join(' · ')}</strong></span><span><small>심각도</small><strong>{post.severity}</strong></span><span><small>발생 / 조회</small><strong>{post.occurrenceCount}회 / {post.viewCount}</strong></span></div><SectionCard title="재현 절차"><p className="plain-copy">{post.reproduction}</p></SectionCard><div className="detail-content-grid"><SectionCard title="원인"><p className="plain-copy">{post.cause}</p></SectionCard><SectionCard title="해결 방법"><p className="plain-copy">{post.solution}</p></SectionCard></div><SectionCard title="코드" action={<button className="text-button" onClick={copyCode}>{copied ? <Check/> : <Clipboard/>}{copied ? '복사됨' : '코드 복사'}</button>}><pre className="code-block code-block--detail"><code>{post.code}</code></pre></SectionCard><div className="detail-content-grid"><SectionCard title="검토 정보"><dl className="detail-grid"><div><dt>문제 유형</dt><dd>{post.errorType}</dd></div><div><dt>담당자</dt><dd>{post.assignee}</dd></div><div><dt>등록 / 해결</dt><dd>{post.date} / {post.resolvedAt || '-'}</dd></div><div><dt>도움 됨</dt><dd>{post.helpfulCount}</dd></div><div><dt>공개 범위</dt><dd>{post.visibility}</dd></div><div><dt>태그</dt><dd>{post.tags.join(', ')}</dd></div></dl></SectionCard><SectionCard title="관련 게시글"><div className="compact-list">{relatedPosts.map((item) => <Link key={item.id} to={`/developer-support/errors/${item.id}`}><FileText/><span><strong>{item.title}</strong><small>{getCategoryLabel(item.category)} · {item.status}</small></span></Link>)}</div></SectionCard></div></>;
}

export function DeveloperErrorFormPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { issues } = useAppData();
  const issue = issues.find((item) => item.id === params.get('issue'));
  return <><DetailPageHeader backTo="/developer-support?view=errors" backLabel="글 목록" eyebrow="개발 지원" title="코드 에러 등록" description="재현 정보와 원인, 해결 방법을 충분한 폭에서 기록합니다."/><SectionCard><div className="form-grid"><label className="field field--wide"><span>제목</span><input defaultValue={issue?.title || ''}/></label><label className="field"><span>카테고리</span><select defaultValue="FRONTEND">{categoryOptions.filter((option) => option.value !== 'ALL').map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label className="field"><span>프로그램 / 프로젝트</span><input defaultValue={issue ? `${issue.program} / ${issue.project}` : ''}/></label><label className="field"><span>오류 유형</span><input defaultValue={issue?.type || ''}/></label><label className="field field--wide"><span>오류 메시지</span><textarea rows={4} defaultValue={issue?.message || ''}/></label><label className="field field--wide"><span>재현 정보</span><textarea rows={5} defaultValue={issue ? `최초 ${issue.firstOccurredAt.slice(0, 16).replace('T', ' ')}, 최근 ${issue.lastOccurredAt.slice(0, 16).replace('T', ' ')}, 반복 ${issue.repeatCount}회` : ''}/></label><label className="field field--wide"><span>원인과 해결 방법</span><textarea rows={7} defaultValue={issue?.resolution || ''}/></label></div><div className="button-row"><button className="button button--secondary" onClick={() => navigate(-1)}>취소</button><button className="button button--primary" onClick={() => navigate('/developer-support?view=mine')}><Send/> 저장</button></div></SectionCard></>;
}

export function AutomationRequestDetailPage() {
  const { requestId } = useParams();
  const { requests, updateRequestStatus } = useAppData();
  const request = requests.find((item) => item.id === requestId);
  if (!request) return <MissingDetail backTo="/workspace?view=history" label="자동화 요청"/>;
  return <>
    <DetailPageHeader backTo="/workspace?view=history" backLabel="자동화 이력" eyebrow="워크스페이스 · 자동화 요청" title={request.name} description={request.problem} status={<StatusBadge tone={tone(request.status)}>{request.status}</StatusBadge>} meta={<><span>{request.id}</span><span>{request.requester} · {request.department}</span><span>담당 {request.assignee}</span></>}/>
    <div className="detail-summary-grid"><MetricCard label="우선순위" value={request.priority} helper={request.project} tone={request.priority === '높음' ? 'danger' : 'info'}/><MetricCard label="예상 절감" value={`${request.estimatedSavingMinutes}분`} helper={request.repeatFrequency} tone="normal"/><MetricCard label="관련 활동" value={request.sourceActivityIds.length} helper={`탐지 ${request.detectedAt}`} tone="info"/><MetricCard label="실행 결과" value={request.executions.length} helper={request.executions.length ? '결과 확인 가능' : '적용 후 생성'} tone="info"/></div>
    <SectionCard title="자동 탐지 및 요청 내용"><div className="detail-prose-grid"><div><h3>탐지 근거</h3><p>{request.evidence}</p></div><div><h3>현재 업무 절차</h3><p>{request.currentProcess}</p></div><div><h3>추천 방식</h3><p>{request.recommendation}</p></div><div><h3>기대 효과</h3><p>{request.expectedEffect}</p></div></div></SectionCard>
    {requestActions[request.status]?.length ? <SectionCard title="요청 처리" description="탐지 근거를 확인하고 요청을 수락·거절하거나 진행 상태를 변경합니다."><div className="button-row button-row--start">{requestActions[request.status]!.map((status) => <button className={`button ${['거절', '취소'].includes(status) ? 'button--danger' : 'button--secondary'}`} key={status} onClick={() => updateRequestStatus(request.id, status)}>{status}</button>)}</div></SectionCard> : null}
    <div className="detail-content-grid"><SectionCard title="처리 이력"><div className="history-timeline">{[...request.history].reverse().map((entry) => <article key={entry.id}><span/><div><strong>{entry.type} · {entry.to}</strong><small>{entry.occurredAt.slice(0, 16).replace('T', ' ')}</small><p>{entry.detail}</p></div></article>)}</div></SectionCard><SectionCard title="자동화 실행 결과">{request.executions.length ? request.executions.map((execution) => <article className="execution-result" key={execution.id}><div><CheckCircle2/><span><strong>{execution.executedAt.slice(0, 16).replace('T', ' ')}</strong><small>{execution.target}</small></span></div><div className="execution-metrics"><span>처리 <strong>{execution.totalCount}건</strong></span><span>성공 <strong>{execution.successCount}건</strong></span><span>실패 <strong>{execution.failedCount}건</strong></span><span>절감 <strong>{execution.savedMinutes}분</strong></span></div><p>생성 파일: {execution.outputs.join(', ') || '없음'}</p>{execution.followUp && <p>후속 조치: {execution.followUp}</p>}</article>) : <div className="operational-empty"><Workflow/><h3>실행 결과가 아직 없습니다</h3><p>적용 완료 후 처리 결과와 생성 파일이 표시됩니다.</p></div>}</SectionCard></div>
  </>;
}
