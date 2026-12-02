type HeaderValue = string | string[] | undefined;

interface VercelNodeRequest {
  method?: string;
  url?: string;
  headers: Record<string, HeaderValue>;
  body?: unknown;
}

interface VercelNodeResponse {
  headersSent?: boolean;
  status(statusCode: number): VercelNodeResponse;
  setHeader(name: string, value: string): void;
  send(body: string | Buffer): void;
  end(): void;
}

type WebHandler = (request: Request) => Promise<Response>;

function headersFromNode(headers: Record<string, HeaderValue>): Headers {
  const result = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (typeof value === 'string') result.set(name, value);
    else if (Array.isArray(value)) result.set(name, value.join(', '));
  }
  return result;
}

async function bodyFromNode(request: VercelNodeRequest) {
  if (request.body !== undefined && request.body !== null) {
    if (typeof request.body === 'string' || Buffer.isBuffer(request.body)) return request.body;
    return JSON.stringify(request.body);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of request as unknown as AsyncIterable<Buffer | string>) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

export function createVercelHandler(handler: WebHandler) {
  return async function vercelHandler(request: VercelNodeRequest, response: VercelNodeResponse): Promise<void> {
    try {
      const method = request.method ?? 'GET';
      const headers = headersFromNode(request.headers);
      const host = headers.get('host') ?? 'localhost';
      const path = request.url ?? '/';
      const body = method === 'GET' || method === 'HEAD' ? undefined : await bodyFromNode(request);
      const webRequest = new Request(`https://${host}${path}`, { method, headers, body });
      const webResponse = await handler(webRequest);

      response.status(webResponse.status);
      webResponse.headers.forEach((value, name) => response.setHeader(name, value));
      const responseBody = Buffer.from(await webResponse.arrayBuffer());
      response.send(responseBody);
    } catch (error) {
      console.error('unhandled vercel api error', error);
      if (!response.headersSent) {
        response.status(500).setHeader('content-type', 'application/json');
      }
      response.send(JSON.stringify({ error: 'Internal server error' }));
    }
  };
}

