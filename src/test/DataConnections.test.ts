import { describe, expect, it } from 'vitest';
import { deriveAutomationCandidates, initialAutomationRequests } from '../data/automation/records';
import { currentUser, recentWikiQuestions } from '../data/currentUser';
import { serverAssets } from '../data/infrastructure';
import { maintenanceEvents, serverLogs } from '../data/infrastructureOperations';
import { workActivities, workIssues } from '../data/workActivity/activities';
import { developmentSupportPosts } from '../mocks/developerKnowledge.mock';
import { getDevelopmentSupportStats } from '../services/developmentSupport';
import { getWikiConnectionErrors, getWikiDocument } from '../services/wikiKnowledge';
import { getWorkspaceConnectionErrors } from '../services/workspaceRelations';

describe('shared data connections', () => {
  it('connects logs, maintenance and the current user to registered server IDs', () => {
    const serverIds = new Set(serverAssets.map((server) => server.id));
    expect(serverLogs.every((log) => serverIds.has(log.serverId))).toBe(true);
    expect(new Set(serverLogs.map((log) => log.id)).size).toBe(serverLogs.length);
    expect(maintenanceEvents.every((event) => event.serverIds.every((serverId) => serverIds.has(serverId)))).toBe(true);
    expect(currentUser.assignedServerIds.every((serverId) => serverIds.has(serverId))).toBe(true);
  });

  it('keeps wiki relations, revisions, chatbot sources and recent questions valid', () => {
    expect(getWikiConnectionErrors()).toEqual([]);
    recentWikiQuestions.forEach((question) => question.sourceDocumentIds.forEach((documentId) => expect(getWikiDocument(documentId)).toBeDefined()));
    expect(getWikiDocument('WORK-OVERTIME-2026-2.0')?.supersedesId).toBe('WORK-OVERTIME-2025-1.1');
  });

  it('derives developer support counts from one unique post collection', () => {
    const identities = developmentSupportPosts.map((post) => `${post.title}|${post.message}`);
    expect(new Set(identities).size).toBe(developmentSupportPosts.length);
    const stats = getDevelopmentSupportStats(developmentSupportPosts);
    expect(Object.values(stats.byCategory).reduce((sum, count) => sum + count, 0)).toBe(stats.total);
  });

  it('connects activities, issues, candidates, requests and executions without broken IDs', () => {
    expect(getWorkspaceConnectionErrors(workActivities, workIssues, deriveAutomationCandidates(initialAutomationRequests), initialAutomationRequests, developmentSupportPosts)).toEqual([]);
  });
});
