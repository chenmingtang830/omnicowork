export interface OmnigentList<T> {
  object: "list";
  data: T[];
  has_more?: boolean;
  first_id?: string;
  last_id?: string;
}

export interface OmnigentProject {
  id: string;
  object: "project";
  name: string;
  created_at: string;
  updated_at: string;
  config: Record<string, unknown>;
}

export interface OmnigentAgent {
  id: string;
  name?: string;
  harness?: string;
  config?: {
    harness?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface OmnigentHost {
  host_id: string;
  name?: string;
  status?: string;
  configured_harnesses?: Record<string, boolean | string>;
}

export interface OmnigentSession {
  id: string;
  title?: string;
  project_id?: string;
  status?: string;
  last_task_error?: string | null;
  pending_elicitations?: OmnigentElicitation[];
  active_response_id?: string | null;
  items?: OmnigentItem[];
  [key: string]: unknown;
}

export interface OmnigentItem {
  id?: string;
  type?: string;
  status?: string;
  role?: string;
  content?: Array<{ type?: string; text?: string; [key: string]: unknown }>;
  data?: {
    code?: string;
    message?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface OmnigentElicitation {
  elicitation_id?: string;
  params?: {
    message?: string;
    mode?: string;
    requestedSchema?: Record<string, unknown>;
    content_preview?: string;
    target_session_id?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface OmnigentChildSession {
  id: string;
  parent_session_id?: string;
  title?: string;
  current_task_status?: string;
  busy?: boolean;
  last_task_error?: string | null;
  pending_elicitations_count?: number;
  [key: string]: unknown;
}
