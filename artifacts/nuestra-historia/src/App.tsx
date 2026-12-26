import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import {
  ArrowRight, BookOpen, CalendarDays, Camera, Check, ChevronRight, CircleHelp,
  Clock3, FileText, KeyRound, Leaf, LockKeyhole, LogOut, Menu, ShieldCheck,
  Sprout, TreeDeciduous, Users, X, Plus, Pencil, Trash2, UserRound, AlertCircle, Bell,
} from 'lucide-react';
import {
  getGetCurrentUserQueryKey, getListFamilyAccountsQueryKey,
  useCreateFamilyAccount, useDeleteFamilyAccount, useGetAuthStatus, useGetCurrentUser,
  useListFamilyAccounts, useLogin, useLogout, useSetupAdmin, useUpdateFamilyAccount,
} from '@workspace/api-client-react';
import type { FamilyAccount } from '@workspace/api-client-react';
import FamilyPushPrompt from './components/FamilyPushPrompt';

const queryClient = new QueryClient();

function Brand({ dark = false }: { dark?: boolean }) {
  return <Link href="/" className={`brand ${dark ? 'brand-dark' : ''}`} aria-label="Nuestra Historia, inicio">
    <span className="brand-mark"><Leaf size={20} strokeWidth={1.8} /></span>
    <span className="brand-name">Nuestra <b>Historia</b></span>
  </Link>;
}

function Header() {
  const { data: status } = useGetAuthStatus();
  return <header className="public-header wrap">
    <Brand />
    <nav className="public-nav" aria-label="Navegación principal">
      <Link href="/ingresar" className="nav-text">Ingresar</Link>
      {status && (!status.ready || status.setupRequired) && <Link href="/configurar" className="btn btn-primary nav-cta">Preparar espacio <ArrowRight size={16} /></Link>}
    </nav>
  </header>;
}

function Home() {
  const current = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
    },
  });

  const { data: status, isLoading, isError, refetch } = useGetAuthStatus();

  if (current.isLoading) return <LoadingPage />;
  if (current.data) return <Redirect to="/familia" />;

  return <main className="home-page paper-grain">
    <Header />
    <section className="hero wrap page-enter">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> UN LUGAR SOLO PARA LOS NUESTROS</div>
        <h1 className="serif">Lo que somos,<br /><em>lo guardamos</em><br />juntos.</h1>
        <p className="hero-lede">Un espacio privado para reunir recuerdos, fotografías, fechas y las historias que hacen familia.</p>
        <div className="hero-actions">
          <Link href="/ingresar" className="btn btn-primary">Entrar a nuestro espacio <ArrowRight size={17} /></Link>
          {status && (!status.ready || status.setupRequired) && <Link href="/configurar" className="text-link">Preparar por primera vez <ChevronRight size={15} /></Link>}
        </div>
        {isLoading && <p className="service-note">Comprobando el estado del espacio…</p>}
        {isError && <button className="service-note service-error" onClick={() => refetch()}><AlertCircle size={15} /> No pudimos comprobar la configuración. Reintentar</button>}
        {status && !status.ready && <div className="setup-callout" role="status">El acceso familiar todavía necesita configuración. <Link href="/configurar" className="inline-link">Ver los pasos</Link></div>}
        <div className="privacy-note"><LockKeyhole size={15} /> Un espacio privado, compartido solo con la familia.</div>
      </div>
      <div className="hero-art" aria-label="Ilustración de ramas que se encuentran en un árbol" role="img">
        <div className="art-sun" />
        <div className="art-ring ring-one" /><div className="art-ring ring-two" />
        <svg className="tree-art" viewBox="0 0 520 500" fill="none" aria-hidden="true">
          <path d="M258 451C258 357 263 276 261 156M260 319C217 267 163 239 108 206M261 286C318 232 355 176 394 113M260 224C235 178 209 133 184 91M261 356C315 324 353 295 415 271" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
          <path d="M261 395C221 377 194 349 177 318M261 259C299 253 327 238 347 213M236 188C204 193 182 183 162 162M363 158C342 147 329 127 329 105M141 226C125 219 108 218 91 223M412 273C430 266 445 254 455 239" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
          <path d="M105 204c-24-8-36-31-27-49 21 2 38 17 39 38M183 90c-4-25 12-44 33-45 10 19 4 42-16 54M393 112c8-23 32-33 49-21-4 21-22 35-43 33M415 270c18-16 42-16 55 0-10 20-32 27-51 16M177 318c-23-10-33-34-20-51 21 5 35 24 31 44M347 213c11-21 35-28 51-13-7 21-28 32-48 25M164 162c-21-12-28-36-12-51 20 7 32 28 24 48" fill="currentColor" opacity=".76"/>
          <circle cx="92" cy="156" r="14" fill="#d68e70"/><circle cx="216" cy="46" r="12" fill="#d68e70"/><circle cx="442" cy="90" r="14" fill="#d68e70"/><circle cx="470" cy="269" r="12" fill="#d68e70"/><circle cx="156" cy="267" r="13" fill="#d68e70"/>
          <path d="M185 452h154" stroke="#d2a77e" strokeWidth="4" strokeLinecap="round"/>
        </svg>
        <span className="art-caption">Cada rama guarda una parte.</span>
      </div>
    </section>
    <section className="welcome-strip">
      <div className="wrap strip-content"><span>UN ESPACIO PARA</span><i /><b>Recordar</b><i /><b>Compartir</b><i /><b>Permanecer</b></div>
    </section>
    <section className="home-intro wrap">
      <div className="intro-head"><span className="eyebrow">UN PUNTO DE ENCUENTRO</span><h2 className="serif">Una historia común,<br />hecha de muchas voces.</h2></div>
      <p>Hay cosas que merecen quedarse cerca. Aquí la familia podrá reunirlas con calma, en un lugar propio y accesible para quienes forman parte de él.</p>
    </section>
    <footer className="home-footer wrap"><Brand /><span>Un espacio para estar cerca, incluso a la distancia.</span></footer>
  </main>;
}


function AuthPage({ mode }: { mode: 'login' | 'setup' }) {
  const isSetup = mode === 'setup';
  const [, setLocation] = useLocation();
  const client = useQueryClient();
  const status = useGetAuthStatus();
  const login = useLogin();
  const setup = useSetupAdmin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const pending = login.isPending || setup.isPending;
  const submit = (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('');
    if (isSetup) {
      setup.mutate({ data: { setupToken: token, username: username.trim(), password } }, {
        onSuccess: async () => {
          client.clear();
          setLocation('/familia');
        },
        onError: (e) => setError(errorText(e, 'No se pudo completar la configuración. Revisa los datos y vuelve a intentarlo.')),
      });
    } else {
      login.mutate({ data: { username: username.trim(), password } }, {
        onSuccess: async () => {
          client.clear();
          setLocation('/familia');
        },
        onError: (e) => setError(errorText(e, 'No pudimos iniciar sesión. Comprueba el usuario y la contraseña.')),
      });
    }
  };
  const authUnconfigured = isSetup && !status.isLoading && !status.isError && !status.data?.ready;
  const missingConfiguration = status.data?.missingConfiguration ?? [];
  return <main className="auth-layout paper-grain">
    <aside className="auth-side">
      <Brand dark />
      <div className="auth-side-content">
        <span className="eyebrow light"><span className="eyebrow-line" /> NUESTRA HISTORIA</span>
        <h1 className="serif">{isSetup ? <>Todo empieza<br />con un primer<br /><em>cuidado.</em></> : <>Lo importante<br />siempre encuentra<br /><em>su lugar.</em></>}</h1>
        <p>{isSetup ? 'Prepara la cuenta que cuidará este espacio familiar.' : 'Un espacio privado, compartido con quienes forman parte de tu historia.'}</p>
      </div>
      <span className="side-foot">Privado por naturaleza <Leaf size={14} /></span>
      <div className="auth-ornament" aria-hidden="true"><TreeDeciduous /></div>
    </aside>
    <section className="auth-main">
      <div className="auth-top"><Link href="/" className="back-link">← Volver al inicio</Link><Brand /></div>
      <div className="auth-card page-enter">
        <div className="auth-icon">{isSetup ? <Sprout /> : <KeyRound />}</div>
        <span className="eyebrow">{isSetup ? 'PRIMER PASO' : 'ACCESO FAMILIAR'}</span>
        <h2 className="serif">{isSetup ? 'Preparar el espacio' : 'Qué bueno tenerte aquí.'}</h2>
        <p className="auth-desc">{isSetup ? 'Crea la primera cuenta de administración para empezar.' : 'Ingresa con el usuario y la contraseña que te compartió la familia.'}</p>
        {!isSetup && !status.isLoading && !status.isError && !status.data?.ready ? <div className="notice" role="status"><CircleHelp size={19} /><div><b>El acceso todavía no está activado.</b><p>La persona responsable del proyecto debe completar la configuración inicial antes de que la familia pueda ingresar. <Link href="/configurar" className="inline-link">Ver los pasos</Link></p></div></div> :
        isSetup && authUnconfigured ? <div className="notice" role="status"><CircleHelp size={19} /><div><b>La configuración todavía no está disponible.</b><p>En Replit, abre <strong>Tools → Secrets</strong> y añade los valores que faltan. No los compartas en este formulario ni en el chat.</p><ul className="setup-instructions">{missingConfiguration.map((key) => <li key={key}>{key === 'ADMIN_SETUP_TOKEN' ? <><code>ADMIN_SETUP_TOKEN</code>: valor aleatorio de al menos 32 caracteres. Después reinicia <strong>API Server</strong> y vuelve aquí para crear la primera cuenta de administración.</> : <><code>SESSION_SECRET</code>: valor aleatorio de al menos 32 caracteres, distinto del token de configuración. Después reinicia <strong>API Server</strong>.</>}</li>)}</ul></div></div> :
        isSetup && status.isError ? <div className="notice notice-error" role="alert">{errorText(status.error, 'No pudimos verificar la configuración. Comprueba que API Server esté activo, que PostgreSQL esté disponible y que DATABASE_URL esté configurada.')}</div> :
        isSetup && status.isLoading ? <div className="skeleton-block" aria-label="Comprobando configuración" /> :
        isSetup && !status.data?.setupRequired ? <div className="notice" role="status"><ShieldCheck size={19} /><div>La configuración inicial ya se completó. <Link href="/ingresar" className="inline-link">Ve a ingresar.</Link></div></div> :
        <form onSubmit={submit} className="auth-form">
          {isSetup && <label>Token de configuración<input className="field" type="password" value={token} onChange={e => setToken(e.target.value)} autoComplete="off" required aria-describedby="token-help" data-testid="input-setup-token" /><small id="token-help">Lo proporciona la persona propietaria del servidor. No es una contraseña familiar.</small></label>}
          <label>Nombre de usuario<input className="field" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]+" required data-testid="input-username" /></label>
          <label>Contraseña<input className="field" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={isSetup ? 'new-password' : 'current-password'} minLength={isSetup ? 12 : 1} maxLength={128} required data-testid="input-password" />{isSetup && <small>Al menos 12 caracteres.</small>}</label>
          {error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}</div>}
          {message && <div className="form-success" role="status">{message}</div>}
          <button className="btn btn-primary auth-submit" type="submit" disabled={pending || (isSetup && !!status.data && !status.data.setupRequired)} data-testid="button-submit-auth">{pending ? 'Un momento…' : isSetup ? 'Crear cuenta de administración' : 'Ingresar'} <ArrowRight size={17} /></button>
        </form>}
        {!isSetup && status.data?.setupRequired && <div className="setup-callout">Este espacio aún no tiene administrador. <Link href="/configurar" className="inline-link">Preparar la primera cuenta</Link></div>}
        <div className="auth-security"><LockKeyhole size={14} /> Acceso privado con cuenta familiar</div>
      </div>
      <footer className="auth-footer">Nuestra Historia <span>·</span> Un espacio compartido con cuidado</footer>
    </section>
  </main>;
}

function errorText(_error: unknown, fallback: string) {
  if (typeof _error === 'object' && _error !== null && 'data' in _error) {
    const data = (_error as { data?: unknown }).data;
    if (typeof data === 'object' && data !== null && 'error' in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === 'string' && message.trim()) return message;
    }
  }
  return fallback;
}

function NotFound() {
  return <main className="center-page paper-grain"><Brand /><div className="empty-icon"><CircleHelp /></div><span className="eyebrow">PÁGINA NO DISPONIBLE</span><h1 className="serif">No encontramos este lugar.</h1><p className="error-copy">Puede que la dirección haya cambiado.</p><Link href="/" className="btn btn-primary">Volver al inicio <ArrowRight size={16} /></Link></main>;
}

const moduleRoutes = [
  { path: '/historias', title: 'Historias', description: 'Palabras, relatos y recuerdos compartidos.', icon: BookOpen, module: 'stories' },
  { path: '/fotos', title: 'Fotos', description: 'Nuestra galería privada de fotografías familiares.', icon: Camera, module: 'photos' },
  { path: '/fechas', title: 'Fechas', description: 'Cumpleaños, aniversarios y fechas que queremos recordar.', icon: CalendarDays, module: 'events' },
  { path: '/diccionario', title: 'Diccionario familiar', description: 'Palabras y expresiones que forman parte de nuestra historia.', icon: BookOpen, module: 'dictionary' },
  { path: '/arbol', title: 'Árbol familiar', description: 'Personas, generaciones y vínculos que nos unen.', icon: TreeDeciduous, module: 'people' },
];

const navItems = [
  { href: '/familia', label: 'Inicio familiar', icon: Sprout },
  { href: '/historias', label: 'Historias', icon: BookOpen },
  { href: '/fotos', label: 'Fotos', icon: Camera },
  { href: '/fechas', label: 'Fechas', icon: CalendarDays },
  { href: '/actualizaciones', label: 'Actualizaciones', icon: Bell },
  { href: '/diccionario', label: 'Diccionario familiar', icon: BookOpen },
];

function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const current = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), retry: false } });
  if (current.isLoading) return <LoadingPage />;
  if (current.isError || !current.data) return <Redirect to="/ingresar" />;
  if (admin && current.data.role !== 'admin') return <AccessDenied />;
  return <>{children}</>;
}

function LoadingPage() {
  return <main className="loading-page" aria-label="Cargando"><Brand /><div className="loading-skeleton" /><div className="loading-skeleton short" /></main>;
}

function AccessDenied() {
  return <div className="center-page"><div className="empty-icon"><ShieldCheck /></div><h1 className="serif">Este espacio es solo para administración.</h1><Link href="/familia" className="btn btn-primary">Volver al inicio familiar</Link></div>;
}

function FamilyShell({ children, currentTitle }: { children: ReactNode; currentTitle: string }) {
  const [location, setLocation] = useLocation();
  const client = useQueryClient();
  const user = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), retry: false } });
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  const signOut = () => logout.mutate(undefined, { onSuccess: async () => {
    client.clear(); setLocation('/');
  } });
  const sidebar = <><div className="side-brand"><Brand dark /></div><div className="sidebar-label">ESPACIO FAMILIAR</div><nav className="side-nav" aria-label="Secciones familiares">{navItems.map(item => {
    const Icon = item.icon; return <Link key={item.href} href={item.href} className={`nav-link ${location === item.href ? 'active' : ''} ${item.href === '/actualizaciones' ? 'updates-nav-link' : ''}`} onClick={() => setMobileOpen(false)}><Icon size={18} /><span>{item.label}</span>{location === item.href && <span className="nav-dot" />}</Link>;
  })}</nav><div className="sidebar-bottom">{user.data?.role === 'admin' && <Link href="/administracion" className={`nav-link ${location === '/administracion' ? 'active' : ''}`}><Users size={18} /><span>Administración</span></Link>}<div className="sidebar-user"><span className="user-avatar"><UserRound size={17} /></span><span className="user-info"><b>{user.data?.username}</b><small>{user.data?.role === 'admin' ? 'Administración' : 'Familia'}</small></span><button className="icon-button sidebar-logout" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={signOut} disabled={logout.isPending}><LogOut size={17} /></button></div></div></>;
  return <div className="app-shell">
    <aside className="sidebar">{sidebar}</aside>
    {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)}><aside className="sidebar mobile-sidebar" onClick={e => e.stopPropagation()}><button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú"><X /></button>{sidebar}</aside></div>}
    <main className="shell-main">
      {user.data?.id && <FamilyPushPrompt accountId={user.data.id} />}
      <header className="shell-topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Abrir menú"><Menu /></button><div className="crumb"><span>Espacio familiar</span><ChevronRight size={14} /><b>{currentTitle}</b></div><div className="topbar-right"><span className="privacy-pill"><LockKeyhole size={13} /> Privado</span><span className="top-avatar">{user.data?.username?.slice(0,1).toUpperCase()}</span></div></header>{children}<footer className="shell-footer"><span>Una historia compartida, cuidada entre todos.</span><Leaf size={15} /></footer></main>
  </div>;
}

function FamilyHome() {
  const user = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), retry: false } });
  return <FamilyShell currentTitle="Inicio"><div className="content-area page-enter">
    <div className="welcome-banner"><div><span className="eyebrow">QUÉ BUENO TENERTE AQUÍ</span><h1 className="serif">Este espacio también<br />es tuyo.</h1><p>Hola, {user.data?.username}. Aquí empieza nuestra historia compartida.</p></div><div className="banner-art"><Sprout size={104} strokeWidth={1} /></div></div>
    <div className="section-heading"><div><span className="eyebrow">UN LUGAR PARA CADA RECUERDO</span><h2 className="serif">Lo que iremos reuniendo</h2></div><span className="small-note">Cada aporte construye nuestra memoria.</span></div>
    <div className="module-grid">{moduleRoutes.filter(mod => mod.path !== '/arbol').map((mod, i) => { const Icon = mod.icon; return <Link href={mod.path} className={`module-card module-${i}`} key={mod.path}><span className="module-icon"><Icon size={22} /></span><span className="module-title">{mod.title}</span><span className="module-description">{mod.description}</span><span className="module-status">ABRIR MÓDULO <ArrowRight size={14} /></span></Link>; })}</div>
    <div className="gentle-note"><span className="note-icon"><FileText size={19} /></span><p><b>Entre todos.</b> Cada familiar puede aportar recuerdos y datos. La administración cuida el espacio.</p></div>
  </div></FamilyShell>;
}

type ContentItem = Record<string, unknown> & { id: string; created_by?: string };

const moduleFields: Record<string, { key: string; label: string; type?: string; required?: boolean; multiline?: boolean; options?: { value: string; label: string }[] }[]> = {
  stories: [{ key: 'title', label: 'Título', required: true }, { key: 'content', label: 'Historia', required: true, multiline: true }, { key: 'event_date', label: 'Fecha del recuerdo', type: 'date' }],
  photos: [{ key: 'title', label: 'Título o descripción breve', required: true }, { key: 'description', label: 'Descripción', multiline: true }],
  events: [{ key: 'title', label: 'Nombre del acontecimiento', required: true }, { key: 'description', label: 'Detalles', multiline: true }, { key: 'event_date', label: 'Fecha', type: 'date', required: true }, { key: 'event_type', label: 'Tipo de acontecimiento', options: [{value:'birthday',label:'Cumpleaños'},{value:'anniversary',label:'Aniversario'},{value:'memorial',label:'Conmemoración'},{value:'other',label:'Otro'}] }],
  people: [{ key: 'full_name', label: 'Nombre completo', required: true }, { key: 'birth_date', label: 'Fecha de nacimiento', type: 'date' }, { key: 'death_date', label: 'Fecha de fallecimiento', type: 'date' }, { key: 'notes', label: 'Notas familiares', multiline: true }],
};
function displayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '';
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${text.slice(0,10)}T00:00:00Z`));
  return text;
}


function buildFamilyGenerations(
  people: ContentItem[],
  relationships: ContentItem[],
) {
  const parents = new Map<string, string[]>();

  people.forEach(person => parents.set(person.id, []));

  relationships.forEach(rel => {
    const personId = String(rel.person_id || '');
    const relatedId = String(rel.related_person_id || '');
    const type = String(rel.relationship_type || '');

    if (type === 'parent' && parents.has(relatedId)) {
      parents.get(relatedId)!.push(personId);
    }

    if (type === 'child' && parents.has(personId)) {
      parents.get(personId)!.push(relatedId);
    }
  });

  const generations = new Map<string, number>();
  const maxPasses = people.length + 1;

  // Las personas sin padres registrados comienzan en la primera generación.
  people.forEach(person => {
    if ((parents.get(person.id) || []).length === 0) {
      generations.set(person.id, 0);
    }
  });

  // Calcula la generación a partir de los parentescos registrados.
  for (let pass = 0; pass < maxPasses; pass++) {
    let changed = false;

    people.forEach(person => {
      const parentLevels = (parents.get(person.id) || [])
        .map(id => generations.get(id))
        .filter((level): level is number => level !== undefined);

      if (parentLevels.length > 0) {
        const nextLevel = Math.max(...parentLevels) + 1;

        if (generations.get(person.id) !== nextLevel) {
          generations.set(person.id, nextLevel);
          changed = true;
        }
      }
    });

    if (!changed) break;
  }

  // Evita dejar fuera personas sin parentescos o con vínculos incompletos.
  people.forEach(person => {
    if (!generations.has(person.id)) {
      generations.set(person.id, 0);
    }
  });

  const grouped = new Map<number, ContentItem[]>();

  people.forEach(person => {
    const level = generations.get(person.id) || 0;
    if (!grouped.has(level)) grouped.set(level, []);
    grouped.get(level)!.push(person);
  });

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a - b)
    .map(([level, members]) => ({ level, members }));
}

function getSpouseNames(
  person: ContentItem,
  people: ContentItem[],
  relationships: ContentItem[],
) {
  const spouseIds = relationships
    .filter(rel =>
      rel.relationship_type === 'spouse' &&
      (rel.person_id === person.id || rel.related_person_id === person.id)
    )
    .map(rel =>
      rel.person_id === person.id ? rel.related_person_id : rel.person_id
    );

  return people
    .filter(p => spouseIds.includes(p.id))
    .map(p => String(p.full_name || ''));
}


function FamilyModule({ path }: { path: string }) {
  const mod = moduleRoutes.find(item => item.path === path)!;
  const moduleKey = mod.module;
  const [items, setItems] = useState<ContentItem[]>([]);
  const [relationships, setRelationships] = useState<ContentItem[]>([]);
  const [relationshipForm, setRelationshipForm] = useState({ person_id: '', related_person_id: '', relationship_type: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [user, setUser] = useState<{ id: string; role: string } | null>(null);
  const fields = moduleFields[moduleKey];
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [response, who] = await Promise.all([fetch(`/api/family-content/${moduleKey}`, { credentials: 'include' }), fetch('/api/auth/me', { credentials: 'include' })]);
      if (!response.ok) throw new Error('No pudimos cargar la información. Vuelve a intentarlo.');
      const data = await response.json(); setItems(Array.isArray(data.items) ? data.items : []);
      if (moduleKey === 'people') { const relResponse = await fetch('/api/family-content/relationships', { credentials: 'include' }); if (relResponse.ok) { const relData = await relResponse.json(); setRelationships(Array.isArray(relData.items) ? relData.items : []); } }
      if (who.ok) { const u = await who.json(); setUser(u); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Ocurrió un error.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [moduleKey]);
  const beginAdd = () => { setEditing(null); setValues({}); setSelectedPhoto(null); setFormOpen(true); setNotice(''); };
  const beginEdit = (item: ContentItem) => { setEditing(item); const next: Record<string, string> = {}; fields.forEach(f => { const v = item[f.key]; next[f.key] = v ? String(v).slice(0,10) : ''; }); setValues(next); setFormOpen(true); setNotice(''); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const payload: Record<string, string> = { ...values };
      if (moduleKey === 'photos' && !editing) { if (!selectedPhoto) throw new Error('Selecciona una fotografía.'); const imageData = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('No se pudo leer la fotografía.')); reader.readAsDataURL(selectedPhoto); }); payload.image_data = imageData; payload.mime_type = selectedPhoto.type; }
      const response = await fetch(editing ? `/api/family-content/${moduleKey}/${editing.id}` : `/api/family-content/${moduleKey}`, { method: editing ? 'PATCH' : 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.error || 'No se pudo guardar.');
      setFormOpen(false); setNotice(editing ? 'Los cambios se guardaron.' : 'Tu aporte se guardó.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };
  const saveRelationship = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    try {
      const response = await fetch('/api/family-content/relationships', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(relationshipForm) });
      const data = await response.json(); if (!response.ok) throw new Error(data?.error || 'No se pudo guardar el parentesco.');
      setRelationshipForm({ person_id: '', related_person_id: '', relationship_type: '' }); setNotice('El vínculo familiar se guardó.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar el vínculo.'); }
  };
  const remove = async (item: ContentItem) => {
    if (!window.confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
    try { const response = await fetch(`/api/family-content/${moduleKey}/${item.id}`, { method: 'DELETE', credentials: 'include' }); if (!response.ok) throw new Error('No se pudo eliminar.'); setNotice('El registro se eliminó.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar.'); }
  };
  const editable = (item: ContentItem) => user?.role === 'admin' || item.created_by === user?.id;

  const treeGenerations = buildFamilyGenerations(items, relationships);
  
  return <FamilyShell currentTitle={mod.title}><div className="content-area page-enter family-content-page">
    <div className="admin-heading"><div><span className="eyebrow">MEMORIA COMPARTIDA</span><h1 className="serif">{mod.title}</h1><p>{moduleKey === 'people' ? 'Agrega a las personas que forman parte de nuestra familia.' : mod.description}</p></div><button className="btn btn-primary" onClick={beginAdd}><Plus size={17} /> {moduleKey === 'people' ? 'Agregar persona' : moduleKey === 'stories' ? 'Compartir historia' : moduleKey === 'photos' ? 'Agregar fotografía' : 'Agregar fecha'}</button></div>
    {notice && <div className="notice-inline" role="status"><Check size={17} />{notice}</div>}
    {error && <div className="form-error" role="alert"><AlertCircle size={16}/>{error}<button className="table-action" onClick={() => void load()}>Reintentar</button></div>}
    {loading ? <div className="account-skeletons"><div/><div/><div/></div> : items.length === 0 ? <div className="empty-accounts"><div className="empty-icon">{moduleKey === 'stories' ? <BookOpen/> : moduleKey === 'photos' ? <Camera/> : moduleKey === 'events' ? <CalendarDays/> : <Users/>}</div><h2 className="serif">Todavía no hay {moduleKey === 'people' ? 'personas registradas' : moduleKey === 'stories' ? 'historias compartidas' : moduleKey === 'photos' ? 'fotografías' : 'fechas guardadas'}.</h2><p>Da el primer paso y agrega un recuerdo para toda la familia.</p><button className="btn btn-primary" onClick={beginAdd}><Plus size={17}/> Agregar el primero</button></div> : moduleKey === 'people' ? (
  <div className="family-tree">
    {treeGenerations.map(({ level, members }) => (
      <section className="family-tree-generation" key={level}>
        <div className="family-tree-generation-label">
          Generación {level + 1}
        </div>
        <div className="family-tree-generation-people">
          {members.map(item => (
            <article className="family-tree-person" key={item.id}>
              <div className="family-tree-person-main">
                <span className="family-tree-person-icon">
                  <Users size={20} />
                </span>
                <h2>{String(item.title || item.full_name || 'Sin nombre')}</h2>
                {Boolean(item.birth_date) ? (
                  <p><b>Nacimiento:</b> {displayValue(item.birth_date)}</p>
                ) : null}
                {Boolean(item.death_date) ? (
                  <p><b>Fallecimiento:</b> {displayValue(item.death_date)}</p>
                ) : null}
                {Boolean(item.notes) ? <p>{String(item.notes)}</p> : null}
              </div>
              <div className="family-record-actions">
                {editable(item) && (
                  <button className="table-action" onClick={() => beginEdit(item)}>
                    <Pencil size={15}/> Editar
                  </button>
                )}
                {user?.role === 'admin' && (
                  <button className="table-action danger" onClick={() => void remove(item)}>
                    <Trash2 size={15}/> Eliminar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    ))}
  </div>
) : (
  <div className={moduleKey === 'photos' ? 'family-photo-grid' : 'family-record-list'}>
    {items.map(item => (
      <article className="family-record" key={item.id}>
        {moduleKey === 'photos' && typeof item.image_url === 'string' && (
          <a href={item.image_url} target="_blank" rel="noreferrer">
            <img className="family-photo" src={item.image_url} alt={String(item.title || 'Fotografía familiar')} />
          </a>
        )}
        <div className="family-record-main">
          <h2>{String(item.title || item.full_name || 'Sin título')}</h2>
          {moduleKey === 'stories' && <>
  {item.event_date && <p className="record-date">{displayValue(item.event_date)}</p>}
  {item.author_username && (
    <p className="record-date">Publicado por: {String(item.author_username)}</p>
  )}
  <p className="record-body">{String(item.content || '')}</p>
</>}
          {moduleKey === 'events' && <><p className="record-date">{displayValue(item.event_date)} {item.event_type ? `· ${{birthday:'Cumpleaños',anniversary:'Aniversario',memorial:'Conmemoración',other:'Otro'}[String(item.event_type)] || String(item.event_type)}` : ''}</p>{item.description && <p>{String(item.description)}</p>}</>}
          {moduleKey === 'photos' && <>{item.description && <p>{String(item.description)}</p>}</>}
        </div>
        <div className="family-record-actions">
          {editable(item) && moduleKey !== 'photos' && <button className="table-action" onClick={() => beginEdit(item)}><Pencil size={15}/> Editar</button>}
          {user?.role === 'admin' && <button className="table-action danger" onClick={() => void remove(item)}><Trash2 size={15}/> Eliminar</button>}
        </div>
      </article>
    ))}
  </div>
)}
    {moduleKey === 'people' && !loading && items.length >= 2 && <section className="relationship-panel"><div><span className="eyebrow">VÍNCULOS FAMILIARES</span><h2 className="serif">Cómo estamos relacionados</h2><p>Conecta a las personas del árbol familiar.</p></div><form className="relationship-form" onSubmit={saveRelationship}><label>Persona<select className="field" value={relationshipForm.person_id} onChange={e => setRelationshipForm(v => ({...v, person_id:e.target.value}))} required><option value="">Seleccionar</option>{items.map(person => <option key={person.id} value={person.id}>{String(person.full_name)}</option>)}</select></label><label>Relación<select className="field" value={relationshipForm.related_person_id} onChange={e => setRelationshipForm(v => ({...v, related_person_id:e.target.value}))} required><option value="">Seleccionar</option>{items.filter(person => person.id !== relationshipForm.person_id).map(person => <option key={person.id} value={person.id}>{String(person.full_name)}</option>)}</select></label><label>Parentesco<select className="field" value={relationshipForm.relationship_type} onChange={e => setRelationshipForm(v => ({...v, relationship_type:e.target.value}))} required><option value="">Seleccionar</option><option value="parent">Padre / madre</option><option value="child">Hijo / hija</option><option value="spouse">Cónyuge</option><option value="sibling">Hermano / hermana</option></select></label><button className="btn btn-primary" type="submit">Guardar vínculo</button></form>{relationships.length > 0 && <ul className="relationship-list">{relationships.map(rel => <li key={rel.id}><b>{String(items.find(p => p.id === rel.person_id)?.full_name || 'Persona')}</b> — {({parent:'padre/madre',child:'hijo/hija',spouse:'cónyuge',sibling:'hermano/hermana'} as Record<string,string>)[String(rel.relationship_type)] || String(rel.relationship_type)} de <b>{String(items.find(p => p.id === rel.related_person_id)?.full_name || 'Persona')}</b></li>)}</ul>}</section>}
    {formOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}><section className="dialog" role="dialog" aria-modal="true"><button className="dialog-close icon-button" onClick={() => setFormOpen(false)} aria-label="Cerrar"><X/></button><span className="eyebrow">{editing ? 'EDITAR APORTE' : 'NUEVO APORTE'}</span><h2 className="serif">{editing ? 'Actualizar' : 'Agregar a'} {mod.title.toLowerCase()}</h2><form className="auth-form" onSubmit={submit}>{fields.map(field => <label key={field.key}>{field.label}{field.multiline ? <textarea className="field" rows={4} value={values[field.key] || ''} onChange={e => setValues(v => ({...v, [field.key]: e.target.value}))} required={field.required}/> : field.options ? <select className="field" value={values[field.key] || 'other'} onChange={e => setValues(v => ({...v, [field.key]: e.target.value}))}>{field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input className="field" type={field.type || 'text'} value={values[field.key] || ''} onChange={e => setValues(v => ({...v, [field.key]: e.target.value}))} required={field.required}/>}</label>)}{moduleKey === 'photos' && <label>Fotografía (máximo 10 MB)<input className="field" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { const file = e.target.files?.[0] || null; if (file && file.size > 10 * 1024 * 1024) { setError('La fotografía debe pesar como máximo 10 MB.'); setSelectedPhoto(null); e.target.value = ''; } else { setError(''); setSelectedPhoto(file); } }} required={!editing}/></label>}{moduleKey === 'people' && <p className="admin-footnote">Los parentescos se pueden completar después desde el árbol familiar.</p>}{error && <div className="form-error" role="alert">{error}</div>}<div className="dialog-actions"><button type="button" className="btn btn-soft" onClick={() => setFormOpen(false)}>Cancelar</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button></div></form></section></div>}
  </div></FamilyShell>;
}


type FamilyUpdate = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

function FamilyUpdates() {
  const user = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
    },
  });

  const isAdmin = user.data?.role === 'admin';

  const [items, setItems] = useState<FamilyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/family-updates', {
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'No se pudieron cargar las actualizaciones.');
      }

      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las actualizaciones.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const beginAdd = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setError('');
    setNotice('');
    setFormOpen(true);
  };

  const beginEdit = (item: FamilyUpdate) => {
    setEditing(item.id);
    setTitle(item.title);
    setBody(item.body);
    setError('');
    setNotice('');
    setFormOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (title.trim().length < 2 || !body.trim()) {
      setError('Escribe un título y el contenido de la actualización.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editing ? `/api/family-updates/${editing}` : '/api/family-updates',
        {
          method: editing ? 'PATCH' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            body: body.trim(),
          }),
        },
      );

      const data = response.status === 204 ? null : await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'No se pudo guardar la actualización.');
      }

      setFormOpen(false);
      setEditing(null);
      setTitle('');
      setBody('');
      setNotice(editing ? 'La actualización se modificó correctamente.' : 'La actualización se publicó correctamente.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la actualización.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: FamilyUpdate) => {
    if (!window.confirm(`¿Eliminar «${item.title}»? Esta acción no se puede deshacer.`)) {
      return;
    }

    setError('');
    setNotice('');

    try {
      const response = await fetch(`/api/family-updates/${item.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data?.error || 'No se pudo eliminar la actualización.');
      }

      setNotice('La actualización se eliminó.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo eliminar la actualización.');
    }
  };

  return (
    <FamilyShell currentTitle="Actualizaciones">
      <div className="content-area page-enter family-updates-page">
        <div className="admin-heading">
          <div>
            <span className="eyebrow">NOVEDADES DE NUESTRA HISTORIA</span>
            <h1 className="serif">Actualizaciones</h1>
            <p>Un espacio para conocer los cambios y novedades de nuestro lugar familiar.</p>
          </div>

          {isAdmin && (
            <button className="btn btn-primary" onClick={beginAdd}>
              <Plus size={17} /> Nueva actualización
            </button>
          )}
        </div>

        {notice && (
          <div className="notice-inline" role="status">
            <Check size={17} /> {notice}
            <button className="icon-button" onClick={() => setNotice('')} aria-label="Cerrar aviso">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="form-error" role="alert">
            <AlertCircle size={16} /> {error}
            <button className="table-action" onClick={() => void load()}>
              Reintentar
            </button>
          </div>
        )}

        {loading ? (
          <div className="account-skeletons">
            <div /><div /><div />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-accounts">
            <div className="empty-icon"><Bell /></div>
            <h2 className="serif">Todavía no hay actualizaciones.</h2>
            <p>Cuando se publique alguna novedad, aparecerá aquí para toda la familia.</p>
            {isAdmin && (
              <button className="btn btn-primary" onClick={beginAdd}>
                <Plus size={17} /> Publicar la primera
              </button>
            )}
          </div>
        ) : (
          <div className="family-updates-list">
            {items.map(item => (
              <article className="family-update-card" key={item.id}>
                <div className="family-update-date">
                  <Clock3 size={14} />
                  {formatDate(item.created_at)}
                  {item.updated_at !== item.created_at && (
                    <span> · Editada</span>
                  )}
                </div>

                <h2 className="serif">{item.title}</h2>

                <p className="family-update-body">{item.body}</p>

                {isAdmin && (
                  <div className="family-record-actions">
                    <button className="table-action" onClick={() => beginEdit(item)}>
                      <Pencil size={15} /> Editar
                    </button>
                    <button className="table-action danger" onClick={() => void remove(item)}>
                      <Trash2 size={15} /> Eliminar
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {formOpen && isAdmin && (
          <div
            className="dialog-backdrop"
            role="presentation"
            onMouseDown={e => {
              if (e.target === e.currentTarget && !saving) setFormOpen(false);
            }}
          >
            <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="update-dialog-title">
              <button
                className="dialog-close icon-button"
                onClick={() => setFormOpen(false)}
                aria-label="Cerrar"
                disabled={saving}
              >
                <X />
              </button>

              <span className="eyebrow">
                {editing ? 'MODIFICAR PUBLICACIÓN' : 'NUEVA PUBLICACIÓN'}
              </span>

              <h2 className="serif" id="update-dialog-title">
                {editing ? 'Editar actualización' : 'Compartir una novedad'}
              </h2>

              <form className="auth-form" onSubmit={save}>
                <label>
                  Título
                  <input
                    className="field"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    maxLength={160}
                    minLength={2}
                    required
                    placeholder="Ej. Nuevas mejoras en el árbol familiar"
                  />
                </label>

                <label>
                  Contenido
                  <textarea
                    className="field"
                    rows={7}
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    maxLength={20000}
                    required
                    placeholder="Cuéntale a la familia qué ha cambiado o qué hay de nuevo..."
                  />
                </label>

                {error && (
                  <div className="form-error" role="alert">
                    <AlertCircle size={16} /> {error}
                  </div>
                )}

                <div className="dialog-actions">
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => setFormOpen(false)}
                    disabled={saving}
                  >
                    Cancelar
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={saving}>
                    {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Publicar'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </FamilyShell>
  );
}


type DictionaryItem = {
  id: string;
  word: string;
  meaning: string;
  example: string;
  origin: string;
  author_username: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

function FamilyDictionary() {
  const user = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
    },
  });

  const isAdmin = user.data?.role === 'admin';

  const [items, setItems] = useState<DictionaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [word, setWord] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [origin, setOrigin] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/family-dictionary', {
        credentials: 'include',
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'No se pudo cargar el diccionario.');
      }

      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el diccionario.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditing(null);
    setWord('');
    setMeaning('');
    setExample('');
    setOrigin('');
    setError('');
  };

  const beginAdd = () => {
    resetForm();
    setNotice('');
    setFormOpen(true);
  };

  const beginEdit = (item: DictionaryItem) => {
    setEditing(item.id);
    setWord(item.word);
    setMeaning(item.meaning);
    setExample(item.example);
    setOrigin(item.origin);
    setError('');
    setNotice('');
    setFormOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!word.trim() || !meaning.trim() || !example.trim() || !origin.trim()) {
      setError('Completa los cuatro campos antes de continuar.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editing
          ? `/api/family-dictionary/${editing}`
          : '/api/family-dictionary',
        {
          method: editing ? 'PATCH' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            word: word.trim(),
            meaning: meaning.trim(),
            example: example.trim(),
            origin: origin.trim(),
          }),
        },
      );

      const data = response.status === 204 ? null : await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'No se pudo guardar la entrada.');
      }

      setFormOpen(false);
      resetForm();
      setNotice(editing
        ? 'La entrada se corrigió correctamente.'
        : '¡La palabra se incorporó al diccionario!');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la entrada.');
    } finally {
      setSaving(false);
    }
  };

  const archive = async (item: DictionaryItem) => {
    if (!window.confirm(`¿Retirar «${item.word}» del diccionario? La entrada quedará conservada en el registro de administración.`)) {
      return;
    }

    setError('');
    setNotice('');

    try {
      const response = await fetch(`/api/family-dictionary/${item.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data?.error || 'No se pudo retirar la entrada.');
      }

      setNotice('La entrada se retiró del diccionario.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo retirar la entrada.');
    }
  };

  const visibleItems = items.filter(item => {
    const term = search.trim().toLocaleLowerCase('es');
    if (!term) return true;

    return [
      item.word,
      item.meaning,
      item.example,
      item.origin,
      item.author_username || '',
    ].some(value => value.toLocaleLowerCase('es').includes(term));
  });

  return (
    <FamilyShell currentTitle="Diccionario familiar">
      <div className="content-area page-enter family-updates-page">
        <div className="admin-heading">
          <div>
            <span className="eyebrow">LAS PALABRAS QUE NOS IDENTIFICAN</span>
            <h1 className="serif">Diccionario familiar</h1>
            <p>Expresiones, palabras y dichos que forman parte de nuestra historia.</p>
          </div>

          <button className="btn btn-primary" onClick={beginAdd}>
            <Plus size={17} /> Añadir palabra
          </button>
        </div>

        {notice && (
          <div className="notice-inline" role="status">
            <Check size={17} /> {notice}
            <button className="icon-button" onClick={() => setNotice('')} aria-label="Cerrar aviso">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="form-error" role="alert">
            <AlertCircle size={16} /> {error}
            <button className="table-action" onClick={() => void load()}>
              Reintentar
            </button>
          </div>
        )}

        <div className="dictionary-search" style={{ margin: '24px 0' }}>
          <input
            className="field"
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar una palabra, expresión o significado..."
            aria-label="Buscar en el diccionario"
          />
        </div>

        {loading ? (
          <div className="account-skeletons">
            <div /><div /><div />
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="empty-accounts">
            <div className="empty-icon"><BookOpen /></div>
            <h2 className="serif">
              {search ? 'No encontramos coincidencias.' : 'Todavía no hay palabras.'}
            </h2>
            <p>
              {search
                ? 'Prueba con otra palabra o expresión.'
                : 'Entre todos podemos recuperar esas palabras que nos recuerdan a nuestra familia.'}
            </p>
            {!search && (
              <button className="btn btn-primary" onClick={beginAdd}>
                <Plus size={17} /> Añadir la primera palabra
              </button>
            )}
          </div>
        ) : (
          <div className="family-updates-list">
            {visibleItems.map(item => (
              <article className="family-update-card" key={item.id}>
                <div className="family-update-date">
                  <BookOpen size={14} /> DICCIONARIO FAMILIAR
                  {item.updated_at !== item.created_at && <span> · Corregida</span>}
                </div>

                <h2 className="serif">{item.word}</h2>

                <p><b>Significado</b></p>
                <p className="family-update-body">{item.meaning}</p>

                <p><b>Ejemplo de uso</b></p>
                <p className="family-update-body">{item.example}</p>

                <p><b>Quién la decía o de dónde viene</b></p>
                <p className="family-update-body">{item.origin}</p>

                <div className="family-update-date">
                  Aportada por {item.author_username || 'Familiar'}
                </div>

                {isAdmin && (
                  <div className="family-record-actions">
                    <button className="table-action" onClick={() => beginEdit(item)}>
                      <Pencil size={15} /> Corregir
                    </button>
                    {!item.is_archived && (
                      <button className="table-action danger" onClick={() => void archive(item)}>
                        <Trash2 size={15} /> Retirar
                      </button>
                    )}
                    {item.is_archived && <span className="admin-footnote">Entrada retirada</span>}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {formOpen && (
          <div
            className="dialog-backdrop"
            role="presentation"
            onMouseDown={e => {
              if (e.target === e.currentTarget && !saving) setFormOpen(false);
            }}
          >
            <section className="dialog dictionary-dialog" role="dialog" aria-modal="true" aria-labelledby="dictionary-dialog-title">
              <button
                className="dialog-close icon-button"
                onClick={() => setFormOpen(false)}
                aria-label="Cerrar"
                disabled={saving}
              >
                <X />
              </button>

              <span className="eyebrow">
                {editing ? 'CORREGIR ENTRADA' : 'APORTACIÓN FAMILIAR'}
              </span>

              <h2 className="serif" id="dictionary-dialog-title">
                {editing ? 'Corregir palabra' : 'Compartir una palabra'}
              </h2>

              <form className="auth-form" onSubmit={save}>
                <label>
                  Palabra o expresión
                  <input
                    className="field"
                    value={word}
                    onChange={e => setWord(e.target.value)}
                    maxLength={100}
                    required
                    placeholder="Ej. ¡Qué barbaridad!"
                  />
                </label>

                <label>
                  Significado
                  <textarea
                    className="field"
                    rows={3}
                    value={meaning}
                    onChange={e => setMeaning(e.target.value)}
                    maxLength={3000}
                    required
                    placeholder="¿Qué quiere decir esta expresión?"
                  />
                </label>

                <label>
                  Ejemplo de cómo se utiliza
                  <textarea
                    className="field"
                    rows={3}
                    value={example}
                    onChange={e => setExample(e.target.value)}
                    maxLength={1500}
                    required
                    placeholder="Escribe una frase en la que se use..."
                  />
                </label>

                <label>
                  Quién la decía o de dónde viene
                  <textarea
                    className="field"
                    rows={3}
                    value={origin}
                    onChange={e => setOrigin(e.target.value)}
                    maxLength={1000}
                    required
                    placeholder="¿Qué familiar la decía? ¿De dónde procede?"
                  />
                </label>

                <p className="admin-footnote">
                  La aportación quedará asociada automáticamente a tu cuenta familiar.
                </p>

                {error && <div className="form-error" role="alert">{error}</div>}

                <div className="dialog-actions">
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => setFormOpen(false)}
                    disabled={saving}
                  >
                    Cancelar
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={saving}>
                    {saving ? 'Guardando…' : editing ? 'Guardar corrección' : 'Publicar palabra'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </FamilyShell>
  );
}

function AccountsAdmin() {
  const client = useQueryClient();
  const current = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), retry: false } });
  const accounts = useListFamilyAccounts({ query: { queryKey: getListFamilyAccountsQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const create = useCreateFamilyAccount();
  const update = useUpdateFamilyAccount();
  const remove = useDeleteFamilyAccount();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyAccount | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = create.isPending || update.isPending;
  const beginAdd = () => { setEditing(null); setUsername(''); setPassword(''); setFormError(''); setFormOpen(true); };
  const beginEdit = (account: FamilyAccount) => { setEditing(account); setUsername(account.username); setPassword(''); setFormError(''); setFormOpen(true); };
  const refresh = () => client.invalidateQueries({ queryKey: getListFamilyAccountsQueryKey() });
  const submit = (e: FormEvent) => {
    e.preventDefault(); setFormError(''); setNotice('');
    if (editing) {
      const data: { username?: string; password?: string } = {};
      if (username.trim() !== editing.username) data.username = username.trim();
      if (password) data.password = password;
      if (!Object.keys(data).length) { setFormOpen(false); return; }
      update.mutate({ accountId: editing.id, data }, { onSuccess: async () => { await refresh(); setFormOpen(false); setNotice('Los cambios se guardaron.'); }, onError: err => setFormError(errorText(err, 'No se pudieron guardar los cambios.')) });
    } else {
      create.mutate({ data: { username: username.trim(), password } }, { onSuccess: async () => { await refresh(); setFormOpen(false); setNotice('La cuenta familiar se creó.'); }, onError: err => setFormError(errorText(err, 'No se pudo crear la cuenta.')) });
    }
  };
  const toggleActive = (account: FamilyAccount) => update.mutate({ accountId: account.id, data: { active: !account.active } }, { onSuccess: () => refresh(), onError: err => setNotice(errorText(err, 'No se pudo actualizar el estado de la cuenta.')) });
  const deleteAccount = (account: FamilyAccount) => {
    if (!window.confirm(`¿Eliminar la cuenta «${account.username}»? Esta acción no se puede deshacer.`)) return;
    remove.mutate({ accountId: account.id }, { onSuccess: () => { refresh(); setNotice('La cuenta se eliminó.'); }, onError: err => setNotice(errorText(err, 'No se pudo eliminar la cuenta.')) });
  };
  const list = accounts.data;
  return <Protected admin><FamilyShell currentTitle="Administración"><div className="content-area admin-area page-enter">
    <div className="admin-heading"><div><span className="eyebrow">CUIDAR EL ACCESO</span><h1 className="serif">Cuentas familiares</h1><p>Administra quién puede entrar a este espacio.</p></div><button className="btn btn-primary" onClick={beginAdd} disabled={!!list && list.remaining <= 0}><Plus size={17} /> Crear cuenta familiar</button></div>
    {notice && <div className="notice-inline" role="status"><Check size={17} />{notice}<button className="icon-button" onClick={() => setNotice('')} aria-label="Cerrar aviso"><X size={16} /></button></div>}
    {accounts.isLoading && <div className="account-skeletons"><div /><div /><div /></div>}
    {accounts.isError && <div className="load-error" role="alert"><AlertCircle /><div><b>No pudimos cargar las cuentas.</b><p>Comprueba tu conexión y vuelve a intentarlo.</p><button className="btn btn-soft" onClick={() => accounts.refetch()}>Reintentar</button></div></div>}
    {list && <><div className="account-summary"><div><span className="summary-label">CUENTAS DE FAMILIA</span><b>{list.accounts.length}<small> / {list.limit}</small></b></div><div className="remaining-meter"><span>{list.remaining} disponibles</span><div><i style={{ width: `${Math.max(0, Math.min(100, (list.accounts.length / Math.max(list.limit, 1)) * 100))}%` }} /></div></div><span className="summary-lock"><ShieldCheck size={18} /> Solo administración</span></div>
    {list.accounts.length === 0 ? <div className="empty-accounts"><div className="empty-icon"><Users /></div><h2 className="serif">Todavía no hay cuentas familiares.</h2><p>Crea una cuenta para que alguien de la familia pueda ingresar.</p><button className="btn btn-primary" onClick={beginAdd} disabled={list.remaining <= 0}><Plus size={17} /> Crear primera cuenta</button></div> : <div className="account-list"><div className="list-head"><span>CUENTA</span><span>CREADA</span><span>ESTADO</span><span>ACCIONES</span></div>{list.accounts.map(account => <div className="account-row" key={account.id} data-testid={`row-account-${account.id}`}><div className="account-name"><span className="account-avatar"><UserRound size={18} /></span><b>{account.username}</b></div><span className="account-date">{formatDate(account.createdAt)}</span><span><span className={`status-tag ${account.active ? 'is-active' : 'is-paused'}`}><i />{account.active ? 'Activa' : 'Pausada'}</span></span><div className="account-actions"><button className="table-action" onClick={() => beginEdit(account)} aria-label={`Editar ${account.username}`}><Pencil size={15} /> Editar</button><button className="table-action" onClick={() => toggleActive(account)} disabled={update.isPending} aria-label={`${account.active ? 'Pausar' : 'Activar'} ${account.username}`}>{account.active ? 'Pausar' : 'Activar'}</button><button className="table-action danger" onClick={() => deleteAccount(account)} disabled={remove.isPending} aria-label={`Eliminar ${account.username}`}><Trash2 size={15} /></button></div></div>)}</div>}
    <p className="admin-footnote"><LockKeyhole size={14} /> La administración gestiona cuentas familiares. Las cuentas creadas no tienen privilegios de administración.</p></>}
    <AccountDialog open={formOpen} onClose={() => setFormOpen(false)} onSubmit={submit} editing={!!editing} username={username} setUsername={setUsername} password={password} setPassword={setPassword} error={formError} busy={busy} />
  </div></FamilyShell></Protected>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function AccountDialog({ open, onClose, onSubmit, editing, username, setUsername, password, setPassword, error, busy }: {
  open: boolean; onClose: () => void; onSubmit: (e: FormEvent) => void; editing: boolean; username: string; setUsername: (s: string) => void; password: string; setPassword: (s: string) => void; error: string; busy: boolean;
}) {
  if (!open) return null;
  return <div className="dialog-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title"><button className="dialog-close icon-button" onClick={onClose} aria-label="Cerrar"><X /></button><span className="eyebrow">{editing ? 'ACTUALIZAR ACCESO' : 'NUEVA CUENTA'}</span><h2 className="serif" id="account-dialog-title">{editing ? 'Editar cuenta familiar' : 'Crear cuenta familiar'}</h2><p>{editing ? 'Actualiza el nombre de usuario o define una contraseña nueva.' : 'Crea un acceso para alguien de la familia.'}</p><form className="auth-form" onSubmit={onSubmit}><label>Nombre de usuario<input className="field" value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]+" autoComplete="off" required data-testid="input-account-username" /><small>3–32 caracteres: letras, números, punto, guion o guion bajo.</small></label><label>{editing ? 'Nueva contraseña (opcional)' : 'Contraseña'}<input className="field" type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={password ? 12 : undefined} maxLength={128} required={!editing} autoComplete="new-password" data-testid="input-account-password" /><small>{editing ? 'Déjala vacía para conservar la actual. Si la cambias, usa al menos 12 caracteres.' : 'Al menos 12 caracteres.'}</small></label>{error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}</div>}<div className="dialog-actions"><button type="button" className="btn btn-soft" onClick={onClose}>Cancelar</button><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear cuenta'}</button></div></form></section></div>;
}

function AppRouter() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/ingresar"><AuthPage mode="login" /></Route>
    <Route path="/configurar"><AuthPage mode="setup" /></Route>
    <Route path="/familia"><Protected><FamilyHome /></Protected></Route>
    <Route path="/actualizaciones"><Protected><FamilyUpdates /></Protected></Route>
    <Route path="/diccionario"><Protected><FamilyDictionary /></Protected></Route>
    {moduleRoutes.map(mod => <Route key={mod.path} path={mod.path}><Protected admin={mod.path === '/arbol'}><FamilyModule path={mod.path} /></Protected></Route>)}
    <Route path="/administracion"><AccountsAdmin /></Route>
    <Route component={NotFound} />
  </Switch>;
}

function App() {
  return <QueryClientProvider client={queryClient}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><AppRouter /></WouterRouter></QueryClientProvider>;
}

export default App;
