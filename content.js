/**
 * TOTAL EXPRESS - 2026
 * EXTENSÃO PARA FACILITAR O RECEBIMENTO DO RETORNO DOS AGREGADOS
 * DESENVOLVIDO NA BASE CWB - FUNCIONARIO MATRICULA 562657
 */

let ferramentaAtiva = false;
let listaBipadosNaSessao = new Set();

function emitirSom(tipo) {
    try {
        const context = new (window.AudioContext || window.webkitAudioContext)();
        const gain = context.createGain();
        const osc = context.createOscillator();
        osc.connect(gain);
        gain.connect(context.destination);
        gain.gain.setValueAtTime(0.05, context.currentTime);

        if (tipo === 'sucesso') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.3);
            osc.start();
            osc.stop(context.currentTime + 0.3);
        } else if (tipo === 'erro') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(220, context.currentTime);
            gain.gain.setValueAtTime(0.07, context.currentTime);
            gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.4);
            osc.start();
            osc.stop(context.currentTime + 0.4);
        } else if (tipo === 'duplicado') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(392, context.currentTime);
            osc.start();
            osc.stop(context.currentTime + 0.08);
            setTimeout(() => {
                const ctx2 = new AudioContext();
                const osc2 = ctx2.createOscillator();
                const g2 = ctx2.createGain();
                osc2.connect(g2); g2.connect(ctx2.destination);
                g2.gain.setValueAtTime(0.05, ctx2.currentTime);
                osc2.type = 'triangle'; osc2.frequency.setValueAtTime(392, ctx2.currentTime);
                osc2.start(); osc2.stop(ctx2.currentTime + 0.08);
            }, 120);
        }
    } catch (e) {}
}

function criarEstrutura() {
    if (document.getElementById('floating-scanner-box')) return;

    const style = document.createElement('style');
    style.innerHTML = `
        #floating-scanner-box { 
            resize: both; 
            overflow: hidden; 
            min-width: 250px; 
            min-height: 150px; 
            max-width: 90vw; 
            max-height: 90vh;
        }
        #floating-scanner-box *::-webkit-scrollbar { display: none !important; }
        .item-historico { font-size: 11px; padding: 6px; border-radius: 4px; display: flex; justify-content: space-between; margin-top: 5px; }
        .hist-sucesso { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
        .hist-erro { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        .hist-duplicado { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
        @keyframes alertaErro { 0% { transform: translateX(0); } 25% { transform: translateX(-5px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-5px); } 100% { transform: translateX(0); } }
        .shake-erro { animation: alertaErro 0.3s ease-in-out; }
        @keyframes brilhoExclusivo { 0% { background-color: #fff9c4; outline: 3px solid #ed1c24; border-radius: 4px; } 100% { background-color: transparent; outline: 0px solid transparent; } }
        .awb-focada { animation: brilhoExclusivo 2.5s ease-out; display: inline-block; }
    `;
    document.head.appendChild(style);

    const box = document.createElement('div');
    box.id = 'floating-scanner-box';
    Object.assign(box.style, {
        position: 'fixed', top: '20px', right: '20px', width: '340px', height: '360px',
        zIndex: '2147483647', backgroundColor: '#ffffff', borderRadius: '15px', 
        display: 'flex', flexDirection: 'column', boxShadow: '0 15px 50px rgba(0,0,0,0.4)',
        fontFamily: "'Segoe UI', Roboto, sans-serif", border: '2px solid #003366'
    });

    box.innerHTML = `
      <div id="scanner-header" style="background: #003366; color:white; padding:12px 15px; display:flex; justify-content:space-between; align-items:center; user-select:none; border-bottom: 3px solid #ed1c24; cursor: move; flex-shrink: 0;">
        <span style="font-size:11px; font-weight:800;">TOTAL EXPRESS - CHECK-IN</span>
        <button id="close-btn" style="background:none; border:none; color:white; cursor:pointer; font-size:18px;">✕</button>
      </div>
      <div id="scanner-body-content" style="padding:15px; flex-grow: 1; display: flex; flex-direction: column; gap: 10px; background: #fff5f5; overflow-y: auto;">
        <input type="text" id="barcode-input" placeholder="AWB" style="width:100%; height: 40px; padding: 0 12px; border:2px solid #e2e8f0; border-radius:8px; font-size:16px; outline:none; font-weight:bold; box-sizing: border-box; text-align: center; flex-shrink: 0;">
        <div id="scanner-status-container" style="flex-grow: 1; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:10px; border-radius:10px; background: white; border: 3px solid #cbd5e1; transition: all 0.2s; min-height: 80px;">
          <div id="scanner-status-text"><div style="color:#64748b; font-size:12px; font-weight:bold;">AGUARDANDO AWB</div></div>
        </div>
        <button id="btn-desmarcar" style="width: 100%; padding: 10px; border: 1px solid #ed1c24; background: white; color: #ed1c24; border-radius: 6px; font-size: 11px; font-weight: bold; cursor: pointer; text-transform: uppercase; flex-shrink: 0;">Desmarcar Checkbox</button>
        <div id="container-historico" style="background:white; border-radius:8px; padding:8px; border:1px solid #e2e8f0; flex-shrink: 0;">
            <div style="font-size:9px; font-weight:800; color:#003366; margin-bottom:5px; text-transform:uppercase;">Última AWB:</div>
            <div id="lista-historico"></div>
        </div>
      </div>
    `;

    document.body.appendChild(box);
    document.getElementById('btn-desmarcar').onclick = desmarcarTodosCheckboxes;
    document.getElementById('close-btn').onclick = toggleFerramenta;
    
    document.getElementById('barcode-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const codigo = e.target.value.trim().toUpperCase();
            if (codigo) processarRecebimento(codigo);
            e.target.value = "";
        }
    });
    configurarArrasto(box);
}

function processarRecebimento(codigo) {
    const docs = [document];
    document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch(e) {} });
    let achou = false;
    const codigoBipado = codigo.toLowerCase().trim();

    for (let doc of docs) {
        const alvoExato = Array.from(doc.querySelectorAll('td, a, span, b, div')).find(el => (el.innerText || "").trim().toLowerCase() === codigoBipado);
        if (alvoExato) {
            let linha = alvoExato.closest('tr');
            if (linha) {
                let checkbox = linha.querySelector('input[type="checkbox"]');
                if (checkbox && !checkbox.checked) listaBipadosNaSessao.delete(codigo);
                
                alvoExato.classList.remove('awb-focada');
                void alvoExato.offsetWidth; 
                alvoExato.classList.add('awb-focada');
                alvoExato.scrollIntoView({ behavior: 'smooth', block: 'center' });

                if (listaBipadosNaSessao.has(codigo)) {
                    emitirSom('duplicado');
                    atualizarInterface(codigo, "ja bipado", "⚠️ JÁ CONFERIDO", "#fffbeb", "#f59e0b");
                    return;
                }

                let txtStatus = extrairStatus(linha);
                if (checkbox) {
                    checkbox.checked = true;
                    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                    let statusHTML = txtStatus.replace(/\(mobile\)/gi, '<span style="color: #0000FF; font-weight: bold;">(mobile)</span>');
                    let statusColorido = `<div style="color:#ed1c24; font-weight:900; font-size:13px; margin-top:5px; text-transform:uppercase;">${statusHTML}</div>`;
                    listaBipadosNaSessao.add(codigo);
                    emitirSom('sucesso');
                    atualizarInterface(codigo, "OK", `✅ CONFERIDO${statusColorido}`, "#f0fdf4", "#10b981");
                    achou = true; break;
                }
            }
        }
    }
    if (!achou) {
        emitirSom('erro');
        atualizarInterface(codigo, "ERRO", "❌  AWB NÃO PERTENCE À CAF", "#fef2f2", "#ed1c24");
    }
}

function extrairStatus(linha) {
    let colunas = Array.from(linha.querySelectorAll('td'));
    for (let col of colunas) {
        let txt = col.innerText.trim();
        let lTxt = txt.toLowerCase();
        if (lTxt.includes("(mobile)") || lTxt.includes("ausente") || lTxt.includes("fechado") || lTxt.includes("rota") || lTxt.includes("entrega") || lTxt.includes("recusado") || lTxt.includes("mudou")) return txt;
    }
    return "CONFERIDO";
}

function atualizarInterface(codigo, tipo, msgHTML, fundo, borda) {
    const container = document.getElementById('scanner-status-container');
    const statusText = document.getElementById('scanner-status-text');
    const hist = document.getElementById('lista-historico');
    container.className = tipo === "OK" ? "" : "shake-erro";
    container.style.backgroundColor = fundo;
    container.style.borderColor = borda;
    let tituloColor = (tipo === "OK") ? "#10b981" : borda;
    statusText.innerHTML = `<div style="color:${tituloColor}; font-weight:900; font-size:18px;">${msgHTML}</div>`;
    let classeHist = tipo === "OK" ? "hist-sucesso" : (tipo === "DUPLICADO" ? "hist-duplicado" : "hist-erro");
    hist.innerHTML = `<div class="item-historico ${classeHist}"><b>${codigo}</b> <span>${tipo}</span></div>`;
}

function toggleFerramenta() {
    const box = document.getElementById('floating-scanner-box');
    if (!box) { criarEstrutura(); ferramentaAtiva = true; } 
    else {
        ferramentaAtiva = !ferramentaAtiva;
        box.style.display = ferramentaAtiva ? 'flex' : 'none';
        if (!ferramentaAtiva) { 
            listaBipadosNaSessao.clear(); 
            document.getElementById('lista-historico').innerHTML = ""; 
        }
    }
    if (ferramentaAtiva) setTimeout(() => { document.getElementById('barcode-input').focus(); }, 150);
}

function desmarcarTodosCheckboxes() {
    const docs = [document];
    document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch(e) {} });
    let contador = 0;
    docs.forEach(doc => {
        doc.querySelectorAll('input[type="checkbox"]').forEach(c => {
            if (c.checked) { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); contador++; }
        });
    });
    listaBipadosNaSessao.clear();
    document.getElementById('scanner-status-text').innerHTML = `<div style="color:#64748b; font-weight:bold;">${contador} ITENS DESMARCADO</div>`;
}

document.addEventListener('keydown', (e) => { if (e.altKey && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); toggleFerramenta(); } }, true);

function configurarArrasto(box) {
    const header = document.getElementById('scanner-header');
    let active = false, currentX, currentY, initialX, initialY, xOffset = 0, yOffset = 0;
    header.onmousedown = (e) => { 
        // Só arrasta se clicar no cabeçalho, não no corpo
        initialX = e.clientX - xOffset; initialY = e.clientY - yOffset; active = true; 
    };
    document.onmouseup = () => active = false;
    document.onmousemove = (e) => { 
        if (active) { 
            e.preventDefault(); 
            currentX = e.clientX - initialX; currentY = e.clientY - initialY; 
            xOffset = currentX; yOffset = currentY; 
            box.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`; 
        } 
    };
}