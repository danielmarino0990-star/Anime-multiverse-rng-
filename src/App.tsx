import { useEffect, useMemo, useState } from "react";
import { BookOpen, Dices, Heart, Search, Sparkles } from "lucide-react";

type Rank = "Common" | "Rare" | "Epic" | "Legendary" | "Mythic";
type Character = { id: string; name: string; series: string; rank: Rank; wiki: string };
type Save = { coins: number; owned: Record<string, number>; pulls: number; lastRegenAt?: number };
type Reveal = Character & { wasOwned: boolean };

const RATES: Record<Rank, number> = { Common: 62, Rare: 25, Epic: 10, Legendary: 2.7, Mythic: 0.3 };
const RANKS: Rank[] = ["Mythic", "Legendary", "Epic", "Rare", "Common"];
const WIKI = (slug: string, title: string) => `https://${slug}.fandom.com/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
const roster: Character[] = [
  ...[
    "Monkey D. Luffy","Roronoa Zoro","Nami","Usopp","Sanji","Tony Tony Chopper","Nico Robin","Franky","Brook","Jinbe","Portgas D. Ace","Trafalgar D. Water Law","Shanks","Boa Hancock","Donquixote Doflamingo","Kaido"
  ].map((name,i)=>({id:"op-"+i,name,series:"One Piece",rank:(i<4?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("onepiece",name)})),
  ...[
    "Naruto Uzumaki","Sasuke Uchiha","Sakura Haruno","Kakashi Hatake","Itachi Uchiha","Madara Uchiha","Hinata Hyuga","Shikamaru Nara","Gaara","Jiraiya","Tsunade","Orochimaru","Minato Namikaze","Obito Uchiha","Rock Lee","Might Guy"
  ].map((name,i)=>({id:"nar-"+i,name,series:"Naruto",rank:(i<5?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("naruto",name)})),
  ...[
    "Ichigo Kurosaki","Rukia Kuchiki","Orihime Inoue","Uryu Ishida","Yasutora Sado","Renji Abarai","Byakuya Kuchiki","Toshiro Hitsugaya","Kenpachi Zaraki","Sosuke Aizen","Yhwach","Kisuke Urahara"
  ].map((name,i)=>({id:"ble-"+i,name,series:"Bleach",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("bleach",name)})),
  ...[
    "Izuku Midoriya","Katsuki Bakugo","Shoto Todoroki","All Might","Ochaco Uraraka","Tenya Iida","Eijiro Kirishima","Momo Yaoyorozu","Shota Aizawa","Endeavor","Tomura Shigaraki","Dabi","Himiko Toga","All For One","Hawks","Mirko"
  ].map((name,i)=>({id:"mha-"+i,name,series:"My Hero Academia",rank:(i<5?"Legendary":i<10?"Epic":i<14?"Rare":"Common") as Rank,wiki:WIKI("myheroacademia",name)})),
  ...[
    "Eren Yeager","Mikasa Ackerman","Armin Arlert","Levi Ackerman","Erwin Smith","Hange Zoe","Jean Kirstein","Sasha Blouse","Reiner Braun","Annie Leonhart","Historia Reiss","Zeke Yeager"
  ].map((name,i)=>({id:"aot-"+i,name,series:"Attack on Titan",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("attackontitan",name)})),
  ...[
    "Yuji Itadori","Megumi Fushiguro","Nobara Kugisaki","Satoru Gojo","Ryomen Sukuna","Yuta Okkotsu","Maki Zenin","Toge Inumaki","Kento Nanami","Suguru Geto","Mahito","Aoi Todo"
  ].map((name,i)=>({id:"jjk-"+i,name,series:"Jujutsu Kaisen",rank:(i<4?"Legendary":i<8?"Epic":i<10?"Rare":"Common") as Rank,wiki:WIKI("jujutsu-kaisen",name)})),
  ...[
    "Light Yagami","L Lawliet","Misa Amane","Near","Mello","Ryuk","Teru Mikami","Rem"
  ].map((name,i)=>({id:"dn-"+i,name,series:"Death Note",rank:(i<3?"Legendary":i<6?"Epic":"Rare") as Rank,wiki:WIKI("deathnote",name)})),
  ...[
    "Ken Kaneki","Touka Kirishima","Rize Kamishiro","Juuzou Suzuya","Kishou Arima","Eto Yoshimura","Hideyoshi Nagachika","Koutarou Amon"
  ].map((name,i)=>({id:"tg-"+i,name,series:"Tokyo Ghoul",rank:(i<3?"Legendary":i<6?"Epic":"Rare") as Rank,wiki:WIKI("tokyoghoul",name)})),
  ...[
    "Natsu Dragneel","Lucy Heartfilia","Erza Scarlet","Gray Fullbuster","Wendy Marvell","Happy","Gajeel Redfox","Jellal Fernandes","Mavis Vermillion","Zeref Dragneel"
  ].map((name,i)=>({id:"ft-"+i,name,series:"Fairy Tail",rank:(i<4?"Legendary":i<7?"Epic":"Rare") as Rank,wiki:WIKI("fairytail",name)})),
  ...[
    "Gon Freecss","Killua Zoldyck","Kurapika","Leorio Paradinight","Hisoka Morow","Chrollo Lucilfer","Meruem","Biscuit Krueger","Isaac Netero","Neferpitou"
  ].map((name,i)=>({id:"hxh-"+i,name,series:"Hunter x Hunter",rank:(i<4?"Legendary":i<7?"Epic":"Rare") as Rank,wiki:WIKI("hunterxhunter",name)})),
];

const SOURCES = [
  { name: "Narutopedia", count: "1,457 listed items", url: "https://naruto.fandom.com/wiki/Category:Characters" },
  { name: "Bleach Wiki", count: "624 listed items", url: "https://bleach.fandom.com/wiki/Category:Characters" },
  { name: "My Hero Academia Wiki", count: "483 listed items", url: "https://myheroacademia.fandom.com/wiki/Category:Characters" },
  { name: "Fairy Tail Wiki", count: "653 listed items", url: "https://fairytail.fandom.com/wiki/Category:Characters" },
  { name: "Attack on Titan Wiki", count: "240 listed items", url: "https://attackontitan.fandom.com/wiki/Category:Characters" },
  { name: "Death Note Wiki", count: "426 listed items", url: "https://deathnote.fandom.com/wiki/Category:Characters" },
  { name: "Tokyo Ghoul Wiki", count: "301 listed items", url: "https://tokyoghoul.fandom.com/wiki/Category:Characters" },
  { name: "Jujutsu Kaisen Wiki", count: "144 listed items", url: "https://jujutsu-kaisen.fandom.com/wiki/Category:Characters" },
  { name: "Hunterpedia", count: "Character index", url: "https://hunterxhunter.fandom.com/wiki/Category:Characters" },
  { name: "One Piece Wiki", count: "Character index", url: "https://onepiece.fandom.com/wiki/Category:Characters" },
];

const initial: Save = { coins: 2500, owned: {}, pulls: 0, lastRegenAt: Date.now() };
function rollRank(): Rank {
  const n = Math.random() * 100;
  let total = 0;
  for (const rank of [...RANKS].reverse()) { total += RATES[rank]; if (n < total) return rank; }
  return "Common";
}
function loadSave(): Save {
  try { const raw = localStorage.getItem("anime-multiverse-save-v1"); if (raw) return { ...initial, ...JSON.parse(raw), lastRegenAt: Number(JSON.parse(raw).lastRegenAt ?? Date.now()) }; } catch { /* use fresh save */ }
  return initial;
}

export default function App() {
  const [save,setSave] = useState<Save>(initial);
  const [ready,setReady] = useState(false);
  const [search,setSearch] = useState("");
  const [series,setSeries] = useState("All series");
  const [tab,setTab] = useState<"summon"|"collection"|"sources">("summon");
  const [reveals,setReveals] = useState<Reveal[]>([]);
  const [revealPhase,setRevealPhase] = useState<"charge"|"burst"|"reveal">("charge");
  const [revealedCount,setRevealedCount] = useState(0);
  const orderedReveals = useMemo(()=>[...reveals].sort((a,b)=>RANKS.indexOf(b.rank)-RANKS.indexOf(a.rank)),[reveals]);
  useEffect(()=>{
    if(!reveals.length)return;
    setRevealPhase("charge");setRevealedCount(0);
    const burstTimer=window.setTimeout(()=>setRevealPhase("burst"),650);
    const revealTimer=window.setTimeout(()=>{setRevealPhase("reveal");setRevealedCount(1);},1050);
    return()=>{window.clearTimeout(burstTimer);window.clearTimeout(revealTimer);};
  },[reveals]);
  useEffect(()=>{
    if(revealPhase!=="reveal"||revealedCount>=orderedReveals.length)return;
    const timer=window.setTimeout(()=>setRevealedCount(n=>Math.min(n+1,orderedReveals.length)),320);
    return()=>window.clearTimeout(timer);
  },[revealPhase,revealedCount,orderedReveals.length]);
  useEffect(()=>{setSave(loadSave());setReady(true);},[]);
  useEffect(()=>{if(!ready)return;const timer=window.setInterval(()=>setSave(current=>{const now=Date.now();const last=Number(current.lastRegenAt??now);const gained=Math.floor(Math.max(0,now-last)/30000);if(gained<1)return current;return {...current,coins:Math.min(5000,current.coins+gained),lastRegenAt:last+gained*30000};}),10000);return()=>window.clearInterval(timer);},[ready]);
  useEffect(()=>{if(ready) localStorage.setItem("anime-multiverse-save-v1",JSON.stringify(save));},[save,ready]);
  const seriesList = useMemo(()=>["All series",...Array.from(new Set(roster.map(c=>c.series))).sort()],[ ]);
  const ownedCount = Object.keys(save.owned).filter(id=>save.owned[id]>0).length;
  const filtered = roster.filter(c=>(series==="All series"||c.series===series)&&c.name.toLowerCase().includes(search.toLowerCase()));
  function summon(count:1|10) {
    const cost=count*100;
    if(save.coins<cost) return;
    const pulled:Character[]=[];
    for(let i=0;i<count;i++){
      const rank=rollRank();
      const pool=roster.filter(c=>c.rank===rank);
      pulled.push(pool[Math.floor(Math.random()*pool.length)]??roster[0]);
    }
    const owned={...save.owned};
    let coins=save.coins-cost;
    const revealBatch = pulled.map(c => ({ ...c, wasOwned: (owned[c.id] ?? 0) > 0 }));
    for(const c of pulled){if(owned[c.id]) coins+=25;owned[c.id]=(owned[c.id]??0)+1;}
    setSave({...save,coins,owned,pulls:save.pulls+count});
    setReveals(revealBatch);
  }
  return <main className="app-shell mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6">
    <header className="topbar mb-6 flex items-center justify-between gap-4 rounded-2xl border border-hairline bg-card/90 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-3"><div className="brand-mark flex size-10 items-center justify-center rounded-xl"><Sparkles className="size-5"/></div><div><p className="text-xs font-black tracking-[0.2em]">AMX / ARCHIVE</p><p className="text-[10px] tracking-[0.16em] text-muted-foreground">MULTIVERSE COLLECTION PROJECT</p></div></div>
      <div className="hidden text-right sm:block"><p className="text-[10px] font-bold tracking-[0.18em] text-muted-foreground">COLLECTOR STATUS</p><p className="text-sm font-bold">Field Researcher <span className="text-secondary">/ 01</span></p></div>
    </header>
    <div className="hero-panel relative mb-6 overflow-hidden rounded-3xl border border-primary/30 bg-linear-to-br from-primary/15 via-card to-card p-5 sm:p-8">
      <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground">INDEPENDENT GAME</p>
      <p className="mt-5 label-caps text-secondary">Cross-world character acquisition</p>
      <h1 className="mt-2 font-display text-3xl tracking-wide sm:text-5xl">ANIME MULTIVERSE</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">An interdimensional character archive. Recruit fighters, strategists and icons from ten worlds, then build a collection that spans entire universes. This is the opening roster batch; expansion is ongoing.</p>
      <div className="mt-6 grid grid-cols-3 gap-2">
        <div className="stat-panel rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Coins</p><p className="mt-1 font-display text-2xl">{save.coins.toLocaleString()}</p></div>
        <div className="rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Collected</p><p className="mt-1 font-display text-2xl">{ownedCount}/{roster.length}</p></div>
        <div className="rounded-2xl bg-background/70 p-3"><p className="label-caps text-muted-foreground">Pulls</p><p className="mt-1 font-display text-2xl">{save.pulls.toLocaleString()}</p></div>
      </div>
    </div>
    <div className="section-tabs mb-5 flex flex-wrap gap-2">
      {(["summon","collection","sources"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`tab-button rounded-full px-4 py-2 text-xs font-black capitalize ${tab===t?"bg-primary text-primary-foreground":"border border-hairline bg-card text-muted-foreground"}`}>{t==="sources"?"Wiki sources":t}</button>)}
    </div>
    {tab==="summon"&&<section className="content-panel rounded-3xl border border-hairline bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><Dices className="size-5 text-primary"/><h2 className="font-display text-2xl">MULTIVERSE SUMMON</h2></div>
      <p className="mt-2 text-sm text-muted-foreground">Every pull costs 100 coins. Duplicate characters grant 25 coins back. Coins also regenerate by 1 every 30 seconds, up to 5,000.</p>
      <div className="mt-5 grid grid-cols-2 gap-3"><button onClick={()=>summon(1)} disabled={save.coins<100} className="summon-button rounded-2xl bg-primary px-4 py-4 font-display text-lg text-primary-foreground disabled:opacity-40">SUMMON ×1 <span className="block text-xs">100 coins</span></button><button onClick={()=>summon(10)} disabled={save.coins<1000} className="summon-button summon-button-secondary rounded-2xl border border-primary/50 bg-primary/10 px-4 py-4 font-display text-lg text-foreground disabled:opacity-40">SUMMON ×10 <span className="block text-xs">1,000 coins</span></button></div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">{RANKS.map(r=><div key={r} className="rounded-xl bg-muted/60 p-3"><p className="text-xs font-black">{r}</p><p className="mt-1 font-display text-xl">{RATES[r]}%</p></div>)}</div>
      
    </section>}
    {tab==="collection"&&<section><div className="mb-4 flex flex-wrap gap-2"><label className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border border-hairline bg-card px-3"><Search className="size-4 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search character..." className="w-full bg-transparent py-2 text-sm outline-none"/></label><select value={series} onChange={e=>setSeries(e.target.value)} className="rounded-xl border border-hairline bg-card px-3 py-2 text-sm">{seriesList.map(s=><option key={s}>{s}</option>)}</select></div><p className="mb-3 text-xs text-muted-foreground">{filtered.length} characters · {ownedCount} collected</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{filtered.map(c=>{const copies=save.owned[c.id]??0;return <a key={c.id} href={c.wiki} target="_blank" rel="noreferrer" className={`rounded-2xl border p-3 ${copies?"border-primary/40 bg-primary/5":"border-hairline bg-card opacity-75"}`}><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-black uppercase text-secondary">{c.rank}</span><span className="text-xs font-bold">{copies? `×${copies}`:"???"}</span></div><p className="mt-2 font-bold">{copies?c.name:"Undiscovered"}</p><p className="mt-1 text-xs text-muted-foreground">{c.series}</p></a>})}</div></section>}
    {tab==="sources"&&<section className="rounded-3xl border border-hairline bg-card p-5"><div className="flex items-center gap-2"><BookOpen className="size-5 text-secondary"/><h2 className="font-display text-2xl">WIKI RESEARCH</h2></div><p className="mt-2 text-sm text-muted-foreground">The starter roster is curated from character indexes and category pages. The counts below are the pages' reported category sizes where available; they are not the number currently loaded in this game. Each character links to their franchise wiki entry.</p><div className="mt-4 divide-y divide-hairline">{SOURCES.map(s=><a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 py-3"><span className="font-bold">{s.name}<span className="mt-1 block text-xs font-normal text-muted-foreground">{s.count}</span></span><span className="text-xs text-primary">Open wiki ↗</span></a>)}</div><p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">This is the first roster batch, not every character in anime. Wiki indexes vary in completeness and include manga-only, game-only, and unnamed entries. The catalogue can grow in batches without changing 100 Hearts.</p></section>}
    {reveals.length>0&&<div className="summon-overlay fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto px-4 py-8" role="dialog" aria-modal="true" aria-label="Summon results" onClick={()=>{setRevealPhase("reveal");setRevealedCount(orderedReveals.length);}}>
      {revealPhase!=="reveal"?<div className="summon-charge flex min-h-[70vh] w-full flex-col items-center justify-center" onClick={e=>e.stopPropagation()}>
        <div className="summon-heart-stage relative flex size-56 items-center justify-center">
          <span className="summon-ring absolute inset-0 rounded-full border"/>
          <span className="summon-ring summon-ring-delay absolute inset-0 rounded-full border"/>
          <Heart className="summon-heart-icon absolute size-28" strokeWidth={1}/>
          <Heart className="summon-heart-fill absolute size-28" strokeWidth={1}/>
        </div>
        <p className="mt-7 font-display text-2xl tracking-wide">Testing your luck…</p>
        <p className="mt-2 text-xs text-muted-foreground">The multiverse is deciding your fate.</p>
        {revealPhase==="burst"&&<div className={`summon-burst summon-burst-${orderedReveals[orderedReveals.length-1]?.rank.toLowerCase()} pointer-events-none absolute inset-0`}/>}
        <button onClick={e=>{e.stopPropagation();setRevealPhase("reveal");setRevealedCount(orderedReveals.length);}} className="absolute bottom-8 rounded-full border border-hairline-strong bg-background/80 px-5 py-2 text-xs font-bold">Skip animation</button>
      </div>:<div className="summon-results mx-auto flex min-h-full w-full max-w-5xl flex-col items-center justify-center rounded-3xl border border-hairline bg-background/95 p-4 text-center sm:p-6" onClick={e=>e.stopPropagation()}>
        <p className="label-caps text-secondary">Your results</p><h2 className="mt-1 font-display text-4xl tracking-wide">SUMMON!</h2>
        <p className="mt-2 text-xs text-muted-foreground">{revealedCount>=orderedReveals.length?"Every card has been revealed.":`Revealing the cards… ${revealedCount} / ${orderedReveals.length}`}</p>
        <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{width:`${revealedCount/Math.max(orderedReveals.length,1)*100}%`}}/></div>
        <div className={`mt-6 grid w-full gap-3 ${orderedReveals.length===1?"max-w-xs grid-cols-1":"max-w-4xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
          {orderedReveals.slice(0,revealedCount).map((c,i)=><a key={`${c.id}-${i}-${save.pulls}`} href={c.wiki} target="_blank" rel="noreferrer" style={{animationDelay:"0ms"}} className={`reveal-card reveal-${c.rank.toLowerCase()} ${c.wasOwned?"reveal-duplicate":"reveal-new"} summon-card-flip rounded-2xl border border-hairline bg-background p-3 text-left`}>
            <div className="reveal-card-top flex items-center justify-between gap-2"><p className="text-[10px] font-black uppercase tracking-[0.18em]">{c.rank}</p><span className="text-[9px] font-black tracking-[0.12em]">{c.wasOwned?"DUPLICATE":"NEW ENTRY"}</span></div>
            <div className="reveal-emblem mt-4 flex aspect-[4/3] items-center justify-center rounded-xl"><Sparkles className="size-8 opacity-80"/></div>
            <p className="mt-4 font-bold">{c.name}</p><p className="mt-1 text-xs text-muted-foreground">{c.series}</p>
            <p className={`mt-3 text-[10px] font-black tracking-[0.12em] ${c.wasOwned?"text-secondary":"text-primary"}`}>{c.wasOwned?"DUPLICATE · +25 COINS":"NEW ARCHIVE ENTRY"}</p>
          </a>)}
        </div>
        {revealedCount>=orderedReveals.length?<div className="mt-6 flex w-full max-w-sm flex-col gap-3">
          <p className="text-xs text-muted-foreground">{reveals.filter(c=>!c.wasOwned).length} new entries · {reveals.filter(c=>c.wasOwned).length} duplicates</p>
          <button onClick={()=>{setReveals([]);setRevealedCount(0);setRevealPhase("charge");}} className="rounded-full bg-primary px-12 py-3 font-display text-lg text-primary-foreground">Continue</button>
        </div>:<button onClick={()=>setRevealedCount(orderedReveals.length)} className="mt-6 rounded-full border border-hairline-strong bg-card px-8 py-3 text-sm font-bold">Reveal all</button>}
      </div>}
    </div>}
    <p className="mt-8 border-t border-hairline pt-5 text-center text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">AMX ARCHIVE SYSTEM · LOCAL SAVE · INDEPENDENT PROGRESSION</p>
  </main>;
}
