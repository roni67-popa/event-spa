import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import events from './data/events.json';

const categories = ['концерт', 'выставка', 'лекция', 'спорт', 'детям'];
const readStore = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const saveStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const money = (n) => n === 0 ? 'Бесплатно' : `${n.toLocaleString('ru-RU')} ₽`;
const dateText = (value) => new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const day = (value) => new Date(value).toISOString().slice(0, 10);

function App() {
  const [favorites, setFavorites] = useState(() => readStore('favorites', []));
  const [registrations, setRegistrations] = useState(() => readStore('registrations', []));
  const [dark, setDark] = useState(() => localStorage.getItem('dark') === 'true');

  useEffect(() => saveStore('favorites', favorites), [favorites]);
  useEffect(() => saveStore('registrations', registrations), [registrations]);
  useEffect(() => { localStorage.setItem('dark', dark); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);

  const toggleFavorite = (id) => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const addRegistration = (registration) => setRegistrations(old => [...old, registration]);
  const removeRegistration = (id) => setRegistrations(old => old.filter(x => x.eventId !== id));

  return <div className="app-shell">
    <header className="topbar"><div className="header-inner">
      <Link className="logo" to="/"><span className="logo-mark">г.</span><span>город рядом<small>афиша мероприятий</small></span></Link>
      <nav aria-label="Главная навигация">
        <NavLink to="/" end>Афиша</NavLink>
        <NavLink to="/favorites">Избранное <span className="nav-count">{favorites.length}</span></NavLink>
        <NavLink to="/registrations">Мои регистрации</NavLink>
      </nav>
      <button className="theme-button" onClick={() => setDark(v => !v)} aria-label="Переключить тему">{dark ? '☀ Светлая' : '☾ Тёмная'}</button>
    </div></header>
    <main className="main-content"><Routes>
      <Route path="/" element={<Home favorites={favorites} toggleFavorite={toggleFavorite} />} />
      <Route path="/event/:id" element={<EventPage favorites={favorites} toggleFavorite={toggleFavorite} registrations={registrations} addRegistration={addRegistration} />} />
      <Route path="/favorites" element={<SavedPage title="Избранное" ids={favorites} favorites={favorites} toggleFavorite={toggleFavorite} empty="В избранном пока пусто." />} />
      <Route path="/registrations" element={<RegistrationsPage registrations={registrations} removeRegistration={removeRegistration} />} />
      <Route path="*" element={<NotFound />} />
    </Routes></main>
    <footer><div className="footer-inner"><span>город рядом © 2026</span><span>Находи интересные события рядом</span></div></footer>
  </div>;
}

function Home({ favorites, toggleFavorite }) {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const selectedCats = params.getAll('category');
  const price = params.get('price') || 'any';
  const period = params.get('period') || 'all';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const sort = params.get('sort') || 'date';
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (key === 'category') {
      const current = next.getAll('category');
      next.delete('category');
      const updated = current.includes(value) ? current.filter(x => x !== value) : [...current, value];
      updated.forEach(x => next.append('category', x));
    } else if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const reset = () => { setParams({}); setCustomFrom(''); setCustomTo(''); };

  const filtered = useMemo(() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const weekEnd = new Date(now); weekEnd.setDate(now.getDate() + 7);
    let list = events.filter(e => new Date(e.date) >= now);
    if (search.trim()) list = list.filter(e => e.title.toLowerCase().includes(search.trim().toLowerCase()));
    if (selectedCats.length) list = list.filter(e => selectedCats.includes(e.category));
    if (price === 'free') list = list.filter(e => e.price === 0);
    if (price === '500') list = list.filter(e => e.price <= 500);
    if (price === '1000') list = list.filter(e => e.price <= 1000);
    if (period === 'today') list = list.filter(e => day(e.date) === day(now));
    if (period === 'week') list = list.filter(e => new Date(e.date) <= weekEnd);
    if (period === 'custom') list = list.filter(e => (!from || day(e.date) >= from) && (!to || day(e.date) <= to));
    return list.sort((a, b) => sort === 'price' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : new Date(a.date) - new Date(b.date));
  }, [search, selectedCats.join(','), price, period, from, to, sort]);

  return <>
    <section className="hero"><div><p className="eyebrow">ПЛАНЫ НА БЛИЖАЙШЕЕ ВРЕМЯ</p><h1>Город не стоит<br/><em>на месте.</em></h1><p className="hero-text">Концерты, выставки, встречи и другие события — выбери, куда сходить.</p></div><div className="hero-note"><span className="note-star">✳</span><b>30 событий</b><small>уже ждут тебя</small></div></section>
    <section className="section-heading"><div><p className="eyebrow">ВЫБИРАЙ ИНТЕРЕСНОЕ</p><h2>Афиша событий</h2></div><span className="result-count">Найдено: {filtered.length}</span></section>
    <div className="toolbar"><label className="search-box"><span>⌕</span><input value={search} onChange={e => update('q', e.target.value)} placeholder="Поиск по названию..." aria-label="Поиск по названию"/><kbd>поиск</kbd></label>
      <label className="sort-box">Сортировка <select value={sort} onChange={e => update('sort', e.target.value)}><option value="date">По дате</option><option value="price">Сначала дешевле</option><option value="price-desc">Сначала дороже</option></select></label>
    </div>
    <div className="content-layout"><aside className="filters"><div className="filter-title"><h3>Фильтры</h3><button onClick={reset}>Сбросить</button></div>
      <div className="filter-group"><h4>Когда</h4>{[['all','Все даты'],['today','Сегодня'],['week','На этой неделе'],['custom','Выбрать период']].map(([v,t]) => <label className="radio-line" key={v}><input type="radio" name="period" checked={period === v} onChange={() => update('period', v)}/><span>{t}</span></label>)}
        {period === 'custom' && <div className="date-range"><label>От<input type="date" value={customFrom} onChange={e => {setCustomFrom(e.target.value); update('from',e.target.value);}}/></label><label>До<input type="date" value={customTo} onChange={e => {setCustomTo(e.target.value); update('to',e.target.value);}}/></label></div>}
      </div>
      <div className="filter-group"><h4>Категория</h4>{categories.map(c => <label className="check-line" key={c}><input type="checkbox" checked={selectedCats.includes(c)} onChange={() => update('category', c)}/><span>{c[0].toUpperCase()+c.slice(1)}</span></label>)}</div>
      <div className="filter-group"><h4>Цена</h4>{[['any','Любая'],['free','Бесплатно'],['500','До 500 ₽'],['1000','До 1000 ₽']].map(([v,t]) => <label className="radio-line" key={v}><input type="radio" name="price" checked={price === v} onChange={() => update('price',v)}/><span>{t}</span></label>)}</div>
    </aside>
    <section className="event-grid" aria-live="polite">{filtered.length ? filtered.map(event => <EventCard key={event.id} event={event} favorite={favorites.includes(event.id)} onFavorite={() => toggleFavorite(event.id)}/>) : <div className="empty-state"><span>⌕</span><h3>Ничего не найдено</h3><p>Попробуй изменить запрос или сбросить фильтры.</p><button className="primary-button" onClick={reset}>Сбросить фильтры</button></div>}</section></div>
  </>;
}

function EventCard({ event, favorite, onFavorite }) {
  return <article className="event-card"><Link to={`/event/${event.id}`} className="card-image"><img src={`${import.meta.env.BASE_URL}${event.image.replace(/^\//, '')}`} alt={`Иллюстрация: ${event.title}`} loading="lazy"/><span className="category-tag">{event.category}</span></Link><button className={`favorite-button ${favorite ? 'active' : ''}`} onClick={onFavorite} aria-label={favorite ? 'Убрать из избранного' : 'Добавить в избранное'}>{favorite ? '♥' : '♡'}</button><div className="card-body"><p className="card-date">{dateText(event.date)}</p><h3><Link to={`/event/${event.id}`}>{event.title}</Link></h3><p className="card-venue">⌖ {event.venue}</p><div className="card-bottom"><b>{money(event.price)}</b><Link className="more-link" to={`/event/${event.id}`}>Подробнее ↗</Link></div></div></article>;
}

function EventPage({ favorites, toggleFavorite, registrations, addRegistration }) {
  const { id } = useParams(); const event = events.find(e => e.id === Number(id));
  const [done, setDone] = useState(false);
  if (!event) return <NotFound />;
  const registered = registrations.some(r => r.eventId === event.id);
  return <div className="detail-page"><Link className="back-link" to="/">← Назад к афише</Link><div className="detail-layout"><div className="detail-main"><img className="detail-image" src={`${import.meta.env.BASE_URL}${event.image.replace(/^\//, '')}`} alt={`Иллюстрация: ${event.title}`}/><div className="detail-heading"><span className="category-tag static-tag">{event.category}</span><button className={`detail-fav ${favorites.includes(event.id) ? 'active' : ''}`} onClick={() => toggleFavorite(event.id)}>{favorites.includes(event.id) ? '♥ В избранном' : '♡ В избранное'}</button></div><h1>{event.title}</h1><div className="detail-info"><span>◷ {dateText(event.date)}</span><span>⌖ {event.venue}</span><span>₽ {money(event.price)}</span></div><h2>О мероприятии</h2>{event.description.split('\n\n').map((p,i) => <p className="description" key={i}>{p}</p>)}</div>
    <aside className="registration-card"><p className="eyebrow">УЧАСТИЕ</p><h2>{money(event.price)}</h2><p className="seats">Осталось мест: <b>{event.seats_left - registrations.filter(r => r.eventId === event.id).reduce((n,r)=>n+r.people,0)}</b></p>{done || registered ? <div className="success-box">✓ Вы зарегистрированы на это мероприятие.</div> : <RegistrationForm event={event} onSubmit={data => {addRegistration({...data,eventId:event.id,eventTitle:event.title,people:Number(data.people),date:event.date});setDone(true);}} currentCount={registrations.filter(r => r.eventId === event.id).reduce((n,r)=>n+r.people,0)}/>}</aside></div></div>;
}

function RegistrationForm({ event, onSubmit, currentCount }) {
  const [form, setForm] = useState({name:'',phone:'',email:'',people:'1',agree:false});
  const [errors, setErrors] = useState({}); const [touched, setTouched] = useState({});
  const left = event.seats_left - currentCount;
  const validate = (field, value, all=form) => {
    if (field === 'name' && (value.trim().length < 2 || value.trim().length > 50)) return 'Введите имя от 2 до 50 символов';
    if (field === 'phone' && !/^\+7 \d{3} \d{3}-\d{2}-\d{2}$/.test(value)) return 'Формат: +7 999 123-45-67';
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Введите корректный email';
    if (field === 'people' && (!Number.isInteger(Number(value)) || Number(value)<1 || Number(value)>5 || Number(value)>left)) return `Можно выбрать от 1 до ${Math.min(5,left)} мест`;
    if (field === 'agree' && !value) return 'Нужно ваше согласие';
    return '';
  };
  const change = (field,value) => { const next={...form,[field]:value};setForm(next);if(touched[field])setErrors(old=>({...old,[field]:validate(field,value,next)})); };
  const blur = field => {setTouched(old=>({...old,[field]:true}));setErrors(old=>({...old,[field]:validate(field,form[field])}));};
  const submit = e => {e.preventDefault();const next={};Object.keys(form).forEach(k=>next[k]=validate(k,form[k]));setErrors(next);setTouched({name:true,phone:true,email:true,people:true,agree:true});if(Object.values(next).every(x=>!x))onSubmit(form);};
  return <form className="registration-form" onSubmit={submit} noValidate>
    <label>Ваше имя<input value={form.name} onChange={e=>change('name',e.target.value)} onBlur={()=>blur('name')} placeholder="Как к вам обращаться"/>{errors.name&&<small className="error">{errors.name}</small>}</label>
    <label>Телефон<input value={form.phone} onChange={e=>{let v=e.target.value.replace(/[^\d+]/g,'');if(v.startsWith('8'))v='+7'+v.slice(1);if(v.startsWith('7'))v='+'+v;if(!v.startsWith('+7'))v='+7'+v.replace(/^\+/,'');let d=v.slice(2).replace(/\D/g,'').slice(0,10);let out='+7';if(d.length)out+=' '+d.slice(0,3);if(d.length>3)out+=' '+d.slice(3,6);if(d.length>6)out+='-'+d.slice(6,8);if(d.length>8)out+='-'+d.slice(8,10);change('phone',out);}} onBlur={()=>blur('phone')} placeholder="+7 999 123-45-67" inputMode="tel"/>{errors.phone&&<small className="error">{errors.phone}</small>}</label>
    <label>Email<input type="email" value={form.email} onChange={e=>change('email',e.target.value)} onBlur={()=>blur('email')} placeholder="mail@example.com"/>{errors.email&&<small className="error">{errors.email}</small>}</label>
    <label>Количество мест<select value={form.people} onChange={e=>change('people',e.target.value)} onBlur={()=>blur('people')}>{Array.from({length:Math.max(0,Math.min(5,left))},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select>{errors.people&&<small className="error">{errors.people}</small>}</label>
    <label className="agree-line"><input type="checkbox" checked={form.agree} onChange={e=>change('agree',e.target.checked)} onBlur={()=>blur('agree')}/>Согласен(на) на обработку персональных данных</label>{errors.agree&&<small className="error">{errors.agree}</small>}
    <button className="primary-button full" type="submit" disabled={left<1}>Зарегистрироваться</button>
  </form>;
}

function SavedPage({ title, ids, favorites, toggleFavorite, empty }) {
  const list = events.filter(e => ids.includes(e.id));
  return <><div className="simple-heading"><p className="eyebrow">ТВОИ СОБЫТИЯ</p><h1>{title}</h1></div>{list.length ? <div className="event-grid saved-grid">{list.map(e=><EventCard key={e.id} event={e} favorite={favorites.includes(e.id)} onFavorite={()=>toggleFavorite(e.id)}/>)}</div> : <div className="empty-state page-empty"><span>♡</span><h3>{empty}</h3><p>Добавляй понравившиеся события, чтобы не потерять их.</p><Link className="primary-button" to="/">Посмотреть афишу</Link></div>}</>;
}

function RegistrationsPage({ registrations, removeRegistration }) {
  const [cancelId,setCancelId]=useState(null);
  return <><div className="simple-heading"><p className="eyebrow">ТВОИ ПЛАНЫ</p><h1>Мои регистрации</h1></div>{registrations.length ? <div className="registration-list">{registrations.map((r,i)=><article className="registration-item" key={`${r.eventId}-${i}`}><div><p className="card-date">{dateText(r.date)}</p><h3>{r.eventTitle}</h3><p>{r.name} · {r.people} {r.people===1?'место':'места'}</p><small>{r.email}</small></div><button className="cancel-button" onClick={()=>setCancelId(i)}>Отменить</button>{cancelId===i&&<div className="confirm-pop"><p>Отменить регистрацию?</p><button onClick={()=>{removeRegistration(r.eventId);setCancelId(null);}}>Да, отменить</button><button onClick={()=>setCancelId(null)}>Оставить</button></div>}</article>)}</div> : <div className="empty-state page-empty"><span>▤</span><h3>Пока нет регистраций</h3><p>Здесь появятся мероприятия, на которые ты запишешься.</p><Link className="primary-button" to="/">Найти мероприятие</Link></div>}</>;
}

function NotFound(){return <div className="empty-state page-empty"><span>404</span><h3>Страница не найдена</h3><p>Возможно, ссылка неправильная или мероприятие уже удалено.</p><Link className="primary-button" to="/">На главную</Link></div>}

export default App;
