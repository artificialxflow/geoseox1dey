export type ProjectId = 'laptopmarket' | 'techguide';

export type SiteType = 'فروشگاهی' | 'محتوایی' | 'شرکتی';

export type UserRole = 'USER' | 'ADMIN' | 'SEO_EDITOR' | 'TECH_SUPPORT';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isDemo?: boolean;
}

export interface ProjectInfo {
  id: ProjectId;
  name: string;
  domain: string;
  shortCode: string;
  siteType: SiteType;
  activePlan: SubscriptionPlan;
  pagesSynced: number;
  quotaUsed: number;
  quotaTotal: number;
  wpEndpoint: string;
}

export interface BrandBook {
  siteName: string;
  siteDescription: string;
  tone: string;
  audience: string;
  advantages: string;
  redLines: string;
}

export type KeywordIntent = 'اطلاعاتی' | 'تجاری' | 'تراکنشی';
export type KeywordSource = 'google' | 'gsc' | 'manual' | 'ai';
export type KeywordStatus = 'خوشه‌بندی‌شده' | 'تولیدشده' | 'در انتظار تحلیل' | 'نیاز به محتوا';

export interface KeywordItem {
  id: string;
  keyword: string;
  volume: number;
  difficulty: number;
  intent: KeywordIntent;
  category: string;
  status: KeywordStatus;
  selected: boolean;
  source: KeywordSource;
}

export interface GscOpportunity {
  id: string;
  query: string;
  impressions: number;
  clicks: number;
  avgPosition: number;
  suggestion: string;
  suggestionLevel: 'violet' | 'teal';
}

export type CoverageLevel = 'strong' | 'medium' | 'warning';
export type TopicItemType = 'pillar' | 'cluster';
export type TopicItemStatus = 'published' | 'needs-content' | 'draft';

export type ResearchSource = 'google' | 'perplexity';

export interface TopicPromptPack {
  articlePrompt: string;
  featuredImagePrompt: string;
  inlineImagePrompts: string[];
  metaTitle: string;
  metaDescription: string;
  slug: string;
  directAnswer: string;
  schemaEnabled: boolean;
  includeInLlms?: boolean;
  llmsOneLiner?: string;
  approved: boolean;
  updatedAtText?: string;
}

export type PageGoal = 'blog_guide' | 'service_sales';

export interface TopicItem {
  id: string;
  type: TopicItemType;
  title: string;
  status: TopicItemStatus;
  pageGoal?: PageGoal;
  doorwayResolvedAngle?: string;
  targetUrl?: string;
  coverImage?: string;
  researchSource?: ResearchSource;
  promptPack?: TopicPromptPack;
  subtopics?: string[];
}

export interface WebResearchInsights {
  source: ResearchSource;
  analyzedAtText: string;
  competitorHeadings: string[];
  frequentQuestions: string[];
  keyTakeaways: string[];
}

export interface TopicFolder {
  id: string;
  title: string;
  parentCategory: string;
  coverageLabel: string;
  coverageLevel: CoverageLevel;
  keywordsCount: number;
  pagesCount: number;
  summary: string;
  coverImage?: string;
  researchSource?: ResearchSource;
  pageGoal?: PageGoal;
  webResearch?: WebResearchInsights;
  categoryTag?: 'seo' | 'iot';
  items: TopicItem[];
}

export interface StudioHeading {
  id: string;
  text: string;
  checked: boolean;
}

export interface StudioLink {
  id: string;
  title: string;
  path: string;
  relevanceScore: number;
  checked: boolean;
}

export type WordRangeOption = '450-800' | '800' | '1200-1500' | '1200-1800' | '2200+' | 'custom';
export type ContentPageType = 'product' | 'blog' | 'pillar';
export type WordCountMode = 'auto' | 'manual';
export type PublishCadence = 'daily' | 'every-other-day' | 'weekly' | 'custom-date';

export interface StudioInlineImage {
  id: string;
  sectionTitle: string;
  prompt: string;
  imageUrl: string;
}

export interface StudioDocument {
  id: string;
  title: string;
  intent: KeywordIntent;
  keywords: string[];
  folderPath: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  coverImage: string;
  coverFilename: string;
  imagePrompt: string;
  articlePrompt?: string;
  inlineImagePrompts?: string[];
  inlineImages?: StudioInlineImage[];
  promptsApproved?: boolean;
  researchSource?: ResearchSource;
  generatedFlags?: {
    article: boolean;
    cover: boolean;
    inlineImages: boolean;
    seoLlms: boolean;
  };
  pageGoal?: PageGoal;
  contentPageType?: ContentPageType;
  wordCountMode?: WordCountMode;
  targetWordRange: WordRangeOption;
  customWordCount: number;
  publishCadence: PublishCadence;
  directAnswer: string;
  bodyParagraph: string;
  markdownBody: string;
  headings: StudioHeading[];
  links: StudioLink[];
  hasSchema: boolean;
  hasFaq: boolean;
  hasComparisonTable: boolean;
  hasLlmsTxt: boolean;
  llmsOneLiner?: string;
  linkedTopicId?: string;
  lastSavedText: string;
}

export type PublishChannelId =
  | 'wordpress'
  | 'custom-api'
  | 'torob'
  | 'basalam'
  | 'digikala'
  | 'divar'
  | 'instagram'
  | 'bale'
  | 'eitaa'
  | 'rubika';

export type ChannelStatus = 'unconfigured' | 'connected' | 'copy-pack';
export type ChannelDeliveryMode = 'direct' | 'copy-pack';

export interface ChannelConnection {
  id: PublishChannelId;
  name: string;
  group: 'direct' | 'marketplace' | 'social';
  connected: boolean;
  status?: ChannelStatus;
  mode?: ChannelDeliveryMode;
  config?: Record<string, string>;
  handle: string;
  note: string;
}

export type QueueStatus = 'published' | 'sending' | 'ready' | 'failed';

export type SitePublishMode = 'draft' | 'publish';

export interface QueueItem {
  id: string;
  title: string;
  channelId: PublishChannelId;
  platform: string;
  scheduledDateJalali: string;
  scheduledTime: string;
  status: QueueStatus;
  siteStatus?: 'draft' | 'published';
  lastUpdatedOnSiteText?: string;
  attempts: number;
  maxAttempts: number;
  targetUrl?: string;
  note?: string;
  errorMessage?: string;
  feedbackNote?: string;
}

export interface PublishSettings {
  connectionType: 'wordpress' | 'custom-api';
  publishMode: SitePublishMode;
  endpointUrl: string;
  wpUsername: string;
  wpAppPasswordHint: string;
  apiKeyHint: string;
  dailyQuota: number;
  scheduleSlots: string[];
  autoPublishActive: boolean;
  llmsAutoPush: boolean;
  llmsSyncStatus: 'synced' | 'pending';
  llmsLastUpdatedText: string;
  llmsLastPushedText?: string;
  channels: ChannelConnection[];
}

export type OrderStatus =
  | 'pending'
  | 'quoted'
  | 'customer_approved'
  | 'in_progress'
  | 'approved'
  | 'completed'
  | 'cancelled';

export interface ServiceOrder {
  id: string;
  code: string;
  serviceName: string;
  orderKind?: 'service' | 'plan' | 'bundle';
  planName?: SubscriptionPlan;
  basePriceToman: number;
  proposedPriceToman?: number;
  budgetMinToman: number;
  budgetMaxToman: number;
  selectedRequirements?: string[];
  timeline: string;
  dueDateJalali: string;
  brandName: string;
  siteUrl: string;
  phone: string;
  email: string;
  notes: string;
  fileName?: string;
  status: OrderStatus;
  deliveryLabel: string;
  createdAtJalali: string;
  adminNote?: string;
  customerReplyNote?: string;
  iotDetails?: {
    projectType: string;
    deviceType: string;
    connectionMethod: string;
    targetSystem: string;
  };
}

export type SubscriptionPlan = 'رایگان' | 'پایه' | 'حرفه‌ای' | 'آژانس';
export type CustomerStatus = 'فعال' | 'آزمایشی' | 'نزدیک به تمدید' | 'معلق';

export interface AdminCustomer {
  id: string;
  brand: string;
  domain: string;
  siteType: SiteType;
  plan: SubscriptionPlan;
  monthlyPriceToman: number;
  quotaUsed: number;
  quotaTotal: number;
  status: CustomerStatus;
  renewalDateJalali: string;
  contactName?: string;
  phone?: string;
  email?: string;
  adminNote?: string;
}

export type TeamAccessLevel = 'مدیر کل' | 'سئو و محتوا' | 'فنی و اتصال' | 'پشتیبانی';

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone?: string;
  avatar?: string;
  roleSummary: string;
  accessLevel: TeamAccessLevel;
  isActive: boolean;
  adminNote?: string;
}

export interface CartPlanItem {
  plan: SubscriptionPlan;
  title: string;
  monthlyPriceToman: number;
  quotaTotal: number;
  description: string;
}

export interface CartServiceItem {
  id: string;
  name: string;
  description: string;
  priceToman: number;
  timeline: string;
  notes?: string;
}

export interface CartState {
  plan: CartPlanItem | null;
  services: CartServiceItem[];
}

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
}

export type BlogStatus = 'published' | 'draft';

export interface BlogPost {
  slug: string;
  title: string;
  category: string;
  publishedJalali: string;
  readTimeMinutes: number;
  excerpt: string;
  coverImage: string;
  inlineImage?: string;
  inlineImageCaption?: string;
  metaTitle?: string;
  metaDescription?: string;
  directAnswer: string;
  authorName: string;
  authorRole: string;
  status?: BlogStatus;
  sections: BlogSection[];
}

export interface CrmInteraction {
  id: string;
  customerId?: string;
  customerBrand: string;
  channel: 'تماس تلفنی' | 'پیام‌رسان' | 'ایمیل' | 'جلسه آنلاین' | 'یادداشت داخلی';
  summary: string;
  authorName: string;
  dateJalali: string;
}

export type InvoiceStatus = 'paid' | 'pending' | 'overdue';

export interface AccountingInvoice {
  id: string;
  code: string;
  customerBrand: string;
  title: string;
  amountToman: number;
  issueDateJalali: string;
  dueDateJalali: string;
  status: InvoiceStatus;
  paymentMethod?: string;
}

export interface AiProviderConfig {
  id: string;
  name: string;
  label: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
  isCustom?: boolean;
}

export type WebSearchEngineId = 'perplexity' | 'google_search';

export interface AiSearchSettings {
  providers: AiProviderConfig[];
  defaultTextProviderId: string;
  defaultImageProviderId: string;
  defaultSearchEngine: WebSearchEngineId;
  perplexityApiKey: string;
  perplexityModel: string;
  imageModel?: string;
  googleSearchNote: string;
}

export interface ActivityLog {
  id: string;
  text: string;
  timeAgo: string;
  createdAtJalali: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface WorkflowProgress {
  brandBookCompleted: boolean;
  keywordsCompleted: boolean;
  clustersCompleted: boolean;
}

export interface BackgroundGenJob {
  running: boolean;
  mode: 'selective' | 'auto-all';
  completed: number;
  total: number;
  currentTitle: string;
  topicIds: string[];
  topicStatuses: Record<string, 'queued' | 'generating' | 'ready'>;
  autoEnqueueOnFinish: boolean;
  finishedAtText?: string;
}

export interface OptimizationLogEntry {
  id: string;
  documentId: string;
  title: string;
  pageGoal: PageGoal;
  scoreBefore: number;
  scoreAfter: number;
  fixedIssues: string[];
  timestampText: string;
  createdAtJalali: string;
}

export interface GscUploadStatus {
  hasUploadedFiles: boolean;
  uploadedFiles: Array<'Queries.csv' | 'Pages.csv' | 'Chart.csv'>;
  lastUploadedText?: string;
  totalClicks?: number;
  totalImpressions?: number;
}

export interface DoorwayAlert {
  id: string;
  sourceFolderId: string;
  sourceItemId: string;
  sourceTitle: string;
  matchedFolderId: string;
  matchedItemId: string;
  matchedTitle: string;
  reason: 'near-duplicate' | 'city-or-model-doorway';
  similarityPct: number;
  detectedPattern?: string;
  status: 'open' | 'merged' | 'reangled';
}

export interface AppState {
  authUser: AuthUser | null;
  activeProjectId: ProjectId;
  workflowProgress: WorkflowProgress;
  projects: Record<ProjectId, ProjectInfo>;
  brandBooks: Record<ProjectId, BrandBook>;
  keywords: KeywordItem[];
  gscOpportunities: GscOpportunity[];
  gscUploadStatus: GscUploadStatus;
  folders: TopicFolder[];
  selectedTopicIds: string[];
  lastSyncTime: string;
  studioDoc: StudioDocument;
  optimizationLogs: OptimizationLogEntry[];
  publishSettings: PublishSettings;
  queue: QueueItem[];
  orders: ServiceOrder[];
  customers: AdminCustomer[];
  team: TeamMember[];
  crmInteractions: CrmInteraction[];
  invoices: AccountingInvoice[];
  blogPosts: BlogPost[];
  aiSettings: AiSearchSettings;
  cart: CartState;
  activities: ActivityLog[];
}
