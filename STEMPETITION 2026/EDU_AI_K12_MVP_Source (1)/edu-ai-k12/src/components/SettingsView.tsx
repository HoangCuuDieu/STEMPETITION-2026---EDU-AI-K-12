import { useEffect, useState } from 'react';
import { BookOpen, Settings, UserRound } from 'lucide-react';
import { request, type Account } from '../services/account';

const inputStyle = 'mt-1.5 w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-violet-500';
const actionStyle = 'rounded-xl border border-violet-300 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50';
const saveStyle = 'rounded-xl bg-violet-700 px-5 py-2.5 font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-40';

export function SettingsView({ user, onSave }: { user: Account; onSave: (account: Account) => void }) {
  const en = user.ui_language === 'en';
  const tr = (vi: string, english: string) => en ? english : vi;
  const [section, setSection] = useState<'account' | 'profile'>('account');
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState(user.grade ?? null);
  const [email, setEmail] = useState(user.email ?? '');
  const [language, setLanguage] = useState(user.ui_language ?? 'vi');
  const [editEmail, setEditEmail] = useState(false);
  const [editPassword, setEditPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [profile, setProfile] = useState('');
  const [savedProfile, setSavedProfile] = useState('');
  const [profileReady, setProfileReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    request('learning-profile').then(data => {
      if (!active) return;
      setProfile(data.profile_text);
      setSavedProfile(data.profile_text);
      setProfileReady(true);
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!profileReady || busy || profile !== savedProfile) return;
    let active = true;
    const refresh = () => {
      request('learning-profile').then(data => {
        if (active) { setProfile(data.profile_text); setSavedProfile(data.profile_text); }
      }).catch(() => {});
    };
    window.addEventListener('learning-profile-updated', refresh);
    return () => { active = false; window.removeEventListener('learning-profile-updated', refresh); };
  }, [profileReady, busy, profile, savedProfile]);

  const emailChanged = email.trim().toLowerCase() !== (user.email ?? '').toLowerCase();
  const accountDirty = name.trim() !== user.name || grade !== (user.grade ?? null) || emailChanged ||
    language !== (user.ui_language ?? 'vi') || Boolean(newPassword);
  const credentialChange = emailChanged || Boolean(newPassword);
  const accountValid = Boolean(name.trim() && email.trim() && (user.role === 'teacher' || grade)) &&
    (!credentialChange || Boolean(currentPassword)) &&
    (!newPassword || (newPassword.length >= 10 && newPassword === confirmation));
  const canSave = !busy && (section === 'account' ? accountDirty && accountValid : profileReady && profile !== savedProfile);

  async function save() {
    if (!canSave) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (section === 'account') {
        const account = await request('auth/settings', {
          name: name.trim(), grade, email: email.trim(), ui_language: language,
          current_password: currentPassword, new_password: newPassword,
        });
        onSave(account);
        setName(account.name); setEmail(account.email); setGrade(account.grade ?? null);
        setCurrentPassword(''); setNewPassword(''); setConfirmation('');
        setEditEmail(false); setEditPassword(false);
      } else {
        const data = await request('learning-profile', {profile_text: profile});
        setProfile(data.profile_text); setSavedProfile(data.profile_text);
      }
      setNotice(tr('Đã lưu thay đổi.', 'Changes saved.'));
    } catch (err) { setError(err instanceof Error ? err.message : tr('Không lưu được.', 'Could not save.')); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <h1 className="flex items-center gap-3 text-3xl font-extrabold"><Settings className="text-violet-700" size={30}/>{tr('Cài đặt','Settings')}</h1>
    <div className="grid gap-4 md:grid-cols-[minmax(200px,1fr)_minmax(0,3fr)]">
      <aside className="rounded-2xl border border-indigo-200 bg-white p-2 shadow-sm">
        {([
          ['account', UserRound, tr('Thông tin tài khoản','Account information')],
          ['profile', BookOpen, tr('Hồ sơ học tập','Learning profile')],
        ] as const).map(([key, Icon, label]) => <button key={key} type="button" disabled={busy}
          aria-current={section === key ? 'page' : undefined}
          onClick={() => { setSection(key); setNotice(''); setError(''); }}
          className={'flex w-full items-center gap-3 rounded-xl border-l-4 px-3 py-3 text-left font-semibold ' +
            (section === key ? 'border-violet-600 bg-violet-100 text-violet-900' : 'border-transparent hover:bg-slate-50')}>
          <Icon size={21}/>{label}
        </button>)}
      </aside>
      <form onSubmit={event => {event.preventDefault(); void save();}} className="flex min-w-0 flex-col gap-5 rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm sm:p-7">
        {section === 'account' ? <>
          <h2 className="border-b border-indigo-100 pb-4 text-2xl font-extrabold">{tr('Thông tin tài khoản','Account information')}</h2>
          <div className="space-y-3">
            <h3 className="text-lg font-bold">{tr('Hồ sơ cá nhân','Personal information')}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">{tr('Họ và tên','Full name')}<input className={inputStyle} value={name} maxLength={100} required onChange={e => setName(e.target.value)}/></label>
              <label className="text-sm font-semibold">{tr('Lớp','Grade')}<select className={inputStyle} value={grade ?? ''} onChange={e => setGrade(e.target.value ? Number(e.target.value) : null)}>
                <option value="">{tr('Chọn lớp','Select grade')}</option>
                {Array.from({length:12},(_,i) => <option key={i+1} value={i+1}>{tr('Lớp','Grade')} {i+1}</option>)}
              </select></label>
            </div>
          </div>
          <div className="space-y-3 border-t border-indigo-100 pt-5">
            <h3 className="text-lg font-bold">{tr('Thông tin đăng nhập','Sign-in information')}</h3>
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 text-sm font-semibold">Email<input type="email" required readOnly={!editEmail} className={inputStyle} value={email} onChange={e => setEmail(e.target.value)}/></label>
              <button type="button" className={actionStyle} onClick={() => { setEditEmail(!editEmail); if (editEmail) setEmail(user.email ?? ''); }}>{editEmail ? tr('Hủy','Cancel') : tr('Đổi email','Change email')}</button>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{tr('Mật khẩu','Password')}</p><div className={inputStyle} aria-label={tr('Mật khẩu được bảo vệ','Password protected')}>••••••••••</div></div>
              <button type="button" className={actionStyle} onClick={() => { setEditPassword(!editPassword); if (editPassword) {setNewPassword(''); setConfirmation('');} }}>{editPassword ? tr('Hủy','Cancel') : tr('Đổi mật khẩu','Change password')}</button>
            </div>
            {(editEmail || editPassword) && <label className="block text-sm font-semibold">{tr('Mật khẩu hiện tại','Current password')}<input className={inputStyle} type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)}/></label>}
            {editPassword && <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">{tr('Mật khẩu mới (ít nhất 10 ký tự)','New password (10+ characters)')}<input type="password" autoComplete="new-password" className={inputStyle} value={newPassword} maxLength={200} onChange={e => setNewPassword(e.target.value)}/></label>
              <label className="text-sm font-semibold">{tr('Nhập lại mật khẩu mới','Confirm new password')}<input type="password" autoComplete="new-password" className={inputStyle} value={confirmation} maxLength={200} onChange={e => setConfirmation(e.target.value)}/></label>
            </div>}
          </div>
          <div className="space-y-3 border-t border-indigo-100 pt-5">
            <h3 className="text-lg font-bold">{tr('Ngôn ngữ trang web','Website language')}</h3>
            <div className="flex flex-wrap items-center gap-3">
              <select aria-label={tr('Ngôn ngữ trang web','Website language')} className={inputStyle + ' max-w-sm'} value={language} onChange={e => setLanguage(e.target.value as 'vi' | 'en')}>
                <option value="vi">Tiếng Việt</option><option value="en">English (beta)</option>
              </select>
              <p className="text-sm text-slate-500">{tr('Áp dụng cho thanh điều hướng và Cài đặt.','Applies to navigation and Settings.')}</p>
            </div>
          </div>
        </> : <>
          <h2 className="text-2xl font-extrabold">{tr('Cá nhân hóa trợ lý','Personalize your assistant')}</h2>
          <p className="text-slate-600">{tr('Trợ lý AI cập nhật hồ sơ từ bài làm và tiến độ học tập để hướng dẫn phù hợp với bạn. Bạn có thể xem, chỉnh sửa hoặc xóa nội dung bất cứ lúc nào.','The AI assistant updates your profile from learning activity to tailor its guidance. You can view, edit, or clear it at any time.')}</p>
          <textarea aria-label={tr('Hồ sơ học tập','Learning profile')} value={profile} onChange={e => setProfile(e.target.value)} maxLength={2000} disabled={!profileReady || busy}
            placeholder={tr('Nhập mục tiêu, kiến thức cần luyện và cách học bạn ưu tiên…','Describe your goals, topics to practice, and learning preferences…')}
            className="min-h-[22rem] flex-1 resize-y rounded-xl border border-indigo-200 bg-slate-50/70 p-4 leading-relaxed outline-none focus:border-violet-500"/>
          <p className="text-right text-xs text-slate-500">{profile.length}/2000</p>
        </>}
        <div className="mt-auto flex flex-wrap items-center justify-end gap-3 border-t border-indigo-100 pt-4">
          {error && <p role="alert" className="mr-auto text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="mr-auto text-sm text-emerald-700">{notice}</p>}
          <button type="submit" disabled={!canSave} className={saveStyle}>{busy ? tr('Đang lưu…','Saving…') : tr('Lưu thay đổi','Save changes')}</button>
        </div>
      </form>
    </div>
  </div>;
}
