export const tagGroups={
  'Romance & Tropes':['Slow Burn','Enemies to Lovers','Found Family','Second Chance','Forced Proximity','Grumpy x Sunshine'],
  'Genre & Setting':['Fantasy','Mystery','Paranormal','Sports Romance','Small Town','Historical']
};
const knownTags=new Set(Object.values(tagGroups).flat());
const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
const datePattern=/^\d{4}-\d\d-\d\d$/;
const validDay=value=>typeof value==='string'&&datePattern.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value?value:null;
const tally=(list,get)=>{
  const counts=new Map();
  for(const item of list)for(const label of new Set(get(item)))if(label)counts.set(label,(counts.get(label)??0)+1);
  return [...counts].sort(([a,n],[b,m])=>m-n||a.localeCompare(b));
};
export function renderChronicles(panel,books,name,{year=new Date().getFullYear(),coverFor=()=>null}={}){
  const doc=panel.ownerDocument;
  const make=(tag,text,cls)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const svg=(tag,attrs)=>{const n=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  const card=(title,subtitle,id)=>{const node=make('section',undefined,'chron-card '+(id??''));node.append(make('h4',title));if(subtitle)node.append(make('p',subtitle,'chron-subtitle'));return node;};
  const section=title=>{const node=make('section',undefined,'chron-block');node.append(make('h3',title));return node;};
  const empty=(node,text)=>node.append(make('p',text,'chron-empty'));
  const tags=b=>(b.shared_tags??[]).filter(t=>knownTags.has(t));
  const finished=books.filter(b=>b.reading_state==='Finished');
  const dated=finished.filter(b=>datePattern.test(b.finished_on??''))
    .sort((a,b)=>a.finished_on.localeCompare(b.finished_on)||a.title.localeCompare(b.title));
  const unknown=finished.length-dated.length;
  const today=new Date(), pad=n=>String(n).padStart(2,'0');
  const todayKey=today.getFullYear()+'-'+pad(today.getMonth()+1)+'-'+pad(today.getDate());
  const active=b=>['Reading','Currently Reading'].includes(b.reading_state);
  const calendarSpans=books.flatMap(book=>{
    const start=validDay(book.shared_started_on);
    const end=book.reading_state==='Finished'?validDay(book.finished_on):(active(book)&&start&&start<=todayKey?todayKey:null);
    if(!end)return [];
    return [{book,start:start&&start<=end?start:end,end}];
  });
  const yearSet=new Set([year,...dated.map(b=>Number(b.finished_on.slice(0,4)))]);
  for(const span of calendarSpans){
    for(let y=Number(span.start.slice(0,4)),end=Number(span.end.slice(0,4));y<=end;y++)yearSet.add(y);
  }
  const years=[...yearSet].sort((a,b)=>b-a);
  const hero=make('header',undefined,'chron-hero');
  const heading=make('h2','📖 Reading Chronicles');heading.id='friend-chronicles-heading';
  hero.append(make('small','✦ A YEAR AMONG THE PAGES ✦'),heading,make('p','Every chapter leaves a little magic behind.'));
  const label=make('label','Reading year','chron-year'), picker=make('select');label.append(picker);
  for(const y of years){const option=make('option',String(y));option.value=String(y);picker.append(option);}
  picker.value=String(year);
  const toolbar=make('div',undefined,'chron-toolbar');toolbar.append(label,make('span',name,'chron-member'));
  const results=make('div');
  let calendarMonth=null;
  function cover(book){
    const src=coverFor(book);
    if(!src){const placeholder=make('span','📖','chron-cover-placeholder');placeholder.title=book.title;return placeholder;}
    const img=make('img');img.src=src;img.alt='Cover of '+book.title;img.title=book.title;img.loading='lazy';return img;
  }
  function monthCalendar(node,calendarBooks){
    const inner=make('div');node.append(inner);
    const calRender=(focused)=>{
      const y=picker.value, prefix=y+'-'+String(calendarMonth+1).padStart(2,'0');
      const first=new Date(prefix+'-01T00:00:00Z').getUTCDay();
      const d=new Date(prefix+'-28T00:00:00Z');d.setUTCDate(32);d.setUTCDate(0);
      // February in a leap year and months with 30/31 days all land on the final day.
      const days=d.getUTCDate();
      const nav=make('div',undefined,'chron-cal-nav'), prev=make('button','‹'), next=make('button','›');
      prev.type=next.type='button';
      prev.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
      prev.disabled=calendarMonth===0;next.disabled=calendarMonth===11;
      const title=make('strong',monthNames[calendarMonth]+' '+y);title.setAttribute('aria-live','polite');
      prev.addEventListener('click',()=>{if(calendarMonth>0){calendarMonth--;calRender('previous');}});
      next.addEventListener('click',()=>{if(calendarMonth<11){calendarMonth++;calRender('next');}});
      nav.append(prev,title,next);
      const grid=make('div',undefined,'chron-cal-grid');
      for(const day of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])grid.append(make('b',day,'chron-weekday'));
      for(let i=0;i<first;i++)grid.append(make('span',undefined,'chron-calendar-spacer'));
      for(let day=1;day<=days;day++){
        const full=prefix+'-'+String(day).padStart(2,'0'), tile=make('div',undefined,'chron-cal-day'), art=make('div');
        const items=calendarBooks.filter(span=>span.start<=full&&full<=span.end).map(span=>span.book);
        tile.append(make('b',String(day)));
        for(const item of items.slice(0,4))art.append(cover(item));
        if(items.length>4){const more=make('span','+'+(items.length-4));more.title=items.slice(4).map(b=>b.title).join(', ');art.append(more);}
        tile.append(art);grid.append(tile);
      }
      inner.replaceChildren(nav,grid);
      if(focused)(focused==='previous'&&!prev.disabled||next.disabled?prev:next).focus();
    };
    calRender();
  }
  function ranked(title,subtitle,items){
    const node=card(title,subtitle), max=items[0]?.[1]??1;
    if(!items.length)empty(node,'Nothing shared here yet.');
    for(const [label,count] of items){
      const line=make('div',undefined,'chron-line');
      line.append(make('span',label),make('b',String(count)));
      const bar=svg('svg',{viewBox:'0 0 100 4',preserveAspectRatio:'none','aria-hidden':'true'});
      bar.append(svg('rect',{x:0,y:0,width:100,height:4,fill:'#f7e6e9'}),svg('rect',{x:0,y:0,width:100*count/max,height:4,fill:'#e78ea8'}));
      node.append(line,bar);
    }
    return node;
  }
  function render(){
    results.replaceChildren();
    const selected=dated.filter(b=>b.finished_on.startsWith(picker.value+'-'));
    const selectedSpans=calendarSpans.filter(span=>span.start<=picker.value+'-12-31'&&span.end>=picker.value+'-01-01');
    if(calendarMonth==null){
      const last=selectedSpans.map(span=>span.end>picker.value+'-12-31'?picker.value+'-12-31':span.end).sort().at(-1);
      calendarMonth=+picker.value===today.getFullYear()?today.getMonth():last?Number(last.slice(5,7))-1:0;
    }
    const pages=selected.filter(b=>Number.isInteger(b.page_count)&&b.page_count>0);
    const rated=selected.filter(b=>typeof b.shared_rating==='number'&&b.shared_rating>=.5&&b.shared_rating<=5)
      .sort((a,b)=>b.shared_rating-a.shared_rating||a.title.localeCompare(b.title));
    const authors=tally(selected,b=>[b.author]), topTags=tally(selected,tags), fiveStars=rated.filter(b=>b.shared_rating===5);
    const annual=section('🌹 '+picker.value+' Reading Highlights');
    const totals=make('div',undefined,'chron-totals');
    for(const [value,label] of [[selected.length,'Books finished'],[pages.length?pages.reduce((sum,b)=>sum+b.page_count,0).toLocaleString('en-US'):'—','Pages read (recorded)'],
      [rated.length?(rated.reduce((sum,b)=>sum+b.shared_rating,0)/rated.length).toFixed(1)+' ★':'—','Average rating'],[topTags[0]?.[0]??'—','Most common tag']]){
      const tile=make('div');tile.append(make('strong',String(value)),make('span',label));totals.append(tile);
    }
    annual.append(totals);results.append(annual);
    const highlights=section('📚 Reading Highlights'), highlightsGrid=make('div',undefined,'chron-cards chron-top');
    for(const [title,entries,message] of [['Favorite authors',authors,'No finished books with authors this year.'],
      ['Highest-rated reads',rated.map(b=>[b.title,b.shared_rating.toFixed(1)+' ★']),'No shared ratings on finished books this year.']]){
      const node=card(title);
      if(!entries.length)empty(node,message);
      for(const [label,value] of entries.slice(0,6)){
        const line=make('div',undefined,'chron-line');line.append(make('span',label),make('b',String(value)));node.append(line);
      }
      highlightsGrid.append(node);
    }
    highlights.append(highlightsGrid);results.append(highlights);
    const library=section('🌿 Library Status & Tag Collections'), grid=make('div',undefined,'chron-cards chron-dashboard');
    const calendar=card('🗓️ Reading Calendar','See books on the shared days they were read.','chron-calendar');
    monthCalendar(calendar,selectedSpans);grid.append(calendar);
    const chart=card('📅 My Reading Year','Books finished each month','chron-monthly');
    const counts=monthNames.map((_,i)=>selected.filter(b=>Number(b.finished_on.slice(5,7))===i+1).length);
    const max=Math.max(1,...counts), bars=make('div',undefined,'chron-bars');
    counts.forEach((count,i)=>{
      const col=make('div',undefined,'chron-bar');col.setAttribute('aria-label',monthNames[i]+': '+count+' finished');
      const graphic=svg('svg',{viewBox:'0 0 20 60','aria-hidden':'true',preserveAspectRatio:'none'});
      const height=Math.max(2,60*count/max);
      graphic.append(svg('rect',{x:3,y:60-height,width:14,height,rx:2,fill:'#e580a0'}));
      col.append(graphic,make('span',monthNames[i][0]),make('b',count?String(count):'\u00a0'));bars.append(col);
    });
    const high=Math.max(...counts);
    const peak=high?monthNames.filter((_,i)=>counts[i]===high):[];
    chart.append(bars,make('p',peak.length===1?peak[0]+' was the biggest reading month with '+high+' '+(high===1?'book.':'books.'):
      peak.length?peak.join(', ')+' tied for the most books finished ('+high+' each).':'No finished books with dates for this year yet.','chron-callout'));
    grid.append(chart);
    const status=card('📌 Where I’m At','The shared bookshelf right now','chron-status');
    const stack=make('div',undefined,'chron-status-stack');
    for(const [label,count] of [['📖 Currently Reading',books.filter(active).length],
      ['🛒 On My TBR',books.filter(b=>b.reading_state==='Want to read').length],['💗 Favorites',books.filter(b=>b.shared_favorite).length]]){
      const line=make('div');line.append(make('span',label),make('b',String(count)));stack.append(line);
    }
    status.append(stack);grid.append(status);
    const favorite=card('💕 My Favorite Reads','Five-star reads shared from '+picker.value,'chron-favorites');
    if(fiveStars.length){
      const strip=make('div',undefined,'chron-book-strip');strip.tabIndex=0;strip.setAttribute('aria-label','Five-star book covers');
      for(const book of fiveStars.slice(0,8)){
        const cell=make('div');cell.append(cover(book),make('b',book.title),make('small','★★★★★'));strip.append(cell);
      }
      favorite.append(strip);
    }else empty(favorite,'No five-star reads shared for this year.');
    grid.append(favorite,ranked('✍️ Authors I Read Most','Most books finished by one author',authors.slice(0,5)),
      ranked('🏷️ My Reading Vibe','Most-used shared tags this year',topTags.slice(0,6)));
    const little=card('✨ Little Things','Because numbers should be fun','chron-little'), fun=make('div',undefined,'chron-fun-grid');
    const sorted=[...pages].sort((a,b)=>a.page_count-b.page_count);
    for(const [label,value,detail] of [['📚 Longest',sorted.at(-1)?.title,sorted.at(-1)?.page_count],
      ['💨 Shortest',sorted[0]?.title,sorted[0]?.page_count],['💗 Favorites',selected.filter(b=>b.shared_favorite).length,'this year'],
      ['⭐ 5-Star Rate',rated.length?Math.round(fiveStars.length/rated.length*100)+'%':'—','of shared ratings']]){
      const tile=make('div');tile.append(make('span',label),make('b',String(value??'—')),make('small',typeof detail==='number'?detail.toLocaleString('en-US')+' pages':detail??'Not logged'));fun.append(tile);
    }
    little.append(fun);grid.append(little);library.append(grid);results.append(library);
    results.append(make('p','Only shared reading activity appears here. Finish dates are required for annual totals.'+
      (unknown?' '+unknown+' finished '+(unknown===1?'book has':'books have')+' no recorded finish date.':''),'chron-note'));
  }
  picker.addEventListener('change',()=>{calendarMonth=null;render();});
  panel.replaceChildren(hero,toolbar,results);render();
}
