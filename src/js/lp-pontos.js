/*
 * Relevo de pontos em WebGL puro. No hero, o mascote (src/js/mascote-pontos.js)
 * nasce do relevo e vai do desfocado ao nítido. No rodapé, só o relevo.
 * Sem WebGL a página continua com a ilustração que já está no HTML.
 */
(function () {
    "use strict";

    const VERTICE = `
        precision highp float;
        attribute vec3 a_pos;
        attribute vec4 a_dado;
        uniform mediump float u_foco;
        uniform float u_tempo, u_nasce, u_mascote, u_domo, u_altura, u_aspecto, u_dpr;
        uniform vec2 u_ponteiro;
        uniform vec3 u_lugar;
        varying vec4 v_cor;

        float relevo(vec2 p) {
            float longe = smoothstep(1.0, -11.0, p.y);
            float h = sin(p.x * .55 + u_tempo * .16) * cos(p.y * .48 - u_tempo * .12) * .34;
            h += sin(p.x * 1.25 - p.y * .8 + u_tempo * .22) * .13;
            h += sin(p.x * 2.7 + p.y * 2.1) * .035;
            return h * mix(.55, 2.7, longe) + longe * .35;
        }

        void main() {
            vec3 p;
            float brilho;
            vec3 cor;
            float tamanho;

            if (u_mascote > .5) {
                float parte = a_dado.y;
                float acaso = a_dado.z;
                vec3 alvo = a_pos;
                alvo.y += sin(u_tempo * .9 + a_pos.y * 1.4) * .012;
                float giro = u_ponteiro.x * .38 + sin(u_tempo * .35) * .07;
                float c = cos(giro), s = sin(giro);
                alvo = vec3(alvo.x * c + alvo.z * s, alvo.y, alvo.z * c - alvo.x * s);
                float inclina = -u_ponteiro.y * .1;
                alvo.yz = vec2(alvo.y * cos(inclina) - alvo.z * sin(inclina), alvo.y * sin(inclina) + alvo.z * cos(inclina));
                alvo = alvo * u_lugar.z + vec3(u_lugar.xy, 0.);

                float espera = (a_pos.y + 1.) * .26 + acaso * .16;
                float t = clamp((u_nasce - espera) / .42, 0., 1.);
                t = 1. - pow(1. - t, 4.);
                float ang = acaso * 43.98;
                vec3 origem = vec3(u_lugar.x + cos(ang) * (1. + a_dado.w * 3.2), -.35, sin(ang) * 2.2);
                p = mix(origem, alvo, t);

                float luz = a_dado.x;
                if (parte < .5)      { cor = mix(vec3(.16, .36, .66), vec3(.93, .97, 1.), pow(luz, 1.5)); brilho = .3 + luz * .7; }
                else if (parte < 1.5){ cor = mix(vec3(.02, .24, .62), vec3(.30, .66, 1.), clamp(luz * 3.2, 0., 1.)); brilho = .95; }
                else                 { cor = vec3(.01, .07, .2); brilho = .9; }
                brilho *= smoothstep(-.32, .3, p.y) * mix(.25, 1., t);
                tamanho = mix(3., 2.2, acaso);
            } else {
                p = vec3(a_pos.x, 0., a_pos.z);
                p.y = relevo(p.xz) - .3;
                vec2 aoPe = p.xz - vec2(u_lugar.x, 0.);
                p.y += exp(-dot(aoPe, aoPe) * .5) * (.42 + max(u_lugar.y - u_lugar.z, 0.) * .5) * (1. - u_domo);
                if (u_domo > .5) p.y = .85 - p.x * p.x * .036 - (p.z + 3.) * (p.z + 3.) * .05 + relevo(p.xz) * .16;
                vec2 ate = p.xz - vec2(u_ponteiro.x * 3.4, -1.2 - u_ponteiro.y * 2.4);
                float onda = exp(-dot(ate, ate) * .42);
                p.y += onda * .3;
                float crista = clamp(p.y * .75 + .42, 0., 1.);
                cor = mix(vec3(.09, .38, .78), vec3(.55, .82, 1.), crista + onda * .4);
                brilho = (.34 + crista * .9 + onda * .3) * a_dado.x;
                brilho *= smoothstep(-13.5, -8., p.z);
                tamanho = 2.3;
            }

            vec3 olho = p - vec3(0., 1.15, 6.4);
            float ca = cos(.06), sa = sin(.06);
            olho.yz = vec2(olho.y * ca - olho.z * sa, olho.z * ca + olho.y * sa);
            float prof = max(-olho.z, .1);
            float f = 3.05;
            gl_Position = vec4(olho.x * f / u_aspecto, olho.y * f, prof * .02, prof);

            float fora = abs(prof - 6.4) * .34 * step(u_mascote, .5);
            float desfoque = (1. - u_foco) * (9. + a_dado.z * 16.) + max(fora - .9, 0.) * .8;
            float base = tamanho * u_altura / 780. * (6.4 / prof);
            base = max(base, 1.15);
            float px = base + desfoque * u_altura / 780.;
            gl_PointSize = px * u_dpr;
            float alfa = brilho * pow(base / px, 1.35);
            v_cor = vec4(cor, clamp(alfa, 0., 1.));
        }`;

    const FRAGMENTO = `
        precision mediump float;
        varying vec4 v_cor;
        uniform float u_foco;
        void main() {
            float d = length(gl_PointCoord - .5);
            float borda = mix(.32, .12, u_foco);
            float a = (1. - smoothstep(.5 - borda, .5, d)) * v_cor.a;
            gl_FragColor = vec4(v_cor.rgb * a, a);
        }`;

    /* Acaso com semente fixa: o desenho sai igual em toda visita. */
    function sorteio(semente) {
        return function () {
            semente = (semente * 16807) % 2147483647;
            return (semente - 1) / 2147483646;
        };
    }

    function pontosDoRelevo(domo) {
        const acaso = sorteio(29);
        const colunas = domo ? 170 : 240;
        const linhas = domo ? 60 : 150;
        const dados = new Float32Array(colunas * linhas * 7);
        let i = 0;
        for (let l = 0; l < linhas; l++) {
            for (let c = 0; c < colunas; c++) {
                const z = (domo ? -7 : -13.5) + (l / linhas) * (domo ? 8.5 : 17.5);
                const largura = domo ? 20 : 11 + (4 - z) * 1.05;
                dados[i++] = ((c + (l % 2) * 0.5) / colunas - 0.5) * largura + (acaso() - 0.5) * 0.03;
                dados[i++] = 0;
                dados[i++] = z + (acaso() - 0.5) * 0.05;
                dados[i++] = 0.55 + acaso() * 0.45;
                dados[i++] = 0;
                dados[i++] = acaso();
                dados[i++] = acaso();
            }
        }
        return dados;
    }

    function pontosDoMascote(base64) {
        const acaso = sorteio(963);
        const bytes = atob(base64);
        const total = bytes.length / 4;
        const dados = new Float32Array(total * 7);
        for (let i = 0; i < total; i++) {
            const luzETipo = bytes.charCodeAt(i * 4 + 3);
            dados[i * 7] = (bytes.charCodeAt(i * 4) - 128 + (acaso() - 0.5) * 1.1) / 125;
            dados[i * 7 + 1] = (bytes.charCodeAt(i * 4 + 1) - 128 + (acaso() - 0.5) * 1.1) / 125;
            dados[i * 7 + 2] = (bytes.charCodeAt(i * 4 + 2) / 255 - 0.5) * 0.62;
            dados[i * 7 + 3] = (luzETipo & 63) / 63;
            dados[i * 7 + 4] = luzETipo >> 6;
            dados[i * 7 + 5] = acaso();
            dados[i * 7 + 6] = acaso();
        }
        return dados;
    }

    function criarCena(canvas, opcoes) {
        const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
        if (!gl) return null;

        const programa = gl.createProgram();
        for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
            const s = gl.createShader(tipo);
            gl.shaderSource(s, fonte);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                if (!gl.isContextLost()) console.warn("SeeB: relevo sem WebGL,", gl.getShaderInfoLog(s));
                return null;
            }
            gl.attachShader(programa, s);
        }
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
        gl.useProgram(programa);

        const u = {};
        for (const nome of ["tempo", "foco", "nasce", "mascote", "domo", "altura", "aspecto", "dpr", "ponteiro", "lugar"]) {
            u[nome] = gl.getUniformLocation(programa, "u_" + nome);
        }
        const aPos = gl.getAttribLocation(programa, "a_pos");
        const aDado = gl.getAttribLocation(programa, "a_dado");
        gl.enableVertexAttribArray(aPos);
        gl.enableVertexAttribArray(aDado);

        const camadas = [{ mascote: 0, dados: pontosDoRelevo(opcoes.domo) }];
        if (opcoes.mascote) camadas.push({ mascote: 1, dados: pontosDoMascote(opcoes.mascote) });
        for (const camada of camadas) {
            camada.buffer = gl.createBuffer();
            camada.total = camada.dados.length / 7;
            gl.bindBuffer(gl.ARRAY_BUFFER, camada.buffer);
            gl.bufferData(gl.ARRAY_BUFFER, camada.dados, gl.STATIC_DRAW);
            camada.dados = null;
        }

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.disable(gl.DEPTH_TEST);

        let largura = 0, altura = 0, dpr = 1;
        const lugar = [0, 0, 1];
        const alvo = [0, 0], ponteiro = [0, 0];
        let tempo = 8, entrada = opcoes.parada ? 1 : 0;
        let parada = !!opcoes.parada, visivel = true, quadro = 0, antes = 0;

        function medir() {
            const r = canvas.getBoundingClientRect();
            if (!r.width || !r.height) return;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            largura = r.width;
            altura = r.height;
            canvas.width = Math.round(largura * dpr);
            canvas.height = Math.round(altura * dpr);
            gl.viewport(0, 0, canvas.width, canvas.height);
            const aspecto = largura / altura;
            const meia = (6.4 / 3.05) * aspecto;
            if (aspecto > 1.05) {
                lugar[0] = meia * 0.4;
                lugar[1] = 1.06;
                lugar[2] = 1.24;
            } else {
                /* Em pé: o mascote sobe e fica no meio, com o texto embaixo. */
                lugar[0] = meia * 0.1;
                lugar[1] = aspecto > 0.6 ? 1.28 : 1.6;
                lugar[2] = Math.min(0.94, meia * 0.92);
            }
            /* Em janela baixa, encolhe o mascote para caber entre o menu e o texto. */
            if (opcoes.texto) {
                const [titulo, lado] = opcoes.texto.map((el) => el.getBoundingClientRect());
                const fim = (lado.left > titulo.left + 40 ? lado : titulo).top - r.top - 14;
                const [topo, pe] = [88, fim].map((y) => 0.765 + (1 - (2 * y) / altura) * 2.1);
                lugar[2] = Math.max(0.4, Math.min(lugar[2], (topo - pe) / 2));
                lugar[1] = Math.max(pe + lugar[2], Math.min(lugar[1], topo - lugar[2]));
            }
        }

        function desenhar() {
            if (!largura || gl.isContextLost()) return;
            const nasce = entrada;
            const foco = 1 - Math.pow(1 - Math.min(entrada * 1.05, 1), 3);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(u.tempo, tempo);
            gl.uniform1f(u.foco, foco);
            gl.uniform1f(u.nasce, nasce);
            gl.uniform1f(u.domo, opcoes.domo ? 1 : 0);
            gl.uniform1f(u.altura, altura > 1.05 * largura ? altura * 0.8 : altura);
            gl.uniform1f(u.aspecto, largura / altura);
            gl.uniform1f(u.dpr, dpr);
            gl.uniform2f(u.ponteiro, ponteiro[0], ponteiro[1]);
            gl.uniform3f(u.lugar, lugar[0], lugar[1], lugar[2]);
            for (const camada of camadas) {
                gl.bindBuffer(gl.ARRAY_BUFFER, camada.buffer);
                gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 28, 0);
                gl.vertexAttribPointer(aDado, 4, gl.FLOAT, false, 28, 12);
                gl.uniform1f(u.mascote, camada.mascote);
                gl.drawArrays(gl.POINTS, 0, camada.total);
            }
        }

        function passo(agora) {
            quadro = 0;
            const real = Math.max(agora - antes, 0) / 1000;
            const dt = Math.min(real, 0.05);
            antes = agora;
            tempo += dt;
            /* Em aparelho lento, a entrada segue o relógio e não os quadros. */
            entrada = Math.min(entrada + Math.min(real, 0.6) / 2.4, 1);
            const k = 1 - Math.exp(-dt * 4);
            ponteiro[0] += (alvo[0] - ponteiro[0]) * k;
            ponteiro[1] += (alvo[1] - ponteiro[1]) * k;
            desenhar();
            seguir();
        }

        function seguir() {
            if (!quadro && !parada && visivel) quadro = requestAnimationFrame(passo);
        }

        function parar() {
            cancelAnimationFrame(quadro);
            quadro = 0;
        }

        const tamanhos = new ResizeObserver(() => { medir(); desenhar(); });
        [canvas, ...(opcoes.texto || [])].forEach((el) => tamanhos.observe(el));
        new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            if (visivel) { antes = performance.now(); seguir(); } else parar();
        }).observe(canvas);

        canvas.addEventListener("webglcontextlost", () => { parar(); opcoes.aoPerder && opcoes.aoPerder(); });

        if (matchMedia("(hover: hover)").matches) {
            canvas.parentElement.addEventListener("pointermove", (e) => {
                const r = canvas.getBoundingClientRect();
                alvo[0] = ((e.clientX - r.left) / r.width) * 2 - 1;
                alvo[1] = ((e.clientY - r.top) / r.height) * 2 - 1;
            }, { passive: true });
            canvas.parentElement.addEventListener("pointerleave", () => { alvo[0] = alvo[1] = 0; });
        }

        medir();
        desenhar();
        antes = performance.now();
        seguir();

        return {
            pausar(sim) {
                if (sim === parada) return;
                parada = sim;
                /* Pausar no meio da entrada deixaria o mascote pela metade. */
                if (parada) { parar(); entrada = 1; desenhar(); }
                else { antes = performance.now(); seguir(); }
            }
        };
    }

    window.SEEB_CENA = criarCena;
})();
