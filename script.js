'use strict';
// RALLY FOR THE POINT
// Open index.html for practice. For two devices, run node script.js.
// 1. Shared match rules

// The same singles rules run in the browser for practice and on the host for two players.

function match(config, bank, practice) {
    const {names,minutes,seconds,level}=config, rng=Math.random;
    const other=i=>1-i, pick=a=>a[Math.floor(rng()*a.length)];

    function shuffle(a){a=a.slice();for(let i=a.length-1;i;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
    const players=[0,1].map(()=>({x:0,y:0,v:0,dir:0,step:0,swing:0}));
    const s={names,players,phase:'call',turn:0,score:[0,0],rallies:[0,0],attempts:[0,0],side:[0,1],time:minutes?minutes*60:null,death:false,practice,serial:0};
    let t=0,deadline=0,chosen,deck=[],last=-1,correct,detail,source,flight,miss,reaction,botTime,clock=false,choiceKind;
    const onLeft=i=>s.side[i]===0;

    function stage(phase,turn,duration=0){
        Object.assign(s,{phase,turn,serial:s.serial+1,wait:duration});
        deadline=t+duration;botTime=t+1.15;
        for(const p of players)p.dir=0;
    }

    function begin(){
        clock=true; s.server=s.first;reset();
    }

    function reset(){
        for(let i=0;i<2;i++) Object.assign(players[i],{x:onLeft(i)?230:770,y:0,v:0,swing:0,dir:0});
        s.court=s.rallies[s.server]%2?'Left':'Right';
        s.ball={x:players[s.server].x+(onLeft(s.server)?48:-48),y:309};
        s.target=null;s.ready=false;
        stage('serve',s.server,6);
    }

    function choose(i,a){
        if(a==='serve'||a==='receive'){s.first=a==='serve'?i:other(i);choiceKind='end'}
        else{ s.side[i]=a==='left'?0:1;s.side[other(i)]=1-s.side[i];choiceKind='serve'}
        if(s.phase==='choose'){s.kind=choiceKind;stage('remaining',other(i))}
        else stage('ready',-1,2);
    }

    function reachable(i){
        const p=players[i],b=s.ball;
        return s.phase==='flight'&&s.turn===i&&(onLeft(i)?b.x<469:b.x>531)&&Math.abs(b.x-p.x)<98&&b.y>212-p.y&&b.y<387-p.y;
    }

    function shoot(i,a){
        const [end,peak,duration]={serve:[762,112,1.64],clear:[906,59,1.78],drop:[610,177,1.28],smash:[832,194,.86]}[a];
        const b=s.ball,goal=onLeft(i)?end:1000-end;
        flight={x:b.x,y:b.y,net:(500-b.x)/(goal-b.x),top:Math.min(peak,b.y),goal,duration,start:t};
        s.target=goal;s.shot=a;players[i].swing=.31;s.ready=false;
        stage('flight',other(i));
        const [delay,chance]=[[.5,.35],[.3,.18],[.15,.05]][level];
        reaction=t+delay;miss=rng()<chance+(a==='smash'?.08:0);
    }

    function ask(){
        if(!deck.length){deck=shuffle(bank.map((_,i)=>i));if(deck.length>1&&deck.at(-1)===last)deck.unshift(deck.pop())}
        last=deck.pop();const q=bank[last],order=shuffle([0,1,2,3]);
        correct=order.indexOf(q.correct);detail=q.explanation;source=q.source;
        s.question={text:q.question,answers:order.map(i=>q.answers[i])};
        stage('quiz',s.server,seconds);botTime=t+2.6;
    }

    function answer(index){
        let i=s.turn;s.attempts[i]++;
        if(index===correct)s.score[i]++;
        Object.assign(s.question,{correct,selected:index,detail,source});
        stage('review',i,7);
    }

    function endCheck(){
        if(Math.max(...s.score)>=5||s.time===0&&s.score[0]!==s.score[1]){
            clock=false;stage('over',s.score[0]>s.score[1]?0:1);return true
        }
        if(s.time===0)s.death=true;
        return false;
    }

    function next(){s.question=null;if(!endCheck())reset()}

    function input(i,a){
        if(![0,1].includes(i))return;
        const p=players[i];
        if(s.phase==='flight'){
            if(['back','forward','stop'].includes(a))p.dir=a==='stop'?0:a==='back'?-1:1;
            if(a==='jump'&&p.y===0)p.v=640;
            if(['clear','drop','smash'].includes(a)&&reachable(i))shoot(i,a);
            return
        }
        if(s.turn!==i)return;
        switch(s.phase){
            case 'call':
            if(!['Heads','Tails'].includes(a))return;
            chosen=pick(['Heads','Tails']);s.coin=chosen;s.call=a;s.winner=chosen===a?0:1;
            stage('flip',-1,1.45);break;
            case 'choose':case 'remaining':
            if((s.phase==='choose'||s.kind==='serve')&&['serve','receive'].includes(a))choose(i,a);
            else if((s.phase==='choose'||s.kind==='end')&&['left','right'].includes(a))choose(i,a);
            break;
            case 'serve':if(a==='serve')shoot(i,a);break;
            case 'quiz':if(Number.isInteger(a)&&a>=0&&a<4)answer(a);break;
            case 'review':if(a==='next')next();break;
        }
    }

    function tick(dt){
        t+=dt;s.wait=Math.max(0,deadline-t);
        if(clock&&s.time!==null&&s.time>0){
            s.time=Math.max(0,s.time-dt);
            if(s.time===0&&s.phase==='serve'&&endCheck())return;
        }
        if(s.phase==='flip'&&!s.wait)stage('choose',s.winner);
        if(practice&&s.turn===1&&t>=botTime){
            if(s.phase==='choose'||s.phase==='remaining')input(1,pick(s.phase==='remaining'&&s.kind==='end'?['left','right']:['serve','receive']));
            if(s.phase==='serve')input(1,'serve');
            if(s.phase==='quiz')answer(rng()<.65?correct:(correct+1)%4);
        }
        if(!s.wait)switch(s.phase){
            case 'ready':begin();break;
            case 'serve':shoot(s.server,'serve');break;
            case 'won':ask();break;
            case 'quiz':answer(-1);break;
            case 'review':next();break;
        }
        if(s.phase!=='flight')return;
        let f=flight,u=Math.min(1,(t-f.start)/f.duration);
        let fraction=u<f.net?1-u/f.net:(u-f.net)/(1-f.net);
        s.ball={x:f.x+(f.goal-f.x)*u,y:f.top+((u<f.net?f.y:410)-f.top)*fraction**2};
        for(let i=0;i<2;i++){
            const p=players[i],left=onLeft(i),low=left?55:565;
            let speed=p.dir*375;
            if(practice&&i===1){
                let dest=s.turn===1?f.goal:(left?238:762);
                speed=t<reaction?0:Math.sign(dest-p.x)*Math.min([165,235,330][level],Math.abs(dest-p.x)/dt);
            }
            p.x=Math.max(low,Math.min(low+380,p.x+speed*dt));
            p.step+=Math.abs(speed)*dt/18;p.running=Math.abs(speed)>1;
            p.v-=1580*dt;p.y=Math.max(0,p.y+p.v*dt);if(!p.y)p.v=0;
            p.swing=Math.max(0,p.swing-dt);
        }
        s.ready=reachable(s.turn);
        if(u>=1){
            s.server=other(s.turn);s.rallies[s.server]++;s.ready=false;
            for(const p of players){p.running=false;p.y=0;p.v=0}
            stage('won',s.server,.85);
        } else if(practice&&s.turn===1&&!miss&&t>reaction&&s.ready)shoot(1,pick(['clear','drop','smash']));
    }
    return {s,input,advance(dt){while(dt>0){let d=Math.min(dt,1/60);tick(d);dt-=d}}};
}

// 2. Browser menus, controls, question editor and drawing
function browserGame(bundled) {
    const $=id=>document.getElementById(id),offline=!!bundled;
    let mode,local,me=0,state,session,queue=[],seq=0,cycle=0,painted='',held='',pending=false;
    const owner=!offline&&['localhost','127.0.0.1'].includes(location.hostname);
    $('editBtn').hidden=!owner;

    function show(id){
        document.querySelectorAll('main>section').forEach(el=>el.hidden=el.id!==id);
        document.body.classList.toggle('playing',id==='play');$('notice').textContent='';scrollTo(0,0)
    }

    function home(){show('home')}

    function setup(type){
        mode=type;
        if(offline&&mode!=='practice')return show('local');
        $('codeLabel').hidden=mode!=='join';$('times').hidden=mode==='join';$('levelLabel').hidden=mode!=='practice';
        $('modeTitle').textContent={host:'Host singles',join:'Join room',practice:'Singles practice'}[mode];
        $('submit').textContent={host:'Create room',join:'Join game',practice:'Start practice'}[mode];
        show('setup')
    }

    function notice(e){$('notice').textContent=e.message||e}

    async function api(data){
        let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6500)});
        const msg=await res.json();if(msg.error)throw Error(msg.error);return msg
    }
    $('form').onsubmit=async e=>{
        e.preventDefault();if(pending)return;
        const config={op:mode,minutes:+$('minutes').value,seconds:+$('seconds').value,level:$('level').selectedIndex,name:$('nickname').value.trim()||'Player',code:$('code').value.trim().toUpperCase()};
        const n=++cycle;queue=[];seq=0;held='';painted='';pending=true;
        try{
            if(offline){config.names=[config.name,'CPU'];local=match(config,bundled,true);me=0;state=local.s;previous=performance.now()}
            else{
                const r=await api(config);if(cycle!==n)return;
                session={code:r.code,token:r.token};me=r.me;state=r.s;
            }
            show('play');render();if(!offline)sync(n)
        }catch(e){notice(e)}finally{pending=false}
    }

    function leave(){
        cycle++;
        if(session)api({...session,op:'leave'}).catch(()=>{});
        state=local=session=null;held='';home()
    }

    async function sync(n){
        let failed=0,packet=null;
        while(n===cycle&&session){
            let start=performance.now();
            packet=packet||{...session,op:'sync',seq:++seq,actions:queue.splice(0,15)};
            try{
                const r=await api(packet);if(n!==cycle)return;
                if(r.left){leave();notice('The other player left. Create a new room to play again.');return}
                packet=null;failed=0;state=r.s;render(r.waiting);notice(r.lag?'Waiting for the other player to reconnect…':'')
            }catch(e){if(n!==cycle)return;if(++failed>4){leave();notice(e);return}notice('Reconnecting…')}
            await new Promise(done=>setTimeout(done,failed?600:Math.max(8,(state?.phase==='flight'?48:130)-(performance.now()-start))))
        }
    }

    function act(a){
        if(!state)return;
        if(a==='again'&&offline){setup('practice');local=state=null;return}
        if(local){local.input(me,a);render()}else queue.push(a)
    }

    function el(tag,text,cls){
        const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node
    }

    function btn(label,action,cls='hot'){
        let b=el('button',label,cls);b.onclick=()=>act(action);return b
    }

    function render(waiting=false){
        const s=state,p=s?.phase,live=['flight','serve','won'].includes(p),mine=s?.turn===me;
        $('room').textContent=mode==='practice'?'Singles practice':'Room '+session.code;
        $('clock').textContent=s?.death?'Sudden death':s?.time==null?'First to 5':Math.floor(Math.ceil(s.time)/60)+':'+String(Math.ceil(s.time)%60).padStart(2,'0');
        if($('count'))$('count').textContent=Math.ceil(s.wait)+'s';
        const id=(s?.serial??-1)+p+String(waiting);if(painted===id)return;painted=id;
        const box=$('stage');box.hidden=live;$('arena').hidden=!live;box.replaceChildren();
        if(!s){box.append(el('div','SHARE THIS ROOM CODE','kicker'),el('h2',session.code),el('p','Waiting for your opponent. Ask them to open this server on their device and choose Join room.'));return}
        if(live){
            if(p==='flight'&&held)act(held);
            document.querySelector('[data-a="serve"]').disabled=!(mine&&p==='serve');
            return
        }
        const info=text=>box.append(el('p',text)),title=text=>box.append(el('h2',text)),row=el('div','','buttons');
        const who=i=>i===me?'You':s.names[i];
        if(p==='call'){
            title('Coin toss');info(s.names[0]+' vs '+s.names[1]);
            if(mine)row.append(btn('Heads','Heads'),btn('Tails','Tails','line'));else info('Waiting for the host to call the toss…')
        }else if(p==='flip'){
            title('Coin toss');box.append(el('div',s.coin,'coin'));info(s.names[0]+' called '+s.call)
        }else if(p==='choose'||p==='remaining'){
            title(who(s.winner)+' won the toss');
            info(s.coin+' landed face up. '+(mine?'Your choice.':'Waiting for '+s.names[s.turn]+'…'));
            if(mine){
                if(p==='choose'||s.kind==='serve')row.append(btn('Serve','serve'),btn('Receive','receive'));
                if(p==='choose'||s.kind==='end')row.append(btn('Left end','left','line'),btn('Right end','right','line'))
            }
        }else if(p==='ready'){
            title('You’re on the '+(s.side[me]?'right':'left'));
            info(s.names[s.first]+' will serve first.')
        }else if(p==='quiz'||p==='review'){
            const q=s.question,review=p==='review',count=el('strong',Math.ceil(s.wait)+'s');count.id='count';
            box.append(count,el('div',mine?'YOUR RALLY':s.names[s.turn]+' WON THE RALLY','kicker'),el('h3',q.text));
            const choices=el('div','','answers');
            q.answers.forEach((a,i)=>{
                const good=review&&q.correct===i,bad=review&&q.selected===i&&!good;
                let b=btn((good?'✓ ':bad?'× ':'')+a,i,'answer'+(good?' good':bad?' bad':''));
                b.disabled=review||!mine;choices.append(b)
            });box.append(choices);
            if(review){
                box.append(el('h3',q.selected===q.correct?who(s.turn)+' +1':q.selected<0?'Time’s up · No point':'Incorrect · No point'));
                info(q.detail);box.append(el('div',q.source,'kicker'));info(s.names[0]+' '+s.score[0]+' – '+s.score[1]+' '+s.names[1]);
                if(mine)row.append(btn(Math.max(...s.score)>=5?'See results':'Continue','next'))
            }else if(!mine)info('Watch this one. Only the rally winner can answer.')
        }else if(p==='over'){
            title(mine?'You win!':s.names[s.turn]+' wins');
            box.append(el('h3',s.names[0]+' '+s.score[0]+' – '+s.score[1]+' '+s.names[1]));
            info('You won '+s.rallies[me]+' rallies and answered '+s.score[me]+' of '+s.attempts[me]+' questions correctly.');
            if(waiting)info('Waiting for the other player…');else row.append(btn('Play again','again'));
            const back=el('button','Main menu','line');back.onclick=leave;row.append(back)
        }
        box.append(row)
    }
    const keyMap={a:'back',arrowleft:'back',d:'forward',arrowright:'forward',w:'jump',arrowup:'jump',j:'smash',k:'drop',l:'clear',' ':'serve'};

    function press(a){if(['back','forward'].includes(a))held=a;act(a)}

    function release(a){if(held&&a===held){held='';act('stop')}}
    window.addEventListener('keydown',e=>{
        const a=keyMap[e.key.toLowerCase()];
        if(!a||!state||$('arena').hidden||e.ctrlKey||e.altKey||e.metaKey)return;
        e.preventDefault();if(!e.repeat)press(a)
    });
    window.addEventListener('keyup',e=>release(keyMap[e.key.toLowerCase()]));
    window.addEventListener('blur',()=>release(held));
    document.querySelectorAll('[data-a]').forEach(b=>{
        b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.a)};
        b.onlostpointercapture=()=>release(b.dataset.a);b.oncontextmenu=e=>e.preventDefault()
    });

    function lock(){$('key').value='';$('editForm').replaceChildren();$('list').replaceChildren();home()}

    async function openEditor(){
        const send=extra=>api({op:'admin',key:$('key').value,...extra});
        try{
            let data=await send({});show('editor');const form=$('editForm'),list=$('list');

            function refresh(idx){
                list.replaceChildren(...data.bank.map((q,i)=>new Option((i+1)+'. '+q.question,i)),new Option('+ New question',data.bank.length));
                list.selectedIndex=idx;list.onchange=()=>refresh(list.selectedIndex);
                const q=data.bank[idx]||{answers:[]};form.replaceChildren();

                function field(title,v,n,long=false){
                    const label=el('label',title),input=document.createElement(long?'textarea':'input');
                    input.required=true;input.maxLength=n;input.value=v??'';label.append(input);form.append(label);return input
                }
                const prompt=field('Question',q.question,350,true),opts=[0,1,2,3].map(i=>field('Choice '+(i+1),q.answers[i],180));
                const right=field('Correct choice (1–4)',(q.correct??0)+1,1);right.pattern='[1-4]';
                const explanation=field('Explanation',q.explanation,850,true),source=field('Source',q.source,200);
                const save=el('button','Save question','hot'),del=el('button','Delete','line');del.type='button';del.disabled=!data.bank[idx]||data.bank.length<2;form.append(save,del);

                async function write(remove){
                    const bank=data.bank.slice();
                    if(remove)bank.splice(idx,1);else bank[idx]={question:prompt.value.trim(),answers:opts.map(a=>a.value.trim()),correct:Number(right.value)-1,explanation:explanation.value.trim(),source:source.value.trim()};
                    try{data=await send({bank,revision:data.revision});refresh(Math.min(idx,bank.length-1));notice('Saved for new matches.')}catch(e){notice(e)}
                }
                form.onsubmit=e=>{e.preventDefault();write(false)};del.onclick=()=>{if(confirm('Delete this question?'))write(true)}
            }
            refresh(0)
        }catch(e){notice(e)}
    }

    // Draw a 2D singles court. Positions stay in a fixed coordinate system on every device.
    const c=$('court').getContext('2d'),cream='#fff8e7',lime='#d1fc66',blue='#79d5ff';

    function line(x,y,X,Y,w,col){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.stroke()}

    function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}

    function rect(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}

    function text(str,x,y,n,col=cream,align='center',max=600){c.textAlign=align;c.font='bold '+n+'px Arial';c.fillStyle=col;c.fillText(str,x,y,max)}

    function athlete(p,i){
        const col=i===me?lime:blue,d=state.side[i]?-1:1,skin=i?'#b77850':'#e7a576';
        oval(p.x,410,37,7,'#00181175');
        c.save();c.translate(p.x,410-p.y);c.scale(d,1);c.lineCap='round';
        const stride=p.y?10:p.running?Math.sin(p.step)*13:0;
        for(let k of [-1,1]){
            let x=k*(17+stride),y=-6-(p.y?11:0)-(p.running?Math.max(0,k*Math.cos(p.step)*9):0);
            line(k*8,-43,x*.7+8,-24,11,skin);line(x*.7+8,-24,x,y,10,skin);line(x,y-5,x,y,11,cream);line(x-3,y,x+10,y,9,col)
        }
        line(-13,-85,-30,-60,10,skin);rect(-20,-58,40,25,'#101e2b',6);
        rect(-20,-101,40,51,col,9);line(-15,-86,-15,-54,4,'#193b3f65');
        oval(1,-119,18,20,skin);oval(-2,-130,19,11,'#091611');rect(-18,-128,37,6,col,2);oval(12,-115,2,2,'#17211a');
        const swing=Math.sin(Math.PI*p.swing/.31);
        c.save();c.translate(15,-88);c.rotate(-.65*swing);
        line(0,0,18,12,10,skin);line(18,12,38,-4,9,skin);
        c.translate(38,-4);c.rotate(.4+swing*1.25);
        line(0,0,0,-44,4,cream);line(0,3,0,-12,7,'#20322f');
        oval(0,-61,15,22,'#e9fff220');c.strokeStyle=col;c.lineWidth=3;c.stroke();
        c.clip();for(let k=-20;k<=20;k+=5){line(k,-85,k,-35,1,'#fff9');line(-15,k-61,15,k-61,1,'#fff9')}
        c.restore();c.restore()
    }

    function draw(s){
        c.save();c.setTransform(1.1,0,0,1,0,0);
        const bg=c.createLinearGradient(0,0,0,420);bg.addColorStop(0,'#091612');bg.addColorStop(1,'#235c48');c.fillStyle=bg;c.fillRect(0,0,1000,500);
        for(let x=50;x<1000;x+=150){rect(x,8,93,4,'#faf9db',2);line(x+46,140,x+46,367,1,'#ffffff10')}
        for(let j=0;j<4;j++)for(let i=0;i<57;i++)rect(i*18-5,265+j*28,15,23,j%2?'#123a30':'#174537',4);
        rect(0,355,1000,145,'#167b58');rect(40,377,920,100,'#22996b');
        for(const y of [377,477])line(40,y,960,y,4,cream);
        for(const x of [40,100,350,650,900,960])line(x,377,x,477,4,cream);
        line(40,425,350,425,2,cream);line(650,425,960,425,2,cream);
        line(478,377,522,477,2,cream);
        for(let y=0;y<=78;y+=6)line(478,211+y,522,257+y,2,'#bedbc78a');
        for(let k=0;k<=44;k+=5)line(478+k,211+k,478+k,289+k,1,'#d1e9d5');
        line(478,211,478,377,6,cream);line(522,257,522,477,6,cream);line(478,211,522,257,7,cream);
        for(let i=0;i<2;i++){
            const x=s.side[i]?732:18,col=i===me?lime:blue;
            rect(x,28,250,73,'#071c17',12);text(i===me?'YOU':s.names[i],x+16,72,23,col,'left',160);text(s.score[i],x+218,79,40,col);
            athlete(s.players[i],i)
        }
        let note=s.phase==='won'?(s.turn===me?'Your rally!':s.names[s.turn]+' won the rally'):s.phase==='serve'?(s.turn===me?'Serve · '+s.court+' · '+Math.ceil(s.wait):'Opponent serving'):s.turn===me?(s.ready?'Hit now!':'Move to the ring'):s.shot.toUpperCase();
        text(note,500,45,23,s.ready&&s.turn===me?lime:cream,'center',430);
        if(s.phase==='flight')oval(s.target,411,27,6,s.ready?'#86ff4c':'#ffc650');
        let b=s.ball;c.translate(b.x,b.y);c.scale(s.side[s.phase==='serve'?s.server:1-s.turn]?-1:1,1);
        c.fillStyle=cream;c.beginPath();c.moveTo(0,0);c.lineTo(-18,-9);c.lineTo(-18,9);c.fill();oval(0,0,6,6,'#ffcf52');c.restore()
    }
    let previous=performance.now();

    function frame(now){
        if(local){local.advance(Math.max(0,(now-previous)/1000));render()}
        previous=now;
        if(state&&!$('arena').hidden)draw(state);
        requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame);
    Object.assign(window, { home, show, setup, openEditor, lock, leave });
}

// 3. Optional multiplayer server
function startServer() {

    // Run with Node 20+ from this folder. No packages or accounts required.
    const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto');
    process.chdir(__dirname);
    const rooms=new Map(),port=Number(process.env.PORT||8080);
    const secret=()=>crypto.randomBytes(24).toString('hex');
    const key=process.env.RALLY_ADMIN_KEY||secret();
    const pages={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/script.js':'script.js'};
    let bank=fs.existsSync('questions.json') ? JSON.parse(fs.readFileSync('questions.json','utf8')) : defaults(),revision=0;

    function valid(b){
        const str=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n;
        return Array.isArray(b)&&b.length>0&&b.length<=200&&b.every(q=>q&&str(q.question,350)&&str(q.explanation,850)&&str(q.source,200)&&Array.isArray(q.answers)&&q.answers.length===4&&q.answers.every(a=>str(a,180))&&new Set(q.answers.map(a=>a.trim().toLowerCase())).size===4&&[0,1,2,3].includes(q.correct))
    }

    function name(x){return String(x||'').replace(/[<>\x00-\x1f]/g,'').trim().slice(0,15)||'Player'}

    function code(){return Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('')}

    function fresh(r){r.game=match(r.config,bank,r.solo);r.again=[];r.start=Date.now();r.last=performance.now()}

    function tick(r){let now=performance.now();r.game.advance(Math.max(0,(now-r.last)/1000));r.last=now}

    function api(d,local){
        if(d.op==='admin'){
            if(!local||d.key!==key)throw Error('Use the private key on the host laptop.');
            if(d.bank){
                if(!valid(d.bank))throw Error('Check every field and use four distinct choices.');
                if(d.revision!==revision)throw Error('Another edit was saved. Reopen the editor.');
                fs.writeFileSync('questions.tmp',JSON.stringify(d.bank,null,2));fs.renameSync('questions.tmp','questions.json');
                bank=d.bank;revision++;
            }
            return {bank,revision}
        }
        let r=rooms.get(d.code),i,now=Date.now();
        if(d.op==='host'||d.op==='practice'){
            if(rooms.size>=100)throw Error('Room limit reached. Try again later.');
            let id;do{id=code()}while(rooms.has(id));
            let solo=d.op==='practice';
            const config={names:[name(d.name),solo?'CPU':'Guest'],minutes:[0,5,10].includes(d.minutes)?d.minutes:5,seconds:[10,15,20].includes(d.seconds)?d.seconds:15,level:[0,1,2].includes(d.level)?d.level:0};
            r={config,code:id,solo,tokens:[secret()],seen:[now,now],created:now,seq:[0,0]};
            rooms.set(id,r);i=0;if(solo)fresh(r)
        } else {
            if(!r)throw Error('Room not found or expired.');
            if(d.op==='join'){
                if(r.game||r.solo||r.left)throw Error('This room is already in use.');
                i=1;r.config.names[1]=name(d.name);r.tokens.push(secret());fresh(r)
            } else{
                i=r.tokens.indexOf(d.token);if(i<0)throw Error('Rejoin the room.');
            }
        }
        r.seen[i]=now;
        if(d.op==='leave'){r.left=true;return {}}
        if(r.left)return {left:true};
        if(r.game){
            tick(r);
            if(!r.solo&&now-r.seen[1-i]>25000){r.left=true;return {left:true}}
            if(d.op==='sync'&&d.seq>r.seq[i]){
                r.seq[i]=d.seq;
                for(const a of (d.actions||[]).slice(0,15)){
                    if(a==='again'&&r.game.s.phase==='over'){
                        r.again[i]=true;
                        if(r.solo||r.again[1-i])fresh(r)
                    }else if(typeof a==='number'||typeof a==='string')r.game.input(i,a)
                }
            }
        }
        return {code:r.code,token:r.tokens[i],me:i,s:r.game?.s,waiting:!!r.again?.[i],lag:r.game&&!r.solo&&now-r.seen[1-i]>3500}
    }
    setInterval(()=>{for(const [id,r] of rooms)if(Date.now()-Math.max(...r.seen)>120000||Date.now()-r.created>7200000)rooms.delete(id)},15000).unref();
    http.createServer(async(req,res)=>{
        const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
        res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
        try{
            let path=req.url.split('?')[0];
            if(req.method==='GET'&&Object.hasOwn(pages,path)){
                let file=pages[path];res.setHeader('Content-Type',(file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html')+'; charset=utf-8');

                // The host sends only browser code to players. Keep the answer bank on the server.
                if(file==='script.js')return res.end(match.toString()+'\n('+browserGame.toString()+')(null);');
                return res.end(fs.readFileSync(file))
            }
            if(path!=='/api'||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(404,{error:'Unknown request'});
            if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return send(403,{error:'Wrong origin'});
            let body='';req.setEncoding('utf8');for await(const chunk of req){body+=chunk;if(body.length>600000)return send(413,{error:'Too large'})}
            let local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host);
            send(200,api(JSON.parse(body),local))
        }catch(e){send(400,{error:e.code?'Could not save changes.':e.message})}
    }).listen(port,'0.0.0.0',()=>{
        console.log('Host laptop   http://localhost:'+port);
        try { for(const list of Object.values(os.networkInterfaces()))for(const a of list)if(a.family==='IPv4'&&!a.internal)console.log('Same network  http://'+a.address+':'+port); }catch{console.log('Use the host Wi-Fi IPv4 address for other devices.')}
        console.log('Private editor key (keep this window off the projector)\n'+key+'\nLeave this window open. Press Ctrl+C to stop.')
    });
}

// 4. Default trivia. Correct answers use indexes 0 to 3.
// Choice order is randomized for every question.
function defaults() {
    return [
      {
        "question": "What made it difficult for Lee to get a racquet as a child?",
        "answers": [
          "The cost of equipment",
          "His school banned badminton",
          "The lack of any sports shops",
          "A rule about age"
        ],
        "correct": 0,
        "explanation": "Lee recalled that his family had little money to spare. Access to basic equipment shaped how he entered the sport.",
        "source": "Malay Mail · 2016"
      },
      {
        "question": "How did Lee earn money for racquets?",
        "answers": [
          "Stringing racquets",
          "Selling match tickets",
          "Coaching an adult team",
          "Writing match reports"
        ],
        "correct": 0,
        "explanation": "Lee asked a shopkeeper to put his wages toward racquets. Work at the shop helped him keep playing.",
        "source": "Malay Mail · 2016"
      },
      {
        "question": "What did Lee say he earned for stringing one racquet?",
        "answers": [
          "One Malaysian ringgit",
          "Ten ringgit",
          "Twenty ringgit",
          "Fifty ringgit"
        ],
        "correct": 0,
        "explanation": "He described stringing 20 to 30 racquets in a day. That detail shows the work behind his first equipment.",
        "source": "Malay Mail · 2016"
      },
      {
        "question": "Which Malaysian state did Lee recall growing up in?",
        "answers": [
          "Penang",
          "Sabah",
          "Johor",
          "Perak"
        ],
        "correct": 0,
        "explanation": "On election to the Hall of Fame, Lee remembered trying to find a proper hall to play in as a child in Penang.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "Which country did Lee represent internationally?",
        "answers": [
          "Malaysia",
          "China",
          "Indonesia",
          "Thailand"
        ],
        "correct": 0,
        "explanation": "Lee won three Olympic singles silver medals representing Malaysia. Each came at a different Games.",
        "source": "Badminton Pan America · Lee Chong Wei Bids Farewell"
      },
      {
        "question": "Who beat Lee in both the Beijing and London Olympic finals?",
        "answers": [
          "Lin Dan",
          "Chen Long",
          "Viktor Axelsen",
          "Taufik Hidayat"
        ],
        "correct": 0,
        "explanation": "Lin won both finals. Their next Olympic meeting came one round earlier, changing what was at stake.",
        "source": "The Star · Rio 2016"
      },
      {
        "question": "Where did Lee win his first Olympic silver?",
        "answers": [
          "Beijing 2008",
          "Athens 2004",
          "London 2012",
          "Rio 2016"
        ],
        "correct": 0,
        "explanation": "Beijing began a run of three straight Olympic finals for Lee, spanning eight years.",
        "source": "The Star · Rio 2016"
      },
      {
        "question": "Which Olympics featured the second Lee–Lin final?",
        "answers": [
          "London 2012",
          "Rio 2016",
          "Beijing 2008",
          "Athens 2004"
        ],
        "correct": 0,
        "explanation": "Four years after Beijing, Lin defended his title against the same opponent.",
        "source": "The Star · Rio 2016"
      },
      {
        "question": "What changed when Lee faced Lin in Rio?",
        "answers": [
          "Lee won their semifinal",
          "They played doubles together",
          "They met in the final again",
          "Lin won their semifinal"
        ],
        "correct": 0,
        "explanation": "After losing two Olympic finals to Lin, Lee beat him to reach the Rio final. One opponent still stood between Lee and gold.",
        "source": "The Star · Rio 2016"
      },
      {
        "question": "Who won the Rio 2016 final against Lee?",
        "answers": [
          "Chen Long",
          "Lin Dan",
          "Peter Gade",
          "Kento Momota"
        ],
        "correct": 0,
        "explanation": "Chen Long won the final. Beating Lin was a turning point in the rivalry, even though Lee earned silver again.",
        "source": "BWF · Rio 2016 results"
      },
      {
        "question": "How many Olympic silver medals did Lee earn?",
        "answers": [
          "Three",
          "Two",
          "Four",
          "One"
        ],
        "correct": 0,
        "explanation": "He reached the singles final in 2008, 2012 and 2016. Staying competitive across three Olympic cycles took unusual consistency.",
        "source": "Badminton Pan America · Lee Chong Wei Bids Farewell"
      },
      {
        "question": "How many weeks in total did Lee spend at world No. 1 according to the BWF Hall of Fame announcement?",
        "answers": [
          "349",
          "47",
          "199",
          "52"
        ],
        "correct": 0,
        "explanation": "The 349 weeks are a career total. A ranking over time answers a different question from a result at one tournament.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "What does the number 47 represent in the BWF career summary?",
        "answers": [
          "Superseries and World Tour titles",
          "Olympic appearances",
          "Weeks at No. 1",
          "World championship titles"
        ],
        "correct": 0,
        "explanation": "Those wins show how often Lee succeeded on tour. Olympic medals alone leave out most of his competition record.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "In what year did Lee retire from competitive badminton?",
        "answers": [
          "2019",
          "2016",
          "2020",
          "2023"
        ],
        "correct": 0,
        "explanation": "His retirement came three years after Rio. Recognition by the Hall of Fame followed four years later.",
        "source": "Badminton Pan America · Lee Chong Wei Bids Farewell"
      },
      {
        "question": "Who was elected alongside Lee to the BWF Hall of Fame in 2023?",
        "answers": [
          "Lin Dan",
          "Chen Long",
          "Loh Kean Yew",
          "Lee Zii Jia"
        ],
        "correct": 0,
        "explanation": "Their records differed, yet the federation recognized both careers. That makes the pair useful for comparing ways to judge greatness.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "Which source gives the most direct account of Lee’s feelings at retirement?",
        "answers": [
          "His open letter to fans",
          "A rankings table",
          "An Olympic score sheet",
          "A rival’s medal count"
        ],
        "correct": 0,
        "explanation": "Lee wrote directly to his supporters in June 2019. His account tells us how he described his experience to a public audience.",
        "source": "Lee Chong Wei · Open letter, 2019"
      },
      {
        "question": "What is one limit of using Lee’s childhood memories as evidence?",
        "answers": [
          "He was looking back years later",
          "He never spoke about costs",
          "They are a match score sheet",
          "They describe only his opponents"
        ],
        "correct": 0,
        "explanation": "His memories give a personal perspective. Shop records or another witness could help check the exact figures.",
        "source": "Malay Mail · 2016"
      },
      {
        "question": "What best supports a claim about long-term consistency?",
        "answers": [
          "Weeks at No. 1 and repeated finals",
          "The final point in Rio",
          "A single interview",
          "His retirement date"
        ],
        "correct": 0,
        "explanation": "The rankings measure success across tournaments. Three Olympic finals add evidence from events four years apart.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "How often did Lee and Lin meet in their recorded rivalry?",
        "answers": [
          "40 times",
          "12 times",
          "28 times",
          "47 times"
        ],
        "correct": 0,
        "explanation": "Lin won 28 meetings and Lee won 12. The full record puts the famous Olympic matches into context.",
        "source": "Lee–Lin head-to-head record"
      },
      {
        "question": "What would a recap of only the Rio semifinal leave out?",
        "answers": [
          "Lin won most career meetings",
          "Lee never played Lin before Rio",
          "Lee won every Olympic final",
          "Lin was Lee’s doubles partner"
        ],
        "correct": 0,
        "explanation": "Rio reversed two earlier Olympic outcomes. The full head-to-head record still favoured Lin, 28 to 12.",
        "source": "Lee–Lin head-to-head record"
      },
      {
        "question": "Why did beating Lin in Rio fail to guarantee Lee gold?",
        "answers": [
          "It was a semifinal",
          "Lee played only an exhibition",
          "The match ended in a tie",
          "The final had already happened"
        ],
        "correct": 0,
        "explanation": "A semifinal decides who reaches the final. Chen Long won that next match, so Lee took silver.",
        "source": "BWF · Rio 2016 results"
      },
      {
        "question": "What makes the Hall of Fame announcement useful to a historian?",
        "answers": [
          "It records what the federation valued",
          "It surveys every Malaysian fan",
          "It proves the rivals were equally skilled",
          "It measures youth participation"
        ],
        "correct": 0,
        "explanation": "The federation emphasized their reach as ambassadors. Its celebratory purpose matters when judging claims about their impact.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "Which pair of sources best compares Lee’s views with official recognition?",
        "answers": [
          "His letter and the BWF announcement",
          "Two copies of the Rio scores",
          "Two photos of the same medal",
          "Two rankings from one week"
        ],
        "correct": 0,
        "explanation": "Lee addressed his fans in 2019. The BWF looked back in 2023. Comparing the two reveals different perspectives and purposes.",
        "source": "Lee Chong Wei · Open letter, 2019"
      },
      {
        "question": "Which conclusion fits Lee’s career record best?",
        "answers": [
          "An athlete can shape a sport without Olympic gold",
          "Only Olympic titles count toward rankings",
          "Rankings guarantee Olympic gold",
          "Both rivals had identical results"
        ],
        "correct": 0,
        "explanation": "Lee spent 349 weeks at No. 1 and earned three Olympic silvers. His election alongside Lin shows why a historian should consider more than gold medals.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "What connects Lee’s early work and later achievements?",
        "answers": [
          "Access to equipment made continued play possible",
          "His job guaranteed a world ranking",
          "Winning medals paid for his first racquet",
          "The Hall of Fame paid his wages"
        ],
        "correct": 0,
        "explanation": "His childhood account explains one barrier he faced. His later results document what followed, but cannot prove that a single experience caused his success.",
        "source": "Malay Mail · 2016"
      },
      {
        "question": "What would best test whether Lee inspired more young Malaysians to play?",
        "answers": [
          "Youth enrolment records and interviews",
          "Only Lee’s final scores",
          "Only Lin Dan’s titles",
          "A photo of one crowded final"
        ],
        "correct": 0,
        "explanation": "Participation records could show a trend. Interviews could help establish whether Lee influenced those decisions or other factors mattered.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "What is the time span between Lee’s first and last Olympic finals?",
        "answers": [
          "Eight years",
          "Four years",
          "Twelve years",
          "Sixteen years"
        ],
        "correct": 0,
        "explanation": "From Beijing in 2008 to Rio in 2016, Lee returned to the final twice. That span gives meaning to his three medals.",
        "source": "Badminton Pan America · Lee Chong Wei Bids Farewell"
      },
      {
        "question": "Which sequence puts Lee’s Olympic results in order?",
        "answers": [
          "Beijing, London, Rio",
          "London, Rio, Beijing",
          "Rio, Beijing, London",
          "London, Beijing, Rio"
        ],
        "correct": 0,
        "explanation": "The first two finals ended against Lin. In Rio, Lee defeated Lin before facing Chen Long.",
        "source": "The Star · Rio 2016"
      },
      {
        "question": "Which evidence best challenges the idea that only gold medallists earn lasting recognition?",
        "answers": [
          "Lee’s Hall of Fame election",
          "The cost of a racquet",
          "The date of his first lesson",
          "The length of a semifinal"
        ],
        "correct": 0,
        "explanation": "A formal honour after retirement is direct evidence of lasting institutional recognition. It cannot tell us what every spectator thought.",
        "source": "BWF · Hall of Fame, 2023"
      },
      {
        "question": "Why compare Lee’s letter with a career record?",
        "answers": [
          "To link his perspective with verifiable results",
          "To replace all statistics with memories",
          "To find one official opinion of every fan",
          "To assume a medal explains his emotions"
        ],
        "correct": 0,
        "explanation": "Records establish results. Lee’s words give context for how he wanted fans to understand his retirement.",
        "source": "Lee Chong Wei · Open letter, 2019"
      }
    ];
}

if (typeof window === 'undefined') {
    if (require.main === module) startServer();
    else module.exports = { match, defaults };
} else {
    browserGame(defaults());
}
