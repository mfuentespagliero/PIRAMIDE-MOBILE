const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const cardName = card => `${card.value} de ${{hearts:'corazones',diamonds:'diamantes',clubs:'tréboles',spades:'picas'}[card.suit]}`;
const powerIcon = { shield:'🛡️', rebound:'↩️', split:'⑵', mask:'🎭', double:'×2', change:'🔄', spy:'👁️' };

function shell(content, title = '') {
  return `<section class="page animation-fade-up" aria-label="${esc(title)}">${content}</section><aside class="landscape-note">Gira el teléfono para jugar más cómodo.</aside>`;
}

function header(title, eyebrow = '') {
  return `<header class="screen-header">${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}<h1>${esc(title)}</h1></header>`;
}

function home(root, state, actions) {
  root.innerHTML = shell(`
    <div class="hero card">
      <div class="temple-mark" aria-hidden="true"><i></i><i></i><i></i></div>
      <span class="eyebrow">Juego social · un teléfono</span>
      <h1 class="logo">PIRÁMIDE</h1>
      <p>Coincide, regala o bluffea.</p>
      <div class="button-grid">
        <button class="btn primary" data-action="new">Crear partida <span>→</span></button>
        ${state.restored && state.players.length ? `<button class="btn teal" data-action="continue">Continuar partida</button>` : ''}
        <button class="btn ghost" data-action="tutorial">Cómo jugar</button>
      </div>
      <button class="icon-button sound" data-action="sound" aria-label="${state.soundEnabled?'Silenciar':'Activar sonido'}">${state.soundEnabled?'🔊':'🔇'}</button>
    </div>
    <div class="mini-pyramid" aria-hidden="true"><b>♠</b><b>♦</b><b>♣</b><b>♥</b><b>?</b></div>
  `, 'Inicio');
  root.querySelector('[data-action=new]').onclick = actions.newGame;
  root.querySelector('[data-action=tutorial]').onclick = () => actions.go('tutorial');
  root.querySelector('[data-action=sound]').onclick = actions.toggleSound;
  root.querySelector('[data-action=continue]')?.addEventListener('click', actions.continueGame);
}

function modes(root, state, actions) {
  const modes = [
    ['classic','Clásico','Encuentra coincidencias, regala cargas y bluffea.','Fácil','20–35 min','♠'],
    ['chaos','Caos','Cada piso cambia las reglas y sorprende al grupo.','Medio','25–40 min','⚡'],
    ['rules','Reglas','Retos, memoria, votaciones y duelos.','Medio','20–35 min','✦']
  ];
  root.innerHTML = shell(`${header('Elige tu aventura','Paso 1 de 3')}
    <div class="mode-list">${modes.map(([id,name,desc,level,time,icon]) => `
      <article class="mode-card ${id}"><div class="mode-icon">${icon}</div><div><h2>${name}</h2><p>${desc}</p><small>${level} · ${time}</small></div><button class="choose" data-mode="${id}" aria-label="Elegir ${name}">→</button></article>`).join('')}</div>
    <button class="text-button" data-back>← Volver al inicio</button>`, 'Modos');
  root.querySelectorAll('[data-mode]').forEach(button => button.onclick = () => { state.mode = button.dataset.mode; actions.go('setup'); });
  root.querySelector('[data-back]').onclick = () => actions.go('home');
}

function setup(root, state, actions) {
  const count = state.settings.playersCount || 4;
  root.innerHTML = shell(`${header('Prepara la expedición','Paso 2 de 3')}
    <form class="setup card" id="setup-form" novalidate>
      <div class="field"><label for="player-count">Jugadores</label><div class="stepper"><button type="button" data-step="-1">−</button><output id="count-output">${count}</output><button type="button" data-step="1">+</button></div><input type="hidden" id="player-count" value="${count}"></div>
      <div id="names" class="names"></div>
      <div class="two-cols">
        <label class="field">Cartas por mano<select id="hand-size">${[3,4,5].map(n=>`<option ${state.cardsPerPlayer===n?'selected':''}>${n}</option>`).join('')}</select></label>
        <label class="field">Barajas<select id="deck-mode"><option value="auto">Automática</option><option value="one">Una</option><option value="two">Dos</option></select></label>
      </div>
      <label class="field">Multiplicadores<select id="multiplier"><option value="balanced">Equilibrada · 1, 2, 3, 4, 5</option><option value="double">Doble · 1, 2, 4, 8, 16</option><option value="custom">Personalizada</option></select></label>
      <div class="custom-multipliers hidden" id="custom">${[1,2,3,4,5].map((n,i)=>`<label>P${i+1}<input inputmode="numeric" value="${state.floorMultipliers[i]||n}" maxlength="2"></label>`).join('')}</div>
      <div class="toggles">${[['bluff','Bluff','Se permiten declaraciones falsas',state.bluffEnabled],['powers','Poderes','Una habilidad aleatoria por jugador',state.powersEnabled],['score','Puntaje','Coronas, calaveras y estadísticas',state.scoringEnabled],['sound','Sonido','Efectos breves',state.soundEnabled],['vibration','Vibración','Respuesta táctil compatible',state.vibrationEnabled]].map(([id,label,note,on])=>`<label class="toggle"><span><b>${label}</b><small>${note}</small></span><input id="${id}" type="checkbox" ${on?'checked':''}><i></i></label>`).join('')}</div>
      <p class="form-error" id="form-error" role="alert"></p>
      <div class="sticky-actions"><button type="button" class="btn ghost" data-back>Volver</button><button class="btn primary" type="submit">Repartir cartas →</button></div>
    </form>`, 'Configuración');
  const form = root.querySelector('form'), names = root.querySelector('#names'), countInput = root.querySelector('#player-count');
  const drawNames = () => { const previous=[...names.querySelectorAll('input')].map(x=>x.value); const amount=+countInput.value; names.innerHTML=`<h2>La mesa</h2>${Array.from({length:amount},(_,i)=>`<label class="name-field"><span>${i+1}</span><input maxlength="18" autocomplete="off" placeholder="Nombre del jugador" value="${esc(previous[i] ?? state.players[i]?.name ?? '')}" aria-label="Nombre del jugador ${i+1}"></label>`).join('')}`; root.querySelector('#count-output').textContent=amount; };
  drawNames();
  root.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>{countInput.value=Math.max(3,Math.min(12,+countInput.value + +btn.dataset.step));drawNames();});
  root.querySelector('#multiplier').value=state.multiplierType;
  root.querySelector('#deck-mode').value=state.settings.deckMode;
  root.querySelector('#multiplier').onchange=e=>root.querySelector('#custom').classList.toggle('hidden',e.target.value!=='custom');
  root.querySelector('#multiplier').dispatchEvent(new Event('change'));
  root.querySelector('[data-back]').onclick=()=>actions.go('mode');
  form.onsubmit=e=>{e.preventDefault(); actions.setup({ mode:state.mode, names:[...names.querySelectorAll('input')].map(x=>x.value), cardsPerPlayer:+root.querySelector('#hand-size').value, deckMode:root.querySelector('#deck-mode').value, multiplierType:root.querySelector('#multiplier').value, customMultipliers:[...root.querySelectorAll('#custom input')].map(x=>+x.value), bluffEnabled:root.querySelector('#bluff').checked, powersEnabled:root.querySelector('#powers').checked, scoringEnabled:root.querySelector('#score').checked, soundEnabled:root.querySelector('#sound').checked, vibrationEnabled:root.querySelector('#vibration').checked, tieBreak:'split' });};
}

function deal(root, state, actions) {
  const player = state.players[state.dealIndex];
  if (!player) return actions.go('pyramid');
  root.innerHTML = shell(`
    <div class="privacy card"><span class="eyebrow">Mano ${state.dealIndex+1} de ${state.players.length}</span><div class="pass-icon">↗</div><h1>Pásale el teléfono a<br><strong>${esc(player.name)}</strong></h1><p>Asegúrate de que nadie más mire la pantalla.</p>
      <button class="hold-button" id="hold"><span>◉</span><b>Mantén presionado</b><small>para revelar tu mano</small></button>
      <button class="btn primary hidden" id="seen">Ya vi mi mano →</button>
    </div>`, 'Reparto privado');
  const hold=root.querySelector('#hold'), seen=root.querySelector('#seen'); let revealed=false;
  const show=()=>{ if(revealed)return; revealed=true; const overlay=document.createElement('div'); overlay.id='private-hand'; overlay.className='private-overlay'; overlay.innerHTML=`<div class="private-head"><span>Solo para ${esc(player.name)}</span><b>Tu mano</b></div><div class="hand">${player.hand.map(card=>playingCard(card)).join('')}</div><p>Suelta para ocultarla</p>`; document.body.append(overlay); };
  const hide=()=>{if(!revealed)return;revealed=false;document.querySelector('#private-hand')?.remove();seen.classList.remove('hidden');};
  ['pointerdown','touchstart'].forEach(ev=>hold.addEventListener(ev,show,{passive:true}));
  ['pointerup','pointercancel','pointerleave','touchend','touchcancel'].forEach(ev=>hold.addEventListener(ev,hide));
  seen.onclick=()=>{document.querySelector('#private-hand')?.remove();actions.handSeen();};
}

function playingCard(card, small=false) {
  return `<div class="playing-card ${card.color} ${small?'small':''} ${card.used?'used':''}" aria-label="${esc(cardName(card))}${card.used?', usada':''}"><b>${card.value}</b><span>${card.symbol}</span>${card.used?'<i>USADA</i>':''}</div>`;
}

function floorForPosition(index) { return index===0?5:index<=2?4:index<=5?3:index<=9?2:1; }

function pyramid(root, state, actions) {
  const current=state.currentCard, multiplier=state.floorMultipliers[state.currentFloor-1];
  root.innerHTML=shell(`
    <header class="game-top"><div><span class="eyebrow">${state.mode==='classic'?'Modo clásico':state.mode==='chaos'?'Modo caos':'Modo reglas'}</span><h1>Pirámide</h1></div><button class="icon-button" data-menu aria-label="Terminar partida">⋯</button></header>
    <div class="floor-strip"><span>Piso ${state.currentFloor}</span><b>×${multiplier}</b><small>${state.pyramidIndex}/15 reveladas</small></div>
    <div class="board card"><div class="pyramid">${[1,2,3,4,5].map((length,row)=>`<div class="pyramid-row">${Array.from({length},(_,col)=>{const index=row*(row+1)/2+col,card=state.pyramidCards[index];return `<div class="pyramid-slot floor-${floorForPosition(index)} ${card?.revealed?'is-revealed':''} ${current?.id===card?.id?'is-current':''}">${card?.revealed?playingCard(card,true):`<div class="card-back"><span>${index===0?'♛':'◆'}</span></div>`}</div>`}).join('')}</div>`).join('')}</div></div>
    ${current ? currentPanel(state) : `<div class="reveal-zone"><p>${state.pyramidIndex ? 'La mesa está lista para continuar.' : 'Empieza por la base y sube hasta la corona.'}</p><button class="btn primary reveal" data-reveal>${state.pyramidIndex>=15?'Ver resultados':'Revelar siguiente carta'}</button></div>`}
    <section class="scoreboard"><h2>La mesa</h2>${state.players.map(p=>`<article><span class="avatar">${esc(p.name[0])}</span><b>${esc(p.name)}</b><small>💀 ${p.skulls} ${state.scoringEnabled?`· 👑 ${p.crowns}`:''}</small>${p.powers?.length?`<button class="power-chip ${p.powers[0].used?'spent':''}" data-power-player="${p.id}" title="${esc(p.powers[0].description)}">${powerIcon[p.powers[0].type]} ${esc(p.powers[0].name)}</button>`:''}</article>`).join('')}</section>
    <details class="history"><summary>Últimas acciones</summary>${state.actionHistory.slice(0,5).map(h=>`<p class="${h.tone}">${esc(h.message)}</p>`).join('')||'<p>Aún no hay acciones.</p>'}</details>
    ${state.activeClaim?claimDialog(state):''}${state.lastResult?resultDialog(state):''}
  `,'Pirámide');
  root.querySelector('[data-reveal]')?.addEventListener('click',actions.reveal);
  root.querySelector('[data-menu]').onclick=actions.abandon;
  root.querySelector('[data-declare]')?.addEventListener('click',()=>openClaimForm(root,state,actions));
  root.querySelector('[data-complete]')?.addEventListener('click',actions.completeCard);
  root.querySelectorAll('[data-power-player]').forEach(b=>b.onclick=()=>actions.useUtilityPower(b.dataset.powerPlayer));
  root.querySelectorAll('[data-decision]').forEach(b=>b.onclick=()=>actions.resolve(b.dataset.decision,b.dataset.power||''));
  root.querySelector('[data-dismiss]')?.addEventListener('click',actions.dismissResult);
  root.querySelectorAll('[data-quick-load]').forEach(b=>b.onclick=()=>actions.quickLoad(b.dataset.quickLoad,b.dataset.label));
}

function currentPanel(state) {
  const card=state.currentCard, available=state.players.filter(p=>!state.declaredThisCard.includes(p.id));
  if(state.mode==='rules' || (state.mode==='chaos' && state.currentFloor>1)) return specialPanel(state);
  return `<section class="current-card card"><div class="current-copy"><span class="eyebrow">Carta revelada</span><h2>${esc(cardName(card))}</h2><p>Carga <b>×${state.floorMultipliers[state.currentFloor-1]}</b> · ${available.length} pueden declarar</p></div>${playingCard(card)}<div class="current-actions"><button class="btn primary" data-declare ${available.length<1?'disabled':''}>Declarar coincidencia</button><button class="btn ghost" data-complete>${state.pyramidIndex>=15?'Cerrar la cima':'Nadie más declara'}</button></div></section>`;
}

function specialPanel(state){
  const floor=state.currentFloor, rules={chaos:{2:['Duelo relámpago','El grupo elige un minijuego: piedra, papel o tijera, reacción o carta mayor. Marca al perdedor.'],3:['Votación secreta','¿Quién se perdería incluso usando GPS? Voten sin mostrar la pantalla.'],4:['Regla temporal','Nadie puede decir “sí” hasta revelar la siguiente carta.'],5:['Evento de la cima','Todos contra el líder. El grupo decide quién recibe la carga final.']},rules:{1:['Rapidez · 5 segundos','Di tres animales antes de que el grupo termine la cuenta atrás.'],2:['Memoria','Playa → Perro → Pizza. Repite la secuencia antes de mostrarla otra vez.'],3:['Votación','¿Quién sería peor detective?'],4:['Regla grupal','Solo se puede responder con preguntas.'],5:['Gran final','Ronda de reacción: la última persona en tocar la mesa recibe la carga.']}};
  const [title,desc]=rules[state.mode][floor];
  return `<section class="special card"><span class="eyebrow">Dinámica del piso ${floor}</span><h2>${title}</h2><p>${desc}</p><div class="quick-grid">${state.players.map(p=>`<button data-quick-load="${p.id}" data-label="${esc(title)}"><span>${esc(p.name[0])}</span>${esc(p.name)}</button>`).join('')}</div><button class="btn ghost" data-complete>Omitir dinámica</button></section>`;
}

function openClaimForm(root,state,actions){
  const eligible=state.players.filter(p=>!state.declaredThisCard.includes(p.id));
  const modal=document.createElement('div');modal.className='modal-layer';modal.innerHTML=`<form class="modal card"><span class="eyebrow">Declaración privada</span><h2>¿Quién regala la carga?</h2><label>Declara<select id="claimant">${eligible.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><label>Recibe<select id="target"></select></label><label class="power-option hidden" id="double-option"><input type="checkbox"> Usar poder Doble</label><p class="small-note">La app comprobará la coincidencia sin revelar la mano.</p><div class="modal-actions"><button type="button" class="btn ghost" data-cancel>Cancelar</button><button class="btn primary">Confirmar</button></div></form>`;document.body.append(modal);
  const claimant=modal.querySelector('#claimant'),target=modal.querySelector('#target'),double=modal.querySelector('#double-option');
  const refresh=()=>{target.innerHTML=state.players.filter(p=>p.id!==claimant.value).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');const has=state.players.find(p=>p.id===claimant.value)?.powers.find(p=>p.type==='double'&&!p.used);double.classList.toggle('hidden',!has);};refresh();claimant.onchange=refresh;
  modal.querySelector('[data-cancel]').onclick=()=>modal.remove();modal.querySelector('form').onsubmit=e=>{e.preventDefault();const c=claimant.value,t=target.value,use=double.querySelector('input').checked;modal.remove();actions.claim(c,t,use);};
}

function claimDialog(state){const c=state.activeClaim,claimant=state.players.find(p=>p.id===c.claimantId),target=state.players.find(p=>p.id===c.targetId);const usable=target.powers.filter(p=>!p.used&&['shield','rebound','split'].includes(p.type));return `<div class="modal-layer"><section class="modal card decision"><div class="pass-icon">!</div><span class="eyebrow">Decisión de ${esc(target.name)}</span><h2>${esc(claimant.name)} te regala ×${c.multiplier}</h2><p>¿Aceptas la carga o desafías la coincidencia?</p><button class="btn teal" data-decision="accept">Aceptar carga</button><button class="btn danger" data-decision="challenge">Desafiar</button>${usable.map(p=>`<button class="btn ghost" data-decision="power" data-power="${p.type}">${powerIcon[p.type]} Usar ${esc(p.name)}</button>`).join('')}</section></div>`;}

function resultDialog(state){const r=state.lastResult;return `<div class="modal-layer"><section class="modal card result ${r.title.includes('Bluff')?'bad':'good'}"><div class="result-icon">${r.title.includes('Bluff')?'💀':'✦'}</div><span class="eyebrow">Declaración resuelta</span><h2>${esc(r.title)}</h2>${r.card?`<p>La carta usada coincidía con ${esc(r.card.value)}.</p>`:'<p>La mano permanece en secreto.</p>'}<button class="btn primary" data-dismiss>Continuar</button></section></div>`;}

function result(root,state,actions){const ranked=[...state.players].sort((a,b)=>(b.crowns-a.crowns)||(a.skulls-b.skulls));const winner=ranked[0];root.innerHTML=shell(`<div class="final card"><div class="crown">♛</div><span class="eyebrow">La cima fue conquistada</span><h1>${esc(winner.name)} gana</h1><p>Menos carga, más coronas y sangre fría.</p><div class="ranking">${ranked.map((p,i)=>`<article class="${i===0?'winner':''}"><b>${i+1}</b><span><strong>${esc(p.name)}</strong><small>${p.successfulBluffs} bluffs exitosos · ${p.correctChallenges} desafíos correctos</small></span><em>👑 ${p.crowns}<br>💀 ${p.skulls}</em></article>`).join('')}</div><div class="button-grid"><button class="btn primary" data-round>Nueva ronda</button><button class="btn teal" data-mode>Cambiar modo</button><button class="btn ghost" data-end>Terminar partida</button></div></div>`, 'Resultado final');root.querySelector('[data-round]').onclick=actions.restartRound;root.querySelector('[data-mode]').onclick=()=>actions.go('mode');root.querySelector('[data-end]').onclick=actions.abandon;}

function tutorial(root,actions){const steps=[['01','Recibe tus cartas','El teléfono pasa de mano en mano.'],['02','Mira en secreto','Mantén presionado; al soltar, la mano desaparece.'],['03','Revela la pirámide','Empieza por la base y avanza hasta la corona.'],['04','Coincide o bluffea','Declara el mismo valor, incluso si estás mintiendo.'],['05','Regala la carga','Elige quién debe recibir el multiplicador del piso.'],['06','Acepta o desafía','Un desafío revela solo la carta utilizada.']];root.innerHTML=shell(`${header('Cómo jugar','Aprende en un minuto')}<div class="tutorial">${steps.map(([n,t,p])=>`<article><b>${n}</b><div><h2>${t}</h2><p>${p}</p></div></article>`).join('')}<div class="example card"><span>7♣</span><b>Camila regala ×3 a Nico</b><small>¿Aceptar o desafiar?</small></div></div><button class="btn primary full" data-ready>Entendido, vamos a jugar</button>`, 'Tutorial');root.querySelector('[data-ready]').onclick=()=>actions.go('home');}

export function render(root,state,actions){document.querySelector('#private-hand')?.remove();({home,modes,setup,deal,pyramid,result,tutorial}[state.screen]||home)(root,state,actions);}
