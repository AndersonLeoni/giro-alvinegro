'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type AdminUser = { id: string; email: string; displayName: string; roles: string[]; permissions: string[] };
type Article = { id: string; slug: string; title: string; subtitle: string | null; summary: string | null; content: string; status: string; version: number; createdAt: string; publishedAt: string | null; scheduledAt: string | null; category?: { name: string; slug: string }; versions?: Array<{ version: number; changeReason: string; createdAt: string }> };
type RawItem = { id: string; title: string; contentExcerpt: string | null; sourceUrl: string; status: string; fetchedAt: string; source: { id: string; name: string } };
type Cluster = { id: string; subject: string; topicKey: string | null; lastUpdatedAt: string; independentSourceCount: number; _count: { rawArticles: number; claims: number } };
type ClaimClassification = 'OFFICIAL' | 'INDEPENDENTLY_CORROBORATED' | 'ATTRIBUTED' | 'SPECULATIVE' | 'CONFLICTING' | 'UNVERIFIED';
type EvidenceStance = 'SUPPORTS' | 'CONTRADICTS' | 'MENTIONS';
type ClusterDetail = Cluster & {
  rawArticles: Array<{ rawArticle: { id: string; title: string; sourceUrl: string; contentExcerpt: string | null; status: string; source: { id: string; name: string; slug: string } } }>;
  claims: Array<{ id: string; text: string; classification: ClaimClassification; evidence: Array<{ rawArticleId: string; stance: EvidenceStance }> }>;
};
type ClaimDraft = { classification: ClaimClassification; stances: Record<string, EvidenceStance> };
type Source = { id: string; name: string; slug: string; baseUrl: string; type: string; isActive: boolean; fetchIntervalMinutes: number; lastFetchedAt: string | null; version: number };
type WorkflowRun = { id: string; workflowKey: string; status: string; startedAt: string; finishedAt: string | null; errorCode: string | null; errorSummary: string | null };
type DashboardData = { articles: { byStatus: Record<string, number>; published: number; quarantined: number }; ingestion: { collectedLast24h: number; processedLast24h: number; activeSources: number; failedFetchesLast24h: number }; automation: { failedWorkflowsLast24h: number; recentExecutions: WorkflowRun[] }; ai: { costUsdLast24h: string | null; tokensLast24h: number }; newsletter: { confirmedSubscribers: number; deliveryMetrics: null }; shares: { eventsLast7d: number; topArticles: Array<{ article: { title: string } | null; _count: { _all: number } }> }; analytics: { visits: null; searchConsole: null } };
type Envelope<T> = { data: T; error?: { code?: string; message?: string; requestId?: string; details?: unknown } | string };
type NewsletterPanel = { providerConfigured: boolean; subscribers: Record<string, number>; campaigns: Array<{ id: string; name: string; subject: string; status: string; scheduledAt: string | null; sentAt: string | null; createdAt: string; _count: { deliveries: number }; deliveryStatus: Record<string, number> }> };
type View = 'overview' | 'articles' | 'clusters' | 'ingestion' | 'sources' | 'automations' | 'newsletter';
type ArticleForm = Omit<Pick<Article, 'title' | 'subtitle' | 'summary' | 'content'>, 'subtitle' | 'summary'> & { subtitle: string; summary: string; correctionReason: string };

const statusLabels: Record<string, string> = { DRAFT: 'Rascunho', EVALUATING: 'Em avaliação', QUEUED: 'Na fila', QUARANTINED: 'Quarentena', SCHEDULED: 'Agendada', PUBLISHED: 'Publicada', RETRACTED: 'Retirada' };
const viewLabels: Record<View, string> = { overview: 'Visão geral', articles: 'Matérias', clusters: 'Pautas', ingestion: 'Coletas', sources: 'Fontes', automations: 'Automações', newsletter: 'Newsletter' };
const claimClassificationLabels: Record<ClaimClassification, string> = { OFFICIAL: 'Confirmação oficial', INDEPENDENTLY_CORROBORATED: 'Corroborada por fontes independentes', ATTRIBUTED: 'Atribuída a uma fonte', SPECULATIVE: 'Especulativa', CONFLICTING: 'Conflitante', UNVERIFIED: 'Não verificada' };
const evidenceStanceLabels: Record<EvidenceStance, string> = { SUPPORTS: 'Sustenta a afirmação', CONTRADICTS: 'Contradiz a afirmação', MENTIONS: 'Apenas menciona' };

async function adminRequest<T>(path: string, init?: RequestInit): Promise<{ payload: Envelope<T>; etag: string | null }> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`/api/admin/${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers });
  const payload = await response.json().catch(() => ({})) as Envelope<T> & { message?: string };
  if (!response.ok) {
    const message = typeof payload.error === 'object' ? payload.error?.message : payload.error;
    throw new Error(message ?? payload.message ?? `A solicitação falhou (${response.status}).`);
  }
  return { payload, etag: response.headers.get('ETag') };
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Ainda não coletada';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export function AdminDesk() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [view, setView] = useState<View>('overview');
  const [articles, setArticles] = useState<Article[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [reviewCluster, setReviewCluster] = useState<ClusterDetail | null>(null);
  const [claimDrafts, setClaimDrafts] = useState<Record<string, ClaimDraft>>({});
  const [rawItems, setRawItems] = useState<RawItem[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [workflowRuns, setWorkflowRuns] = useState<WorkflowRun[]>([]);
  const [newsletterPanel, setNewsletterPanel] = useState<NewsletterPanel | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [articleEtag, setArticleEtag] = useState<string | null>(null);
  const [scheduledAtLocal, setScheduledAtLocal] = useState('');
  const [form, setForm] = useState<ArticleForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [generatingEditorial, setGeneratingEditorial] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const has = useCallback((permission: string) => Boolean(user?.permissions.includes(permission)), [user]);

  const loadUser = useCallback(async () => {
    try {
      const { payload } = await adminRequest<AdminUser>('auth/me');
      setUser(payload.data);
    } catch {
      setUser(null);
    } finally {
      setAuthReady(true);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const jobs: Promise<void>[] = [];
      if (has('articles:read')) jobs.push(adminRequest<Article[]>('articles?limit=50').then(({ payload }) => setArticles(payload.data)));
      if (has('clusters:read')) jobs.push(adminRequest<Cluster[]>('clusters?limit=50&status=OPEN').then(({ payload }) => setClusters(payload.data)));
      if (has('raw-articles:read')) jobs.push(adminRequest<RawItem[]>('raw-articles?limit=50&status=DISCOVERED').then(({ payload }) => setRawItems(payload.data)));
      if (has('sources:read')) jobs.push(adminRequest<Source[]>('sources?limit=50').then(({ payload }) => setSources(payload.data)));
      if (has('articles:read')) jobs.push(adminRequest<DashboardData>('dashboard').then(({ payload }) => setDashboard(payload.data)));
      if (has('workflows:read')) jobs.push(adminRequest<WorkflowRun[]>('workflow-executions?limit=50').then(({ payload }) => setWorkflowRuns(payload.data)));
      if (has('newsletter:manage')) jobs.push(adminRequest<NewsletterPanel>('newsletter/summary').then(({ payload }) => setNewsletterPanel(payload.data)));
      const outcomes = await Promise.allSettled(jobs);
      const firstError = outcomes.find((item): item is PromiseRejectedResult => item.status === 'rejected');
      if (firstError) setError(errorMessage(firstError.reason));
    } finally {
      setBusy(false);
    }
  }, [has, user]);

  useEffect(() => { void loadUser(); }, [loadUser]);
  useEffect(() => { if (user) void refresh(); }, [user, refresh]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      await adminRequest<{ user: AdminUser; expiresIn: number }>('auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setPassword('');
      await loadUser();
      setNotice('Sessão iniciada.');
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    try { await adminRequest<{ ok: boolean }>('auth/logout', { method: 'POST', body: '{}' }); }
    finally { setUser(null); setSelectedArticle(null); setBusy(false); }
  }

  async function openArticle(article: Article) {
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload, etag } = await adminRequest<Article>(`articles/${article.id}`);
      setSelectedArticle(payload.data);
      setArticleEtag(etag);
      const defaultSchedule = new Date(Date.now() + 60 * 60 * 1000);
      defaultSchedule.setMinutes(defaultSchedule.getMinutes() - defaultSchedule.getTimezoneOffset());
      setScheduledAtLocal(defaultSchedule.toISOString().slice(0, 16));
      setForm({ title: payload.data.title, subtitle: payload.data.subtitle ?? '', summary: payload.data.summary ?? '', content: payload.data.content, correctionReason: '' });
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function saveArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedArticle || !form || !articleEtag) return;
    setBusy(true); setError(''); setNotice('');
    const body: Record<string, string> = { title: form.title, subtitle: form.subtitle, summary: form.summary, content: form.content };
    if (selectedArticle.status === 'PUBLISHED') body.correctionReason = form.correctionReason;
    try {
      const { payload, etag } = await adminRequest<Article>(`articles/${selectedArticle.id}`, { method: 'PATCH', headers: { 'If-Match': articleEtag }, body: JSON.stringify(body) });
      setSelectedArticle(payload.data); setArticleEtag(etag);
      setForm((current) => current ? { ...current, correctionReason: '' } : current);
      setNotice(selectedArticle.status === 'PUBLISHED' ? 'Correção versionada e registrada no histórico.' : 'Rascunho salvo com histórico de versão.');
      await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function publishArticle() {
    if (!selectedArticle) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await adminRequest(`articles/${selectedArticle.id}/publish`, { method: 'POST', headers: { 'Idempotency-Key': `admin-ui:publish:${selectedArticle.id}:${crypto.randomUUID()}` } });
      setNotice('Matéria publicada.'); setSelectedArticle(null); setForm(null); await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function scheduleArticle() {
    if (!selectedArticle || !articleEtag || !scheduledAtLocal) return;
    const scheduledAt = new Date(scheduledAtLocal);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
      setError('Escolha um horário futuro para agendar a matéria.');
      return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      await adminRequest(`articles/${selectedArticle.id}/schedule`, {
        method: 'POST',
        headers: {
          'If-Match': articleEtag,
          'Idempotency-Key': `admin-ui:schedule:${selectedArticle.id}:${crypto.randomUUID()}`,
        },
        body: JSON.stringify({ scheduledAt: scheduledAt.toISOString() }),
      });
      setNotice(`Publicação agendada para ${formatDate(scheduledAt.toISOString())}. O sistema revalidará os critérios editoriais no horário marcado.`);
      setSelectedArticle(null); setForm(null); setArticleEtag(null);
      await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function processPending() {
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload } = await adminRequest<{ processed: number; assigned: number; duplicates: number; quarantined: number }>('raw-articles/process-pending', { method: 'POST', body: JSON.stringify({ limit: 50 }) });
      setNotice(`Lote processado: ${payload.data.processed} itens; ${payload.data.assigned} vinculados a pautas.`);
      await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function processOne(item: RawItem) {
    setBusy(true); setError(''); setNotice('');
    try {
      await adminRequest(`raw-articles/${item.id}/process`, { method: 'POST' });
      setNotice('Item processado e encaminhado para a pauta correspondente.'); await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function fetchSource(source: Source) {
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload } = await adminRequest<{ found: number; status: string }>(`sources/${source.id}/fetch`, { method: 'POST', headers: { 'Idempotency-Key': `admin-ui:fetch:${source.id}:${crypto.randomUUID()}` } });
      setNotice(`Coleta concluída para ${source.name}: ${payload.data.found} itens encontrados.`); await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function setSourceActive(source: Source) {
    if (source.type !== 'RSS') return;
    setBusy(true); setError(''); setNotice('');
    try {
      await adminRequest<Source>(`sources/${source.id}`, {
        method: 'PATCH',
        headers: { 'If-Match': `\"${source.version}\"` },
        body: JSON.stringify({ isActive: !source.isActive }),
      });
      setNotice(`${source.name} ${source.isActive ? 'pausada' : 'ativada'} com registro de auditoria.`);
      await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function createDailyNewsletter() {
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload } = await adminRequest<{ id: string; name: string; status: string; scheduledAt: string; queued?: number; reused: boolean }>('newsletter/daily-run', { method: 'POST', headers: { 'Idempotency-Key': `admin-ui:newsletter:${new Date().toISOString().slice(0, 10)}` } });
      setNotice(payload.data.reused ? 'A edição de hoje já foi criada.' : `Edição criada com ${payload.data.queued ?? 0} destinatários confirmados.`);
      await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function generateDraft(cluster: Cluster) {
    setBusy(true); setError(''); setNotice('A geração com o Gemini pode levar alguns minutos. Aguarde o resultado antes de tentar novamente.');
    try {
      const { payload } = await adminRequest<{ article: { status: string } }>(`clusters/${cluster.id}/generate-draft`, { method: 'POST', headers: { 'Idempotency-Key': `admin-ui:draft:${cluster.id}:${crypto.randomUUID()}` } });
      setNotice(payload.data.article.status === 'SCHEDULED' ? 'Matéria aprovada pelos critérios editoriais; publicação automática iniciada.' : 'Matéria gerada. Ela seguirá para avaliação ou quarentena conforme as evidências e a nota editorial.'); setView('articles'); await refresh();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function generateDraftAfterReview(clusterId: string) {
    setGeneratingEditorial(true);
    setNotice('Revisão salva. A geração editorial está acontecendo em segundo plano; você pode continuar usando a central.');
    try {
      const { payload } = await adminRequest<{ article: { status: string }; reused?: boolean }>(`clusters/${clusterId}/generate-draft`, {
        method: 'POST',
        headers: { 'Idempotency-Key': `admin-ui:auto-draft:${clusterId}:${crypto.randomUUID()}` },
      });
      setNotice(payload.data.article.status === 'SCHEDULED' ? 'Matéria gerada e aprovada; publicação automática iniciada.' : payload.data.reused ? 'A matéria desta pauta já está na fila editorial.' : 'Matéria gerada e encaminhada para avaliação editorial.');
      setView((current) => current === 'clusters' ? 'articles' : current);
      await refresh();
    } catch (reason) {
      setError(errorMessage(reason));
      setNotice('A revisão foi salva. A geração automática falhou; consulte o erro e tente novamente pela pauta.');
    } finally { setGeneratingEditorial(false); }
  }

  async function reviewClaims(cluster: Cluster) {
    if (reviewCluster?.id === cluster.id) {
      setReviewCluster(null);
      setClaimDrafts({});
      return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload } = await adminRequest<ClusterDetail>(`clusters/${cluster.id}`);
      const detail = payload.data;
      setReviewCluster(detail);
      setClaimDrafts(Object.fromEntries(detail.claims.map((claim) => [claim.id, {
        classification: claim.classification,
        stances: Object.fromEntries(detail.rawArticles
          .map(({ rawArticle }) => rawArticle)
          .filter((rawArticle) => rawArticle.status !== 'DUPLICATE')
          .map((rawArticle) => [rawArticle.id, claim.evidence.find((evidence) => evidence.rawArticleId === rawArticle.id)?.stance ?? 'MENTIONS'])),
      }])));
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  async function saveClaimReview(claimId: string) {
    if (!reviewCluster) return;
    const draft = claimDrafts[claimId];
    if (!draft) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const { payload } = await adminRequest<{ classification: ClaimClassification; evidence: Array<{ rawArticleId: string; stance: EvidenceStance }>; reviewNotice: string | null }>(`clusters/${reviewCluster.id}/claims/${claimId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          classification: draft.classification,
          evidence: Object.entries(draft.stances).map(([rawArticleId, stance]) => ({ rawArticleId, stance })),
        }),
      });
      setClaimDrafts((current) => ({ ...current, [claimId]: { ...current[claimId], classification: payload.data.classification } }));
      setReviewCluster((current) => current ? ({ ...current, claims: current.claims.map((claim) => claim.id === claimId ? { ...claim, classification: payload.data.classification, evidence: payload.data.evidence } : claim) }) : current);
      const shouldGenerate = !payload.data.reviewNotice && ['OFFICIAL', 'INDEPENDENTLY_CORROBORATED', 'ATTRIBUTED'].includes(payload.data.classification) && reviewCluster.independentSourceCount >= 2;
      setNotice(payload.data.reviewNotice ?? (shouldGenerate ? 'Revisão salva.' : 'Revisão salva e registrada no histórico editorial.'));
      await refresh();
      if (shouldGenerate) void generateDraftAfterReview(reviewCluster.id);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  const visibleViews = useMemo(() => ([
    ...(has('articles:read') ? ['overview', 'articles'] as View[] : []),
    ...(has('clusters:read') ? ['clusters'] as View[] : []),
    ...(has('raw-articles:read') ? ['ingestion'] as View[] : []),
    ...(has('sources:read') ? ['sources'] as View[] : []),
    ...(has('workflows:read') ? ['automations'] as View[] : []),
    ...(has('newsletter:manage') ? ['newsletter'] as View[] : []),
  ]), [has]);

  if (!authReady) return <main className="admin-shell"><div className="admin-container admin-loading">Abrindo área editorial…</div></main>;

  if (!user) return (
    <main className="admin-shell" id="conteudo">
      <section className="admin-login-card">
        <p className="eyebrow"><span className="red-dot" /> ÁREA RESTRITA</p>
        <h1>Central editorial</h1>
        <p>Entre com o acesso administrativo criado para o Giro Alvinegro.</p>
        {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
        <form onSubmit={login} className="admin-login-form">
          <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <button className="admin-primary-button" disabled={busy}>{busy ? 'Entrando…' : 'Entrar na central'}<span aria-hidden="true">↗</span></button>
        </form>
        <small>A sessão é protegida e expira após 15 minutos.</small>
      </section>
    </main>
  );

  return (
    <main className="admin-shell" id="conteudo">
      <div className="admin-container">
        <header className="admin-topbar">
          <div><p className="eyebrow"><span className="red-dot" /> GIRO ALVINEGRO · ADMINISTRAÇÃO</p><h1>Central editorial</h1></div>
          <div className="admin-user"><span><strong>{user.displayName}</strong><small>{user.roles.join(' · ')}</small></span><button className="admin-quiet-button" onClick={() => void logout()} disabled={busy}>Sair</button></div>
        </header>

        <nav className="admin-tabs" aria-label="Seções da central editorial">
          {visibleViews.map((item) => <button key={item} className={view === item ? 'active' : ''} onClick={() => { setView(item); setSelectedArticle(null); setNotice(''); setError(''); }}>{viewLabels[item]}{item === 'articles' && <span>{articles.length}</span>}{item === 'clusters' && <span>{clusters.length}</span>}{item === 'ingestion' && <span>{rawItems.length}</span>}</button>)}
          <button className="admin-refresh" onClick={() => void refresh()} disabled={busy}>{busy ? 'Atualizando…' : 'Atualizar'}</button>
        </nav>

        {(error || notice) && <div className={`admin-alert ${error ? 'admin-alert-error' : 'admin-alert-success'}`} role={error ? 'alert' : 'status'}>{error || notice}</div>}

        {view === 'overview' && <section className="admin-overview">
          <div className="admin-welcome"><div><p className="eyebrow">OPERAÇÃO DE HOJE</p><h2>Da pauta à publicação, com controle editorial.</h2><p>Revise as fontes, acompanhe as pautas abertas e confira cada rascunho antes de publicar.</p></div><button className="admin-outline-button" onClick={() => setView('clusters')}>Ver pautas abertas <span>→</span></button></div>
          <div className="admin-metrics"><button onClick={() => setView('articles')}><small>MATÉRIAS NO PAINEL</small><strong>{articles.length}</strong><span>abrir fila editorial ↗</span></button><button onClick={() => setView('clusters')}><small>PAUTAS ABERTAS</small><strong>{clusters.length}</strong><span>revisar assuntos ↗</span></button><button onClick={() => setView('ingestion')}><small>ITENS AGUARDANDO</small><strong>{rawItems.length}</strong><span>acompanhar coletas ↗</span></button><button onClick={() => setView('sources')}><small>FONTES ATIVAS</small><strong>{sources.filter((source) => source.isActive).length}</strong><span>ver fontes ↗</span></button></div>
          {dashboard && <>
            <div className="admin-section-title"><div><p className="eyebrow">INDICADORES REAIS · ÚLTIMAS 24H</p><h2>Saúde da operação</h2></div></div>
            <div className="admin-metrics admin-metrics-expanded">
              <div><small>ITENS COLETADOS</small><strong>{dashboard.ingestion.collectedLast24h}</strong></div><div><small>ITENS PROCESSADOS</small><strong>{dashboard.ingestion.processedLast24h}</strong></div><div><small>MATÉRIAS PUBLICADAS</small><strong>{dashboard.articles.published}</strong></div><div><small>EM QUARENTENA</small><strong>{dashboard.articles.quarantined}</strong></div><div><small>FALHAS DE COLETA</small><strong>{dashboard.ingestion.failedFetchesLast24h}</strong></div><div><small>FALHAS DE WORKFLOW</small><strong>{dashboard.automation.failedWorkflowsLast24h}</strong></div><div><small>TOKENS DE IA</small><strong>{dashboard.ai.tokensLast24h.toLocaleString('pt-BR')}</strong></div><div><small>CUSTO IA (USD)</small><strong>{dashboard.ai.costUsdLast24h ?? 'Sem registro'}</strong></div><div><small>ASSINANTES CONFIRMADOS</small><strong>{dashboard.newsletter.confirmedSubscribers}</strong></div><div><small>INTERAÇÕES DE SHARE · 7D</small><strong>{dashboard.shares.eventsLast7d}</strong></div><div><small>VISITAS</small><strong>Configurar analytics</strong></div><div><small>SEARCH CONSOLE</small><strong>Configurar integração</strong></div>
            </div>
            {dashboard.shares.topArticles.length > 0 && <div className="admin-top-shared"><h3>Matérias mais compartilhadas</h3>{dashboard.shares.topArticles.map((item, index) => <p key={`${item.article?.title ?? 'article'}-${index}`}><span>{item.article?.title ?? 'Matéria removida'}</span><strong>{item._count._all}</strong></p>)}</div>}
          </>}
          <div className="admin-section-title"><div><p className="eyebrow">PRÓXIMAS AÇÕES</p><h2>Fila de matérias</h2></div><button className="admin-text-button" onClick={() => setView('articles')}>Abrir todas ↗</button></div>
          <ArticleTable articles={articles.slice(0, 6)} onSelect={(article) => { void openArticle(article); setView('articles'); }} />
        </section>}

        {view === 'articles' && <section className="admin-workspace">
          <div className="admin-section-title"><div><p className="eyebrow">REVISÃO E PUBLICAÇÃO</p><h2>Matérias</h2></div><span className="admin-count">{articles.length} registros</span></div>
          <div className={selectedArticle ? 'admin-article-layout has-selection' : 'admin-article-layout'}>
            <ArticleTable articles={articles} onSelect={(article) => { void openArticle(article); }} selectedId={selectedArticle?.id} />
            {selectedArticle && form && <form className="admin-editor" onSubmit={saveArticle}>
              <div className="admin-editor-head"><div><span className={`admin-status status-${selectedArticle.status.toLowerCase()}`}>{statusLabels[selectedArticle.status] ?? selectedArticle.status}</span><h3>Editar matéria</h3></div><button type="button" className="admin-icon-button" aria-label="Fechar editor" onClick={() => { setSelectedArticle(null); setForm(null); }}>×</button></div>
              <label>Título<input required maxLength={240} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} disabled={!['DRAFT', 'PUBLISHED'].includes(selectedArticle.status)} /></label>
              <label>Subtítulo<input maxLength={2000} value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} disabled={!['DRAFT', 'PUBLISHED'].includes(selectedArticle.status)} /></label>
              <label>Resumo<textarea rows={3} maxLength={3000} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} disabled={!['DRAFT', 'PUBLISHED'].includes(selectedArticle.status)} /></label>
              <label>Texto da matéria<textarea className="admin-content-field" rows={12} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} disabled={!['DRAFT', 'PUBLISHED'].includes(selectedArticle.status)} /></label>
              {selectedArticle.status === 'PUBLISHED' && <label>Motivo da correção<input required minLength={10} maxLength={1000} value={form.correctionReason} onChange={(event) => setForm({ ...form, correctionReason: event.target.value })} placeholder="Explique a correção feita" /></label>}
              {selectedArticle.versions && <details className="admin-history"><summary>Histórico de versões ({selectedArticle.versions.length})</summary>{selectedArticle.versions.map((version) => <p key={version.version}><b>v{version.version}</b> · {version.changeReason} · {formatDate(version.createdAt)}</p>)}</details>}
              <div className="admin-editor-actions">{['DRAFT', 'PUBLISHED'].includes(selectedArticle.status) && <button className="admin-primary-button" disabled={busy || !articleEtag}>{busy ? 'Salvando…' : selectedArticle.status === 'PUBLISHED' ? 'Salvar correção' : 'Salvar rascunho'}</button>}{selectedArticle.status === 'QUEUED' && has('articles:publish') && <div className="admin-schedule-panel"><label htmlFor="article-schedule">Agendar publicação</label><input id="article-schedule" type="datetime-local" required value={scheduledAtLocal} onChange={(event) => setScheduledAtLocal(event.target.value)} disabled={busy} /><small>Horário local deste dispositivo. Nota editorial e fontes independentes serão revalidadas no momento da publicação.</small><div className="admin-schedule-actions"><button type="button" className="admin-outline-button" onClick={() => void scheduleArticle()} disabled={busy || !articleEtag || !scheduledAtLocal}>{busy ? 'Agendando…' : 'Agendar matéria'}</button><button type="button" className="admin-primary-button" onClick={() => void publishArticle()} disabled={busy}>{busy ? 'Validando…' : 'Publicar agora'}</button></div></div>}</div>
              {selectedArticle.status === 'QUEUED' && <p className="admin-gate-note">A API confere a nota editorial mínima e a independência das fontes no momento da publicação.</p>}
            </form>}
          </div>
        </section>}

        {view === 'clusters' && <section className="admin-workspace">
          <div className="admin-section-title"><div><p className="eyebrow">INTELLIGENCE ENGINE</p><h2>Pautas abertas</h2></div><span className="admin-count">{clusters.length} pautas</span></div>
          {clusters.length === 0 ? <EmptyPanel title="Nenhuma pauta aberta" text="Quando as fontes trouxerem assuntos novos, eles aparecerão aqui para revisão." /> : <div className="admin-card-list">{clusters.map((cluster) => {
            const hasEnoughSources = cluster.independentSourceCount >= 2;
            const expanded = reviewCluster?.id === cluster.id;
            return <div className="admin-cluster-item" key={cluster.id}>
              <article className="admin-list-card">
                <div><span className="admin-overline">{cluster.topicKey ?? 'PAUTA'} · {cluster._count.rawArticles} itens · {cluster._count.claims} alegações · {cluster.independentSourceCount} fontes independentes</span><h3>{cluster.subject}</h3><small>Atualizada em {formatDate(cluster.lastUpdatedAt)}</small>{!hasEnoughSources && <p className="admin-gate-note">O rascunho exige 2 fontes independentes. Esta pauta tem {cluster.independentSourceCount}; colete e processe outra fonte para continuar.</p>}</div>
                <div className="admin-cluster-actions">
                  {has('claims:review') && <button className="admin-outline-button" onClick={() => void reviewClaims(cluster)} disabled={busy}>{expanded ? 'Fechar revisão' : 'Revisar alegações'}</button>}
                  {has('articles:write') && <button className="admin-primary-button" onClick={() => void generateDraft(cluster)} disabled={busy || !hasEnoughSources}>{busy ? 'Aguarde…' : hasEnoughSources ? 'Gerar rascunho ↗' : 'Aguardando outra fonte'}</button>}
                </div>
              </article>
              {expanded && reviewCluster && <section className="admin-claim-review" aria-label={`Revisão editorial: ${cluster.subject}`}>
                <p className="admin-gate-note">Abra e confira cada matéria original. Marque como favorável somente a fonte que realmente sustenta a afirmação; a classificação será auditada. Use “Corroborada por fontes independentes” quando duas fontes jornalísticas independentes confirmarem o fato. “Confirmação oficial” exige evidência de uma fonte oficial, como o clube ou a federação.</p>
                {reviewCluster.claims.length === 0 ? <p className="admin-gate-note">Esta pauta ainda não tem afirmações para revisar.</p> : reviewCluster.claims.map((claim) => {
                  const draft = claimDrafts[claim.id];
                  return <article className="admin-claim-card" key={claim.id}>
                    <div className="admin-claim-card-head"><div><span className="admin-overline">AFIRMAÇÃO · {claimClassificationLabels[draft?.classification ?? claim.classification]}</span><h4>{claim.text}</h4></div><label>Classificação<select value={draft?.classification ?? claim.classification} disabled={busy} onChange={(event) => setClaimDrafts((current) => ({ ...current, [claim.id]: { ...current[claim.id], classification: event.target.value as ClaimClassification } }))}>{Object.entries(claimClassificationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
                    <div className="admin-evidence-list">{reviewCluster.rawArticles.filter(({ rawArticle }) => rawArticle.status !== 'DUPLICATE').map(({ rawArticle }) => <div className="admin-evidence-row" key={rawArticle.id}>
                      <div><a href={rawArticle.sourceUrl} target="_blank" rel="noreferrer">{rawArticle.source.name}: {rawArticle.title} ↗</a>{rawArticle.contentExcerpt && <p>{rawArticle.contentExcerpt}</p>}</div>
                      <label>Leitura da evidência<select value={draft?.stances[rawArticle.id] ?? 'MENTIONS'} disabled={busy} onChange={(event) => setClaimDrafts((current) => ({ ...current, [claim.id]: { ...current[claim.id], stances: { ...current[claim.id].stances, [rawArticle.id]: event.target.value as EvidenceStance } } }))}>{Object.entries(evidenceStanceLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                    </div>)}</div>
                    <button className="admin-outline-button" onClick={() => void saveClaimReview(claim.id)} disabled={busy || generatingEditorial}>{busy ? 'Salvando revisão…' : generatingEditorial ? 'Gerando matéria…' : 'Salvar revisão'}</button>
                  </article>;
                })}
              </section>}
            </div>;
          })}</div>}
        </section>}

        {view === 'ingestion' && <section className="admin-workspace">
          <div className="admin-section-title"><div><p className="eyebrow">MONITORAMENTO DE FONTES</p><h2>Itens descobertos</h2></div>{has('raw-articles:process') && <button className="admin-primary-button admin-button-compact" onClick={() => void processPending()} disabled={busy}>{busy ? 'Processando…' : 'Processar lote de 50'}</button>}</div>
          {rawItems.length === 0 ? <EmptyPanel title="Caixa de entrada limpa" text="Novos itens encontrados nos feeds serão agrupados automaticamente." /> : <div className="admin-card-list">{rawItems.map((item) => <article className="admin-list-card admin-raw-card" key={item.id}><div><span className="admin-overline">{item.source.name} · COLETADO {formatDate(item.fetchedAt)}</span><h3><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.title} ↗</a></h3>{item.contentExcerpt && <p>{item.contentExcerpt}</p>}</div>{has('raw-articles:process') && <button className="admin-outline-button" onClick={() => void processOne(item)} disabled={busy}>Processar item</button>}</article>)}</div>}
        </section>}

        {view === 'sources' && <section className="admin-workspace">
          <div className="admin-section-title"><div><p className="eyebrow">MONITORAMENTO</p><h2>Fontes cadastradas</h2></div><span className="admin-count">{sources.length} fontes</span></div>
          {sources.length === 0 ? <EmptyPanel title="Nenhuma fonte cadastrada" text="Cadastre um feed RSS permitido para iniciar o monitoramento." /> : <div className="admin-card-list">{sources.map((source) => <article className="admin-list-card" key={source.id}><div><span className="admin-overline">{source.type} · {source.isActive ? 'ATIVA' : 'PAUSADA'}</span><h3>{source.name}</h3><p><a href={source.baseUrl} target="_blank" rel="noreferrer">{source.baseUrl} ↗</a></p><small>Intervalo: {source.fetchIntervalMinutes} min · Última coleta: {formatDate(source.lastFetchedAt)}</small></div><div className="admin-card-actions">{source.type === 'RSS' && has('sources:write') && <button className="admin-outline-button" onClick={() => void setSourceActive(source)} disabled={busy}>{source.isActive ? 'Pausar fonte' : 'Ativar fonte'}</button>}{source.isActive && has('sources:fetch') && <button className="admin-outline-button" onClick={() => void fetchSource(source)} disabled={busy}>{busy ? 'Coletando…' : 'Coletar agora'}</button>}</div></article>)}</div>}
        </section>}

        {view === 'automations' && <section className="admin-workspace"><div className="admin-section-title"><div><p className="eyebrow">ORQUESTRAÇÃO · N8N</p><h2>Execuções registradas</h2></div><span className="admin-count">{workflowRuns.length} execuções</span></div>{workflowRuns.length ? <div className="admin-card-list">{workflowRuns.map((run) => <article className="admin-list-card" key={run.id}><div><span className="admin-overline">{run.workflowKey} · {run.status}</span><h3>Início: {formatDate(run.startedAt)}</h3>{run.finishedAt && <p>Fim: {formatDate(run.finishedAt)}</p>}{run.errorCode && <p className="admin-gate-note">{run.errorCode}{run.errorSummary ? ` · ${run.errorSummary}` : ''}</p>}</div></article>)}</div> : <EmptyPanel title="Nenhuma execução integrada" text="WF01 pode continuar sendo consultado no histórico do n8n; a ligação automática desse histórico com a API ainda precisa ser configurada." />}</section>}

        {view === 'newsletter' && <section className="admin-workspace">
          <div className="admin-section-title"><div><p className="eyebrow">RESUMO DO TIMÃO · 07H30</p><h2>Newsletter diária</h2></div><button className="admin-primary-button" onClick={() => void createDailyNewsletter()} disabled={busy || !newsletterPanel?.providerConfigured}>{busy ? 'Montando…' : 'Gerar edição de hoje'}</button></div>
          {newsletterPanel && <>
            <div className="admin-metrics admin-newsletter-metrics"><div><small>CONFIRMADOS</small><strong>{newsletterPanel.subscribers.CONFIRMED ?? 0}</strong></div><div><small>PENDENTES</small><strong>{newsletterPanel.subscribers.PENDING ?? 0}</strong></div><div><small>CANCELADOS</small><strong>{newsletterPanel.subscribers.UNSUBSCRIBED ?? 0}</strong></div><div><small>PROVEDOR</small><strong>{newsletterPanel.providerConfigured ? 'Configurado' : 'Pendente'}</strong></div></div>
            {!newsletterPanel.providerConfigured && <p className="admin-gate-note">Configure RESEND_API_KEY e NEWSLETTER_FROM_EMAIL no ambiente seguro e valide o domínio remetente no provedor. Inscrições não serão ativadas sem confirmação por e-mail.</p>}
            <div className="admin-section-title"><div><p className="eyebrow">HISTÓRICO</p><h2>Edições e entregas</h2></div></div>
            {newsletterPanel.campaigns.length ? <div className="admin-card-list">{newsletterPanel.campaigns.map((campaign) => <article className="admin-list-card" key={campaign.id}><div><span className="admin-overline">{campaign.status} · {formatDate(campaign.sentAt ?? campaign.scheduledAt ?? campaign.createdAt)}</span><h3>{campaign.name}</h3><p>{campaign._count.deliveries} destinatários · {Object.entries(campaign.deliveryStatus).map(([status, count]) => `${status}: ${count}`).join(' · ') || 'Sem envios'}</p></div></article>)}</div> : <EmptyPanel title="Nenhuma edição criada" text="WF10 prepara a edição diária com até cinco matérias publicadas e registra o resultado de cada entrega." />}
          </>}
        </section>}
      </div>
    </main>
  );
}

function ArticleTable({ articles, onSelect, selectedId }: { articles: Article[]; onSelect: (article: Article) => void; selectedId?: string }) {
  if (!articles.length) return <EmptyPanel title="Nenhuma matéria nesta lista" text="Rascunhos gerados e matérias em revisão aparecerão aqui." />;
  return <div className="admin-article-list">{articles.map((article) => <button key={article.id} className={`admin-article-row ${selectedId === article.id ? 'selected' : ''}`} onClick={() => onSelect(article)}><span className={`admin-status status-${article.status.toLowerCase()}`}>{statusLabels[article.status] ?? article.status}</span><strong>{article.title}</strong><span>{article.category?.name ?? 'Sem editoria'} · {formatDate(article.publishedAt ?? article.scheduledAt ?? article.createdAt)}</span><i aria-hidden="true">↗</i></button>)}</div>;
}

function EmptyPanel({ title, text }: { title: string; text: string }) {
  return <div className="admin-empty"><span aria-hidden="true">GA<span>.</span></span><h3>{title}</h3><p>{text}</p></div>;
}
