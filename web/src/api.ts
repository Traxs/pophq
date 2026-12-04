// Typed client for the parts of /v1 this page uses. Will be generated from OpenAPI later.

export interface GameAccount {
  playerId: string;
  name: string;
  alliance: string;
  rank?: string;
  status: string;
  /** An officer's note about this account. */
  note?: string;
}

export interface Me {
  sub: string;
  groups: string[];
  accounts: GameAccount[];
}

export interface MeasurementValue {
  metric: string;
  value: number | string;
  unit: string;
}

export interface Report {
  reportId: string;
  effectiveAt: string;
  recordedAt: string;
  source: string;
  values: MeasurementValue[];
  supersedesReportId?: string;
  ignoredAt?: string;
  ignoredBy?: string;
  ignoredByName?: string;
  ignoreReason?: string;
}

export interface Reports {
  items: Report[];
  current: Record<string, MeasurementValue & { effectiveAt: string }>;
}

export interface RosterRow extends GameAccount {
  aliases?: string[];
  /** Whether this game account is already claimed by a POP HQ sign-in. */
  hasLogin: boolean;
  /** How access is recovered; null for older or externally linked accounts. */
  loginMethod: "email" | "password" | null;
  /** Friendly username for a password login; never a real email address. */
  loginName?: string | null;
  /** Six trailing months, oldest first; null for a month with nothing to say. */
  powerTrend: (number | null)[];
  strengthTrend: (number | null)[];
  attendanceTrend: (number | null)[];
  power: number | null;
  previousPower: number | null;
  foundryStrength: number | null;
  attendance: Participation;
  /** Effective start of the current absence, separate from when an officer recorded it. */
  membershipLeftAt: string | null;
  /** The latest Foundry-strength report; separate from the city-power report date below. */
  lastFoundryReportAt: string | null;
  /** The latest city-power report. */
  lastReportAt: string | null;
  furnace: string | null;
  reports: number;
}

export interface AccountAlias {
  name: string;
  addedAt: string;
  addedBy: string;
}

export interface IdentityAuditRecord {
  auditId: string;
  action: "link_secondary" | "unlink_secondary" | "set_main" | "alias_add" | "membership_left" | "membership_restored" | "membership_date_corrected";
  subjectPlayerId: string;
  relatedPlayerId?: string;
  alias?: string;
  affectedPlayerIds?: string[];
  effectiveAt?: string;
  targetAuditId?: string;
  previousEffectiveAt?: string;
  justification: string;
  performedAt: string;
  performedBy: string;
  performedByName?: string;
}

export interface AccountIdentity {
  primaryPlayerId: string;
  accounts: (GameAccount & { aliases: AccountAlias[]; isPrimary: boolean })[];
  audit: IdentityAuditRecord[];
}

/** What an officer may change about an account; "" clears a rank or a note. */
export interface AccountChanges {
  name?: string;
  alliance?: string;
  rank?: string;
  status?: "active" | "guest" | "unknown" | "transferred_out";
  note?: string;
}

export interface Seats {
  used: number;
  cap: number;
}

export interface Roster {
  items: RosterRow[];
  seats: Seats;
  unresolvedSources: UnresolvedAccountSource[];
}

export interface UnresolvedAccountSource {
  recordId: string;
  sourceId: string;
  suppliedName: string;
  eventId: string | null;
  reviewStatus: string;
}

export interface InviteInput {
  loginMethod: "email" | "password";
  email?: string;
  playerId: string;
  name: string;
  rank?: string;
}

export interface InviteResult {
  account: GameAccount;
  accountCreated: boolean;
  sub?: string;
  loginCreated: boolean;
  linked: boolean;
  /** One-time bootstrap credentials for a password invitation. */
  credentials?: { username: string; password: string };
  seats: Seats;
}

export interface AccessAuditRecord {
  auditId: string;
  playerId: string;
  action: "password_reset";
  status: "requested" | "completed" | "failed";
  justification: string;
  requestedAt: string;
  requestedBy: string;
  requestedByName?: string;
  resolvedAt?: string;
}

export interface OnboardingInvitationAudit {
  inviteId: string;
  playerId: string;
  playerName: string;
  status: "issued" | "redeeming" | "redeemed" | "failed";
  purpose?: "onboarding" | "password_recovery";
  createdAt: string;
  createdBy: string;
  expiresAt: string;
  method?: "email" | "password";
  redeemedAt?: string;
  failedAt?: string;
  failureCode?: string;
  justification?: string;
}

export interface PasswordResetResult {
  credentials: { username?: string; password: string };
  audit: AccessAuditRecord;
}

export interface IssuedOnboardingInvitation {
  token: string;
  inviteId: string;
  playerId: string;
  playerName: string;
  expiresAt: string;
  purpose?: "onboarding" | "password_recovery";
}

export interface PublicOnboardingInvitation {
  playerId: string;
  playerName: string;
  expiresAt: string;
  purpose: "onboarding" | "password_recovery";
}

export interface RedeemedOnboardingInvitation {
  account: GameAccount;
  method: "email" | "password";
  signInIdentifier: string;
  credentials?: { username: string; password: string };
}

export type AgentScope = "all:read" | "results:read" | "results:write" | "events:write" | "registrations:write" | "history:write" | "rewards:write" | "accounts:write" | "troops:write";
export interface AgentTokenInfo {
  tokenId: string;
  name: string;
  scopes: AgentScope[];
  issuedBy: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}
export interface IssuedAgentToken extends AgentTokenInfo { token: string }

export interface KudosAwardView {
  awardId: string;
  playerId: string;
  points: number;
  reason: string;
  awardedAt: string;
  currentPoints: number;
  remainingShare: number;
  ageDays: number;
  daysRemaining: number;
  expiresAt: string;
  active: boolean;
}

export interface KudosSummary {
  items: KudosAwardView[];
  /** Sum of every award's current, decayed contribution. */
  score: number;
  decayDays: number;
}

export interface RewardEligibility {
  playerId: string;
  position: number;
  totalMembers: number;
  eligible: boolean;
  eligibleThrough: number;
  score: number;
  participationRate: number;
  /** Zero means missing attendance was scored neutrally rather than treated as failure. */
  participationSample?: number;
  participationAttended?: number;
  participationNoShows?: number;
  participationUnregistered?: number;
  strength: number;
  strongestStrength: number;
  strengthShare: number;
  kudosScore: number;
  bestKudosScore: number;
  kudosShare: number;
  weights: { participation: number; strength: number; kudos: number };
  allocation: {
    source: string;
    targetValueMin: number;
    targetValueMax: number;
    assignedValueMin: number;
    assignedValueMax: number;
    assignedUnvaluedUnits: number;
  } | null;
}

export interface RewardEligibilityRanking {
  alliance: string;
  generatedAt: string;
  totalMembers: number;
  eligibleThrough: number;
  items: (RewardEligibility & { name: string })[];
}

export type FortressBuff =
  | "allocatable"
  | "speedup"
  | "health"
  | "hero_shard"
  | "teleport"
  | "damage"
  | "deployment"
  | "stronghold_material"
  | "stronghold_component"
  | "stronghold_hero_shard"
  | "fire_crystal";

export interface FortressBuffAssignmentView {
  poolId: string;
  playerId: string;
  name: string;
  amount: number;
  eligibility?: RewardEligibilitySnapshot;
  assignedAt: string;
  assignedBy: string;
  status: "recommended" | "confirmed";
  confirmedAt?: string;
  confirmedBy?: string;
}

export interface RewardEligibilitySnapshot {
  position: number;
  eligibleThrough: number;
  score: number;
  participationRate: number;
  strength: number;
  strongestStrength: number;
  strengthShare: number;
  kudosShare: number;
  weights: { participation: number; strength: number; kudos: number };
}

export interface MemberRewardAssignment extends FortressBuffAssignmentView {
  pool: Omit<FortressBuffPool, "assignments">;
}

export interface CurrentRewardCycle {
  source: string;
  acquiredAt: string;
  items: MemberRewardAssignment[];
}

export interface FortressBuffPool {
  poolId: string;
  batchId?: string;
  alliance: string;
  buff: FortressBuff;
  quantity: number;
  remaining: number;
  source: string;
  acquiredAt: string;
  registeredAt?: string;
  createdBy: string;
  gemValuation?: {
    min: number;
    max: number;
    confidence: "high" | "medium" | "low";
    basis: string;
  };
  assignments: FortressBuffAssignmentView[];
}

export interface FortressBuffCandidate {
  playerId: string;
  name: string;
  position: number;
  eligible: boolean;
  /** Officers only: the weighted result and its three inputs. */
  score?: number;
  participationRate?: number;
  strength?: number;
  strongestStrength?: number;
  strengthShare?: number;
  kudosShare?: number;
  /** Known Gem-equivalent value already assigned to this member in the same takeover cycle. */
  cycleRewardValueMin: number;
  cycleRewardValueMax: number;
  cycleUnvaluedUnits: number;
  cycleTargetValueMin: number;
  cycleTargetValueMax: number;
  /** Quantity suggested by the score-weighted, high-value-first cycle plan. */
  recommendedAmount: number;
}

export interface FortressBuffDetail extends FortressBuffPool {
  candidates: FortressBuffCandidate[];
}

export type EventKind = "foundry" | "svs" | "koi" | "fdt" | "canyon" | "tundra" | "bear" | "other";
export type Answer = "yes" | "no" | "maybe";

export interface EventSession {
  id: string;
  label: string;
  startsAt: string;
  /** How many start; the rest are substitutes. Absent means no limit. */
  starters?: number;
  subs?: number;
}

export interface SessionStanding {
  sessionId: string;
  position: number;
  signedUp: number;
  likely: "starter" | "sub";
  estimate: true;
}

export interface SignUpEntry {
  playerId: string;
  name: string;
  /** The number that decides the lineup; visible to every member. */
  foundryStrength: number | null;
  /** Share of kept commitments; officers only, and only once attendance is tracked. */
  attendanceRate?: number | null;
  position: number;
  likely: "starter" | "sub";
  /** Explicit officer designation. Absence does not mean starter. */
  registrationRole?: "substitute";
}

export type LineupRole = "starter" | "sub";

export interface LineupEntryView {
  playerId: string;
  name: string;
  role: LineupRole;
  /** Order within the role, 1-based. */
  position: number;
  foundryStrength: number | null;
  /** False when an officer picked someone who never answered. */
  signedUp: boolean;
}

/** The lineup officers published for one part: the decision, not the estimate (P5.4). */
export interface PublishedLineup {
  version: number;
  publishedAt: string;
  note?: string;
  entries: LineupEntryView[];
}

export const STRATEGY_ROLES = ["Holder", "Looter", "Substitute Looter", "Farmer", "Rally Lead", "Rally Member", "Reserve"] as const;
export type StrategyRole = (typeof STRATEGY_ROLES)[number];

export interface StrategyAssignmentView {
  playerId: string;
  name: string;
  role: StrategyRole;
  rallyLeadPlayerId?: string;
  rallyLeadName?: string;
  duty?: string;
  note?: string;
}

export interface PublishedStrategy {
  version: number;
  body: string;
  publishedAt: string;
  assignments: StrategyAssignmentView[];
}

export type EventOutcome = "win" | "loss" | "draw";
export type ResultRole = "starter" | "substitute";
export type ResultScorePrecision = { kind: "exact" } | { kind: "rounded"; display: string; roundedTo: number };

export interface AllianceBattleScore {
  allianceTag: string;
  allianceName: string;
  isOurAlliance: boolean;
  score: number;
  precision: ResultScorePrecision;
}

export interface PublishedResult {
  version: number;
  outcome: EventOutcome;
  ourScore: number;
  opponentScore: number;
  allianceScores?: AllianceBattleScore[];
  ourMatchmakingPower?: number;
  opponentMatchmakingPower?: number;
  opponentCombatants?: number;
  notes?: string;
  recordedAt: string;
  /** Officers receive every known entry; members receive only their own. */
  playerPoints: { playerId: string; name: string; points: number; role?: ResultRole; precision?: ResultScorePrecision }[];
}

/** A session as the event page shows it: with live counts and where you stand. */
export interface SessionView extends EventSession {
  signedUp: number;
  spotsLeft: number | null;
  signedUpList: SignUpEntry[];
  /** Null until officers publish; then it replaces the estimate. */
  lineup: PublishedLineup | null;
  /** Null until officers publish the plan for this part. */
  strategy: PublishedStrategy | null;
  /** Null until an officer records the outcome. */
  result?: PublishedResult | null;
  /** Your place in the published lineup, if you are in it. */
  yourPlace?: { role: LineupRole; position: number };
  yourAssignment?: {
    role: StrategyRole;
    rallyLeadPlayerId?: string;
    rallyLeadName?: string;
    duty?: string;
    note?: string;
  };
  yourStanding?: SessionStanding;
}

export interface AllianceEvent {
  eventId: string;
  alliance: string;
  kind: EventKind;
  title: string;
  /** Battle phase start; preparationStartsAt carries the beginning of an SvS week. */
  startsAt: string;
  preparationStartsAt?: string;
  endsAt?: string;
  deadlineAt: string;
  notes?: string;
  /** Parts people choose between, e.g. the two Foundry legions. Empty for a plain event. */
  sessions: EventSession[];
  createdBy: string;
  /** The officer's game account that runs this one. */
  ownerPlayerId?: string;
}

export interface EventListItem extends AllianceEvent {
  closed: boolean;
  myAnswer: Answer | null;
  /** Which session they picked, when the event has sessions. */
  mySessionId: string | null;
  myRegistrationRole?: "substitute" | null;
  /** Lightweight completed-event data for the history cards; absent before the event starts. */
  history?: {
    results: {
      sessionId: string;
      sessionLabel: string;
      outcome: EventOutcome;
      ourScore: number;
      opponentScore: number;
      allianceScores?: AllianceBattleScore[];
      participants?: number;
    }[];
    phases: {
      phaseKey: EventScorePhase;
      phaseLabel: string;
      coverage: "partial" | "complete";
      scoredPlayers: number;
      reportedPlayerSubtotal: number;
      scope: "alliance" | "mine";
    }[];
    /** The acting account's private performance, included even for officers. */
    mine?: {
      attendance: "attended" | "did_not_attend" | "excused" | "not_reviewed";
      attendanceEvidence: "score" | "record" | null;
      scores: {
        key: string;
        label: string;
        points: number;
        precision?: ResultScorePrecision;
        place: number;
        scoredPlayers: number;
      }[];
    };
  };
}

export interface AnswerCounts {
  yes: number;
  no: number;
  maybe: number;
  pending: number;
  /** Yes answers per session id, e.g. { L1: 19, L2: 30 }. */
  bySession: Record<string, number>;
}

export type EventScorePhase = "preparation" | "castle_battle";

export interface EventScoreEntry {
  rank?: number;
  playerId: string;
  name: string;
  points: number;
  provenance?: { sourceName?: string; displayName?: string; suppliedLabel?: string };
  mine: boolean;
}

export interface EventScoreboard {
  phaseKey: EventScorePhase;
  phaseLabel: string;
  version: number;
  coverage: "partial" | "complete" | null;
  scoredPlayers: number;
  reportedPlayerSubtotal: number;
  entries: EventScoreEntry[];
}

export type AttendanceStatus = "present" | "absent" | "excused" | "unknown";

export type Outcome = "attended" | "no_show" | "unregistered" | "excused" | "not_counted";

export interface ParticipationEvent {
  eventId: string;
  title: string;
  startsAt: string;
  preparationStartsAt?: string;
  endsAt?: string;
  outcome: Outcome;
  evidencePlayerId?: string;
  evidenceAccountName?: string;
  evidenceSessionLabel?: string;
}

/**
 * How much the alliance can count on somebody: attending earns credit, signing up and not
 * turning up costs double, and never answering costs half. Absent rate means nothing counted,
 * which is not the same as zero.
 */
export interface Participation {
  rate?: number;
  attended: number;
  noShows: number;
  unregistered: number;
  excused: number;
  sample: number;
  events: ParticipationEvent[];
}

export interface EventMember {
  playerId: string;
  name: string;
  rank: string | null;
  answer: Answer | null;
  sessionId: string | null;
  answeredAt: string | null;
  registrationRole?: "substitute" | null;
  /** Officer view only. */
  attended: AttendanceStatus | null;
  /** True when a positive score or an approved officer-bot result row confirms attendance. */
  attendedByScore?: boolean;
  /** Where this member ended up in a published lineup, if anywhere. */
  lineup: { sessionId: string; role: LineupRole; position: number } | null;
  strengthTrend: (number | null)[];
  attendanceTrend: (number | null)[];
  power: number | null;
  foundryStrength: number | null;
  furnace: string | number | null;
  troops: Record<"infantry" | "lancer" | "marksman", { level: string | null; helios: boolean | null }>;
  troopReportAt: string | null;
  lastReportAt: string | null;
}

export type TaskState = "done" | "overdue" | "due" | "upcoming";

export interface ChecklistTask {
  id: string;
  label: string;
  note?: string;
  dueAt: string;
  state: TaskState;
  doneAt?: string;
  doneBy?: string;
}

/** A job an officer still has to do, across every event that has not finished. */
export interface OfficerJob {
  eventId: string;
  eventTitle: string;
  startsAt: string;
  ownerPlayerId: string | null;
  ownerName: string | null;
  /** True when the reader's own account runs that event. */
  mine: boolean;
  taskId: string;
  label: string;
  /** Always a job that can still be done: a missed one lives on the event page instead. */
  dueAt: string;
}

export interface EventDetail extends Omit<EventListItem, "sessions"> {
  sessions: SessionView[];
  counts: AnswerCounts;
  /** Starting text for a new strategy, inherited from the event type. */
  strategyTemplate?: string;
  /** Officers only. */
  members?: EventMember[];
  /** Officers only: the jobs for running this event. */
  checklist?: { version: number; tasks: ChecklistTask[] };
  /** The name behind ownerPlayerId, for display. */
  ownerName?: string | null;
  /** SvS and King of Icefield only: official top-100 plus lower self-reported scores. */
  scoreboards?: Record<EventScorePhase, EventScoreboard>;
}

export type Buff = "construction" | "research" | "training";
export type RoundState = "collecting" | "planning" | "published" | "closed";

export interface BuffDayView {
  id: string;
  buff: Buff;
  /** The buff day in UTC, YYYY-MM-DD. */
  date: string;
  /** Slot 0's start, so the UI can work out every other slot locally. */
  startsAt: string;
  endsAt: string;
  /** How many people asked for each of the 48 slots. */
  demand: number[];
  anyTime: number;
  unavailable: number;
  /** Only currently claimable slots. Occupied identities are never exposed. */
  freeSlots?: number[];
  prioritySlots?: number[];
}
export interface MinistrySlotProtection {
  protectionId: string;
  dayId: string;
  slots: number[];
  label: string;
  eligiblePlayerIds: string[];
  releasesAt: string;
}

export interface MinistryTermRange { startsOn: string; endsOn: string }
export interface MinistryBooking {
  bookingId: string;
  roundId: string;
  dayId: string;
  slot: number;
  kind: "member" | "guest";
  playerId: string;
  playerName: string;
  alliance: string;
  createdAt: string;
}

export interface PublicMinistryDay {
  id: string;
  buff: Buff;
  date: string;
  startsAt: string;
  endsAt: string;
  freeSlots: number[];
}

export interface PublicMinistryTerm {
  roundId: string;
  label: string;
  alliance: string;
  term: MinistryTermRange;
  state: RoundState;
  days: PublicMinistryDay[];
}

export interface GuestMinistryBookingView {
  booking: MinistryBooking;
  token?: string;
  term: MinistryTermRange;
  day: { id: string; buff: Buff; date: string };
  manageUntil: string;
}

export interface DayPreferenceInput {
  dayId: string;
  slots?: number[];
  anyTime?: boolean;
  unavailable?: boolean;
  note?: string;
}

export interface SvsRoundListItem {
  roundId: string;
  label: string;
  alliance: string;
  /** Controlled by R4/R5; false while POP does not hold the State Ministry. */
  bookingEnabled: boolean;
  preferenceDeadline: string;
  publishedAt?: string;
  state: RoundState;
  /** Whether the account you are acting as has answered. */
  answered: boolean;
  days: { id: string; buff: Buff; date: string }[];
  term?: MinistryTermRange;
  nextBooking?: MinistryBooking & { startsAt: string; buff: Buff };
}

export interface SvsRoundDetail extends Omit<SvsRoundListItem, "days" | "answered"> {
  days: BuffDayView[];
  answeredBy: number;
  yourPreferences: DayPreferenceInput[] | null;
  term: MinistryTermRange;
  yourBookings: MinistryBooking[];
  protections?: MinistrySlotProtection[];
}

export interface NewEvent {
  kind: EventKind;
  title: string;
  startsAt: string;
  preparationStartsAt?: string;
  endsAt?: string;
  /** Parts people choose between; a player picks at most one. */
  sessions?: { id?: string; label: string; startsAt: string }[];
  /** Whole days before the start; the deadline is the end of that day in the officer's time zone. */
  answersCloseDaysBefore?: number;
  /** Exact hours before the start, for same-day cutoffs such as SvS and KOI. */
  answersCloseHoursBefore?: number;
  timeZoneOffsetMinutes?: number;
  deadlineAt?: string;
  notes?: string;
  /** The officer's game account that runs it; "" hands it back to nobody. */
  ownerPlayerId?: string;
}

export type EventChanges = Partial<NewEvent>;

export interface GrowthPoint {
  at: string;
  total: number;
  average: number;
  members: number;
}

export interface Mover {
  playerId: string;
  name: string;
  from: number;
  to: number;
  change: number;
  percent: number;
}

/** Strength comes in kinds; each is its own metric (city power is not Foundry strength). */
export const STRENGTH_METRICS = [
  { value: "city_power", label: "Power" },
  { value: "foundry_strength", label: "Foundry" },
] as const;
export type StrengthMetric = (typeof STRENGTH_METRICS)[number]["value"];

export interface AllianceGrowth {
  metric: StrengthMetric;
  weeks: number;
  alliance: string;
  cohort: "members" | "all";
  unknownMembership: number;
  points: GrowthPoint[];
  gainers: Mover[];
  stalled: Mover[];
  missing: { playerId: string; name: string }[];
}

export interface AllianceAttendanceGrowth {
  alliance: string;
  weeks: number;
  coverage: { complete: number; partial: number };
  points: { at: string; value: number; events: number; records: number }[];
}

export type ParticipationCategory = "always" | "sometimes" | "never" | "no_history";

export interface EventParticipationMember {
  playerId: string;
  name: string;
  rank?: string;
  /** Alts rolled into this person's main account for attendance analytics. */
  linkedAccounts?: { playerId: string; name: string }[];
  attended: number;
  events: number;
  rate?: number;
  category: ParticipationCategory;
  lastAttendedAt?: string;
}

export interface EventParticipationMetrics extends AllianceAttendanceGrowth {
  kind: EventKind;
  eventCount: number;
  members: EventParticipationMember[];
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly requestId?: string,
  ) {
    super(requestId ? `${message} (reference ${requestId})` : message);
  }
}

export type TokenSource = () => string | undefined | Promise<string | undefined>;

export function createRequest(getToken: TokenSource, actingAs?: string) {
  return async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const headers: Record<string, string> = {};
    const token = await getToken();
    if (token) headers.authorization = `Bearer ${token}`;
    if (actingAs) headers["x-account-id"] = actingAs;
    if (body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(`/v1${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      const title = (data as { title?: string }).title ?? `Request failed (${res.status})`;
      const requestId = (data as { requestId?: string }).requestId ?? res.headers.get("x-request-id") ?? undefined;
      throw new ApiError(res.status, title, requestId);
    }
    return data as T;
  };
}

export function createApi(getToken: TokenSource, actingAs?: string) {
  const request = createRequest(getToken, actingAs);
  return {
    me: () => request<Me>("GET", "/me"),
    reports: (playerId: string) => request<Reports>("GET", `/accounts/${playerId}/reports`),
    addReport: (playerId: string, values: { metric: string; value: string | number }[]) =>
      request<Report>("POST", `/accounts/${playerId}/reports`, { values }),
    setReportIgnored: (playerId: string, reportId: string, ignored: boolean, reason: string) =>
      request<Report>("PUT", `/accounts/${playerId}/reports/${encodeURIComponent(reportId)}/ignored`, { ignored, reason }),
    roster: () => request<Roster>("GET", "/roster"),
    invite: (input: InviteInput) => request<InviteResult>("POST", "/invites", input),
    issueOnboardingInvitation: (input: { playerId: string; name: string; rank?: string }) =>
      request<IssuedOnboardingInvitation>("POST", "/onboarding-invitations", input),
    issuePasswordRecoveryInvitation: (playerId: string, justification: string) =>
      request<IssuedOnboardingInvitation>("POST", `/accounts/${playerId}/recovery-invitations`, { justification }),
    accessAudit: (playerId: string) => request<{ items: AccessAuditRecord[]; invitations: OnboardingInvitationAudit[] }>("GET", `/accounts/${playerId}/access-audit`),
    resetPassword: (playerId: string, justification: string) =>
      request<PasswordResetResult>("POST", `/accounts/${playerId}/password-reset`, { justification }),
    updateAccount: (playerId: string, changes: AccountChanges) =>
      request<GameAccount>("PATCH", `/accounts/${playerId}`, changes),
    accountIdentity: (playerId: string) => request<AccountIdentity>("GET", `/accounts/${playerId}/identity`),
    setPersonMembership: (playerId: string, active: boolean, effectiveDate: string, justification: string) =>
      request<AccountIdentity>("PUT", `/accounts/${playerId}/membership`, { active, effectiveDate, justification }),
    correctMembershipDate: (playerId: string, effectiveDate: string, justification: string) =>
      request<AccountIdentity>("PUT", `/accounts/${playerId}/membership/effective-date`, { effectiveDate, justification }),
    linkSecondaryAccount: (playerId: string, secondaryPlayerId: string, justification: string) =>
      request<AccountIdentity>("POST", `/accounts/${playerId}/identity/accounts`, { secondaryPlayerId, justification }),
    setPrimaryAccount: (playerId: string, newPrimaryPlayerId: string, justification: string) =>
      request<AccountIdentity>("PUT", `/accounts/${playerId}/identity/main`, { playerId: newPrimaryPlayerId, justification }),
    unlinkSecondaryAccount: (playerId: string, secondaryPlayerId: string, justification: string) =>
      request<AccountIdentity>("DELETE", `/accounts/${playerId}/identity/accounts/${secondaryPlayerId}`, { justification }),
    addAccountAlias: (playerId: string, name: string, justification: string) =>
      request<AccountIdentity>("POST", `/accounts/${playerId}/aliases`, { name, justification }),
    agentTokens: () => request<{ items: AgentTokenInfo[] }>("GET", "/agent-tokens"),
    issueAgentToken: (input: { name: string; scopes: AgentScope[]; expiresInDays: number }) =>
      request<IssuedAgentToken>("POST", "/agent-tokens", input),
    revokeAgentToken: (tokenId: string) => request<{ revoked: true }>("DELETE", `/agent-tokens/${tokenId}`),
    fortressBuffs: () => request<{ items: FortressBuffPool[] }>("GET", "/fortress-buffs"),
    fortressBuff: (poolId: string) => request<FortressBuffDetail>("GET", `/fortress-buffs/${poolId}`),
    myRewardAssignments: () => request<{ items: MemberRewardAssignment[]; currentCycle: CurrentRewardCycle | null }>("GET", "/reward-assignments/mine"),
    kudos: (playerId: string) => request<KudosSummary>("GET", `/accounts/${playerId}/kudos`),
    myRewardEligibility: () => request<RewardEligibility>("GET", "/reward-eligibility/mine"),
    rewardEligibilityRanking: () => request<RewardEligibilityRanking>("GET", "/reward-eligibility"),
    registerFortressBuff: (input: { buff: FortressBuff; quantity: number; source: string; acquiredAt?: string }) =>
      request<FortressBuffPool>("POST", "/fortress-buffs", input),
    registerFortressBuffHaul: (input: {
      quantities: Record<FortressBuff, number>;
      source: string;
      acquiredAt?: string;
    }) => request<{ items: FortressBuffPool[] }>("POST", "/fortress-buffs/bulk", input),
    buildFortressRewardPlan: () => request<{ recommendations: number; units: number; skippedUnvaluedPools: number }>("POST", "/fortress-buffs/plan-current"),
    assignFortressBuff: (poolId: string, playerId: string, amount: number) =>
      request<FortressBuffAssignmentView>("POST", `/fortress-buffs/${poolId}/assignments`, { playerId, amount }),
    confirmFortressBuffAssignment: (poolId: string, playerId: string) =>
      request<FortressBuffAssignmentView>("POST", `/fortress-buffs/${poolId}/assignments/${playerId}/confirm`),
    rallyEventOptions: () => request<{items: Pick<EventListItem,"eventId"|"title"|"startsAt">[]}>("GET", "/metrics/rallies/events"),
    linkRallyEvent: (id:string,eventId:string|null) => request<{ok:boolean}>("PUT", `/metrics/rallies/${encodeURIComponent(id)}/event`, {eventId}),
    hideRallySession: (id:string,hidden:boolean) => request<{ok:boolean}>("PUT", `/metrics/rallies/${encodeURIComponent(id)}/visibility`, {hidden}),
    rallyStats: () => request<RallyStatsView>("GET", "/metrics/rallies"),
    growth: (weeks = 12, metric: StrengthMetric = "city_power", cohort: "members" | "all" = "members") =>
      request<AllianceGrowth>("GET", `/metrics/alliance?weeks=${weeks}&metric=${metric}&cohort=${cohort}`),
    attendanceGrowth: (weeks = 12) =>
      request<AllianceAttendanceGrowth>("GET", `/metrics/alliance-attendance?weeks=${weeks}`),
    eventParticipation: (kind: EventKind, weeks = 12) =>
      request<EventParticipationMetrics>("GET", `/metrics/event-participation?kind=${kind}&weeks=${weeks}`),
    events: (from?: string) =>
      request<{ items: EventListItem[] }>("GET", `/events${from ? `?from=${encodeURIComponent(from)}` : ""}`),
    event: (eventId: string) => request<EventDetail>("GET", `/events/${eventId}`),
    setEventScore: (eventId: string, phase: EventScorePhase, playerId: string, points: number) =>
      request("PUT", `/events/${eventId}/phases/${phase}/scores/${playerId}`, { points }),
    importEventScores: (eventId: string, phase: EventScorePhase, input: { expectedVersion: number; coverage: "partial" | "complete"; playerPoints: { playerId: string; points: number }[]; source: { type: string; reference?: string } }) =>
      request<{ imported: number; version: number }>("POST", `/events/${eventId}/phases/${phase}/scores/import`, input),
    createEvent: (input: NewEvent) => request<AllianceEvent>("POST", "/events", input),
    updateEvent: (eventId: string, changes: EventChanges) =>
      request<AllianceEvent>("PATCH", `/events/${eventId}`, changes),
    configureEventSession: (eventId: string, session: { id: string; label: string }) =>
      request<{ event: AllianceEvent; assignedSignups: number }>("POST", `/events/${eventId}/session`, session),
    attendance: (eventId: string, playerId: string, status: AttendanceStatus, sessionId?: string) =>
      request<{ status: AttendanceStatus }>("PUT", `/events/${eventId}/attendance/${playerId}`, {
        status,
        ...(sessionId ? { sessionId } : {}),
      }),
    reliability: (playerId: string) => request<Participation>("GET", `/accounts/${playerId}/reliability`),
    officerJobs: () => request<{ items: OfficerJob[] }>("GET", "/officer-jobs"),
    tickJob: (eventId: string, taskId: string, done: boolean) =>
      request<{ version: number; tasks: ChecklistTask[] }>("PUT", `/events/${eventId}/checklist/${taskId}`, { done }),
    svsRounds: () => request<{ items: SvsRoundListItem[] }>("GET", "/svs-rounds"),
    createSvsRound: (input: { label: string; weekStart: string }) =>
      request<SvsRoundListItem>("POST", "/svs-rounds", input),
    svsRound: (roundId: string) => request<SvsRoundDetail>("GET", `/svs-rounds/${roundId}`),
    saveBuffPreferences: (roundId: string, playerId: string, days: DayPreferenceInput[]) =>
      request<{ days: DayPreferenceInput[] }>("PUT", `/svs-rounds/${roundId}/preferences/${playerId}`, { days }),
    bookMinistrySlot: (roundId: string, dayId: string, slot: number) =>
      request<MinistryBooking>("POST", `/svs-rounds/${roundId}/bookings`, { dayId, slot }),
    cancelMinistryBooking: (booking: Pick<MinistryBooking, "roundId" | "dayId" | "slot">) =>
      request<{ cancelled: boolean }>("DELETE", `/svs-rounds/${booking.roundId}/bookings/${encodeURIComponent(booking.dayId)}/${booking.slot}`),
    setMinistryBookingEnabled: (roundId: string, enabled: boolean) =>
      request<{ bookingEnabled: boolean }>("PUT", `/svs-rounds/${roundId}/booking`, { enabled }),
    setMinistryProtections: (roundId: string, protections: MinistrySlotProtection[]) =>
      request<{ protections: MinistrySlotProtection[] }>("PUT", `/svs-rounds/${roundId}/protections`, { protections }),
    publishLineup: (
      eventId: string,
      sessionId: string,
      entries: { playerId: string; role: LineupRole }[],
      expectedVersion: number,
      note?: string,
    ) =>
      request<PublishedLineup>("POST", `/events/${eventId}/sessions/${sessionId}/lineup`, {
        entries,
        expectedVersion,
        ...(note ? { note } : {}),
      }),
    publishStrategy: (
      eventId: string,
      sessionId: string,
      body: string,
      assignments: { playerId: string; role: StrategyRole; rallyLeadPlayerId?: string; duty?: string; note?: string }[],
      expectedVersion: number,
    ) =>
      request<PublishedStrategy>("POST", `/events/${eventId}/sessions/${sessionId}/strategy`, {
        body,
        assignments,
        expectedVersion,
      }),
    recordResult: (
      eventId: string,
      sessionId: string,
      input: {
        outcome: EventOutcome;
        ourScore?: number;
        opponentScore?: number;
        allianceScores?: AllianceBattleScore[];
        ourMatchmakingPower?: number;
        opponentMatchmakingPower?: number;
        opponentCombatants?: number;
        notes?: string;
        playerPoints: { playerId: string; points: number; role?: ResultRole; precision?: ResultScorePrecision }[];
        expectedVersion: number;
      },
    ) => request<PublishedResult>("POST", `/events/${eventId}/sessions/${sessionId}/result`, input),
    answer: (eventId: string, playerId: string, answer: Answer, sessionId?: string, registrationRole?: "substitute") =>
      request<{ answer: Answer; sessionId?: string; registrationRole?: "substitute"; answeredAt: string }>("PUT", `/events/${eventId}/answers/${playerId}`, {
        answer,
        ...(sessionId ? { sessionId } : {}),
        ...(registrationRole ? { registrationRole } : {}),
      }),
  };
}

const publicRequest = createRequest(() => undefined);

export const inspectOnboardingInvitation = (token: string) =>
  publicRequest<PublicOnboardingInvitation>("POST", "/onboarding-invitations/inspect", { token });

export const redeemOnboardingInvitation = (
  token: string,
  input: { method: "email"; email: string } | { method: "password"; loginName?: string },
) => publicRequest<RedeemedOnboardingInvitation>("POST", "/onboarding-invitations/redeem", { token, ...input });

export const publicMinistryTerms = () =>
  publicRequest<{ items: PublicMinistryTerm[] }>("GET", "/ministry/public/terms");
export const publicMinistryTerm = (roundId: string) =>
  publicRequest<PublicMinistryTerm>("GET", `/ministry/public/terms/${encodeURIComponent(roundId)}`);
export const bookGuestMinistrySlot = (roundId: string, input: { playerId: string; playerName: string; alliance: string; dayId: string; slot: number }) =>
  publicRequest<GuestMinistryBookingView & { token: string }>("POST", `/ministry/public/terms/${encodeURIComponent(roundId)}/book`, input);
export const inspectGuestMinistryBooking = (token: string) =>
  publicRequest<GuestMinistryBookingView>("POST", "/ministry/public/manage", { token });
export const cancelGuestMinistryBooking = (token: string) =>
  publicRequest<{ cancelled: boolean }>("POST", "/ministry/public/manage/cancel", { token });

export interface RallyStatsView {
  trackingSince: number | null; updatedAt: number | null;
  totals: { sessions:number; durationMs:number; attacks:number; counters:number; incoming:number };
  current: BattleSummary | null; recent: BattleSummary[];
}
export interface BattleSummary {
 hidden?: boolean;
 eventId?:string|null; linkedBy?:string; linkedAt?:string;
 id:string; startedAt:number; lastSeenAt:number; endedAt?:number;
 durationMs:number; attacks:number; counters:number; incoming:number;
}
