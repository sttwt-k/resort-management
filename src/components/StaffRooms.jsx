import { useRef, useState } from 'react';
import { BedDouble, CalendarDays, Check, Clock, DoorOpen, Ellipsis, Lock, LogOut, Package, Sparkles, X } from 'lucide-react';
import { addDays, formatThaiDate } from '../lib/utils';

const states = {
  available: ['ว่าง', Check, 'bg-emerald-100 text-emerald-800'],
  occupied: ['มีผู้พัก', BedDouble, 'bg-orange-100 text-orange-900'],
  temporary: ['รายชั่วโมง', Clock, 'bg-amber-100 text-amber-900'],
  booked: ['จองแล้ว', CalendarDays, 'bg-sky-100 text-sky-900'],
  dirty: ['รอทำความสะอาด', Sparkles, 'bg-purple-100 text-purple-800'],
};
const tabs = [['ห้องพัก', BedDouble], ['การจอง', CalendarDays], ['แม่บ้าน', Sparkles], ['เพิ่มเติม', Ellipsis]];
const primary = 'flex items-center justify-center gap-2 rounded-xl bg-emerald-900 text-white font-bold min-h-12 px-4 disabled:opacity-50 hover:bg-emerald-800';
const secondary = 'flex items-center justify-center gap-2 rounded-xl bg-emerald-50 text-emerald-900 font-bold min-h-12 px-4 hover:bg-emerald-100';

function rowFor(room, result) {
  const { status, booking } = result;
  const kind = room.cleaningStatus === 'dirty' && status === 'available' ? 'dirty' : status;
  const action = kind === 'available' ? 'in' : ['occupied','temporary'].includes(kind) ? 'out' : null;
  return {room, status, booking, kind, action};
}

export function StaffRooms({ rooms, bookings, ready, date, today, setDate, lookup, checkIn, checkOut,
  booked, hourly, clean, supplies, admin, logout }) {
  const [tab, setTab] = useState(0);
  const [filter, setFilter] = useState('');
  const [multi, setMulti] = useState(false);
  const [ids, setIds] = useState([]);
  const [focusId, setFocusId] = useState(null);
  const [done, setDone] = useState(false);
  const sheet = useRef(null);
  const rows = ready ? rooms.map(r => rowFor(r, lookup(r.id, date, false))) : [];
  const current = rows.find(r => r.room.id === focusId);
  const selected = rows.filter(r => ids.includes(r.room.id));
  const mode = selected[0]?.action;
  const valid = mode && selected.length === ids.length && selected.every(r => r.action === mode);
  const dirty = rooms.filter(r => r.cleaningStatus === 'dirty');
  const arrivals = bookings.filter(b => b.status === 'booked' && b.checkInDate <= date && date < b.checkOutDate);
  const matches = (r, key) => !key || (key === 'occupied' ? r.action === 'out' : r.kind === key);
  const shown = rows.filter(r => matches(r, filter));
  function reset() { setMulti(false); setIds([]); setFilter(''); }
  function changeDate(value) { if (value) { reset(); setDate(value); } }
  function open(id) { setFocusId(id); sheet.current.showModal(); }
  function run(fn) { sheet.current.close(); fn(); }
  function toggle(id) { setIds(ids.includes(id) ? ids.filter(i => i !== id) : [...ids,id]); }

  return <main className="mx-auto max-w-5xl space-y-4 px-3 pt-4 sm:px-6 text-emerald-950 pb-20">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl sm:text-2xl font-black">{[date === today ? 'ห้องพักวันนี้' : 'ห้องพัก', 'การจอง', 'งานแม่บ้าน', 'เพิ่มเติม'][tab]}</h2>
      {tab < 2 && <div className="flex items-center rounded-xl border bg-white text-sm font-bold">
        <button className="p-3" aria-label="วันก่อนหน้า" onClick={() => changeDate(addDays(date,-1))}>‹</button>
        <label className="relative flex items-center gap-1 py-3"><CalendarDays size={16}/>{formatThaiDate(date,'short')}
          <input aria-label="เลือกวันที่" type="date" className="absolute inset-0 opacity-0 w-full min-w-0 cursor-pointer" value={date}
            onClick={e => e.currentTarget.showPicker?.()} onChange={e => changeDate(e.target.value)}/>
        </label>
        <button className="p-3" aria-label="วันถัดไป" onClick={() => changeDate(addDays(date,1))}>›</button>
      </div>}
    </div>
    {tab < 2 && date !== today && <button className={secondary} onClick={() => changeDate(today)}>กลับไปวันนี้</button>}
    {tab < 2 && !ready && <p role="status">กำลังโหลดข้อมูลห้องพัก…</p>}
    {tab === 0 && ready && <>
      <div className="grid grid-cols-3 rounded-2xl bg-emerald-900 py-4 text-white divide-x divide-white/20 shadow-sm">
        {['available','occupied','dirty'].map(key => <button key={key} onClick={() => setFilter(filter === key ? '' : key)} className="flex flex-col items-center justify-center gap-1">
          <strong className="text-3xl">{rows.filter(r => matches(r,key)).length}</strong>
          <span className="text-xs sm:text-sm">{states[key][0]}</span>
        </button>)}
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {['','available','occupied','booked','dirty'].map(key => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
          className={'px-3 rounded-full min-h-10 text-sm font-bold border ' + (filter === key ? 'bg-emerald-800 text-white' : 'bg-white')}>{key ? states[key][0] : 'ทั้งหมด'}</button>)}
      </div>
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">ห้องพัก · {shown.length}</h3>
        <button className="text-emerald-800 py-2 font-bold" onClick={() => multi ? reset() : setMulti(true)}>{multi ? 'ยกเลิก' : 'เลือกหลายห้อง'}</button>
      </div>
      {multi && <p className="text-sm">เลือกห้องว่างเพื่อเช็คอิน หรือเลือกห้องที่มีผู้พักเพื่อคืนห้อง</p>}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-3">
        {shown.map(({room,kind,booking,action}) => {
          const [label,Icon,tone] = states[kind];
          const chosen = ids.includes(room.id);
          return <button key={room.id} disabled={multi && !chosen && (!action || !!mode && mode !== action)}
            aria-pressed={multi ? chosen : undefined} onClick={() => multi ? toggle(room.id) : open(room.id)}
            className={'min-w-0 flex flex-col items-center justify-center rounded-2xl border shadow-sm px-1 py-3 gap-1 break-words hover:border-emerald-600 disabled:opacity-40 ' + (chosen ? 'ring-2 ring-emerald-700 bg-emerald-50' : 'bg-white')}>
            <span className={'rounded-lg px-3 py-1 ' + tone}><Icon size={20}/></span>
            <strong className="text-lg sm:text-xl max-w-full">{room.name}</strong>
            <span className="text-xs font-semibold">{label}</span>
            {kind === 'temporary' && <span className="text-xs">ออก {booking.scheduledCheckOutTimeStr}</span>}
            {kind === 'occupied' && booking.checkOutDate <= date && <span className="text-xs text-red-700">ครบกำหนดออก</span>}
          </button>;
        })}
      </div>
      {!shown.length && <p className="text-center py-8">ไม่มีห้องในรายการนี้</p>}
      {multi && <div className="fixed bottom-0 left-0 right-0 z-40 bg-white p-3 shadow-lg flex gap-2 justify-center pb-[max(12px,env(safe-area-inset-bottom))]">
        <button className={secondary} onClick={reset}>ยกเลิก</button>
        <button className={primary} disabled={!valid} onClick={() => { reset(); if (mode === 'in') checkIn(ids); else checkOut(ids); }}>
          {mode === 'out' ? 'คืนห้อง' : 'เช็คอิน'} {ids.length} ห้อง
        </button>
      </div>}
    </>}
    {tab === 1 && ready && <>
      <p>รายการจองในวันที่เลือก · {arrivals.length} ห้อง</p>
      {arrivals.map(b => {
        const row = rows.find(r => r.room.id === b.roomId);
        return <button key={b.id} disabled={!row} className="block w-full p-4 text-left bg-white border rounded-2xl" onClick={() => open(b.roomId)}>
          <strong>{row?.room.name || b.roomName} · {b.guestName}</strong>
          <p className="text-sm">{formatThaiDate(b.checkInDate,'short')} – {formatThaiDate(b.checkOutDate,'short')}</p>
          {row?.booking?.id !== b.id && <p className="text-amber-800">ตรวจสอบสถานะห้องก่อนรับลูกค้า</p>}
        </button>;
      })}
      <button className={primary+' w-full'} onClick={admin}><Lock size={17}/>จองล่วงหน้าผ่าน Admin</button>
    </>}
    {tab === 2 && <>
      <div className="flex items-center gap-5 rounded-2xl p-5 bg-purple-100 text-purple-900"><Sparkles size={36}/><div>รอทำความสะอาด<strong className="block text-3xl">{dirty.length} ห้อง</strong></div></div>
      <div className="grid grid-cols-2">{['รอทำความสะอาด','สะอาดแล้ว'].map((title,i) => <button key={title} className={'py-3 font-bold border-b-2 '+(done===!!i?'border-emerald-800':'text-slate-500')} onClick={() => setDone(!!i)}>{title}</button>)}</div>
      {!done && !dirty.length && <p>ไม่มีห้องรอทำความสะอาด</p>}
      {(done ? rooms.filter(r => r.cleaningStatus === 'clean') : dirty).map(r => <div key={r.id} className="p-4 bg-white rounded-2xl border flex items-center justify-between gap-2">
        <strong>{r.name}</strong>{done ? <Check/> : <button className={secondary} onClick={() => clean(r.id)}>บันทึกงานแม่บ้าน</button>}
      </div>)}
    </>}
    {tab === 3 && <><button className={secondary+' w-full'} onClick={admin}><Lock size={18}/>เข้าสู่ระบบ Admin</button>
      <button className={secondary+' w-full'} onClick={logout}><LogOut size={18}/>ออกจากระบบ</button></>}
    {!multi && <nav aria-label="เมนูพนักงาน" className="fixed bottom-0 inset-x-0 z-30 bg-white border-t pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-4 max-w-3xl mx-auto p-2">
        {tabs.map(([name],i) => { const Icon = tabs[i][1]; return <button key={name} aria-current={tab === i ? 'page' : undefined} className={'flex flex-col items-center gap-1 py-2 rounded-xl text-xs font-bold '+(tab===i?'bg-emerald-50 text-emerald-900':'text-slate-600')}
          onClick={() => {reset(); setTab(i); setDone(false); window.scrollTo(0,0);}}><Icon size={21}/>{name}</button> })}
      </div>
    </nav>}
    <dialog ref={sheet} aria-label="จัดการห้อง" onClick={e => { if (e.target === sheet.current) sheet.current.close(); }}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 sm:my-auto sm:top-0 w-full max-w-md max-h-[90dvh] rounded-t-3xl sm:rounded-3xl backdrop:bg-black/40 text-emerald-950">
      <div className="p-5 space-y-3 pb-[max(24px,env(safe-area-inset-bottom))]">
        <button className="float-right p-2" aria-label="ปิด" onClick={() => sheet.current.close()}><X/></button>
        {current ? <>
          <h3 className="text-2xl font-black">{current.room.name} · {states[current.kind][0]}</h3>
          <p>{current.room.type} · {current.room.price} บาท/คืน</p>
          {current.booking && <p>{current.booking.guestName} · ออก {current.kind === 'temporary' ? current.booking.scheduledCheckOutTimeStr : current.booking.checkOutDate}</p>}
          {current.kind === 'occupied' && <p>ค้างชำระ {Math.max(0,(current.booking.roomPrice || 0)*(current.booking.nights || 1)+(current.booking.extraBedPrice || 0)-(current.booking.totalPaid || 0)-(current.booking.deposit || 0))} บาท</p>}
          <div className="grid gap-3">
            {current.action === 'in' && <>
              <button className={primary} onClick={() => run(() => checkIn([focusId]))}><DoorOpen/>เช็คอินทันที</button>
              {date === today && <button className={secondary} onClick={() => run(() => hourly(current.room))}><Clock/>พักรายชั่วโมง</button>}
              <button className={secondary} onClick={() => run(admin)}><Lock size={18}/>จองล่วงหน้าผ่าน Admin</button>
            </>}
            {current.room.cleaningStatus === 'dirty' && <button className={primary} onClick={() => run(() => clean(focusId))}>บันทึกงานแม่บ้าน</button>}
            {current.kind === 'booked' && current.room.cleaningStatus !== 'dirty' && <button className={primary} onClick={() => run(() => booked(current.room,current.status,current.booking))}>เช็คอินจากการจอง</button>}
            {current.action === 'out' && <button className={primary} onClick={() => run(() => checkOut([focusId]))}>คืนห้อง</button>}
            {current.kind === 'occupied' && supplies && <button className={secondary} onClick={() => run(() => supplies(focusId))}><Package/>ของใช้</button>}
          </div>
        </> : <p>ไม่พบข้อมูลห้อง</p>}
      </div>
    </dialog>
  </main>;
}
