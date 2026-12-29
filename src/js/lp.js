(function () {
    "use strict";

    const $ = (s, em = document) => em.querySelector(s);
    const $$ = (s, em = document) => [...em.querySelectorAll(s)];
    const raiz = document.documentElement;
    const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");
    const seebParado = () => (raiz.getAttribute("data-seeb") || "").split(" ").includes("still");
    const semMovimento = () => menosMovimento.matches || seebParado();

    $("#footer-year").textContent = new Date().getFullYear();

    /* ---------- Tema (mesma chave das docs) ---------- */

    const botaoTema = $("#theme-toggle");
    function rotularTema() {
        const escuro = raiz.hasAttribute("dark");
        botaoTema.setAttribute("aria-label", escuro ? "Usar tema claro" : "Usar tema escuro");
        $('meta[name="theme-color"]').content = escuro ? "#07090d" : "#e3e8ee";
    }
    botaoTema.addEventListener("click", () => {
        const escuro = raiz.toggleAttribute("dark");
        try { localStorage.setItem("theme", escuro ? "dark" : "light"); } catch (e) {}
        rotularTema();
    });
    rotularTema();

    /* ---------- Navegação ---------- */

    const nav = $("#nav");
    const navLinks = $("#nav-links");
    const navAbrir = $("#nav-abrir");
    const links = $$("a", navLinks);
    const marcador = $(".nav-marcador");
    let atual = null;

    function abrirMenu(sim) {
        nav.classList.toggle("aberto", sim);
        navAbrir.setAttribute("aria-expanded", String(sim));
    }
    navAbrir.addEventListener("click", () => abrirMenu(!nav.classList.contains("aberto")));
    navLinks.addEventListener("click", (e) => e.target.closest("a") && abrirMenu(false));
    document.addEventListener("pointerdown", (e) => !nav.contains(e.target) && abrirMenu(false));
    nav.addEventListener("focusout", (e) => e.relatedTarget && !nav.contains(e.relatedTarget) && abrirMenu(false));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("aberto")) { abrirMenu(false); navAbrir.focus(); }
    });

    function moverMarcador(link) {
        marcador.style.opacity = link ? 1 : 0;
        if (!link) return;
        marcador.style.width = link.offsetWidth + "px";
        marcador.style.transform = `translateX(${link.offsetLeft}px)`;
    }
    links.forEach((l) => l.addEventListener("pointerenter", () => moverMarcador(l)));
    navLinks.addEventListener("pointerleave", () => moverMarcador(atual));

    const alvos = links.filter((l) => l.hash).map((l) => [l, $(l.hash)]);
    let agendado = false;
    function aoRolar() {
        agendado = false;
        const linha = innerHeight * 0.4;
        let novo = null;
        for (const [l, alvo] of alvos) if (alvo.getBoundingClientRect().top <= linha) novo = l;
        if (novo !== atual) {
            atual && atual.removeAttribute("aria-current");
            novo && novo.setAttribute("aria-current", "true");
            atual = novo;
            moverMarcador(atual);
        }
        focarManifesto();
    }
    const agendar = () => { if (!agendado) { agendado = true; requestAnimationFrame(aoRolar); } };
    addEventListener("scroll", agendar, { passive: true });
    addEventListener("resize", () => { moverMarcador(atual); agendar(); });
    document.fonts && document.fonts.ready.then(() => moverMarcador(atual));

    /* ---------- Manifesto: as palavras entram em foco com a rolagem ---------- */

    const manifesto = $("#manifesto");
    const palavras = manifesto.textContent.trim().split(/\s+/);
    manifesto.replaceChildren(...palavras.flatMap((p) => {
        const s = document.createElement("span");
        s.textContent = p;
        return [s, " "];
    }));
    const spans = $$("span", manifesto);
    function focarManifesto() {
        const r = manifesto.getBoundingClientRect();
        const p = semMovimento() ? 1 : (innerHeight * 0.92 - r.top) / (innerHeight * 0.5 + r.height * 0.4);
        spans.forEach((s, i) => {
            const n = Math.min(Math.max(p * 1.35 * spans.length - i, 0) / 5, 1);
            s.style.setProperty("--n", n.toFixed(3));
        });
    }

    /* ---------- Relevo de pontos ---------- */

    const botaoPausa = $("#hero-pausa");
    const hero = $("#hero-section");
    let pausado = menosMovimento.matches;
    const cenas = [];
    if (!window.SEEB_CENA) hero.classList.add("sem-cena");
    else {
        const cena = window.SEEB_PONTOS && window.SEEB_CENA($("#hero-cena"), {
            mascote: window.SEEB_PONTOS,
            texto: [$(".hero h1"), $(".hero-lado")],
            parada: pausado,
            aoPerder: () => { hero.classList.replace("com-cena", "sem-cena"); botaoPausa.hidden = true; }
        });
        if (cena) {
            cenas.push(cena);
            hero.classList.add("com-cena");
            botaoPausa.hidden = false;
        } else hero.classList.add("sem-cena");
        const fim = window.SEEB_CENA($("#fim-cena"), { domo: true, parada: pausado });
        fim && cenas.push(fim);
    }
    function aplicarPausa() {
        const parar = pausado || seebParado();
        cenas.forEach((c) => c.pausar(parar));
        botaoPausa.classList.toggle("pausado", parar);
        botaoPausa.setAttribute("aria-label", parar ? "Continuar animação" : "Pausar animação");
    }
    botaoPausa.addEventListener("click", () => { pausado = !pausado; aplicarPausa(); });
    menosMovimento.addEventListener("change", () => { pausado = menosMovimento.matches; aplicarPausa(); agendar(); });
    aplicarPausa();

    /* ---------- Demo: a mesma página em cada perfil ---------- */

    /* Mesma conta do widget: simula a cor que se perde (Machado, 2009) e devolve a diferença nos canais que a pessoa vê. */
    const simula = {
        protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
        deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]],
        tritanopia: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]]
    };
    const devolve = {
        protanopia: [[0, 0, 0], [.7, 1, 0], [.7, 0, 1]],
        deuteranopia: [[1, .7, 0], [0, 0, 0], [0, .7, 1]],
        tritanopia: [[1, 0, .7], [0, 1, .7], [0, 0, 0]]
    };
    const eixos = [0, 1, 2];
    for (const nome of Object.keys(simula)) {
        const erro = eixos.map((l) => eixos.map((c) => (l === c ? 1 : 0) - simula[nome][l][c]));
        const valores = eixos.map((l) => eixos.map((c) => ((l === c ? 1 : 0) + eixos.reduce((s, k) => s + devolve[nome][l][k] * erro[k][c], 0)).toFixed(4)).join(" ") + " 0 0").join(" ") + " 0 0 0 1 0";
        const ns = "http://www.w3.org/2000/svg";
        const filtro = document.createElementNS(ns, "filter");
        filtro.id = "lp-" + nome;
        const matriz = document.createElementNS(ns, "feColorMatrix");
        matriz.setAttribute("values", valores);
        filtro.append(matriz);
        $("#filtros").append(filtro);
    }

    const perfis = {
        "original": [{}, "A página como o site fez. Escolha um perfil ou mexa no painel."],
        "baixa-visao": [{ ampliar: 1, negrito: 1, contraste: "alto" }, "Baixa visão: texto ampliado, negrito e alto contraste."],
        "dislexia": [{ legivel: 1, espaco: "medio" }, "Dislexia: fonte legível e mais espaço entre letras, palavras e linhas."],
        "tdah": [{ guia: 1, linha: 1, parar: 1 }, "TDAH: guia de leitura, linha de foco e animações paradas."],
        "daltonismo": [{ cor: "deuteranopia", sublinhar: 1 }, "Daltonismo: filtro para deuteranopia e links sublinhados."],
        "luz": [{ escuro: 1 }, "Sensível à luz: modo escuro, com as imagens nas cores certas."]
    };
    const leitor = $("#leitor");
    const artigo = $("#artigo");
    const regua = $(".regua", leitor);
    const demoNota = $("#demo-nota");
    const botoesPerfil = $$("[data-perfil]");
    const botoesPainel = $$("[data-chave]");
    let ligado = {};

    function aplicarDemo() {
        const f = [];
        if (ligado.cor === "mono") f.push("grayscale(1)");
        else if (ligado.cor) f.push(`url("#lp-${ligado.cor}")`);
        if (ligado.escuro) f.push("invert(.9) hue-rotate(180deg)");
        if (ligado.inverter) f.push("invert(1)");
        if (ligado.contraste) f.push("contrast(1.5) saturate(1.5)");
        artigo.style.filter = f.join(" ");
        leitor.dataset.liga = Object.entries(ligado).filter(([, v]) => v).map(([k, v]) => (v === 1 ? k : `${k}-${v}`)).join(" ");
        for (const b of botoesPainel) {
            const valor = ligado[b.dataset.chave] || "";
            b.setAttribute("aria-pressed", String("valor" in b.dataset ? valor === b.dataset.valor : !!valor));
        }
        const chave = JSON.stringify(Object.entries(ligado).filter(([, v]) => v).sort());
        for (const b of botoesPerfil) {
            b.setAttribute("aria-pressed", String(chave === JSON.stringify(Object.entries(perfis[b.dataset.perfil][0]).sort())));
        }
    }
    botoesPerfil.forEach((b) => b.addEventListener("click", () => {
        const [opcoes, nota] = perfis[b.dataset.perfil];
        ligado = { ...opcoes };
        demoNota.textContent = nota;
        aplicarDemo();
        /* O painel acompanha: rola até o primeiro recurso que o perfil ligou. */
        const painel = $("#painel");
        const primeiro = botoesPainel.find((p) => p.getAttribute("aria-pressed") === "true" && p.dataset.valor !== "");
        painel.scrollTo({ top: primeiro ? primeiro.offsetTop - 70 : 0, behavior: semMovimento() ? "auto" : "smooth" });
    }));
    botoesPainel.forEach((b) => b.addEventListener("click", () => {
        const { chave, valor } = b.dataset;
        ligado[chave] = valor !== undefined ? valor : (ligado[chave] ? 0 : 1);
        if (chave === "escuro") ligado.inverter = 0;
        if (chave === "inverter") ligado.escuro = 0;
        aplicarDemo();
        const nomes = botoesPainel.filter((p) => p.getAttribute("aria-pressed") === "true" && p.dataset.valor !== "")
            .map((p) => (p.dataset.chave === "contraste" ? "Alto contraste" : p.dataset.chave === "espaco" ? "Espaçamento " + p.textContent.toLowerCase() : p.textContent));
        demoNota.textContent = nomes.length ? "Ligado agora: " + nomes.join(", ") + "." : perfis.original[1];
    }));

    const paragrafos = $$(".materia-texto > *", artigo);
    let emFoco = paragrafos[2];
    function focarLinha(p) {
        emFoco.classList.remove("em-foco");
        emFoco = p;
        emFoco.classList.add("em-foco");
    }
    focarLinha(emFoco);
    leitor.addEventListener("pointermove", (e) => {
        const r = leitor.getBoundingClientRect();
        regua.style.top = Math.min(Math.max(e.clientY - r.top, 25), r.height - 25) + "px";
        const p = e.target.closest(".materia-texto > *");
        if (p && p !== emFoco) focarLinha(p);
    });

    const voz = $("#demo-voz");
    function calar() { speechSynthesis.cancel(); voz.textContent = "Ler em voz alta"; }
    voz.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) { demoNota.textContent = "Este navegador não tem leitura em voz alta."; return; }
        if (voz.textContent === "Parar leitura") return calar();
        speechSynthesis.cancel();
        const fala = new SpeechSynthesisUtterance(paragrafos.filter((p) => !p.matches(".linha-fina")).map((p) => p.textContent).join(" "));
        fala.lang = "pt-BR";
        fala.onend = fala.onerror = () => { voz.textContent = "Ler em voz alta"; };
        voz.textContent = "Parar leitura";
        speechSynthesis.speak(fala);
    });
    addEventListener("pagehide", () => "speechSynthesis" in window && speechSynthesis.cancel());

    aplicarDemo();

    /* ---------- Mil pontos ---------- */

    const campo = $("#campo");
    const estreito = matchMedia("(max-width: 640px)");
    let semente = 2903;
    const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    const ordem = Array.from({ length: 1000 }, (_, i) => i);
    for (let i = 999; i > 0; i--) {
        const j = Math.floor(acaso() * (i + 1));
        [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
    }
    const vez = [];
    ordem.forEach((ponto, i) => { vez[ponto] = i; });
    const circulos = vez.map((v) => {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("r", 3.1);
        c.style.transitionDelay = ((v % 97) / 97) * 420 + "ms";
        return c;
    });
    campo.append(...circulos);
    function arrumarCampo() {
        const colunas = estreito.matches ? 25 : 40;
        campo.setAttribute("viewBox", `0 0 ${colunas * 10} ${(1000 / colunas) * 10}`);
        circulos.forEach((c, i) => {
            c.setAttribute("cx", (i % colunas) * 10 + 5);
            c.setAttribute("cy", Math.floor(i / colunas) * 10 + 5);
        });
    }
    estreito.addEventListener("change", arrumarCampo);
    arrumarCampo();

    const botoesDado = $$("[data-acesos]");
    function acender(botao) {
        const n = +botao.dataset.acesos;
        campo.classList.toggle("erro", "erro" in botao.dataset);
        circulos.forEach((c, i) => c.classList.toggle("aceso", vez[i] < n));
        botoesDado.forEach((b) => b.setAttribute("aria-pressed", String(b === botao)));
    }
    botoesDado.forEach((b) => b.addEventListener("click", () => {
        acender(b);
        $("#campo-legenda").textContent = b.dataset.legenda;
    }));
    /* Acende quando aparece na tela. */
    const verCampo = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        verCampo.disconnect();
        acender(botoesDado.find((b) => b.getAttribute("aria-pressed") === "true"));
    }, { threshold: 0.25 });
    verCampo.observe(campo);

    /* ---------- Teclado: conversa com o widget de verdade ---------- */

    const atalhos = {
        A: ["Abrir ou fechar o painel"],
        V: ["Ler em voz alta"],
        E: ["Espaçamento do texto", (s) => ({ medium: "médio", wide: "largo" })[s.textSpacing]],
        C: ["Alto contraste", (s) => s.contrast === "high"],
        T: ["Ampliar texto", (s) => s.fontSizeIncreased],
        B: ["Negrito", (s) => s.boldText],
        U: ["Sublinhar links", (s) => s.underlineLinks],
        L: ["Fonte legível", (s) => s.readableFont],
        G: ["Guia de leitura", (s) => s.readingGuide],
        F: ["Linha de foco", (s) => s.focusLine],
        I: ["Inverter cores", (s) => s.invertColors],
        D: ["Modo escuro", (s) => s.darkMode],
        H: ["Ocultar imagens", (s) => s.hideImages],
        P: ["Parar animações", (s) => s.pauseAnimations],
        J: ["Realçar foco", (s) => s.highlightFocus],
        M: ["Cursor grande", (s) => s.bigCursor],
        K: ["Links destacados", (s) => s.highlightLinks],
        1: ["Daltonismo: normal", (s) => s.colorBlindness === "normal"],
        2: ["Daltonismo: protanopia", (s) => s.colorBlindness === "protanopia"],
        3: ["Daltonismo: deuteranopia", (s) => s.colorBlindness === "deuteranopia"],
        4: ["Daltonismo: tritanopia", (s) => s.colorBlindness === "tritanopia"],
        5: ["Daltonismo: monocromático", (s) => s.colorBlindness === "monochromatic"],
        R: ["Redefinir tudo"]
    };
    const teclado = $("#teclado");
    const atalhoNota = $("#atalho-nota");
    const teclas = {};
    for (const linha of ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]) {
        const div = document.createElement("div");
        div.className = "fileira";
        for (const letra of linha) {
            const dados = atalhos[letra];
            const tecla = document.createElement(dados ? "button" : "span");
            tecla.className = "tecla";
            tecla.textContent = letra;
            if (dados) {
                tecla.type = "button";
                tecla.dataset.atalho = letra;
                tecla.setAttribute("aria-label", `Alt + ${letra}: ${dados[0]}`);
                teclas[letra] = tecla;
            } else tecla.setAttribute("aria-hidden", "true");
            div.append(tecla);
        }
        teclado.append(div);
    }

    function estado() {
        let s = null;
        try { s = JSON.parse(localStorage.getItem("seeb.settings")); } catch (e) {}
        return { colorBlindness: "normal", contrast: "normal", textSpacing: "normal", ...s };
    }
    function lerTeclas() {
        const s = estado();
        for (const [letra, tecla] of Object.entries(teclas)) {
            const ver = atalhos[letra][1];
            if (ver) tecla.setAttribute("aria-pressed", String(!!ver(s)));
        }
        return s;
    }
    function descrever(letra) {
        const [nome] = atalhos[letra];
        atalhoNota.replaceChildren(Object.assign(document.createElement("kbd"), { textContent: "Alt + " + letra }), " " + nome);
    }
    function contar(letra) {
        /* O widget grava 150 ms depois da mudança. */
        setTimeout(() => {
            const s = lerTeclas();
            const [nome, ver] = atalhos[letra];
            descrever(letra);
            if (letra === "D" && s.darkMode && raiz.hasAttribute("dark")) atalhoNota.append(": esta página já é escura, então as cores ficam como estão.");
            else if (letra === "R") atalhoNota.append(": pronto, voltou ao normal.");
            else if (ver && !/\d/.test(letra)) {
                const v = ver(s);
                atalhoNota.append(": " + (typeof v === "string" ? v : v ? "ligado" : "desligado"));
            }
        }, 230);
    }
    function apertar(letra) {
        if (!window._seebLoaded) { atalhoNota.textContent = "O widget do SeeB não carregou. Confira a conexão e recarregue a página."; return; }
        raiz.dispatchEvent(new KeyboardEvent("keydown", {
            key: letra.toLowerCase(), code: (/\d/.test(letra) ? "Digit" : "Key") + letra,
            altKey: true, bubbles: true, cancelable: true
        }));
    }
    $$("[data-atalho]").forEach((b) => b.addEventListener("click", () => apertar(b.dataset.atalho)));
    teclado.addEventListener("pointerover", (e) => { const t = e.target.closest("button"); t && descrever(t.dataset.atalho); });
    teclado.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && descrever(e.target.dataset.atalho));

    /* Este script roda antes do widget, então ouve a tecla antes de ele parar o evento. */
    addEventListener("keydown", (e) => {
        if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.getModifierState("AltGraph")) return;
        const letra = (e.code || "").replace(/^(Key|Digit)/, "");
        if (!atalhos[letra]) return;
        const tecla = teclas[letra];
        tecla.classList.add("apertada");
        setTimeout(() => tecla.classList.remove("apertada"), 180);
        contar(letra);
    }, true);
    new MutationObserver(() => {
        setTimeout(lerTeclas, 230);
        aplicarPausa();
        agendar();
    }).observe(raiz, { attributes: true, attributeFilter: ["data-seeb"] });
    lerTeclas();

    /* ---------- Copiar o código ---------- */

    const copiar = $("#copiar");
    let volta;
    copiar.addEventListener("click", async () => {
        const codigo = $("#codigo");
        let ok = true;
        try {
            await navigator.clipboard.writeText(codigo.textContent);
        } catch (e) {
            getSelection().selectAllChildren(codigo);
            ok = document.execCommand("copy");
            ok && getSelection().removeAllRanges();
        }
        $("span", copiar).textContent = ok ? "Copiado!" : "Use Ctrl+C";
        $("use", copiar).setAttribute("href", ok ? "#i-certo" : "#i-copiar");
        clearTimeout(volta);
        volta = setTimeout(() => {
            $("span", copiar).textContent = "Copiar";
            $("use", copiar).setAttribute("href", "#i-copiar");
        }, 2200);
    });

    /* ---------- Galeria ---------- */

    const faixa = $("#faixa");
    const passos = $$("[data-passo]");
    passos.forEach((b) => b.addEventListener("click", () => {
        faixa.scrollBy({ left: b.dataset.passo * faixa.clientWidth * 0.7, behavior: semMovimento() ? "auto" : "smooth" });
    }));
    function limites() {
        const fim = faixa.scrollWidth - faixa.clientWidth;
        passos[0].setAttribute("aria-disabled", String(faixa.scrollLeft < 8));
        passos[1].setAttribute("aria-disabled", String(faixa.scrollLeft > fim - 8));
    }
    faixa.addEventListener("scroll", limites, { passive: true });
    new ResizeObserver(limites).observe(faixa);

    aoRolar();
})();
