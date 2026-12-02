import { handleWikiChat } from '../../../src/server/wikiChat';

export const maxDuration = 60;

export async function POST(request: Request) {
  return handleWikiChat(request);
}
