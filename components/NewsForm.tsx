'use client';

import DataBody from './data/DataBody';
import {linked,dataIndex} from '@/lib/dataEdition';
import {emptyEnglish,type English} from '@/lib/edition';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TmdbPicker from './TmdbPicker';
import ImportPanel from './ImportPanel';
import {excerpt} from '@/lib/markdown';
import EditorialStudio from './EditorialStudio';
import {inspectArticle} from './Preflight';
import {uploadEditorialImage} from '@/lib/editorUpload';
import TagInput from './TagInput';
import { mdToHtml, readingTime } from '@/lib/markdown';
import { IconImage } from './Icons';

type Initial = { en?:English & {stale:boolean;publicSlug:string|null}; slug?:string; id?: string; title?: string; summary?: string; coverImage?: string | null; body?: string; movieId?: string | null; movieTitle?: string | null; publishAt?: string | null; isDraft?: boolean; tags?: string[] };
type MovieOption = { id: string; title: string; year: string | null };

type Tab = 'text' | 'foto' | 'zarazeni' | 'publikovani';

export default function NewsForm({ initial, authorName,editorId,draftOnly=false }: { editorId:string;draftOnly?:boolean;initial?: Initial; authorName?: string | null }) {
  const [rawEn,change]=useState<English>(initial?.en||emptyEnglish);
  const [enPublic,setEnPublic]=useState(initial?.en?.publicSlug||'');
  const [enStatus,statusEN]=useState('');
  const [englishTab,switchEN]=useState(false);
  const [version,bump]=useState(0);

  const [generation,resetEditor]=useState(0);
  const [imported,setImported]=useState(false);
  const router = useRouter();
  const isEdit = !!initial?.id;
  const wasDraft = !!initial?.isDraft;

  const [title, setTitle] = useState(initial?.title || '');
  const [summary, setSummary] = useState(initial?.summary || '');
  const [cover, setCover] = useState(initial?.coverImage || '');
  const [body, setBody] = useState(initial?.body || '');
  const en={...rawEn,body:linked(body,rawEn.body)};
  const englishData=Object.values(en).some(Boolean)?en:undefined;
  const [movieId, setMovieId] = useState(initial?.movieId || '');
  const [movieLabel, setMovieLabel] = useState(initial?.movieTitle || '');
  const [tags, setTags] = useState<string[]>(initial?.tags || []);
  const [publishAt, setPublishAt] = useState(() => {
    if (!initial?.publishAt) return '';
    const d = new Date(initial.publishAt);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  // Filmov je na webe tisíce — namiesto natiahnutia celého zoznamu (ktorý by
  // aj tak orezal len na pár stovák najnovších) sa teraz vyhľadáva za behu,
  // rovnako ako pri vkladaní odkazov priamo do textu článku.
  const [movieQuery, setMovieQuery] = useState('');
  const [movieResults, setMovieResults] = useState<MovieOption[]>([]);
  const [movieSearching, setMovieSearching] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState<'draft' | 'publish' | null>(null);
  const [tab, setTab] = useState<Tab>('text');
  const [device, setDevice] = useState<'pc' | 'mobil'>('pc');

  async function searchMovies(q: string) {
    setMovieQuery(q);
    if (q.trim().length < 2) {
      setMovieResults([]);
      return;
    }
    setMovieSearching(true);
    try {
      const res = await fetch(`/api/editor-search?q=${encodeURIComponent(q.trim())}&type=movie`);
      const data = await res.json();
      setMovieResults(data.movies || []);
    } finally {
      setMovieSearching(false);
    }
  }

  function pickMovie(m: MovieOption) {
    setMovieId(m.id);
    setMovieLabel(`${m.title}${m.year ? ` (${m.year})` : ''}`);
    setMovieQuery('');
    setMovieResults([]);
  }

  function clearMovie() {
    setMovieId('');
    setMovieLabel('');
  }

  const [busy,setBusy]=useState(false);
  const [checking,setChecking]=useState(false);
  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file=e.target.files?.[0];
    e.target.value='';
    if(!file||busy)return;
    setBusy(true);
    setError('');
    try{setCover(await uploadEditorialImage(file))}
    catch(err){setError(err instanceof Error?err.message:'Chyba nahrání')}
    finally{setBusy(false)}
  }

  async function submit(e: React.FormEvent, asDraft: boolean) {
    e.preventDefault();
    if(busy||loading||checking)return;
    try{dataIndex(body);linked(body,rawEn.body,true)}catch(err){setError((err as Error).message);return}
    if(asDraft&&englishTab&&initial?.id&&!draftOnly){
      setLoading('draft');statusEN('');
      try{
        const r=await fetch('/api/admin/news/english?id='+encodeURIComponent(initial.id),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(en)});
        if(!r.ok)throw Error();
        change({...en,live:false});statusEN('English draft saved. Czech content unchanged.');
      }catch{statusEN('Could not save English draft. Try again.')}
      finally{setLoading(null)}
      return;
    }
    if (!title.trim()) {
      setError('Zadejte prosím titulek.');
      setTab('text');
      return;
    }
    if((imported||draftOnly)&&!asDraft){setError('Import nejprve uložte jako koncept.');return;}
    if ((!asDraft||(isEdit&&!wasDraft)) && tags.length < 5) {
      setError('Přidejte alespoň 5 tagů.');
      setTab('zarazeni');
      return;
    }
    setLoading(asDraft ? 'draft' : 'publish');
    setError('');
    try {
      if(!asDraft){
        setChecking(true);
        const notes=await inspectArticle(title,summary,body,html,cover,initial?.id);
        setChecking(false);
        if(!window.confirm([en.live?"Publikovat také anglickou verzi":"EN · bez publikace",'Kontrola před uložením',...notes.length?notes:['Bez zjištěných problémů.'],scheduled?'Naplánovat článek?':isEdit&&!wasDraft?'Uložit změny?':'Publikovat článek?'].join('\n')))return;
      }
      const payload = { en:englishData,title, summary:summary.trim()||excerpt(body,155), coverImage: cover, body, movieId: movieId || null, publishAt: publishAt || null, isDraft: asDraft, tags };
      const res = await fetch(asDraft&&(imported||draftOnly||((!isEdit||wasDraft)&&tags.length<5))?'/api/admin/news/drafts'+(isEdit?'?id='+encodeURIComponent(initial!.id!):''):isEdit ? `/api/news/${initial!.id}` : '/api/news', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Uložení se nezdařilo.');
      setImported(false);
      if(asDraft&&isEdit&&wasDraft&&(imported||draftOnly||tags.length<5))setPublishAt('');
      router.push(asDraft ? `/admin/news/${data.id}/edit` : '/admin/news');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setChecking(false);setLoading(null);
    }
  }

  const scheduled = !!publishAt && new Date(publishAt) > new Date();
  const status = wasDraft || !isEdit ? { text: isEdit ? 'Koncept' : 'Nová novinka', c: '#6236d5' } : scheduled ? { text: 'Naplánováno', c: '#e08a00' } : { text: 'Publikováno', c: '#18a35b' };
  const tabs: { key: Tab; label: string; badge?: string }[] = [
    { key: 'text', label: 'Text' },
    { key: 'foto', label: 'Titulní fotka', badge: cover ? undefined : '!' },
    { key: 'zarazeni', label: 'Zařazení', badge: tags.length < 5 ? `${tags.length}/5` : undefined },
    { key: 'publikovani', label: 'Publikování' }
  ];
  const html = mdToHtml(body);
  const dateLabel = (publishAt ? new Date(publishAt) : new Date()).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <form onSubmit={(e) => submit(e, false)} className="kf-ed">
      {/* Horná lišta */}
      <div className="kf-ed-top">
        <div className="kf-ed-top-l">
          <b>{isEdit ? 'Upravit novinku' : 'Nová novinka'}</b>
          <span className="kf-ed-st" style={{ color: status.c }}>{status.text}</span>
        </div>
        {error && <span className="kf-ed-err">{error}</span>}
        <div className="kf-ed-top-r">
          <button type="button" onClick={() => router.back()} className="kf-ed-btn ghost">Zrušit</button>
          <button type="button" onClick={(e) => submit(e, true)} disabled={busy||loading !== null} className="kf-ed-btn line">
            {loading === 'draft' ? 'Ukládám…' : englishTab&&initial?.id&&!draftOnly?'Save English draft':'Uložit koncept'}
          </button>
          <button type="submit" hidden={draftOnly} disabled={draftOnly||imported||busy||loading !== null} className="kf-ed-btn acid">
            {busy?'Nahrávám…':checking?'Kontroluji…':loading === 'publish' ? 'Ukládám…' : scheduled ? 'Naplánovat' : wasDraft || !isEdit ? 'Publikovat' : 'Uložit změny'}
          </button>
        </div>
      </div>

      <div className="kf-ed-split">
        {/* Ľavá strana — editor */}
        <section className="kf-ed-left" inert={!!loading}>
          <div className="kf-ed-tabs" aria-label="Jazyk článku">
            <button type="button" disabled={busy} aria-selected={!englishTab} onClick={()=>{switchEN(false);setTab('text')}}>Čeština</button>
            <button type="button" disabled={busy} aria-selected={englishTab} onClick={()=>{switchEN(true);setTab('text')}}>English · {enPublic?'Live':en.title?'Draft':'Add'}</button>
          </div>
          <div className="kf-ed-tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.key} type="button" role="tab" disabled={busy} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
                {englishTab&&t.key==='text'?'English article':t.label}
                {t.badge && <em>{t.badge}</em>}
              </button>
            ))}
          </div>

          <div hidden={tab!=='text'||!englishTab} lang="en">
            {!draftOnly&&initial?.id&&!wasDraft&&!scheduled&&<button type="button" className="kf-ed-btn acid" disabled={busy||loading!==null} onClick={async()=>{
              if(!window.confirm('Publish this English version now? The Czech article will stay unchanged.'))return;
              setLoading('publish');
              try{
                const r=await fetch('/api/admin/news/english?id='+encodeURIComponent(initial.id!),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...en,live:true})});
                if(!r.ok)throw Error();
                setEnPublic((await r.json()).slug);change({...en,live:false});statusEN('English version published.');
              }catch{statusEN('Publication failed. Check the title, summary, text and unique slug.')}
              finally{setLoading(null)}
            }}>{enPublic?'Update live English version':'Publish English version'}</button>}
            {enPublic&&<a href={'/en/news/'+enPublic} target="_blank" rel="noopener">View published English article</a>}
            {enStatus&&<p role="status">{enStatus}</p>}
            {initial?.en?.stale&&<p role="alert">The Czech article has changed. Check this edition before publishing.</p>}
            {(['title','summary','slug','seoTitle','description'] as const).map((field,i)=><div className="kf-ed-fld" key={field}>
              <label htmlFor={'en-'+field}>{['Headline','Summary','URL slug · generated if blank','SEO title','SEO description'][i]}</label>
              <input className="kf-ed-inp" id={'en-'+field} value={en[field]} onChange={e=>change({...en,[field]:e.target.value})}/>
            </div>)}
            <button type="button" disabled={busy||!body} onClick={()=>{if(!en.body||confirm('Replace the English body with Czech blocks?')){change({...en,body});bump(v=>v+1)}}}>Copy Czech blocks and images</button>
            <div className="kf-ed-body">{englishTab&&<EditorialStudio en key={version} busy={busy} onBusy={setBusy} value={en.body} onChange={body=>change(old=>({...old,body}))}/>}</div>
            <details><summary>Preview English article</summary><h1>{en.title}</h1><p>{en.summary}</p><DataBody en html={mdToHtml(en.body)}/></details>
            {!draftOnly&&<label style={{display:'block',padding:'18px 0'}}><input type="checkbox" checked={en.live} onChange={e=>change({...en,live:e.target.checked})}/> Publish English on the next Czech publish or update</label>}
            <p>Draft saves never publish. Existing English articles stay online until the next English publication. Cover, film and schedule are shared.</p>
          </div>
          <div hidden={tab !== 'text'||englishTab}>
            <ImportPanel current={{en:englishData,title,summary,body,coverImage:cover,movieId,tags,publishAt}}
              busy={busy} onBusy={setBusy} allowImport={!isEdit||wasDraft} slug={initial?.slug}
              storageKey={'kf:edit:'+editorId+':'+(initial?.id||'new')}
              apply={v=>{
                change({...v.en||emptyEnglish,live:false});bump(n=>n+1);setTitle(v.title);setSummary(v.summary);setBody(v.body);setCover(v.coverImage);
                setMovieId(v.movieId);setMovieLabel(v.movieId);setTags(v.tags);setPublishAt(v.publishAt);
                resetEditor(i=>i+1);setImported(!isEdit||wasDraft);setError('');
              }}/>
              <div className="kf-ed-fld">
                <label htmlFor="ed-title">Titulek <small>{title.length} znaků</small></label>
                <textarea id="ed-title" rows={2} className="kf-ed-inp big" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Název novinky…" />
              </div>
              <div className="kf-ed-fld">
                <label htmlFor="ed-perex">Perex <small>{summary.length} / 200</small></label>
                <textarea id="ed-perex" rows={3} className="kf-ed-inp serif" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={200} placeholder="Krátký popis, který se zobrazí na kartě novinky (1–2 věty)…" />
              </div>
              <div className="kf-ed-fld">
                <label>Text článku <small>{readingTime(body)} min čtení</small></label>
                <div className="kf-ed-body"><EditorialStudio key={generation} busy={busy} onBusy={setBusy} value={body} onChange={setBody} /></div>
              </div>
            </div>

          {tab === 'foto' && (
            <div className="kf-ed-fld">
              <label>Titulní fotka</label>
              <TmdbPicker initial={movieLabel.replace(/ \(\d{4}\)$/,'')} pick={url=>setCover(url)}/>
              <label htmlFor="news-cover-upload" className={`kf-ed-cover ${cover ? 'has' : ''}`} style={cover ? { backgroundImage: `url('${cover}')` } : undefined}>
                {cover ? <span>Změnit fotku</span> : (<><IconImage className="w-8 h-8" /><b>Nahrát titulní fotku</b><small>Ideálně na šířku, alespoň 1200 px</small></>)}
              </label>
              <input disabled={busy} id="news-cover-upload" type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
              {cover && <button type="button" onClick={() => setCover('')} className="kf-ed-link danger">Odebrat fotku</button>}
              <p className="kf-ed-hint">Obrázky a videa z YouTube do textu vkládáte tlačítky v nástrojové liště na kartě Text.</p>
            </div>
          )}

          {tab === 'zarazeni' && (
            <>
              <div className="kf-ed-fld" style={{ position: 'relative' }}>
                <label>Související film nebo seriál</label>
                {movieLabel ? (
                  <div className="kf-ed-film">
                    <b>{movieLabel}</b>
                    <button type="button" onClick={clearMovie} className="kf-ed-link danger">Odebrat</button>
                  </div>
                ) : (
                  <input className="kf-ed-inp" value={movieQuery} onChange={(e) => searchMovies(e.target.value)} placeholder="Pište název filmu nebo seriálu…" />
                )}
                {movieQuery.trim().length >= 2 && !movieLabel && (
                  <div className="kf-ed-drop">
                    {movieSearching ? <p>Hledám…</p> : movieResults.length === 0 ? <p>Nic se nenašlo.</p> : movieResults.map((m) => (
                      <button key={m.id} type="button" onClick={() => pickMovie(m)}>{m.title}{m.year ? ` (${m.year})` : ''}</button>
                    ))}
                  </div>
                )}
                <p className="kf-ed-hint">Novinka se zobrazí i na profilu filmu a u herců, kteří v něm hráli.</p>
              </div>
              <div className="kf-ed-fld">
                <label>Tagy <small style={{ color: tags.length < 5 ? '#e0435d' : undefined }}>{tags.length < 5 ? `ještě ${5 - tags.length} (minimum 5)` : `${tags.length} tagů`}</small></label>
                <TagInput tags={tags} onChange={setTags} />
                <p className="kf-ed-hint">První tag se zobrazí jako štítek nad titulkem.</p>
              </div>
            </>
          )}

          {tab === 'publikovani' && (
            <div className="kf-ed-fld">
              <label>Kdy zveřejnit</label>
              <div className="kf-ed-seg">
                <button type="button" aria-pressed={!publishAt} onClick={() => setPublishAt('')}>Ihned</button>
                <button type="button" aria-pressed={!!publishAt} onClick={() => !publishAt && setPublishAt(nowLocal(60))}>Naplánovat</button>
              </div>
              {publishAt && <input type="datetime-local" className="kf-ed-inp" style={{ marginTop: 12 }} value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />}
              <p className="kf-ed-hint">{publishAt ? 'Novinka se nikde na webu nezobrazí, dokud tento čas nenastane.' : 'Po kliknutí na Publikovat se novinka hned zobrazí na webu.'}</p>
              <ul className="kf-ed-chk">
                <li className={title.trim() ? 'ok' : ''}>Titulek</li>
                <li className={summary.trim() ? 'ok' : ''}>Perex</li>
                <li className={body.trim() ? 'ok' : ''}>Text článku</li>
                <li className={cover ? 'ok' : ''}>Titulní fotka</li>
                <li className={movieId ? 'ok' : ''}>Propojení s filmem (nepovinné)</li>
                <li className={tags.length >= 5 ? 'ok' : ''}>Alespoň 5 tagů</li>
              </ul>
            </div>
          )}
        </section>

        {/* Pravá strana — živý náhľad */}
        <section className="kf-ed-right">
          <div className="kf-ed-pvh">
            <span>Živý náhled</span>
            <div className="kf-ed-seg sm">
              <button type="button" aria-pressed={device === 'pc'} onClick={() => setDevice('pc')}>Počítač</button>
              <button type="button" aria-pressed={device === 'mobil'} onClick={() => setDevice('mobil')}>Mobil</button>
            </div>
          </div>
          <div className={`kf-ed-pv ${device}`}>
            <div className="kf kf-ed-art">
              <header className="kf-ed-hero" style={cover ? { backgroundImage: `linear-gradient(0deg,#101018 8%,#10101866 62%,#10101822),url('${cover}')` } : undefined}>
                <div>
                  {tags[0] && <span className="kf-tag">{tags[0]}</span>}
                  <h1>{title || 'Název novinky'}</h1>
                  {summary && <p>{summary}</p>}
                  <div className="by"><span className="av">{(authorName || 'R').slice(0, 1).toUpperCase()}</span><b>{authorName || 'Redakce'}</b><span className="rb">REDAKCE</span><small>{dateLabel} · {readingTime(body)} min čtení</small></div>
                </div>
              </header>
              <DataBody className="kf-art-body kf-ed-pvbody" html={html||"<p>Zatím nic nenapsáno…</p>"}/>
            </div>
          </div>
        </section>
      </div>
    </form>
  );
}

function nowLocal(addMin: number) {
  const d = new Date(Date.now() + addMin * 60000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
