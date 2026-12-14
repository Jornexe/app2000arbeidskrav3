import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

const nb = {
  banner:'Studentoppgave ved Universitetet i Sørøst-Norge (USN)', brand:'Turistforeningen i Utopia',
  title:'Turbibliotek', intro:'Utforsk, registrer og vedlikehold turruter i Utopia.',
  collection:'Turruter', add:'Ny turrute', edit:'Rediger', remove:'Slett', search:'Søk etter tur eller område',
  all:'Alle vanskelighetsgrader', navn:'Turnavn', omrade:'Område', grad:'Vanskelighetsgrad', km:'Lengde (km)',
  lett:'Lett', middels:'Middels', krevende:'Krevende', save:'Lagre turrute', cancel:'Avbryt',
  editTitle:'Rediger turrute', delTitle:'Slett turrute', confirm:'Vil du slette «{{name}}»?',
  empty:'Ingen turruter å vise.', loading:'Henter turruter …', error:'Kunne ikke fullføre. Prøv igjen.',
  retry:'Prøv igjen', saved:'Turruten er lagret.', deleted:'Turruten er slettet.'
};
const en = {
  banner:'Student project at the University of South-Eastern Norway (USN)', brand:'Utopia Trekking Association',
  title:'Trail library', intro:'Explore, add and maintain hiking trails in Utopia.',
  collection:'Trails', add:'New trail', edit:'Edit', remove:'Delete', search:'Search trails or areas',
  all:'All difficulty levels', navn:'Trail name', omrade:'Area', grad:'Difficulty', km:'Distance (km)',
  lett:'Easy', middels:'Moderate', krevende:'Challenging', save:'Save trail', cancel:'Cancel',
  editTitle:'Edit trail', delTitle:'Delete trail', confirm:'Delete “{{name}}”?',
  empty:'No trails to display.', loading:'Loading trails …', error:'Could not complete the request. Please try again.',
  retry:'Retry', saved:'Trail saved.', deleted:'Trail deleted.'
};
i18n.use(initReactI18next).init({ resources:{ nb:{ translation:nb }, en:{ translation:en } },
  lng:localStorage.getItem('language') === 'en' ? 'en' : 'nb', fallbackLng:'nb', interpolation:{ escapeValue:false } });

const grades = ['lett','middels','krevende'];
const blank = { navn:'', omrade:'', grad:'lett', km:'' };
const endpoint = '/api/turruter';
async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(String(response.status));
  if (response.status !== 204) return response.json();
}

function App() {
  const { t, i18n } = useTranslation();
  const [trails, setTrails] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [grade, setGrade] = useState('');
  const [mode, setMode] = useState('');
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState(false);
  const dialog = useRef(null);
  async function load() {
    setFailed(false);
    try { setTrails(await request(endpoint)); } catch { setFailed(true); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    document.documentElement.lang = i18n.language;
    document.title = 'TiU · ' + t('title');
    localStorage.setItem('language', i18n.language);
  }, [i18n.language, t]);
  function open(action, trail = blank) {
    setDraft(trail); setMode(action); setFormError(false); setNotice('');
    dialog.current.showModal();
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFormError(false);
    try {
      const path = draft.id ? endpoint + '/' + draft.id : endpoint;
      if (mode === 'remove') {
        await request(path, { method:'DELETE' });
        setTrails(old => old.filter(row => row.id !== draft.id));
        setNotice('deleted');
      } else {
        const { navn, omrade, grad, km } = draft;
        const saved = await request(path, { method:draft.id ? 'PUT' : 'POST',
          headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ navn, omrade, grad, km:Number(km) }) });
        setTrails(old => draft.id ? old.map(row => row.id === draft.id ? saved : row) : [...old, saved]);
        setNotice('saved');
      }
      dialog.current.close();
    } catch { setFormError(true); } finally { setBusy(false); }
  }
  function field(key) {
    return { value:draft[key], onChange:event => setDraft({ ...draft, [key]:event.target.value }) };
  }
  const filtered = (trails ?? []).filter(row => (!grade || row.grad === grade) &&
    (row.navn + ' ' + row.omrade).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <>
    <aside>{t('banner')}</aside>
    <header><div className="wrap bar"><strong className="logo">TiU</strong><span>{t('brand')}</span>
      <select aria-label="Språk / Language" value={i18n.language} onChange={e => i18n.changeLanguage(e.target.value)}>
        <option value="nb">Norsk</option><option value="en">English</option>
      </select></div></header>
    <main className="wrap"><section className="hero"><h1>{t('title')}</h1><p>{t('intro')}</p></section>
      <section><div className="heading"><h2>{t('collection')} <small>{filtered.length}</small></h2>
        <button disabled={!trails} onClick={() => open('add')}>＋ {t('add')}</button></div>
        <div className="filters"><input type="search" aria-label={t('search')} placeholder={t('search')} value={query} onChange={e => setQuery(e.target.value)}/>
          <select aria-label={t('grad')} value={grade} onChange={e => setGrade(e.target.value)}>
            <option value="">{t('all')}</option>{grades.map(g => <option key={g} value={g}>{t(g)}</option>)}</select></div>
        <div role="status">{notice && t(notice)}</div>
        {failed ? <p>{t('error')} <button onClick={load}>{t('retry')}</button></p> : !trails ? <p>{t('loading')}</p> :
          filtered.length === 0 ? <p>{t('empty')}</p> : filtered.map(row => <article key={row.id}>
            <div className="name"><span>{row.omrade}</span><h3>{row.navn}</h3></div>
            <span className={'grade ' + row.grad}>{t(row.grad)}</span>
            <span>{row.km.toLocaleString(i18n.language)} km</span>
            <div className="actions"><button onClick={() => open('edit', row)}>{t('edit')}</button>
              <button onClick={() => open('remove', row)}>{t('remove')}</button></div></article>)}
      </section>
    </main>
    <dialog ref={dialog} aria-labelledby="dialog-heading" onClose={() => setMode('')} onCancel={e => { if (busy) e.preventDefault(); }}>
      <form key={mode} onSubmit={submit}><h2 id="dialog-heading">{t(mode === 'remove' ? 'delTitle' : mode === 'edit' ? 'editTitle' : 'add')}</h2>
        {mode === 'remove' ? <p>{t('confirm', { name:draft.navn })}</p> : <>
          {['navn','omrade'].map(key => <label key={key}>{t(key)}<input required maxLength={120} pattern=".*\S.*" {...field(key)}/></label>)}
          <label>{t('grad')}<select {...field('grad')}>{grades.map(g => <option value={g} key={g}>{t(g)}</option>)}</select></label>
          <label>{t('km')}<input required type="number" min="0" step="any" {...field('km')} onInput={e => e.target.setCustomValidity(e.target.valueAsNumber <= 0 ? t('km') + ' > 0' : '')}/></label></>}
        {formError && <p role="alert">{t('error')}</p>}
        <div className="buttons"><button type="button" className="secondary" disabled={busy} onClick={() => dialog.current.close()}>{t('cancel')}</button>
          <button disabled={busy}>{t(mode === 'remove' ? 'remove' : 'save')}</button></div>
      </form>
    </dialog>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
