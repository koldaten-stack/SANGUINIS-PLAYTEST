// Sonda opcional da B07. Nenhum acesso ao perfil ou envio de dados.
function amostra(efeitos) {
    let ultimo = null, pausas = 0, total = 0;
    const tempos = [];
    return {
        quadro(t) {
            if (ultimo !== null && t > ultimo) {
                tempos.push(t - ultimo);
                total += t - ultimo;
            }
            ultimo = t;
        },
        suspender() {
            if (ultimo !== null) pausas++;
            ultimo = null;
        },
        resultado() {
            const n = tempos.length;
            if (!n) return null;
            const ordem = tempos.slice().sort((a,b) => a-b);
            const arredondar = x => Math.round(x * 100) / 100;
            return {
                codigo: "f30c4e5", ferramenta: "requestAnimationFrame",
                efeitos_declarados: efeitos, intervalos: n, suspensoes: pausas,
                segundos_amostrados: arredondar(total / 1000),
                fps_navegador: arredondar(1000 * n / total),
                p95_ms: arredondar(ordem[Math.ceil(.95 * n) - 1]),
                max_ms: arredondar(ordem[n-1])
            };
        }
    };
}

function instalar() {
    const caixa = document.createElement("div");
    caixa.style.cssText = "position:fixed;bottom:env(safe-area-inset-bottom,0px);left:50%;transform:translateX(-50%);z-index:2147483647;color:white;background:#210e20;max-width:92vw;font:15px system-ui;text-align:center";
    caixa.innerHTML = `<button id="b07">Medir</button>
        <section hidden style="padding:10px;width:min(340px,80vw);max-height:60vh;overflow:auto">
        <strong>B07 · Cadência do navegador</strong>
        <p>Escolha o efeito já ativo no Hangar. O jogo continua durante a medição.</p>
        <button data-modo="normais">Normais</button>
        <button data-modo="suaves">Suaves</button>
        <p role="status"></p><a hidden style="color:#ffdca0">Salvar JSON</a></section>`;
    document.body.append(caixa);
    const abrir = caixa.querySelector("#b07"), painel = caixa.querySelector("section");
    const estado = caixa.querySelector("[role=status]"), link = caixa.querySelector("a");
    for (const el of caixa.querySelectorAll("button,a"))
        el.style.cssText += ";min-height:40px;padding:7px 12px;font:inherit;touch-action:manipulation";
    for (const evento of ["touchstart","touchend","touchmove","pointerdown","pointerup","mousedown","mouseup","click"])
        caixa.addEventListener(evento, e => e.stopPropagation());
    let atual = null, pedido = null;
    const dados = [];
    function passo(t) {
        if (!atual || document.hidden) return;
        atual.quadro(t);
        pedido = requestAnimationFrame(passo);
    }
    document.addEventListener("visibilitychange", () => {
        if (!atual) return;
        cancelAnimationFrame(pedido);
        if (document.hidden) atual.suspender();
        else pedido = requestAnimationFrame(passo);
    });
    for (const botao of caixa.querySelectorAll("[data-modo]")) {
        botao.onclick = () => {
            atual = amostra(botao.dataset.modo);
            painel.hidden = true;
            abrir.textContent = "Parar";
            pedido = requestAnimationFrame(passo);
        };
    }
    abrir.onclick = () => {
        painel.hidden = !painel.hidden;
        abrir.textContent = painel.hidden ? "Medir" : "Fechar";
        if (!atual) return;
        cancelAnimationFrame(pedido);
        const r = atual.resultado();
        atual = null;
        if (!r) {
            estado.textContent = "Sem intervalos suficientes. Repita a medição.";
            return;
        }
        dados.push(r);
        estado.textContent = r.efeitos_declarados + " · " + r.segundos_amostrados +
            " s · " + r.fps_navegador + " FPS (navegador) · p95 " + r.p95_ms + " ms";
        if (link.href) URL.revokeObjectURL(link.href);
        link.href = URL.createObjectURL(new Blob([JSON.stringify(dados,null,2)], {type:"application/json"}));
        link.download = "B07-" + Date.now() + ".json";
        link.hidden = false;
        link.textContent = "Salvar JSON (" + dados.length + ")";
    };
}

if (typeof document === "undefined") module.exports = amostra;
else instalar();
