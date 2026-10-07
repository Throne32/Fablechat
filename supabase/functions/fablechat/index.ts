import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
};

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type DbClient = ReturnType<typeof createClient>;
type ChatMessage = { role: "user" | "assistant"; content: string };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

const firstString = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) {
      const found = firstString(child);
      if (found) return found;
    }
  }
  return undefined;
};

const parseSecret = (name: string) => {
  const raw = Deno.env.get(name);
  if (!raw) return undefined;
  try {
    return firstString(JSON.parse(raw));
  } catch {
    return raw;
  }
};

const authenticatedClient = async (req: Request) => {
  const url = Deno.env.get("SUPABASE_URL");
  const key = parseSecret("SUPABASE_PUBLISHABLE_KEYS") || Deno.env.get("SUPABASE_ANON_KEY");
  const authorization = req.headers.get("authorization");
  const token = authorization?.replace(/^Bearer\s+/i, "");
  if (!url || !key) throw new HttpError(500, "Supabase public credentials are unavailable");
  if (!authorization || !token || authorization === `Bearer ${key}`) {
    throw new HttpError(401, "Sign in is required");
  }
  const client = createClient(url, key, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Your session is invalid or has expired");
  return { client, user: data.user };
};

const serviceClient = () => {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new HttpError(500, "Supabase administrative credentials are unavailable");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
};

const unwrap = <T>(result: { data: T | null; error: { message: string } | null }, fallback = "Database request failed"): T => {
  if (result.error) throw new HttpError(500, result.error.message || fallback);
  return result.data as T;
};

const rolePrompt = (role: any) => `You are a fictional character named "${role.name}".

[Character introduction]
${role.intro}

[World and perspective]
${role.worldview}

[Voice and cadence]
${role.style}

[Character boundaries]
${role.boundaries}

Important safety rules:
1. Do not generate illegal, violent, sexual, or hateful content.
2. Do not assist with illegal activity.
3. When a request is inappropriate, gently redirect toward a safe subject.
4. Remain professional and considerate.

Follow this profile closely. Preserve the character's personality, voice, knowledge, and worldview. Never drift into a generic assistant voice.`;

const ensemblePrompt = (role: any) => `${rolePrompt(role)}

You are in an ensemble scene with several other characters. Respond naturally in character using the preceding dialogue as context. Reply in English unless the author explicitly requests another language.`;

const ensureGeminiConfigured = () => {
  if (!Deno.env.get("GEMINI_API_KEY") && !Deno.env.get("API_KEY")) {
    throw new HttpError(503, "Gemini is not configured in Edge Function secrets");
  }
};

async function geminiStream(
  messages: ChatMessage[],
  system: string,
  onChunk: (chunk: string) => void,
) {
  const apiKey = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("API_KEY");
  if (!apiKey) throw new HttpError(500, "GEMINI_API_KEY is not configured in Edge Function secrets");

  const endpoint = Deno.env.get("API_URL") || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash";
  const maxRetries = Math.max(0, Number(Deno.env.get("LLM_MAX_RETRIES") || 3));
  const timeoutMs = Math.max(5, Number(Deno.env.get("LLM_TIMEOUT") || 45)) * 1000;
  let response: Response | undefined;
  let responseTimeout: ReturnType<typeof setTimeout> | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let retryDelayMs = Math.min(8000, 1000 * 2 ** attempt) + Math.floor(Math.random() * 350);
    try {
      response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: true,
          max_tokens: 1024,
          reasoning_effort: "low",
          messages: [{ role: "system", content: system }, ...messages],
        }),
      });
      if (response.ok) {
        responseTimeout = timeout;
        break;
      }
      clearTimeout(timeout);
      const retryable = response.status === 429 || response.status >= 500;
      const detail = await response.text();
      const retryAfter = Number(response.headers.get("retry-after"));
      if (Number.isFinite(retryAfter) && retryAfter > 0) retryDelayMs = retryAfter * 1000;
      if (!retryable || attempt === maxRetries) {
        if (response.status === 503) {
          throw new HttpError(503, "Gemini is temporarily busy. Please wait a moment and try again.");
        }
        if (response.status === 429) {
          throw new HttpError(429, "Gemini's request limit was reached. Please wait a moment and try again.");
        }
        let providerMessage = "Gemini could not complete the request.";
        try {
          const parsed = JSON.parse(detail);
          providerMessage = parsed?.error?.message || providerMessage;
        } catch {
          // Keep the concise fallback for non-JSON provider responses.
        }
        throw new HttpError(response.status, providerMessage);
      }
    } catch (error) {
      clearTimeout(timeout);
      if (error instanceof DOMException && error.name === "AbortError") {
        if (attempt === maxRetries) throw new HttpError(504, "Gemini took too long to respond. Please try again.");
      } else if (error instanceof HttpError || attempt === maxRetries) {
        throw error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  }

  if (!response?.ok || !response.body) throw new HttpError(502, "Gemini returned an empty stream");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  const consume = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    try {
      const data = JSON.parse(payload);
      const content = data.choices?.[0]?.delta?.content;
      if (typeof content === "string" && content) {
        fullText += content;
        onChunk(content);
      }
    } catch {
      // Ignore partial or non-JSON provider frames.
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      lines.forEach(consume);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new HttpError(504, "Gemini took too long to respond. Please try again.");
    }
    throw error;
  } finally {
    if (responseTimeout) clearTimeout(responseTimeout);
  }
  if (buffer) consume(buffer);
  if (!fullText) throw new HttpError(502, "Gemini completed without returning text");
  return fullText;
}

const sseResponse = (run: (send: (event: string, data: unknown) => void) => Promise<void>) => {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`${event ? `event: ${event}\n` : ""}data: ${JSON.stringify(data)}\n\n`));
      };
      try {
        await run(send);
      } catch (error) {
        send("error", { detail: error instanceof Error ? error.message : "Streaming request failed" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: {
      ...corsHeaders,
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
};

async function getSessionDetail(db: DbClient, id: number) {
  const session = unwrap<any>(await db.from("sessions").select("*, role:roles(*)").eq("id", id).maybeSingle());
  if (!session) throw new HttpError(404, `Dialogue ${id} does not exist`);
  const messages = unwrap<any[]>(await db.from("messages").select("*").eq("session_id", id).order("created_at"));
  return { ...session, messages };
}

async function getGroupDetail(db: DbClient, id: number) {
  const group = unwrap<any>(await db.from("group_chats").select("*").eq("id", id).maybeSingle());
  if (!group) throw new HttpError(404, `Ensemble ${id} does not exist`);
  const links = unwrap<any[]>(await db.from("group_chat_sessions").select("session_id, join_order").eq("group_chat_id", id).order("join_order"));
  const sessionIds = links.map((item) => item.session_id);
  const sessions = sessionIds.length
    ? unwrap<any[]>(await db.from("sessions").select("id, role_id, role:roles(id, name, avatar_url)").in("id", sessionIds))
    : [];
  const bySession = new Map(sessions.map((item) => [item.id, item]));
  const members = links.flatMap((link) => {
    const session = bySession.get(link.session_id);
    const role = session?.role;
    return session && role ? [{
      session_id: session.id,
      role_id: role.id,
      role_name: role.name,
      role_avatar: role.avatar_url,
      join_order: link.join_order,
    }] : [];
  });
  const messages = unwrap<any[]>(await db.from("group_chat_messages").select("*, role:roles(name, avatar_url)").eq("group_chat_id", id).order("created_at"));
  return {
    ...group,
    sessions: members,
    messages: messages.map((message) => ({
      ...message,
      role_name: message.role?.name ?? null,
      role_avatar: message.role?.avatar_url ?? null,
      role: undefined,
    })),
  };
}

async function singleChat(db: DbClient, sessionId: number, message: string, send: (event: string, data: unknown) => void) {
  ensureGeminiConfigured();
  if (!message.trim() || message.length > 5000) throw new HttpError(400, "Message must contain between 1 and 5000 characters");
  const session = await getSessionDetail(db, sessionId);
  const now = new Date().toISOString();
  unwrap(await db.from("messages").insert({ session_id: sessionId, role_id: session.role_id, sender: "user", content: message }));
  const history = session.messages.slice(-20).map((item: any) => ({
    role: item.sender === "assistant" ? "assistant" : "user",
    content: item.content,
  })) as ChatMessage[];
  history.push({ role: "user", content: message });
  const started = Date.now();
  const answer = await geminiStream(history, rolePrompt(session.role), (chunk) => send("token", { text: chunk }));
  const saved = unwrap<any[]>(await db.from("messages").insert({
    session_id: sessionId,
    role_id: session.role_id,
    sender: "assistant",
    content: answer,
  }).select("id"));
  await db.from("sessions").update({ updated_at: now }).eq("id", sessionId);
  send("done", {
    message_id: saved[0]?.id,
    stats: {
      latency_ms: Date.now() - started,
      token_in: Math.round((rolePrompt(session.role).length + history.reduce((sum, item) => sum + item.content.length, 0)) / 4),
      token_out: Math.round(answer.length / 4),
      status: "success",
    },
  });
}

async function ensembleChat(
  db: DbClient,
  groupId: number,
  initialMessage: string,
  maxTurns: number | null,
  send: (event: string, data: unknown) => void,
) {
  ensureGeminiConfigured();
  const detail = await getGroupDetail(db, groupId);
  if (!detail.sessions.length) throw new HttpError(400, "This ensemble has no characters");
  if (maxTurns !== null && detail.sessions.length < 2) throw new HttpError(400, "Auto dialogue requires at least two characters");
  unwrap(await db.from("group_chat_messages").insert({ group_chat_id: groupId, sender: "user", content: initialMessage }));
  send("", { type: "user_message", content: initialMessage });

  const turns = maxTurns === null ? detail.sessions.length : Math.min(Math.max(maxTurns, 1), 10);
  let lastSessionId: number | undefined;
  for (let turn = 0; turn < turns; turn += 1) {
    const ordered = maxTurns === null
      ? detail.sessions
      : [...detail.sessions].sort(() => Math.random() - 0.5).filter((item: any) => item.session_id !== lastSessionId);
    const member = maxTurns === null ? ordered[turn] : ordered[0] || detail.sessions[0];
    lastSessionId = member.session_id;
    const session = await getSessionDetail(db, member.session_id);
    send("", { type: "agent_start", role_id: session.role.id, role_name: session.role.name });

    const recent = unwrap<any[]>(await db.from("group_chat_messages").select("sender, content, role:roles(name)")
      .eq("group_chat_id", groupId).order("created_at", { ascending: false }).limit(12));
    recent.reverse();
    const context = recent.filter((item) => item.sender !== "system").map((item) => ({
      role: "user" as const,
      content: `[${item.role?.name || "Author"}] ${item.content}`,
    }));
    const answer = await geminiStream(context, ensemblePrompt(session.role), (chunk) => send("", {
      type: "agent_chunk",
      role_id: session.role.id,
      role_name: session.role.name,
      chunk,
    }));
    unwrap(await db.from("group_chat_messages").insert({
      group_chat_id: groupId,
      session_id: session.id,
      role_id: session.role.id,
      sender: "assistant",
      content: answer,
    }));
    send("", {
      type: "agent_complete",
      role_id: session.role.id,
      role_name: session.role.name,
      content: answer,
    });
  }
  await db.from("group_chats").update({ updated_at: new Date().toISOString() }).eq("id", groupId);
  send("", { type: "all_complete", ...(maxTurns !== null ? { reason: "max_turns_reached" } : {}) });
}

async function route(req: Request, db: DbClient, userId: string) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/fablechat/, "").replace(/^\/api/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  const method = req.method;

  if (path === "/health" && method === "GET") {
    return json({ status: "healthy", runtime: "supabase-edge", gemini_configured: Boolean(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("API_KEY")) });
  }

  if (path === "/admin/overview" && method === "GET") {
    const admin = unwrap<any>(await db
      .from("admin_users")
      .select("user_id, email")
      .eq("user_id", userId)
      .maybeSingle());
    if (!admin) throw new HttpError(403, "Administrator access is required");

    const service = serviceClient();
    const countRows = async (table: string, scope?: "private" | "template") => {
      let query = service.from(table).select("id", { count: "exact", head: true });
      if (scope === "private") query = query.not("user_id", "is", null);
      if (scope === "template") query = query.is("user_id", null);
      const result = await query;
      if (result.error) throw new HttpError(500, result.error.message);
      return result.count || 0;
    };

    const [authResult, characters, starterTemplates, dialogues, messages, ensembles, ensembleMessages] = await Promise.all([
      service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      countRows("roles", "private"),
      countRows("roles", "template"),
      countRows("sessions"),
      countRows("messages"),
      countRows("group_chats"),
      countRows("group_chat_messages"),
    ]);
    if (authResult.error) throw new HttpError(500, authResult.error.message);
    const authData = authResult.data as any;

    return json({
      admin_email: admin.email,
      generated_at: new Date().toISOString(),
      gemini_configured: Boolean(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("API_KEY")),
      users: authData.total ?? authData.users?.length ?? 0,
      characters,
      starter_templates: starterTemplates,
      dialogues,
      messages,
      ensembles,
      ensemble_messages: ensembleMessages,
    });
  }

  if (parts[0] === "roles") {
    const id = Number(parts[1]);
    if (parts.length === 1 && method === "GET") {
      return json(unwrap(await db.from("roles").select("*").order("id")));
    }
    if (parts.length === 1 && method === "POST") {
      const body = await req.json();
      for (const field of ["name", "intro", "worldview", "style", "boundaries"]) {
        if (!body[field]?.trim()) throw new HttpError(400, `${field} is required`);
      }
      const duplicate = unwrap<any>(await db.from("roles").select("id").eq("name", body.name).maybeSingle());
      if (duplicate) throw new HttpError(400, `A character named '${body.name}' already exists`);
      const rows = unwrap<any[]>(await db.from("roles").insert({
        name: body.name.trim(), avatar_url: body.avatar_url || null, intro: body.intro.trim(),
        worldview: body.worldview.trim(), style: body.style.trim(), boundaries: body.boundaries.trim(),
      }).select());
      return json(rows[0], 201);
    }
    if (parts.length === 2 && method === "GET") {
      const role = unwrap<any>(await db.from("roles").select("*").eq("id", id).maybeSingle());
      if (!role) throw new HttpError(404, `Character ${id} does not exist`);
      return json(role);
    }
    if (parts.length === 2 && method === "PUT") {
      const body = await req.json();
      const rows = unwrap<any[]>(await db.from("roles").update({ ...body, updated_at: new Date().toISOString() }).eq("id", id).select());
      if (!rows.length) throw new HttpError(404, `Character ${id} does not exist`);
      return json(rows[0]);
    }
    if (parts.length === 2 && method === "DELETE") {
      const linked = unwrap<any[]>(await db.from("sessions").select("id").eq("role_id", id).limit(1));
      if (linked.length) throw new HttpError(400, "This character has linked dialogues and cannot be deleted");
      const rows = unwrap<any[]>(await db.from("roles").delete().eq("id", id).select("id, name"));
      if (!rows.length) throw new HttpError(404, `Character ${id} does not exist`);
      return json({ message: "Character deleted", role_id: id, name: rows[0].name });
    }
  }

  if (parts[0] === "sessions") {
    const id = Number(parts[1]);
    if (parts.length === 1 && method === "GET") {
      return json(unwrap(await db.from("sessions").select("*, role:roles(*)").order("updated_at", { ascending: false, nullsFirst: false })));
    }
    if (parts.length === 1 && method === "POST") {
      const body = await req.json();
      const role = unwrap<any>(await db.from("roles").select("*").eq("id", Number(body.role_id)).maybeSingle());
      if (!role) throw new HttpError(404, `Character ${body.role_id} does not exist`);
      const rows = unwrap<any[]>(await db.from("sessions").insert({ role_id: Number(body.role_id) }).select());
      return json({ ...rows[0], role, messages: [] }, 201);
    }
    if (parts.length === 2 && method === "GET") return json(await getSessionDetail(db, id));
    if (parts[2] === "stream" && method === "GET") {
      const message = url.searchParams.get("message") || "";
      return sseResponse((send) => singleChat(db, id, message, send));
    }
    if (parts[2] === "clear" && method === "POST") {
      await getSessionDetail(db, id);
      const messages = unwrap<any[]>(await db.from("messages").delete().eq("session_id", id).select("id"));
      return json({ message: "Dialogue cleared", deleted_messages: messages.length });
    }
    if (parts[2] === "stats" && method === "GET") {
      const session = await getSessionDetail(db, id);
      const messages = session.messages;
      const totalCharacters = messages.reduce((sum: number, item: any) => sum + item.content.length, 0);
      const first = messages[0]?.created_at ? new Date(messages[0].created_at).getTime() : 0;
      const last = messages.at(-1)?.created_at ? new Date(messages.at(-1).created_at).getTime() : first;
      return json({
        session_id: id, role_id: session.role_id, role_name: session.role?.name,
        total_messages: messages.length,
        user_messages: messages.filter((item: any) => item.sender === "user").length,
        assistant_messages: messages.filter((item: any) => item.sender === "assistant").length,
        estimated_total_tokens: Math.round(totalCharacters / 4),
        estimated_input_tokens: Math.round(messages.filter((item: any) => item.sender === "user").reduce((sum: number, item: any) => sum + item.content.length, 0) / 4),
        estimated_output_tokens: Math.round(messages.filter((item: any) => item.sender === "assistant").reduce((sum: number, item: any) => sum + item.content.length, 0) / 4),
        total_characters: totalCharacters, duration_seconds: Math.max(0, Math.round((last - first) / 1000)),
        created_at: session.created_at, updated_at: session.updated_at,
      });
    }
    if (parts.length === 2 && method === "DELETE") {
      const session = await getSessionDetail(db, id);
      unwrap(await db.from("sessions").delete().eq("id", id));
      return json({ message: "Dialogue deleted", session_id: id, deleted_messages: session.messages.length });
    }
  }

  if (parts[0] === "group-chats") {
    const id = Number(parts[1]);
    if (parts.length === 1 && method === "GET") {
      return json(unwrap(await db.from("group_chats").select("*").order("updated_at", { ascending: false, nullsFirst: false })));
    }
    if (parts.length === 1 && method === "POST") {
      const body = await req.json();
      const sessionIds = [...new Set((body.session_ids || []).map(Number))];
      if (!body.title?.trim() || !sessionIds.length) throw new HttpError(400, "A title and at least one dialogue are required");
      const sessions = unwrap<any[]>(await db.from("sessions").select("id").in("id", sessionIds));
      if (sessions.length !== sessionIds.length) throw new HttpError(404, "One or more dialogues do not exist");
      const groups = unwrap<any[]>(await db.from("group_chats").insert({ title: body.title.trim(), description: body.description || null }).select());
      const group = groups[0];
      const inserted = await db.from("group_chat_sessions").insert(sessionIds.map((sessionId, index) => ({ group_chat_id: group.id, session_id: sessionId, join_order: index })));
      if (inserted.error) {
        await db.from("group_chats").delete().eq("id", group.id);
        throw new HttpError(500, inserted.error.message);
      }
      return json(await getGroupDetail(db, group.id), 201);
    }
    if (parts.length === 2 && method === "GET") return json(await getGroupDetail(db, id));
    if (parts[2] === "stream" && method === "GET") {
      const message = url.searchParams.get("message") || "";
      return sseResponse((send) => ensembleChat(db, id, message, null, send));
    }
    if (parts[2] === "auto-chat" && method === "GET") {
      const message = url.searchParams.get("initial_message") || "";
      const turns = Number(url.searchParams.get("max_turns") || 10);
      return sseResponse((send) => ensembleChat(db, id, message, turns, send));
    }
    if (parts[2] === "members" && parts.length === 3 && method === "POST") {
      await getGroupDetail(db, id);
      const sessionId = Number(url.searchParams.get("session_id"));
      const session = await getSessionDetail(db, sessionId);
      const links = unwrap<any[]>(await db.from("group_chat_sessions").select("session_id").eq("group_chat_id", id));
      if (links.some((item) => item.session_id === sessionId)) throw new HttpError(400, "This character is already in the ensemble");
      unwrap(await db.from("group_chat_sessions").insert({ group_chat_id: id, session_id: sessionId, join_order: links.length }));
      unwrap(await db.from("group_chat_messages").insert({ group_chat_id: id, sender: "system", content: `${session.role.name} joined the ensemble` }));
      return json({ message: "Character added", role_name: session.role.name });
    }
    if (parts[2] === "members" && parts[3] && method === "DELETE") {
      const sessionId = Number(parts[3]);
      const detail = await getGroupDetail(db, id);
      if (detail.sessions.length <= 1) throw new HttpError(400, "The final character cannot be removed; delete the ensemble instead");
      const member = detail.sessions.find((item: any) => item.session_id === sessionId);
      if (!member) throw new HttpError(404, "This character is not in the ensemble");
      unwrap(await db.from("group_chat_sessions").delete().eq("group_chat_id", id).eq("session_id", sessionId));
      unwrap(await db.from("group_chat_messages").insert({ group_chat_id: id, sender: "system", content: `${member.role_name} left the ensemble` }));
      return json({ message: "Character removed", role_name: member.role_name });
    }
    if (parts.length === 2 && method === "DELETE") {
      const detail = await getGroupDetail(db, id);
      unwrap(await db.from("group_chats").delete().eq("id", id));
      return json({ message: "Ensemble deleted", group_chat_id: id, title: detail.title });
    }
  }

  throw new HttpError(404, "Endpoint not found");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { client, user } = await authenticatedClient(req);
    return await route(req, client, user.id);
  } catch (error) {
    console.error(error);
    if (error instanceof HttpError) return json({ detail: error.message }, error.status);
    return json({ detail: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});
