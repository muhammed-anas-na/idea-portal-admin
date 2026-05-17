export type InteractionKind = 'post' | 'comment' | 'reply' | 'vote';
export type CustomerStatus = 'draft' | 'ready' | 'published';

export interface CustomerListItem {
  id: string;
  name: string;
  email: string | null;
  status: CustomerStatus;
  interactionCount: number;
  answerCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrackingLink {
  id: string;
  token: string;
  label: string | null;
  interaction: { id: string; title: string; kind: InteractionKind } | null;
  eventCount: number;
  createdAt: string;
}

export interface InteractionAnswer {
  id: string;
  interactionId: string;
  contentHtml: string;
  productId: string | null;
  isPublished: boolean;
  product?: FeebakProduct | null;
}

export interface Interaction {
  id: string;
  customerId: string;
  sourceUrl: string;
  sourceId: string | null;
  kind: InteractionKind;
  occurredOn: string | null;
  title: string;
  body: string | null;
  sortOrder: number;
  answer: InteractionAnswer | null;
}

export interface CustomerPage {
  id: string;
  customerId: string;
  introHtml: string;
  outroHtml: string;
  accentColor: string | null;
  calendlyUrl: string | null;
  isPublished: boolean;
}

export interface FeebakProduct {
  id: string;
  slug: string;
  name: string;
  url: string;
  logoUrl?: string | null;
}

export interface CustomerDetail {
  id: string;
  name: string;
  email: string | null;
  notes: string | null;
  status: CustomerStatus;
  page: CustomerPage | null;
  interactions: Interaction[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminUseCase {
  id: string;
  title: string;
  summary: string | null;
  contentHtml: string;
  productId: string | null;
  product: { id: string; name: string; slug: string } | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
}

export interface LinkActivityEvent {
  id: string;
  eventType: string;
  occurredAt: string;
  interactionId: string | null;
  interaction: { id: string; title: string; kind: InteractionKind } | null;
  payload: Record<string, unknown>;
}

export interface LinkActivitySession {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  userAgent: string | null;
  events: LinkActivityEvent[];
}

export interface LinkActivitySummary {
  totalEvents: number;
  uniqueSessions: number;
  pageViews: number;
  ideasViewed: number;
  demoRequests: number;
  outboundClicks: number;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  totalDwellMs: number;
}

export interface LinkActivity {
  link: {
    id: string;
    token: string;
    label: string | null;
    createdAt: string;
    customer: { id: string; name: string } | null;
    interaction: { id: string; title: string; kind: InteractionKind } | null;
  };
  summary: LinkActivitySummary;
  sessions: LinkActivitySession[];
}

export interface ImportPersonInput {
  name: string;
  interactions: {
    url: string;
    type: InteractionKind;
    date?: string;
    title: string;
    idea?: string;
  }[];
}

export interface ImportResult {
  createdCustomers: number;
  matchedCustomers: number;
  insertedInteractions: number;
  updatedInteractions: number;
}
