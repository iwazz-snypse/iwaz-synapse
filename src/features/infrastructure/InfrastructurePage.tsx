import { Bell, CalendarClock, FileClock, Server } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MetricCard, PageHeader, ProgressBar, SearchInput, SectionCard, StatusBadge, Tabs } from '../../components/ui';
import { useAppData } from '../../providers/AppDataProvider';
import type { MaintenanceStatus, RuntimeServerAsset, Severity } from '../../types';

const mainViews = ['status', 'logs', 'maintenance'] as const;
const mainTabs = ['서버 현황', '서버 로그', '점검 일정'];
const assetLabels = { IN_USE: '사용 중', UNUSED: '미사용', MAINTENANCE: '점검 중', BROKEN: '고장' } as const;
const operationLabels = { RUNNING: '가동', IDLE: '유휴', STOPPED: '비가동', CHECK_REQUIRED: '연결 확인 필요' } as const;
const resourceLabels = { AVAILABLE: '여유', NORMAL: '보통', WARNING: '주의', OVERLOADED: '과부하', UNAVAILABLE: '측정 불가' } as const;
const maintenanceStatuses: MaintenanceStatus[] = ['예정', '진행 중', '완료', '연기', '취소'];
const tone = (value: string): Severity => ['BROKEN', 'OVERLOADED', 'UNAVAILABLE', 'ERROR', 'CRITICAL', '취소'].includes(value) ? 'danger' : ['MAINTENANCE', 'CHECK_REQUIRED', 'WARNING', 'WARN', '진행 중', '연기'].includes(value) ? 'warning' : ['AVAILABLE', 'RUNNING', 'IN_USE', 'INFO', '완료'].includes(value) ? 'normal' : 'info';
const formatDateTime = (value: string) => new Intl.DateTimeFormat('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(value));

type Availability = '사용 가능' | '사용 중' | '점검 필요' | '사용 불가' | '담당자 확인 필요';
function getAvailability(server: RuntimeServerAsset): Availability {
  if (server.assetStatus === 'BROKEN' || server.operationalStatus === 'STOPPED') return '사용 불가';
  if (server.assetStatus === 'MAINTENANCE') return '점검 필요';
  if (server.operationalStatus === 'CHECK_REQUIRED' || !server.primaryOwner || server.department === '-') return '담당자 확인 필요';
  if (server.projectIds.length || server.resourceStatus === 'WARNING' || server.resourceStatus === 'OVERLOADED') return '사용 중';
  return '사용 가능';
}

function EmptyPanel({ title, description }: { title: string; description: string }) {
  return <div className="operational-empty"><Server/><h3>{title}</h3><p>{description}</p></div>;
}

function ResourceBar({ label, value, status }: { label: string; value: number | null; status: string }) {
  return value === null ? <div className="resource-unavailable"><span>{label}</span><strong>-</strong></div> : <ProgressBar label={label} value={value} tone={tone(status)}/>;
}

function OverviewCard({ server, projects }: { server: RuntimeServerAsset; projects: string[] }) {
  const availability = getAvailability(server);
  return <Link className="server-card overview-server-card" to={`/infrastructure/servers/${server.id}`}>
    <div className="server-card__head"><div><h3>{server.equipmentName}</h3><p>{server.model || '모델 정보 없음'} · {server.manufacturer || '제조사 정보 없음'}</p></div><StatusBadge tone={availability === '사용 가능' ? 'normal' : availability === '사용 불가' ? 'danger' : 'warning'}>{availability}</StatusBadge></div>
    <dl className="server-overview-spec"><div><dt>CPU / RAM</dt><dd>{server.cpuSpec} / {server.ramGb ? `${server.ramGb}GB` : '-'}</dd></div><div><dt>GPU</dt><dd>{server.gpuModel || 'GPU 없음'}{server.gpuCount ? ` × ${server.gpuCount} · ${server.gpuMemoryGb || '-'}GB` : ''}</dd></div><div><dt>현재 과제</dt><dd>{projects.join(', ') || '미할당'}</dd></div><div><dt>현재 사용자</dt><dd>{server.currentUsers.join(', ') || '없음'}</dd></div><div><dt>담당 / 위치</dt><dd>{server.primaryOwner}{server.secondaryOwner ? ` / ${server.secondaryOwner}` : ''} · {server.location}</dd></div></dl>
    <div className="server-state-row"><StatusBadge tone={tone(server.assetStatus)}>{assetLabels[server.assetStatus]}</StatusBadge><StatusBadge tone={tone(server.operationalStatus)}>{operationLabels[server.operationalStatus]}</StatusBadge><small>최근 확인 {formatDateTime(server.updatedAt)}</small></div>
  </Link>;
}

function ResourceCard({ server, projects }: { server: RuntimeServerAsset; projects: string[] }) {
  return <Link className="server-card server-card--resource" to={`/infrastructure/servers/${server.id}`}>
    <div className="server-card__head"><div><h3>{server.equipmentName}</h3><p>{projects.join(', ') || '과제 미할당'} · {server.currentUsers.join(', ') || '사용자 없음'}</p></div><StatusBadge tone={tone(server.resourceStatus)}>{resourceLabels[server.resourceStatus]}</StatusBadge></div>
    <ResourceBar label="CPU" value={server.cpuUsage} status={server.resourceStatus}/><ResourceBar label="RAM" value={server.memoryUsage} status={server.resourceStatus}/><ResourceBar label={server.gpuCount ? 'GPU' : 'GPU 없음'} value={server.gpuCount ? server.gpuUsage : null} status={server.resourceStatus}/>{server.gpuCount ? <ResourceBar label="GPU 메모리" value={server.gpuMemoryUsage} status={server.resourceStatus}/> : null}<ResourceBar label="디스크" value={server.diskUsage} status={server.resourceStatus}/>
    <small>최근 업데이트 {formatDateTime(server.updatedAt)}</small>
  </Link>;
}

export function InfrastructurePage() {
  const { servers, projects, serverLogs, maintenanceEvents } = useAppData();
  const [params, setParams] = useSearchParams();
  const requestedView = params.get('view');
  const view = requestedView === 'logs' || requestedView === 'maintenance' ? requestedView : 'status';
  const statusMode = requestedView === 'resources' || params.get('mode') === 'resources' ? 'resources' : 'overview';
  const [query, setQuery] = useState('');
  const [assetFilter, setAssetFilter] = useState('전체 자산 상태');
  const [operationFilter, setOperationFilter] = useState('전체 가동 상태');
  const [availabilityFilter, setAvailabilityFilter] = useState('전체 사용 가능 여부');
  const [resourceFilter, setResourceFilter] = useState('전체 자원 상태');
  const [gpuFilter, setGpuFilter] = useState('전체 GPU');
  const [departmentFilter, setDepartmentFilter] = useState('전체 부서');
  const [serverSort, setServerSort] = useState('최근 확인 순');
  const [logLevel, setLogLevel] = useState('전체 레벨');
  const [logServer, setLogServer] = useState('전체 서버');
  const [logPeriod, setLogPeriod] = useState('전체 기간');
  const [maintenanceStatus, setMaintenanceStatus] = useState('전체 상태');
  const [maintenancePeriod, setMaintenancePeriod] = useState('전체 기간');
  const [maintenanceServer, setMaintenanceServer] = useState('전체 서버');
  const [maintenanceOwner, setMaintenanceOwner] = useState('전체 담당자');
  const [maintenanceType, setMaintenanceType] = useState('전체 유형');
  const departments = [...new Set(servers.map((server) => server.department).filter((item) => item && item !== '-'))];
  const projectName = (id: string) => projects.find((project) => project.id === id)?.name || id;
  const linkedLogs = serverLogs.flatMap((log) => {
    const server = servers.find((item) => item.id === log.serverId);
    return server ? [{ ...log, serverName: server.equipmentName }] : [];
  });

  const filteredServers = useMemo(() => servers.filter((server) =>
    `${server.equipmentName} ${server.model} ${server.primaryOwner} ${server.secondaryOwner || ''} ${server.department} ${server.ipMasked}`.toLowerCase().includes(query.toLowerCase()) &&
    (assetFilter === '전체 자산 상태' || assetLabels[server.assetStatus] === assetFilter) &&
    (operationFilter === '전체 가동 상태' || operationLabels[server.operationalStatus] === operationFilter) &&
    (availabilityFilter === '전체 사용 가능 여부' || getAvailability(server) === availabilityFilter) &&
    (resourceFilter === '전체 자원 상태' || resourceLabels[server.resourceStatus] === resourceFilter) &&
    (gpuFilter === '전체 GPU' || gpuFilter === 'GPU 보유' && !!server.gpuCount || gpuFilter === 'GPU 없음' && !server.gpuCount) &&
    (departmentFilter === '전체 부서' || server.department === departmentFilter)
  ).sort((a, b) => {
    if (serverSort === '장비명 순') return a.equipmentName.localeCompare(b.equipmentName, 'ko', { numeric: true });
    if (serverSort === 'GPU 개수 많은 순') return (b.gpuCount || 0) - (a.gpuCount || 0);
    if (serverSort === 'RAM 용량 많은 순') return (b.ramGb || 0) - (a.ramGb || 0);
    if (serverSort === '사용 가능 우선') return ['사용 가능', '사용 중', '점검 필요', '담당자 확인 필요', '사용 불가'].indexOf(getAvailability(a)) - ['사용 가능', '사용 중', '점검 필요', '담당자 확인 필요', '사용 불가'].indexOf(getAvailability(b));
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  }), [servers, query, assetFilter, operationFilter, availabilityFilter, resourceFilter, gpuFilter, departmentFilter, serverSort]);

  const latestLogAt = Math.max(...linkedLogs.map((log) => new Date(log.occurredAt).getTime()));
  const filteredLogs = linkedLogs.filter((log) => `${log.serverName} ${log.message} ${log.source}`.toLowerCase().includes(query.toLowerCase()) && (logLevel === '전체 레벨' || log.level === logLevel) && (logServer === '전체 서버' || log.serverId === logServer) && (logPeriod === '전체 기간' || latestLogAt - new Date(log.occurredAt).getTime() <= (logPeriod === '오늘' ? 86400000 : logPeriod === '최근 7일' ? 604800000 : 2592000000))).sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  const maintenanceReferenceAt = new Date('2026-08-05T12:00:00+09:00').getTime();
  const filteredMaintenance = maintenanceEvents.filter((event) => (maintenanceStatus === '전체 상태' || event.status === maintenanceStatus) && (maintenancePeriod === '전체 기간' || Math.abs(new Date(event.scheduledAt).getTime() - maintenanceReferenceAt) <= (maintenancePeriod === '최근 7일' ? 604800000 : 2592000000)) && (maintenanceServer === '전체 서버' || event.serverIds.includes(maintenanceServer)) && (maintenanceOwner === '전체 담당자' || event.owner === maintenanceOwner) && (maintenanceType === '전체 유형' || event.type === maintenanceType));
  const maintenanceAlerts = filteredMaintenance.flatMap((event) => event.alerts.map((alert) => ({ ...alert, event })));
  const availabilityCounts = (label: Availability) => servers.filter((server) => getAvailability(server) === label).length;

  const serverFilters = <div className="filter-bar infrastructure-filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="장비명, 모델명, 담당자, 부서, IP 검색"/>{statusMode === 'overview' && <select value={assetFilter} onChange={(event) => setAssetFilter(event.target.value)} aria-label="자산 상태 필터"><option>전체 자산 상태</option>{Object.values(assetLabels).map((label) => <option key={label}>{label}</option>)}</select>}<select value={operationFilter} onChange={(event) => setOperationFilter(event.target.value)} aria-label="가동 상태 필터"><option>전체 가동 상태</option>{Object.values(operationLabels).map((label) => <option key={label}>{label}</option>)}</select>{statusMode === 'overview' ? <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} aria-label="사용 가능 여부 필터"><option>전체 사용 가능 여부</option><option>사용 가능</option><option>사용 중</option><option>점검 필요</option><option>사용 불가</option><option>담당자 확인 필요</option></select> : <select value={resourceFilter} onChange={(event) => setResourceFilter(event.target.value)} aria-label="자원 상태 필터"><option>전체 자원 상태</option>{Object.values(resourceLabels).map((label) => <option key={label}>{label}</option>)}</select>}<select value={gpuFilter} onChange={(event) => setGpuFilter(event.target.value)} aria-label="GPU 보유 필터"><option>전체 GPU</option><option>GPU 보유</option><option>GPU 없음</option></select><select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} aria-label="담당 부서 필터"><option>전체 부서</option>{departments.map((department) => <option key={department}>{department}</option>)}</select><select value={serverSort} onChange={(event) => setServerSort(event.target.value)} aria-label="서버 정렬"><option>최근 확인 순</option><option>장비명 순</option><option>GPU 개수 많은 순</option><option>RAM 용량 많은 순</option><option>사용 가능 우선</option></select><StatusBadge tone="info">검색 결과 {filteredServers.length}대</StatusBadge></div>;

  return <>
    <PageHeader eyebrow="자산 및 운영 정보" title="인프라" description="서버 상태와 최근 로그, 점검 일정을 확인합니다."/>
    <Tabs items={mainTabs} value={mainTabs[mainViews.indexOf(view)]} onChange={(label) => { setQuery(''); setParams({ view: mainViews[mainTabs.indexOf(label)] }); }}/>
    {view === 'status' && <><div className="segment-control" aria-label="서버 현황 보기"><button aria-pressed={statusMode === 'overview'} onClick={() => setParams({ view: 'status', mode: 'overview' })}>서버 개요</button><button aria-pressed={statusMode === 'resources'} onClick={() => setParams({ view: 'status', mode: 'resources' })}>자원 현황</button></div>{statusMode === 'overview' ? <><div className="infra-metrics infra-metrics--five"><MetricCard label="전체 서버" value={servers.length} helper="등록 자산" tone="info"/><MetricCard label="사용 가능" value={availabilityCounts('사용 가능')} helper="현재 상태 기준" tone="normal"/><MetricCard label="사용 중" value={availabilityCounts('사용 중')} helper="과제·자원 기준" tone="info"/><MetricCard label="점검 필요" value={availabilityCounts('점검 필요') + availabilityCounts('담당자 확인 필요')} helper="확인 필요 포함" tone="warning"/><MetricCard label="사용 불가" value={availabilityCounts('사용 불가')} helper="고장·비가동" tone="danger"/></div><SectionCard>{serverFilters}{filteredServers.length ? <div className="server-grid server-grid--overview">{filteredServers.map((server) => <OverviewCard key={server.id} server={server} projects={server.projectIds.map(projectName)}/>)}</div> : <EmptyPanel title="조건에 맞는 서버가 없습니다" description="검색어나 상태 필터를 변경해 보세요."/>}</SectionCard></> : <><div className="infra-metrics infra-metrics--five"><MetricCard label="전체 서버" value={servers.length} helper="현재 자원" tone="info"/><MetricCard label="자원 여유" value={servers.filter((server) => server.resourceStatus === 'AVAILABLE').length} helper="최고 사용률 50% 미만" tone="normal"/><MetricCard label="주의" value={servers.filter((server) => server.resourceStatus === 'WARNING').length} helper="75% 이상" tone="warning"/><MetricCard label="과부하" value={servers.filter((server) => server.resourceStatus === 'OVERLOADED').length} helper="90% 이상" tone="danger"/><MetricCard label="측정 불가" value={servers.filter((server) => server.resourceStatus === 'UNAVAILABLE').length} helper="고장 서버" tone="danger"/></div><SectionCard>{serverFilters}{filteredServers.length ? <div className="server-grid">{filteredServers.map((server) => <ResourceCard key={server.id} server={server} projects={server.projectIds.map(projectName)}/>)}</div> : <EmptyPanel title="조건에 맞는 서버가 없습니다" description="검색어나 자원 상태를 변경해 보세요."/>}</SectionCard></>}</>}
    {view === 'logs' && <SectionCard title="최근 서버 로그" description="서버와 서비스에서 확인된 최근 기록입니다."><div className="filter-bar"><SearchInput value={query} onChange={setQuery} placeholder="서버명, 로그 내용, 출처 검색"/><select value={logLevel} onChange={(event) => setLogLevel(event.target.value)} aria-label="로그 레벨 필터"><option>전체 레벨</option><option>INFO</option><option>WARN</option><option>ERROR</option><option>CRITICAL</option></select><select value={logPeriod} onChange={(event) => setLogPeriod(event.target.value)} aria-label="로그 기간 필터"><option>전체 기간</option><option>오늘</option><option>최근 7일</option><option>최근 30일</option></select><select value={logServer} onChange={(event) => setLogServer(event.target.value)} aria-label="로그 서버 필터"><option value="전체 서버">전체 서버</option>{[...new Map(linkedLogs.map((log) => [log.serverId, log.serverName])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select><StatusBadge tone="info">최근 기록 {filteredLogs.length}건</StatusBadge></div><div className="server-log-list">{filteredLogs.map((log) => <article key={log.id}><FileClock/><div><strong>{log.serverName}</strong><p>{log.message}</p><small>{log.source} · {formatDateTime(log.occurredAt)}</small></div><StatusBadge tone={tone(log.level)}>{log.level}</StatusBadge></article>)}</div>{!filteredLogs.length && <EmptyPanel title="조건에 맞는 로그가 없습니다" description="검색어나 로그 필터를 변경해 보세요."/>}</SectionCard>}
    {view === 'maintenance' && <><SectionCard title="예정된 점검"><div className="filter-bar"><select value={maintenancePeriod} onChange={(event) => setMaintenancePeriod(event.target.value)} aria-label="점검 기간 필터"><option>전체 기간</option><option>최근 7일</option><option>최근 30일</option></select><select value={maintenanceStatus} onChange={(event) => setMaintenanceStatus(event.target.value)} aria-label="점검 상태 필터"><option>전체 상태</option>{maintenanceStatuses.map((status) => <option key={status}>{status}</option>)}</select><select value={maintenanceServer} onChange={(event) => setMaintenanceServer(event.target.value)} aria-label="점검 서버 필터"><option value="전체 서버">전체 서버</option>{servers.map((server) => <option key={server.id} value={server.id}>{server.equipmentName}</option>)}</select><select value={maintenanceOwner} onChange={(event) => setMaintenanceOwner(event.target.value)} aria-label="점검 담당자 필터"><option>전체 담당자</option>{[...new Set(maintenanceEvents.map((event) => event.owner))].map((owner) => <option key={owner}>{owner}</option>)}</select><select value={maintenanceType} onChange={(event) => setMaintenanceType(event.target.value)} aria-label="점검 유형 필터"><option>전체 유형</option>{[...new Set(maintenanceEvents.map((event) => event.type))].map((type) => <option key={type}>{type}</option>)}</select></div><div className="maintenance-list">{filteredMaintenance.map((event) => <article key={event.id}><CalendarClock/><div><strong>{event.title}</strong><p>{event.description}</p><small>{event.serverIds.map((id) => servers.find((server) => server.id === id)?.equipmentName || id).join(', ')} · {event.owner} · {formatDateTime(event.scheduledAt)} · {event.durationMinutes}분</small></div><StatusBadge tone={tone(event.status)}>{event.status}</StatusBadge></article>)}</div></SectionCard><SectionCard title="점검 및 인프라 알림"><div className="maintenance-alert-list">{maintenanceAlerts.map(({ event, ...alert }) => <article key={alert.id}><Bell/><div><strong>{alert.type} · {event.title}</strong><p>{alert.message}</p><small>{event.owner} · {formatDateTime(alert.occurredAt)}</small></div><StatusBadge tone={alert.severity}>{event.status}</StatusBadge></article>)}</div></SectionCard></>}
  </>;
}
