import { criarFrames } from "../utils/criarFrames";
import { criarResultado } from "../models/SimulationResult";

// NRU:
// Classe 0 -> R=0, M=0
// Classe 1 -> R=0, M=1
// Classe 2 -> R=1, M=0
// Classe 3 -> R=1, M=1
//
// O NRU escolhe uma página da menor classe.
// O bit R é zerado a cada 4 referências.

function nru(Lista_pages, total_frames) {

    const frames = criarFrames(total_frames);
    const resultado = criarResultado();

    let frameAlterado;

    for (let i = 0; i < Lista_pages.length; i++) {

        const referencia = Lista_pages[i];

        const pagina = referencia.pagina;
        const operacao = referencia.operacao;

        // Verifica se a página já está na memória
        const frameEncontrado = frames.findIndex(
            frame => frame.pagina === pagina
        );

        
        // ACERTO
        if (frameEncontrado !== -1) {

            const frame = frames[frameEncontrado];

            // A página foi referenciada
            frame.referencia = 1;

            // Conta o acesso
            frame.acessos++;

            // Atualiza o último acesso
            frame.ultimoAcesso = i;

            // Se a operação for W, a página fica modificada
            if (operacao === "W") {
                frame.modificada = true;
            }

            // A cada 4 referências, o NRU limpa todos os bits R.
            if ((i + 1) % 4 === 0) {
                limparReferencias(frames);
            }

            resultado.historico.push({
                passo: i + 1,
                pagina: pagina,
                resultado: "acerto",
                frameAlterado: frameEncontrado,
                escrita: false,
                paginaEscrita: null,
                frames: structuredClone(frames)
            });

            continue;
        }
        // FALHA

        resultado.faltas++;

        // Procura um frame vazio
        const frameVazio = frames.findIndex(
            frame => frame.pagina === null
        );

        let escrita = false;
        let paginaEscrita = null;


        // EXISTE FRAME VAZIO
        if (frameVazio !== -1) {

            frameAlterado = frameVazio;

            frames[frameVazio].pagina = pagina;
            frames[frameVazio].carregadaEm = i;
            frames[frameVazio].ultimoAcesso = i;
            frames[frameVazio].acessos = 1;

            // Página acabou de ser referenciada
            frames[frameVazio].referencia = 1;

            // Define o bit M
            frames[frameVazio].modificada = operacao === "W";

        } else {
            // Todos os frames estão ocupados.

            // Escolhe a página de menor classe NRU
            const vitima = escolheVitima(frames);

            frameAlterado = vitima;

            // Verifica se a página removida estava modificada
            if (frames[vitima].modificada) {

                escrita = true;
                paginaEscrita = frames[vitima].pagina;

                resultado.escritas++;
            }

            // Substitui a página
            frames[vitima].pagina = pagina;
            frames[vitima].carregadaEm = i;
            frames[vitima].ultimoAcesso = i;
            frames[vitima].acessos = 1;

            // Página acabou de ser referenciada
            frames[vitima].referencia = 1;

            // Define o bit M da nova página
            frames[vitima].modificada = operacao === "W";

            resultado.eviccoes++;
        }

        // A cada 4 referências, limpa todos os bits R
        if ((i + 1) % 4 === 0) {
            limparReferencias(frames);
        }

        resultado.historico.push({
            passo: i + 1,
            pagina: pagina,
            resultado: "falha",
            frameAlterado: frameAlterado,
            escrita: escrita,
            paginaEscrita: paginaEscrita,
            frames: structuredClone(frames)
        });
    }

    // Calcula a taxa de faltas
    const taxaFaltas = (resultado.faltas / Lista_pages.length) * 100;

    return {
        frames,
        referencias: Lista_pages.length,
        faltas: resultado.faltas,
        taxaFaltas: taxaFaltas,
        eviccoes: resultado.eviccoes,
        escritas: resultado.escritas,
        historico: resultado.historico
    };
}


// Classe = 2R + M
//
// Classe 0 -> R=0, M=0
// Classe 1 -> R=0, M=1
// Classe 2 -> R=1, M=0
// Classe 3 -> R=1, M=1
//
// Quanto menor a classe, maior a prioridade para remoção.

function escolheVitima(frames) {

    let pos = 0;
    let menorClasse = classeNRU(frames[0]);

    for (let k = 1; k < frames.length; k++) {

        const classe = classeNRU(frames[k]);

        // Escolhe a menor classe.
        // Em caso de empate, remove a que está
        // residente há mais tempo (menor carregadaEm).
        if (
            classe < menorClasse ||
            (
                classe === menorClasse &&
                frames[k].carregadaEm < frames[pos].carregadaEm
            )
        ) {
            menorClasse = classe;
            pos = k;
        }
    }

    return pos;
}


// Calcula a classe NRU de um frame
function classeNRU(frame) {

    const R = frame.referencia;
    const M = frame.modificada ? 1 : 0;

    return (2 * R) + M;
}


// Limpa o bit R de todas as páginas
function limparReferencias(frames) {

    for (const frame of frames) {

        if (frame.pagina !== null) {
            frame.referencia = 0;
        }
    }
}

export default nru;