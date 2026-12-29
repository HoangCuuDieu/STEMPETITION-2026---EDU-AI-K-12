import { Introduction } from './components/Introduction';
import { PlaneLab } from './components/math/PlaneLab';

import type { KnowledgeEntry } from './types/assistant';
import { SignIn } from './SignIn';
import { AccountContext, request, type Account } from './services/account';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  Atom,
  Heart,
  Lightbulb,
  BookOpen,
  Box,
  ClipboardCheck,
  FlaskConical,
  Flag,
  GraduationCap,
  Sparkles,
  Waves,
} from 'lucide-react';
import { AssistantView } from './components/assistant/AssistantView';
import { ChemistryLabView } from './components/chemistry/ChemistryLabView';
import { BiologyLabView } from './components/biology/BiologyLabView';
import { GradingView } from './components/grading/GradingView';
import { KnowledgeBaseView } from './components/knowledge/KnowledgeBaseView';
import { SpatialGeometryLab } from './components/math/SpatialGeometryLab';
import { PhysicsLabView } from './components/physics/PhysicsLabView';
import { CuriosityView } from './components/knowledge/CuriosityView';
import { EncouragementView } from './components/progress/EncouragementView';
import { SettingsView } from './components/SettingsView';
import { LearningRoadmapView } from './components/learning/LearningRoadmapView';
import type { AppTab, InternalModelLink, LabDomain } from './types/assistant';

const NAV_TABS: {
  id: AppTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
  activeClass: string;
  underlineClass: string;
}[] = [
  {
    id: 'assistant',
    label: 'Trợ lý AI',
    icon: Sparkles,
    activeClass: 'text-violet-700',
    underlineClass: 'bg-gradient-to-r from-violet-600 to-fuchsia-500',
  },
  {
    id: 'roadmap',
    label: 'Lộ trình học tập',
    icon: Flag,
    activeClass: 'text-amber-700',
    underlineClass: 'bg-gradient-to-r from-yellow-400 to-amber-500',
  },
  {
    id: 'lab',
    label: 'Phòng thí nghiệm',
    icon: FlaskConical,
    activeClass: 'text-sky-700',
    underlineClass: 'bg-gradient-to-r from-sky-500 to-indigo-600',
  },
  {
    id: 'grading',
    label: 'Chấm bài',
    icon: ClipboardCheck,
    activeClass: 'text-amber-700',
    underlineClass: 'bg-gradient-to-r from-amber-500 to-rose-500',
  },
  {
    id: 'knowledge',
    label: 'Kho kiến thức',
    icon: BookOpen,
    activeClass: 'text-teal-700',
    underlineClass: 'bg-gradient-to-r from-teal-500 to-emerald-500',
  },
  {
    id: 'curiosity',
    label: 'Câu hỏi lý thú',
    icon: Lightbulb,
    activeClass: 'text-amber-800',
    underlineClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
  },
];

function WelcomeHeader({user, onEnter, onRegister, accountControl}: {
  user: Account | null; onEnter: () => void; onRegister?: () => void; accountControl?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-indigo-100 bg-white/95 backdrop-blur-md">
      <div className="welcome-header mx-auto max-w-7xl items-center px-4 sm:px-6">
        <a href="#" aria-label="Giới thiệu EduMind STUDY" className="flex shrink-0 items-center gap-2 font-extrabold">
          <span className="rounded-xl bg-gradient-to-br from-violet-600 via-sky-500 to-emerald-500 p-2 text-white"><GraduationCap size={20}/></span>
          <span className="bg-gradient-to-r from-violet-700 via-sky-700 to-emerald-600 bg-clip-text text-transparent">EduMind STUDY</span>
        </a>
        <nav aria-label="Giới thiệu sản phẩm" className="welcome-nav gap-6 text-sm font-semibold">
          <a href="#intro-features">Tính năng</a><a href="#intro-learning">Cách học</a><a href="#intro-benefits">Giá trị mang lại</a>
        </nav>
        <div className="welcome-actions">
          <button className="intro-primary" onClick={onEnter}>{user ? 'Vào Trợ lý AI' : 'Đăng nhập'}</button>
          {accountControl ?? <button type="button" title={user?.name} onClick={user ? onEnter : onRegister}
            className="welcome-account rounded-xl border border-slate-200 bg-white text-sm">{user?.name || 'Đăng ký'}</button>}
        </div>
      </div>
    </header>);
}

export default function App() {
  const [user, setUser] = useState<Account | null>(null);
  const [registerFirst, setRegisterFirst] = useState(false);
  const [checking, setChecking] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [entryTab, setEntryTab] = useState<AppTab>('assistant');
  function enter(tab: AppTab) {
    setEntryTab(tab);
    setShowWelcome(false);
    window.scrollTo({top: 0, behavior: 'instant'});
  }
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const account = await request('auth/me');
        if (active) setUser(account.id ? account : null);
      } catch { if (active) setUser(null); }
      finally { if (active) setChecking(false); }
    }
    const expire = () => setUser(null);
    window.addEventListener('session-expired', expire);
    void refresh();
    return () => { active = false; window.removeEventListener('session-expired', expire); };
  }, []);
  if (showWelcome) return <div className="min-h-screen bg-white text-slate-900">
    <WelcomeHeader user={user} onEnter={() => enter('assistant')} onRegister={() => {setRegisterFirst(true); enter('assistant');}}/>
    <Introduction onNavigate={enter}/>
  </div>;
  if (!user) return <SignIn checking={checking} initialRegister={registerFirst} onLogin={account => {setRegisterFirst(false); setUser(account);}}/>;
  return <AccountContext.Provider value={user}><Workspace key={user.id} user={user} initialTab={entryTab} onLogout={() => setUser(null)} onAccountChange={setUser}/></AccountContext.Provider>;
}

function Workspace({user, initialTab, onLogout, onAccountChange}: {user: Account; initialTab: AppTab; onLogout: () => void; onAccountChange: (account: Account) => void}) {
  const en = user.ui_language === 'en';
  const englishTabs: Record<AppTab, string> = {assistant:'AI Tutor', roadmap:'Learning Paths', lab:'Laboratory', grading:'Grading', knowledge:'Knowledge Base', curiosity:'Curious Questions', progress:'Encouragement', settings:'Settings'};
  useEffect(() => { document.documentElement.lang = en ? 'en' : 'vi'; }, [en]);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    setLoggingOut(true);
    try { await request('auth/logout', {}); onLogout(); }
    catch { setLogoutError('Đăng xuất chưa thành công. Vui lòng thử lại.'); setLoggingOut(false); }
  }
  const [lesson, setLesson] = useState<KnowledgeEntry | null>(null);
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState('');
  const [visitedAssistant, setVisitedAssistant] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [showIntroduction, setShowIntroduction] = useState(false);
  function navigate(tab: AppTab) { setShowIntroduction(false); setActiveTab(tab); window.scrollTo({top: 0, behavior: 'instant'}); }
  useEffect(() => { if (activeTab === 'assistant' && !showIntroduction) setVisitedAssistant(true); }, [activeTab, showIntroduction]);
  const [labDomain, setLabDomain] = useState<LabDomain | 'biology'>('physics');
  const [mathMenu,setMathMenu]=useState(false);
  const [plane, setPlane] = useState(false);
  const [selectedMathId, setSelectedMathId] = useState<string>('math-pyramid');
  const [selectedPhysicsId, setSelectedPhysicsId] = useState<string>('phys-05');
  const [selectedChemistryId, setSelectedChemistryId] = useState<string>('');

  const handleOpenModel = (link: InternalModelLink) => {
    setPlane(link.domain === 'math' && link.id === 'math-plane');
    setLabDomain(link.domain);
    if (link.domain === 'math' && link.id !== 'math-plane') setSelectedMathId(link.id);
    if (link.domain === 'physics') setSelectedPhysicsId(link.id);
    if (link.domain === 'chemistry') setSelectedChemistryId(link.id);
    setActiveTab('lab');
  };

  const accountMenu = (
          <details className="relative min-w-0 text-center text-sm" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }} onKeyDown={e => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); } }}>
            <summary title={user.name} className="block max-w-32 truncate cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold">{user.name}</summary>
            <div className="absolute right-0 top-full mt-1 min-w-full w-36 rounded-xl border border-slate-200 bg-white p-1 shadow">
              <button type="button" onClick={e => { e.currentTarget.closest('details')!.open = false; navigate('settings'); }} className="w-full rounded-lg px-3 py-2 text-left hover:bg-violet-50">{en ? 'Settings' : 'Cài đặt'}</button>
              <button disabled={loggingOut} aria-busy={loggingOut} onClick={logout} className="w-full rounded-lg px-3 py-2 text-left font-semibold text-red-600 hover:bg-red-50">{en ? 'Sign out' : 'Đăng xuất'}</button>
            </div>
          </details>
  );
  return (
    <div className="min-h-screen flex flex-col bg-vibrant-studio text-slate-900">
      {/* Top Rainbow Accent Ribbon + Friendly Sticky Header */}
      {showIntroduction ? <WelcomeHeader user={user} onEnter={() => navigate('assistant')} accountControl={accountMenu}/> : <header className="workspace-header sticky top-0 z-30 shrink-0 border-b border-indigo-100/90 bg-white/92 backdrop-blur-md shadow-[0_2px_12px_rgba(79,70,229,0.06)]">

        <div className="max-w-[90rem] mx-auto px-3 sm:px-5 h-14 sm:h-15 shrink-0 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Friendly Brand Emblem + Gradient Wordmark */}
          <button
            type="button"
            aria-label="Mở giới thiệu EduMind STUDY"
            onClick={() => {setShowIntroduction(true); window.scrollTo({top: 0, behavior: 'instant'});}}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-600 rounded-lg"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 via-sky-500 to-emerald-500 text-white inline-flex items-center justify-center shadow-sm shadow-sky-500/25">
              <GraduationCap className="w-4.5 h-4.5" />
            </span>
            <span className="text-base sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-violet-700 via-sky-700 to-emerald-600 bg-clip-text text-transparent">
              EduMind STUDY
            </span>
          </button>

          {/* Zone 2 (Desktop): Colorful Icon + Typographic Nav */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden min-[1360px]:flex items-center gap-3 lg:gap-4 h-full"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? "page" : undefined} onClick={() => navigate(tab.id)}
                  className={`relative h-full inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                    active ? tab.activeClass : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {en ? englishTabs[tab.id] : tab.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`workspace-tab-line absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full ${tab.underlineClass}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="workspace-actions flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate(activeTab === 'lab' ? 'assistant' : 'lab')}
            className="workspace-quick-action inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-600 text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0 shadow-sm shadow-indigo-500/25"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {activeTab === 'lab' ? (en ? 'Ask Tutor' : 'Hỏi Trợ lý') : (en ? 'Open Lab' : 'Mở Thí nghiệm')}
          </button>
          {accountMenu}
          <button type="button" onClick={() => navigate('progress')} aria-label={en ? 'Encouragement' : 'Động viên khích lệ'} title={en ? 'Encouragement' : 'Động viên khích lệ'}
            aria-current={activeTab === 'progress' ? 'page' : undefined}
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-sm shadow-pink-300/60 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500 ${activeTab === 'progress' ? 'ring-2 ring-pink-400 ring-offset-2' : ''}`}>
            <Heart className="size-[18px]" />
          </button>
          </div>
        </div>

        {/* Mobile sub-navigation bar keeps the tabs scrollable on narrow screens */}
        <nav
          aria-label="Điều hướng di động"
          className="min-[1360px]:hidden border-t border-indigo-100/70 px-2.5 h-10 flex items-center justify-between gap-2 overflow-x-auto bg-white/80"
        >
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined} onClick={() => navigate(tab.id)}
                className={`relative h-full inline-flex items-center px-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active ? tab.activeClass : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.id === 'roadmap' && <Flag className="mr-1 size-3.5 shrink-0"/>}
                {en ? englishTabs[tab.id] : tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={`workspace-tab-line absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full ${tab.underlineClass}`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>}

      {logoutError && <p role="alert">{logoutError}</p>}
      {showIntroduction && <Introduction onNavigate={navigate}/>}
      <main hidden={showIntroduction} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {activeTab === 'lab' && (
          <div className="space-y-6">
            {/* Vibrant Subject-Coded Lab Domain Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 rounded-2xl border border-indigo-100/90 bg-white/95 px-3 sm:px-4 py-3 shadow-[0_4px_20px_rgba(99,102,241,0.06)]">
              <div
                role="tablist"
                aria-label="Lĩnh vực phòng thí nghiệm"
                className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70"
              >
                <div
                  className="relative"
                  onPointerEnter={e => { if (e.pointerType !== 'touch') setMathMenu(true); }}
                  onPointerLeave={() => setMathMenu(false)}
                  onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMathMenu(false); }}
                  onKeyDown={e => {
                    if (e.key === 'Escape') {
                      e.currentTarget.querySelector('button')?.focus();
                      setMathMenu(false);
                    }
                  }}
                >
                <button
                  type="button"
                  role="tab"
                  aria-selected={labDomain === 'math'}
                  aria-expanded={mathMenu} onFocus={()=>setMathMenu(true)} onClick={() => { setLabDomain('math'); setMathMenu(true); }}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-4 py-2 text-[10.5px] sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    labDomain === 'math'
                      ? (plane?'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm':'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm')
                      : 'text-slate-600 hover:text-violet-700 hover:bg-violet-50/70'
                  }`}
                >
                  {plane?<span aria-hidden="true">△</span>:<Box className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />}
                  {plane?"Toán học 2D":"Toán học 3D"}
                </button>
                <div className="math-mode-flip absolute left-0 top-full z-20 min-w-full pt-1" data-open={mathMenu} inert={!mathMenu}>
                  <button type="button" onClick={e=>{setLabDomain('math');setPlane(!plane);e.currentTarget.parentElement?.parentElement?.querySelector('button')?.focus();setMathMenu(false)}} className={"inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r px-3 py-2 text-sm font-bold text-white shadow-md "+(plane?'from-violet-600 to-indigo-600':'from-indigo-600 to-sky-600')}>{plane ? <Box className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" /> : <span aria-hidden="true">△</span>}{plane ? "Toán học 3D" : "Toán học 2D"}</button>
                </div>
                </div>

                <button
                  type="button"
                  role="tab"
                  aria-selected={labDomain === 'physics'}
                  onClick={() => setLabDomain('physics')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-4 py-2 text-[10.5px] sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    labDomain === 'physics'
                      ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25'
                      : 'text-slate-600 hover:text-sky-700 hover:bg-sky-50/70'
                  }`}
                >
                  <Waves className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                  Vật lý 2D
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={labDomain === 'chemistry'}
                  onClick={() => setLabDomain('chemistry')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-4 py-2 text-[10.5px] sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    labDomain === 'chemistry'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25'
                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/70'
                  }`}
                >
                  <Atom className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                  Hóa học 3D
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={labDomain === 'biology'}
                  onClick={() => setLabDomain('biology')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-4 py-2 text-[10.5px] sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    labDomain === 'biology'
                      ? 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-500/25'
                      : 'text-slate-600 hover:text-teal-700 hover:bg-teal-50/70'
                  }`}
                >
                  <Heart className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                  Sinh học
                </button>
              </div>

              <div className="text-xs font-semibold">
                {labDomain === 'math' && (
                  <span className="text-violet-700">
                    {plane ? 'Toán học 2D · Dựng hình trên mặt phẳng' : 'Hình học không gian 3D · Đặt điểm & đo khoảng cách, góc'}
                  </span>
                )}
                {labDomain === 'physics' && (
                  <span className="text-sky-700">
                    50 mô phỏng tương tác tính toán theo thời gian thực
                  </span>
                )}
                {labDomain === 'chemistry' && (
                  <span className="text-emerald-700">
                    118 nguyên tố · Bảng tuần hoàn & mô hình nguyên tử 3D
                  </span>
                )}
                {labDomain === 'biology' && (
                  <span className="text-teal-700">
                    15 cơ quan · Mặt cắt giải phẫu 3D & mô phỏng chức năng
                  </span>
                )}
              </div>
            </div>

            {labDomain === 'math' && (
              plane ? <PlaneLab/> : <SpatialGeometryLab initialSolidId={selectedMathId} />
            )}
            {labDomain === 'physics' && (
              <PhysicsLabView initialSimulationId={selectedPhysicsId} />
            )}
            {labDomain === 'chemistry' && (
              <ChemistryLabView initialModelId={selectedChemistryId} />
            )}
            {labDomain === 'biology' && <BiologyLabView />}
          </div>
        )}

        {((activeTab === 'assistant' && !showIntroduction) || visitedAssistant) && (
          <div hidden={activeTab !== 'assistant'}><AssistantView onOpenModel={handleOpenModel} onOpenKnowledge={item => {setSelectedKnowledgeId(item.id); navigate('knowledge');}} lesson={lesson} onRemoveLesson={item => setLesson(current => current === item ? null : current)} /></div>
        )}

        {activeTab === 'grading' && <GradingView />}
        <div hidden={activeTab !== 'roadmap' || showIntroduction}><LearningRoadmapView key={user.id} accountId={user.id} active={activeTab === 'roadmap' && !showIntroduction}
          onOpenKnowledge={item => {setSelectedKnowledgeId(item.id); navigate('knowledge');}}
          onOpenModel={handleOpenModel}/></div>

        {activeTab === 'knowledge' && (
          <KnowledgeBaseView key={selectedKnowledgeId} initialSelectedId={selectedKnowledgeId} onOpenModel={handleOpenModel} onAsk={item => { setLesson(item); navigate('assistant'); }} />
        )}

        {activeTab === 'curiosity' && <CuriosityView />}
        {activeTab === 'progress' && <EncouragementView />}
        {activeTab === 'settings' && <SettingsView user={user} onSave={onAccountChange}/>}
      </main>
    </div>
  );
}


