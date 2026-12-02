import { wikiJson } from '../../../../../src/server/wikiHttp';

export function GET() {
  return wikiJson({ status: 'UP', service: 'iwaz-synapse-api', timestamp: new Date().toISOString() });
}
