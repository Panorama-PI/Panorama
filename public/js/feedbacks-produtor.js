
var feedbacks = [];
var idEditando = null;
var idExcluindo = null;
var salvando = false;
var excluindo = false;
var abaAtiva = "pendentes";

if (sessionStorage.ID_USUARIO == null) {
    window.location.replace("/login.html");
} else {
    preencherUsuario();
    listarFeedbacks();
}

function preencherUsuario() {
    var nome = sessionStorage.NOME_USUARIO;
    var email = sessionStorage.EMAIL_USUARIO;

    if (nome) {
        document.getElementById("a_usuario").textContent = nome;
    }

    if (email) {
        document.getElementById("c_email").textContent = email;
    }
}

function listarFeedbacks() {
    var idProdutor = sessionStorage.ID_USUARIO;

    document.getElementById("contador-pendentes").textContent = "Carregando...";
    document.getElementById("contador-enviados").textContent = "Carregando...";

    fetch("/feedbacks/produtor/" + idProdutor)
        .then(function (resposta) {
            if (!resposta.ok) {
                throw new Error("Não foi possível carregar os feedbacks.");
            }

            return resposta.json();
        })
        .then(function (dados) {
            feedbacks = dados.feedbacks || [];
            aplicarFiltros();
        })
        .catch(function (erro) {
            console.log("Erro ao listar feedbacks:", erro);

            document.getElementById("contador-pendentes").textContent =
                "Erro ao carregar";

            document.getElementById("contador-enviados").textContent =
                "Erro ao carregar";

            alert("Não foi possível carregar os feedbacks.");
        });
}

function selecionarAba(aba) {
    abaAtiva = aba;

    var botaoPendentes = document.getElementById("aba-pendentes");
    var botaoEnviados = document.getElementById("aba-enviados");
    var painelPendentes = document.getElementById("painel-pendentes");
    var painelEnviados = document.getElementById("painel-enviados");

    var pendentesAtiva = aba === "pendentes";

    botaoPendentes.classList.toggle("aba-ativa", pendentesAtiva);
    botaoEnviados.classList.toggle("aba-ativa", !pendentesAtiva);

    botaoPendentes.setAttribute("aria-selected", String(pendentesAtiva));
    botaoEnviados.setAttribute("aria-selected", String(!pendentesAtiva));

    painelPendentes.hidden = !pendentesAtiva;
    painelEnviados.hidden = pendentesAtiva;

    aplicarFiltros();
}

function aplicarFiltros() {
    var pesquisa = document.getElementById("filtro-pesquisa").value
        .trim()
        .toLowerCase();

    var avaliacao = document.getElementById("filtro-avaliacao").value;
    var dataInicial = document.getElementById("filtro-data-inicial").value;
    var dataFinal = document.getElementById("filtro-data-final").value;
    var semana = document.getElementById("filtro-semana").value;

    var pendentes = [];
    var enviados = [];

    var hoje = new Date();
    hoje.setHours(23, 59, 59, 999);

    var limiteSemana = null;

    if (semana) {
        limiteSemana = new Date();
        limiteSemana.setHours(0, 0, 0, 0);
        limiteSemana.setDate(limiteSemana.getDate() - (Number(semana) * 7));
    }

    for (var i = 0; i < feedbacks.length; i++) {
        var feedback = feedbacks[i];

        var titulo = String(feedback.titulo || "").toLowerCase();
        var roteirista = String(feedback.roteirista || "").toLowerCase();

        var correspondePesquisa =
            titulo.includes(pesquisa) || roteirista.includes(pesquisa);

        var nota = Number(feedback.nota);
        var correspondeAvaliacao =
            !avaliacao || nota === Number(avaliacao);

        var dataPublicacao = obterDataPublicacao(feedback.dataPublicacao);

        var correspondeDataInicial =
            !dataInicial || (dataPublicacao && dataPublicacao >= dataInicial);

        var correspondeDataFinal =
            !dataFinal || (dataPublicacao && dataPublicacao <= dataFinal);

        var correspondeSemana = true;

        if (limiteSemana) {
            if (!dataPublicacao) {
                correspondeSemana = false;
            } else {
                var dataComparacao = new Date(dataPublicacao + "T00:00:00");
                correspondeSemana =
                    dataComparacao >= limiteSemana && dataComparacao <= hoje;
            }
        }

        if (
            !correspondePesquisa ||
            !correspondeAvaliacao ||
            !correspondeDataInicial ||
            !correspondeDataFinal ||
            !correspondeSemana
        ) {
            continue;
        }

        var possuiFeedback =
            feedback.idFeedback !== null &&
            feedback.idFeedback !== undefined;

        if (possuiFeedback) {
            enviados.push(feedback);
        } else {
            pendentes.push(feedback);
        }
    }

    renderizarCards(pendentes, "pendentes");
    renderizarCards(enviados, "enviados");
}

function obterDataPublicacao(data) {
    if (!data) {
        return "";
    }

    if (typeof data === "string") {
        return data.substring(0, 10);
    }

    var dataFormatada = new Date(data);

    if (isNaN(dataFormatada.getTime())) {
        return "";
    }

    var ano = dataFormatada.getFullYear();
    var mes = String(dataFormatada.getMonth() + 1).padStart(2, "0");
    var dia = String(dataFormatada.getDate()).padStart(2, "0");

    return ano + "-" + mes + "-" + dia;
}

function formatarData(data) {
    var dataFormatada = obterDataPublicacao(data);

    if (!dataFormatada) {
        return "Data não informada";
    }

    var partes = dataFormatada.split("-");

    return partes[2] + "/" + partes[1] + "/" + partes[0];
}

function renderizarCards(lista, tipo) {
    var container = document.getElementById("lista-" + tipo);
    var contador = document.getElementById("contador-" + tipo);
    var estadoVazio = document.getElementById("estado-vazio-" + tipo);

    container.innerHTML = "";

    contador.textContent = lista.length +
        (lista.length === 1 ? " publicação" : " publicações");

    if (lista.length === 0) {
        estadoVazio.hidden = false;
        container.hidden = true;
        return;
    }

    estadoVazio.hidden = true;
    container.hidden = false;

    for (var i = 0; i < lista.length; i++) {
        var feedback = lista[i];
        var card = document.createElement("article");

        card.className = "feedback-card";

        var nota = Number(feedback.nota).toFixed(1);
        var data = formatarData(feedback.dataPublicacao);

        if (tipo === "pendentes") {
            card.innerHTML = `
                <div class="feedback-card-conteudo">
                    <div class="feedback-card-topo">
                        <span class="feedbacks-status status-pendente">
                            Pendente
                        </span>

                        <span class="feedbacks-nota">
                            ${nota} ★
                        </span>
                    </div>

                    <h3>${escaparHTML(feedback.titulo)}</h3>

                    <p class="feedback-card-roteirista">
                        Roteirista: ${escaparHTML(feedback.roteirista)}
                    </p>

                    <p class="feedback-card-data">
                        Publicada em ${data}
                    </p>

                    <p class="feedback-card-descricao">
                        Você ainda não enviou um feedback para esta publicação.
                    </p>
                </div>

                <div class="feedback-card-acoes">
                    <button
                        type="button"
                        class="feedbacks-btn-principal"
                        onclick="abrirFormulario(${Number(feedback.idPublicacao)})">
                        Escrever feedback
                    </button>
                </div>
            `;
        } else {
            card.innerHTML = `
                <div class="feedback-card-conteudo">
                    <div class="feedback-card-topo">
                        <span class="feedbacks-status status-enviado">
                            Enviado
                        </span>

                        <span class="feedbacks-nota">
                            ${nota} ★
                        </span>
                    </div>

                    <h3>${escaparHTML(feedback.titulo)}</h3>

                    <p class="feedback-card-roteirista">
                        Roteirista: ${escaparHTML(feedback.roteirista)}
                    </p>

                    <p class="feedback-card-data">
                        Publicada em ${data}
                    </p>

                    <p class="feedback-card-descricao">
                        ${escaparHTML(feedback.textoFeedback || "Feedback enviado.")}
                    </p>
                </div>

                <div class="feedback-card-acoes">
                    <button
                        type="button"
                        class="feedbacks-btn-visualizar"
                        onclick="visualizarFeedback(${Number(feedback.idFeedback)})">
                        Visualizar feedback
                    </button>

                    <button
                        type="button"
                        class="feedbacks-btn-secundario"
                        onclick="editarFeedback(${Number(feedback.idFeedback)})">
                        Editar
                    </button>

                    <button
                        type="button"
                        class="feedbacks-btn-excluir"
                        onclick="abrirModalExclusao(${Number(feedback.idFeedback)})">
                        Excluir
                    </button>
                </div>
            `;
        }

        container.appendChild(card);
    }
}

function escaparHTML(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function limparFiltros() {
    document.getElementById("filtro-pesquisa").value = "";
    document.getElementById("filtro-avaliacao").value = "";
    document.getElementById("filtro-data-inicial").value = "";
    document.getElementById("filtro-data-final").value = "";
    document.getElementById("filtro-semana").value = "";

    aplicarFiltros();
}

function abrirFormulario(idPublicacao) {
    idEditando = null;

    document.getElementById("tela-lista").hidden = true;
    document.getElementById("tela-detalhe").hidden = true;
    document.getElementById("tela-formulario").hidden = false;

    document.getElementById("titulo-formulario").textContent =
        "Adicionar novo feedback";

    document.getElementById("btn-salvar").textContent =
        "Enviar feedback";

    document.getElementById("input-feedback").value = "";

    contarCaracteres();
    carregarPublicacoes(idPublicacao);
}

function carregarPublicacoes(idPublicacaoSelecionada) {
    var idProdutor = sessionStorage.ID_USUARIO;
    var select = document.getElementById("select-publicacao");

    select.innerHTML =
        '<option value="">Carregando publicações...</option>';

    select.disabled = true;

    fetch("/feedbacks/produtor/" + idProdutor + "/publicacoes-disponiveis")
        .then(function (resposta) {
            if (!resposta.ok) {
                throw new Error("Não foi possível carregar as publicações.");
            }

            return resposta.json();
        })
        .then(function (dados) {
            var publicacoes = dados.publicacoes || [];

            select.innerHTML =
                '<option value="">Selecione uma publicação</option>';

            if (publicacoes.length === 0) {
                select.innerHTML =
                    '<option value="">Nenhuma publicação disponível</option>';

                select.disabled = true;
                return;
            }

            for (var i = 0; i < publicacoes.length; i++) {
                var publicacao = publicacoes[i];
                var opcao = document.createElement("option");

                opcao.value = publicacao.idPublicacao;
                opcao.textContent =
                    publicacao.titulo + " — " + publicacao.roteirista;

                select.appendChild(opcao);
            }

            select.disabled = false;

            if (idPublicacaoSelecionada) {
                select.value = String(idPublicacaoSelecionada);
            }
        })
        .catch(function (erro) {
            console.log("Erro ao carregar publicações:", erro);

            select.innerHTML =
                '<option value="">Erro ao carregar publicações</option>';

            select.disabled = true;

            alert("Não foi possível carregar as publicações.");
        });
}

function contarCaracteres() {
    var texto = document.getElementById("input-feedback").value;

    document.getElementById("contador-caracteres").textContent =
        texto.length + " / 2000 caracteres";
}

function salvarFeedback() {
    if (salvando) {
        return;
    }

    var idProdutor = sessionStorage.ID_USUARIO;
    var idPublicacao = document.getElementById("select-publicacao").value;
    var texto = document.getElementById("input-feedback").value.trim();
    var botao = document.getElementById("btn-salvar");
    var editandoAgora = idEditando !== null;

    if (!editandoAgora && idPublicacao === "") {
        alert("Selecione uma publicação.");
        return;
    }

    if (texto === "") {
        alert("Escreva um feedback antes de enviar.");
        return;
    }

    if (texto.length > 2000) {
        alert("O feedback deve ter no máximo 2000 caracteres.");
        return;
    }

    var url = "/feedbacks/produtor/" + idProdutor;
    var metodo = "POST";
    var corpo = {
        idPublicacao: Number(idPublicacao),
        texto: texto
    };

    if (editandoAgora) {
        url += "/" + idEditando;
        metodo = "PUT";

        corpo = {
            texto: texto
        };
    }

    salvando = true;
    botao.disabled = true;
    botao.textContent = editandoAgora ? "Salvando..." : "Enviando...";

    fetch(url, {
        method: metodo,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(corpo)
    })
        .then(function (resposta) {
            return resposta.json().catch(function () {
                return {};
            }).then(function (dados) {
                if (!resposta.ok) {
                    throw new Error(
                        dados.message ||
                        dados.mensagem ||
                        "Não foi possível salvar o feedback."
                    );
                }

                alert(dados.mensagem || "Feedback salvo com sucesso!");

                voltarLista();
            });
        })
        .catch(function (erro) {
            console.log("Erro ao salvar feedback:", erro);
            alert(erro.message || "Erro ao conectar com o servidor.");
        })
        .finally(function () {
            salvando = false;
            botao.disabled = false;
            botao.textContent = editandoAgora
                ? "Salvar alterações"
                : "Enviar feedback";
        });
}

function visualizarFeedback(idFeedback) {
    var idProdutor = sessionStorage.ID_USUARIO;

    fetch("/feedbacks/produtor/" + idProdutor + "/" + idFeedback)
        .then(function (resposta) {
            if (!resposta.ok) {
                throw new Error("Não foi possível carregar o feedback.");
            }

            return resposta.json();
        })
        .then(function (dados) {
            var feedback = dados.feedback;

            document.getElementById("tela-lista").hidden = true;
            document.getElementById("tela-formulario").hidden = true;
            document.getElementById("tela-detalhe").hidden = false;

            document.getElementById("detalhe-titulo").textContent =
                feedback.titulo;

            document.getElementById("detalhe-publicacao").textContent =
                feedback.titulo;

            document.getElementById("detalhe-roteirista").textContent =
                feedback.roteirista;

            document.getElementById("detalhe-nota").textContent =
                Number(feedback.nota).toFixed(1) + " estrelas";

            document.getElementById("detalhe-status").textContent =
                "Enviado";

            document.getElementById("detalhe-texto").textContent =
                feedback.texto || "";
        })
        .catch(function (erro) {
            console.log("Erro ao visualizar feedback:", erro);
            alert(erro.message || "Erro ao conectar com o servidor.");
        });
}

function editarFeedback(idFeedback) {
    var idProdutor = sessionStorage.ID_USUARIO;

    fetch("/feedbacks/produtor/" + idProdutor + "/" + idFeedback)
        .then(function (resposta) {
            if (!resposta.ok) {
                throw new Error("Não foi possível carregar o feedback para edição.");
            }

            return resposta.json();
        })
        .then(function (dados) {
            var feedback = dados.feedback;

            idEditando = idFeedback;

            document.getElementById("tela-lista").hidden = true;
            document.getElementById("tela-detalhe").hidden = true;
            document.getElementById("tela-formulario").hidden = false;

            document.getElementById("titulo-formulario").textContent =
                "Editar feedback";

            document.getElementById("btn-salvar").textContent =
                "Salvar alterações";

            var select = document.getElementById("select-publicacao");

            select.innerHTML = "";

            var opcao = document.createElement("option");

            opcao.value = feedback.idPublicacao;
            opcao.textContent =
                feedback.titulo + " — " + feedback.roteirista;

            select.appendChild(opcao);
            select.disabled = true;

            document.getElementById("input-feedback").value =
                feedback.texto || "";

            contarCaracteres();
        })
        .catch(function (erro) {
            console.log("Erro ao carregar feedback para edição:", erro);
            alert(erro.message || "Erro ao conectar com o servidor.");
        });
}

function abrirModalExclusao(idFeedback) {
    idExcluindo = idFeedback;

    var modal = document.getElementById("modal-exclusao");

    modal.hidden = false;

    document.getElementById("btn-confirmar-exclusao").focus();
}

function fecharModalExclusao() {
    if (excluindo) {
        return;
    }

    idExcluindo = null;
    document.getElementById("modal-exclusao").hidden = true;
}

function confirmarExclusao() {
    if (excluindo || idExcluindo === null) {
        return;
    }

    var idProdutor = sessionStorage.ID_USUARIO;
    var botao = document.getElementById("btn-confirmar-exclusao");

    excluindo = true;
    botao.disabled = true;
    botao.textContent = "Excluindo...";

    fetch("/feedbacks/produtor/" + idProdutor + "/" + idExcluindo, {
        method: "DELETE"
    })
        .then(function (resposta) {
            return resposta.json().catch(function () {
                return {};
            }).then(function (dados) {
                if (!resposta.ok) {
                    throw new Error(
                        dados.message ||
                        dados.mensagem ||
                        "Não foi possível excluir o feedback."
                    );
                }

                fecharModalAposExclusao();

                alert(dados.mensagem || "Feedback excluído com sucesso!");

                listarFeedbacks();
            });
        })
        .catch(function (erro) {
            console.log("Erro ao excluir feedback:", erro);
            alert(erro.message || "Erro ao conectar com o servidor.");
        })
        .finally(function () {
            excluindo = false;
            botao.disabled = false;
            botao.textContent = "Excluir feedback";
        });
}

function fecharModalAposExclusao() {
    idExcluindo = null;
    document.getElementById("modal-exclusao").hidden = true;
}

function voltarLista() {
    document.getElementById("tela-lista").hidden = false;
    document.getElementById("tela-formulario").hidden = true;
    document.getElementById("tela-detalhe").hidden = true;

    idEditando = null;

    listarFeedbacks();
}

document.getElementById("filtro-pesquisa").addEventListener("input", aplicarFiltros);
document.getElementById("filtro-avaliacao").addEventListener("change", aplicarFiltros);
document.getElementById("filtro-data-inicial").addEventListener("change", aplicarFiltros);
document.getElementById("filtro-data-final").addEventListener("change", aplicarFiltros);
document.getElementById("filtro-semana").addEventListener("change", aplicarFiltros);
document.getElementById("btn-limpar-filtros").addEventListener("click", limparFiltros);

document.getElementById("btn-cancelar-exclusao").addEventListener("click", fecharModalExclusao);
document.getElementById("btn-confirmar-exclusao").addEventListener("click", confirmarExclusao);

document.getElementById("modal-exclusao").addEventListener("click", function (evento) {
    if (evento.target.id === "modal-exclusao") {
        fecharModalExclusao();
    }
});

document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
        fecharModalExclusao();
    }
});