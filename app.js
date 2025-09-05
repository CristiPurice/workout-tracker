(function(){
  const STORAGE = {
    PLAN: 'wt_plan_v2',
    PROGRESS: 'wt_progress_v2',
    THEME: 'wt_theme_v2'
  };

  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => Array.from(root.querySelectorAll(q));

  const state = {
    plan: [],
    progress: {}, // key = `${day}:${id}` => doneSets number
    theme: 'dark'
  };

  function todayKey(d=new Date()){
    const y=d.getFullYear();
    const m=String(d.getMonth()+1).padStart(2,'0');
    const day=String(d.getDate()).padStart(2,'0');
    return `${y}-${m}-${day}`;
  }

  function weekRange(d=new Date()){
    const day=d.getDay(); const iso = day===0?7:day;
    const start=new Date(d); start.setDate(d.getDate()-(iso-1)); start.setHours(0,0,0,0);
    const end=new Date(start); end.setDate(start.getDate()+6); end.setHours(23,59,59,999);
    return {start,end};
  }

  function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }

  function save(){
    localStorage.setItem(STORAGE.PLAN, JSON.stringify(state.plan));
    localStorage.setItem(STORAGE.PROGRESS, JSON.stringify(state.progress));
    localStorage.setItem(STORAGE.THEME, state.theme);
    document.documentElement.classList.toggle('light', state.theme==='light');
  }

  function load(){
    try{
      const plan = JSON.parse(localStorage.getItem(STORAGE.PLAN)||'[]');
      state.plan = Array.isArray(plan) && plan.length ? plan : [
        {id:crypto.randomUUID(), name:'Genuflexiuni', sets:4, reps:12},
        {id:crypto.randomUUID(), name:'Împins la piept', sets:4, reps:10},
        {id:crypto.randomUUID(), name:'Îndreptări', sets:3, reps:8},
        {id:crypto.randomUUID(), name:'Tracțiuni', sets:3, reps:10},
      ];
    }catch{}
    try{
      state.progress = JSON.parse(localStorage.getItem(STORAGE.PROGRESS)||'{}');
    }catch{ state.progress = {}; }
    state.theme = localStorage.getItem(STORAGE.THEME)||'dark';
    document.documentElement.classList.toggle('light', state.theme==='light');
  }

  function parseLine(line){
    const cleaned = line.replace(/\s+–\s+|\s+-\s+/g, ' – ').trim();
    const m = cleaned.match(/^(.*?)(?:\s*[–-]\s*|\s+)(\d+)\s*x\s*(\d+)\s*$/i);
    if(m){ return { name:m[1].trim(), sets:Number(m[2]), reps:Number(m[3]) }; }
    if(cleaned) return { name:cleaned, sets:3, reps:10 };
    return null;
  }

  function setDone(exId, newVal){
    const k = `${todayKey()}:${exId}`;
    const max = (state.plan.find(x=>x.id===exId)||{}).sets||0;
    state.progress[k] = clamp(newVal, 0, max);
    render(); save();
  }

  function incDone(exId, delta){
    const k = `${todayKey()}:${exId}`;
    setDone(exId, (state.progress[k]||0)+delta);
  }

  function resetToday(){
    const t = todayKey();
    for(const ex of state.plan) delete state.progress[`${t}:${ex.id}`];
    render(); save();
  }

  function resetWeek(){
    const {start,end}=weekRange();
    const d=new Date(start);
    while(d<=end){
      const day=todayKey(d);
      for(const ex of state.plan) delete state.progress[`${day}:${ex.id}`];
      d.setDate(d.getDate()+1);
    }
    render(); save();
  }

  function exportJSON(){
    const payload = { plan: state.plan, progress: state.progress };
    const blob = new Blob([JSON.stringify(payload,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download=`workout-tracker-${todayKey()}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(file){
    const r = new FileReader();
    r.onload = () => {
      try{
        const data = JSON.parse(String(r.result));
        if(Array.isArray(data.plan)) state.plan = data.plan;
        if(data.progress && typeof data.progress==='object') state.progress = data.progress;
        render(); save();
      }catch{ alert('Fișier JSON invalid.'); }
    };
    r.readAsText(file);
  }

  function importFromText(txt){
    const lines = txt.split(/\n|\r/).map(s=>s.trim()).filter(Boolean);
    const parsed = lines.map(parseLine).filter(Boolean).map(x=>({id:crypto.randomUUID(),...x}));
    if(parsed.length){ state.plan = parsed; render(); save(); }
  }

  function moveItem(id, dir){
    const i = state.plan.findIndex(x=>x.id===id);
    if(i<0) return;
    const j = clamp(i+dir, 0, state.plan.length-1);
    const item = state.plan.splice(i,1)[0];
    state.plan.splice(j,0,item);
    render(); save();
  }

  function delItem(id){
    state.plan = state.plan.filter(x=>x.id!==id);
    Object.keys(state.progress).forEach(k=>{ if(k.endsWith(':'+id)) delete state.progress[k]; });
    render(); save();
  }

  function render(){
    // labels
    $('#todayLabel').textContent = `(${todayKey()})`;

    // list
    const ul = $('#list'); ul.innerHTML = '';
    for(const ex of state.plan){
      const done = state.progress[`${todayKey()}:${ex.id}`]||0;

      const li = document.createElement('li');
      li.className='item';
      li.innerHTML = `
        <div class="name" contenteditable="true"></div>
        <div class="row controls">
          <span class="badge">Seturi × Repetări</span>
          <input type="number" class="input sets" min="1" value="${ex.sets}">
          <span>×</span>
          <input type="number" class="input reps" min="1" value="${ex.reps}">
          <span class="count">${done} / ${ex.sets} seturi</span>
          <button class="btn dec" aria-label="Scade un set">-1 set</button>
          <button class="btn inc" aria-label="Adaugă un set">+1 set</button>
          <button class="btn up" aria-label="Mută în sus">↑</button>
          <button class="btn down" aria-label="Mută în jos">↓</button>
          <button class="btn del" aria-label="Șterge exercițiul">Șterge</button>
        </div>
        <div class="row mt chips"></div>
      `;
      ul.appendChild(li);

      const nameEl = $('.name', li); nameEl.textContent = ex.name;
      nameEl.addEventListener('input', e=>{ ex.name = nameEl.textContent.trim(); save(); });

      const setsEl = $('.sets', li);
      const repsEl = $('.reps', li);
      setsEl.addEventListener('input', e=>{
        const v = clamp(parseInt(setsEl.value||'0'),1,50);
        setsEl.value = v;
        ex.sets = v;
        setDone(ex.id, Math.min(done, v)); // adjust
      });
      repsEl.addEventListener('input', e=>{
        const v = clamp(parseInt(repsEl.value||'0'),1,200);
        repsEl.value = v; ex.reps = v; save();
      });

      $('.dec', li).addEventListener('click', ()=>incDone(ex.id,-1));
      $('.inc', li).addEventListener('click', ()=>incDone(ex.id,+1));
      $('.up', li).addEventListener('click', ()=>moveItem(ex.id,-1));
      $('.down', li).addEventListener('click', ()=>moveItem(ex.id,+1));
      $('.del', li).addEventListener('click', ()=>delItem(ex.id));

      const chips = $('.chips', li); chips.innerHTML='';
      for(let i=0;i<ex.sets;i++){
        const b = document.createElement('button');
        const checked = i<done;
        b.className='btn';
        b.textContent = `Set ${i+1}`;
        if(checked){ b.style.background = 'var(--accent)'; b.style.borderColor='var(--accent)'; b.style.color='#fff'; }
        b.addEventListener('click', ()=>{
          if(checked) incDone(ex.id,-1); else incDone(ex.id,+1);
        });
        chips.appendChild(b);
      }
    }

    // stats
    const totalSets = state.plan.reduce((a,e)=>a+e.sets,0);
    const doneSets = state.plan.reduce((a,e)=>a+(state.progress[`${todayKey()}:${e.id}`]||0),0);
    const pct = totalSets? (doneSets/totalSets)*100 : 0;
    $('#todaySets').textContent = `${doneSets}/${totalSets} seturi`;
    $('#todayBar').style.width = `${Math.max(0, Math.min(100, pct))}%`;

    const {start,end}=weekRange();
    let sumDone=0, sumTotal=0;
    const d=new Date(start);
    while(d<=end){
      const k=todayKey(d);
      let done=0;
      for(const e of state.plan){ done += (state.progress[`${k}:${e.id}`]||0); }
      sumDone += done;
      sumTotal += totalSets;
      d.setDate(d.getDate()+1);
    }
    const wpct = sumTotal? (sumDone/sumTotal)*100 : 0;
    $('#weekSets').textContent = `${sumDone}/${sumTotal} seturi`;
    $('#weekBar').style.width = `${Math.max(0, Math.min(100, wpct))}%`;
  }

  function registerSW(){
    if('serviceWorker' in navigator){
      window.addEventListener('load', ()=>{
        navigator.serviceWorker.register('./sw.js');
      });
    }
  }

  function init(){
    load();
    $('#themeToggle').addEventListener('click', ()=>{
      state.theme = state.theme==='dark' ? 'light' : 'dark';
      save();
    });
    $('#resetToday').addEventListener('click', resetToday);
    $('#resetWeek').addEventListener('click', resetWeek);
    $('#addExercise').addEventListener('click', ()=>{
      state.plan.push({id:crypto.randomUUID(), name:'Nou exercițiu', sets:3, reps:10});
      render(); save();
    });
    $('#exportJson').addEventListener('click', exportJSON);
    $('#importJson').addEventListener('change', e=>{
      if(e.target.files && e.target.files[0]) importJSON(e.target.files[0]);
    });
    $('#importBtn').addEventListener('click', ()=>{
      importFromText($('#importText').value||'');
    });
    $('#clearText').addEventListener('click', ()=>{ $('#importText').value=''; });
    render();
    registerSW();
  }

  document.addEventListener('DOMContentLoaded', init);
})();