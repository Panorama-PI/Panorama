
// Chama a função que preenche a side bar
if (typeof preencherUsuario === "function") {
    preencherUsuario();
}

// Lista de publicações carregadas do banco de dados
var dadosPublicacoes = [];

// Busca publicações da empresa no backend
function buscarPublicacoes() {
    var idEmpresa = sessionStorage.ID_EMPRESA;
    var idProdutor = sessionStorage.ID_USUARIO;

    fetch("/publicacoes/produtor/empresa/" + idEmpresa + "?idProdutor=" + encodeURIComponent(idProdutor))
        .then(function (resposta) {
            if (resposta.ok) {
                resposta.json().then(function (dados) {
                    console.log("Publicações recebidas do backend: ", dados);

                    dadosPublicacoes = dados.publicacoes || dados || [];

                    atualizarSelectRoteiristas();
                    atualizarSemanas();
                    aplicarFiltros();
                });
            } else {
                console.log("Erro na resposta do backend.");
                dadosPublicacoes = [];
                atualizarSelectRoteiristas();
                atualizarSemanas();
                aplicarFiltros();
            }
        })
        .catch(function (erro) {
            console.log("Erro na requisição: ", erro);
            dadosPublicacoes = [];
            atualizarSelectRoteiristas();
            atualizarSemanas();
            aplicarFiltros();
        });
}

// Atualiza as opções do select de roteiristas
function atualizarSelectRoteiristas() {
    var select = document.getElementById("roteirista");
    if (!select) return;

    var nomes = [];

    for (var i = 0; i < dadosPublicacoes.length; i++) {
        var nome = dadosPublicacoes[i].roteirista;

        if (nome && nomes.indexOf(nome) === -1) {
            nomes.push(nome);
        }
    }

    nomes.sort();

    var valorAtual = select.value;
    var html = '<option value="">Todos</option>';

    for (var j = 0; j < nomes.length; j++) {
        html += '<option value="' + nomes[j] + '">' + nomes[j] + '</option>';
    }

    select.innerHTML = html;
    select.value = valorAtual;
}

// Remove acentos para facilitar a comparação dos filtros
function removerAcentos(texto) {
    if (!texto) return "";

    return texto.toString()
        .toLowerCase()
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// Converte uma data para um objeto Date, considerando o horário local
function obterDataComparacao(dataTexto) {
    if (!dataTexto) return null;

    var texto = dataTexto.toString().trim();
    var partes;

    // Formato DD/MM/YYYY
    if (texto.indexOf("/") !== -1) {
        partes = texto.split("/");

        if (partes.length === 3) {
            return new Date(
                Number(partes[2]),
                Number(partes[1]) - 1,
                Number(partes[0])
            );
        }
    }

    // Formato YYYY-MM-DD ou ISO
    if (texto.indexOf("-") !== -1) {
        texto = texto.split("T")[0];
        partes = texto.split("-");

        if (partes.length === 3) {
            return new Date(
                Number(partes[0]),
                Number(partes[1]) - 1,
                Number(partes[2])
            );
        }
    }

    return null;
}

// Formata uma data para o padrão do input date: YYYY-MM-DD
function formatarDataInput(data) {
    if (!data) return "";

    var ano = data.getFullYear();
    var mes = String(data.getMonth() + 1).padStart(2, "0");
    var dia = String(data.getDate()).padStart(2, "0");

    return ano + "-" + mes + "-" + dia;
}

// Retorna a segunda-feira da semana de uma data
function obterInicioSemana(data) {
    var inicio = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    var diaSemana = inicio.getDay();

    var diferenca = diaSemana === 0 ? -6 : 1 - diaSemana;

    inicio.setDate(inicio.getDate() + diferenca);

    return inicio;
}

// Formata o período de uma semana para exibição
function formatarPeriodoSemana(inicio) {
    var fim = new Date(inicio);
    fim.setDate(fim.getDate() + 6);

    return formatarData(inicio.toISOString().split("T")[0]) +
        " a " +
        formatarData(fim.toISOString().split("T")[0]);
}

// Preenche o select com as semanas que possuem publicações
function atualizarSemanas() {
    var select = document.getElementById("filtro-semana");
    if (!select) return;

    var semanas = [];
    var valorAtual = select.value;

    for (var i = 0; i < dadosPublicacoes.length; i++) {
        var data = obterDataComparacao(
            dadosPublicacoes[i].data || dadosPublicacoes[i].criado_em
        );

        if (!data || isNaN(data.getTime())) continue;

        var inicioSemana = obterInicioSemana(data);
        var valorSemana = formatarDataInput(inicioSemana);

        if (!semanas.some(function (semana) {
            return semana.valor === valorSemana;
        })) {
            semanas.push({
                valor: valorSemana,
                inicio: inicioSemana
            });
        }
    }

    // Ordena as semanas da mais recente para a mais antiga
    semanas.sort(function (a, b) {
        return b.inicio - a.inicio;
    });

    var html = '<option value="">Todas as semanas</option>';

    for (var j = 0; j < semanas.length; j++) {
        html += '<option value="' + semanas[j].valor + '">' +
            formatarPeriodoSemana(semanas[j].inicio) +
            '</option>';
    }

    select.innerHTML = html;
    select.value = valorAtual;
}

// Atualiza os limites dos campos de data
function atualizarLimitesDatas() {
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");

    if (!campoInicial || !campoFinal) return;

    campoFinal.min = campoInicial.value || "";

    campoInicial.max = campoFinal.value || "";
}

// Valida se a data inicial não é posterior à final
function validarDatas() {
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");

    if (!campoInicial || !campoFinal) return true;

    if (
        campoInicial.value &&
        campoFinal.value &&
        campoInicial.value > campoFinal.value
    ) {
        window.alert("A data inicial não pode ser posterior à data final.");
        return false;
    }

    return true;
}

// Aplica os filtros selecionados e a ordenação

function aplicarFiltros() {
    var campoPesquisa = document.getElementById("filtro-pesquisa");
    var selectEstrelas = document.getElementById("filtro-estrelas");
    var selectOrdenar = document.getElementById("ordenar");
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");

    var pesquisa = removerAcentos(campoPesquisa ? campoPesquisa.value : "");
    var filtroEstrelas = selectEstrelas ? selectEstrelas.value : "";
    var filtroOrdenar = selectOrdenar ? selectOrdenar.value : "recentes";

    var dataInicial = campoInicial && campoInicial.value
        ? obterDataComparacao(campoInicial.value)
        : null;

    var dataFinal = campoFinal && campoFinal.value
        ? obterDataComparacao(campoFinal.value)
        : null;

    var filtrados = [];

    for (var i = 0; i < dadosPublicacoes.length; i++) {
        var pub = dadosPublicacoes[i];

        var tituloPub = removerAcentos(pub.titulo);
        var roteiristaPub = removerAcentos(pub.roteirista);

        // Pesquisa pelo título ou nome do roteirista
        var bateuPesquisa = pesquisa === "" ||
            tituloPub.includes(pesquisa) ||
            roteiristaPub.includes(pesquisa);

        // Filtro de avaliação
        var nota = obterNotaProdutor(pub);
        var bateuEstrelas = true;

        if (filtroEstrelas === "sem-estrelas") {
            bateuEstrelas = nota === 0;
        } else if (filtroEstrelas !== "") {
            bateuEstrelas = nota === Number(filtroEstrelas);
        }

        // Filtro de datas
        var dataPublicacao = obterDataComparacao(
            pub.data || pub.criado_em
        );

        var bateuDataInicial = !dataInicial ||
            (dataPublicacao && dataPublicacao >= dataInicial);

        var bateuDataFinal = !dataFinal ||
            (dataPublicacao && dataPublicacao <= dataFinal);

        if (
            bateuPesquisa &&
            bateuEstrelas &&
            bateuDataInicial &&
            bateuDataFinal
        ) {
            filtrados.push(pub);
        }
    }

    // Ordenação
    if (filtroOrdenar === "recentes") {
        filtrados.sort(function (a, b) {
            return (obterDataComparacao(b.data || b.criado_em) || 0) -
                (obterDataComparacao(a.data || a.criado_em) || 0);
        });

    } else if (filtroOrdenar === "antigos") {
        filtrados.sort(function (a, b) {
            return (obterDataComparacao(a.data || a.criado_em) || 0) -
                (obterDataComparacao(b.data || b.criado_em) || 0);
        });

    } else if (filtroOrdenar === "nome-asc") {
        filtrados.sort(function (a, b) {
            return (a.titulo || "").localeCompare(b.titulo || "");
        });

    } else if (filtroOrdenar === "nome-desc") {
        filtrados.sort(function (a, b) {
            return (b.titulo || "").localeCompare(a.titulo || "");
        });
    }

    renderizarCards(filtrados);
}

// Ao selecionar uma semana, preenche automaticamente as datas

function aplicarFiltroSemana() {
    var selectSemana = document.getElementById("filtro-semana");
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");

    if (!selectSemana || !campoInicial || !campoFinal) return;

    if (!selectSemana.value) {
        campoInicial.value = "";
        campoFinal.value = "";
    } else {
        var inicio = obterDataComparacao(selectSemana.value);
        var fim = new Date(inicio);

        fim.setDate(fim.getDate() + 6);

        campoInicial.value = formatarDataInput(inicio);
        campoFinal.value = formatarDataInput(fim);
    }

    atualizarLimitesDatas();
    aplicarFiltros();
}

// Limpa os filtros e retorna ao estado inicial

function limparFiltros() {
    var campoPesquisa = document.getElementById("filtro-pesquisa");
    var selectEstrelas = document.getElementById("filtro-estrelas");
    var selectOrdenar = document.getElementById("ordenar");
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");
    var selectSemana = document.getElementById("filtro-semana");

    if (campoPesquisa) campoPesquisa.value = "";
    if (selectEstrelas) selectEstrelas.value = "";
    if (selectOrdenar) selectOrdenar.value = "recentes";
    if (campoInicial) campoInicial.value = "";
    if (campoFinal) campoFinal.value = "";
    if (selectSemana) selectSemana.value = "";

    atualizarLimitesDatas();
    aplicarFiltros();
}

// Renderiza os cards das publicações na tela
function renderizarCards(lista) {
    var container = document.querySelector(".cards-publicacoes");
    if (!container) return;

    if (lista.length === 0) {
        container.innerHTML = `
            <div class="mensagem-vazia">
                <i class="fa-solid fa-magnifying-glass"></i>
                <h3>Nenhuma publicação encontrada</h3>
                <p>Nenhuma publicação corresponde aos filtros selecionados. Tente ajustar os filtros ou redefini-los.</p>
                <button type="button" class="btn-limpar-filtros" onclick="limparFiltros()">Limpar filtros</button>
            </div>
        `;
        return;
    }

    var html = "";

    for (var i = 0; i < lista.length; i++) {
        var pub = lista[i];
        var dataFormatada = formatarData(pub.data || pub.criado_em);
        var nota = obterNotaProdutor(pub);
        var estrelas = "";

        for (var estrela = 1; estrela <= 5; estrela++) {
            estrelas += `<button type="button" class="estrela-nota${estrela <= nota ? " selecionada" : ""}" onclick="definirNota(${pub.id}, ${estrela})" aria-label="Dar nota ${estrela} de 5" aria-pressed="${estrela === nota}">★</button>`;
        }

        html += `
            <div class="card-publicacao" data-id="${pub.id}">
                <div class="card-coluna info-projeto">
                    <h2>${pub.titulo}</h2>
                    <div class="tags">
                        <span class="tag-data"><i class="fa-regular fa-calendar"></i> ${dataFormatada}</span>
                    </div>
                </div>

                <div class="card-coluna autor-premissa">
                    <span class="autor">Por: ${pub.roteirista || "Roteirista"}</span>
                    ${pub.premissa ? `<p class="premissa">${pub.premissa}</p>` : ""}
                </div>

                <div class="card-coluna acao">
                    <div class="avaliacao-publicacao">
                        <span class="avaliacao-legenda">Nota do produtor</span>
                        <div class="avaliacao-estrelas" role="group" aria-label="Nota da publicação: ${nota ? nota + ' de 5' : 'não avaliada'}">${estrelas}</div>
                        <span class="avaliacao-valor">${nota ? `${nota}/5` : "Avalie"}</span>
                    </div>
                    <button type="button" class="btn-outline" onclick="abrirModal(${pub.id})">Abrir projeto</button>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

function obterNotaProdutor(pub) {
    var nota = Number(pub.nota_produtor || 0);

    return Number.isInteger(nota) && nota >= 1 && nota <= 5 ? nota : 0;
}

function definirNota(idPublicacao, nota) {
    nota = Number(nota);

    if (!Number.isInteger(nota) || nota < 1 || nota > 5) return;

    var idProdutor = sessionStorage.ID_USUARIO;
    if (!idProdutor) return;

    fetch("/publicacoes/produtor/" + idPublicacao + "/avaliacao", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            idProdutor: Number(idProdutor),
            nota: nota
        })
    })
        .then(function (resposta) {
            if (!resposta.ok) {
                throw new Error("Não foi possível salvar a avaliação.");
            }

            var publicacao = dadosPublicacoes.find(function (item) {
                return Number(item.id) === Number(idPublicacao);
            });

            if (publicacao) {
                publicacao.nota_produtor = nota;
            }

            aplicarFiltros();
        })
        .catch(function () {
            window.alert("Não foi possível salvar sua nota. Tente novamente.");
        });
}

// Abre o popup modal e busca as anotações da publicação
function abrirModal(id) {
    var pub = null;

    for (var i = 0; i < dadosPublicacoes.length; i++) {
        if (dadosPublicacoes[i].id == id) {
            pub = dadosPublicacoes[i];
            break;
        }
    }

    if (!pub) {
        pub = {
            id: id,
            titulo: "Publicação #" + id,
            descricao: ""
        };
    }

    exibirModal(pub);

    fetch("/publicacoes/produtor/" + id + "/anotacoes")
        .then(function (resposta) {
            if (resposta.ok) {
                resposta.json().then(function (dados) {
                    var lista = [];

                    if (Array.isArray(dados)) {
                        lista = dados;

                    } else if (dados.publicacao && Array.isArray(dados.publicacao.anotacoes)) {
                        lista = dados.publicacao.anotacoes;

                        if (dados.publicacao.descricao) {
                            pub.descricao = dados.publicacao.descricao;

                            var elDesc = document.getElementById("modal-descricao");
                            if (elDesc) {
                                elDesc.textContent = pub.descricao;
                            }
                        }

                    } else if (dados.anotacoes && Array.isArray(dados.anotacoes)) {
                        lista = dados.anotacoes;
                    }

                    pub.anotacoes = lista;
                    renderizarAnotacoesModal(lista);
                });

            } else {
                console.log("Status diferente de 200 ao buscar anotações.");
                renderizarAnotacoesModal([]);
            }
        })
        .catch(function (erro) {
            console.log("Erro ao buscar no backend: ", erro);
            renderizarAnotacoesModal([]);
        });
}

// Preenche os dados no modal e exibe na tela
function exibirModal(pub) {
    if (!pub) return;

    var modal = document.getElementById("modal-publicacao");
    if (!modal) return;

    var elTitulo = document.getElementById("modal-titulo");

    if (elTitulo) {
        elTitulo.textContent = pub.titulo || "Projeto";
    }

    var elDescricao = document.getElementById("modal-descricao");

    if (elDescricao) {
        elDescricao.textContent = pub.descricao || pub.premissa || "Sem descrição disponível.";
    }

    if (pub.anotacoes && Array.isArray(pub.anotacoes)) {
        renderizarAnotacoesModal(pub.anotacoes);

    } else {
        var containerAnotacoes = document.getElementById("modal-lista-anotacoes");
        var contadorAnotacoes = document.getElementById("modal-total-anotacoes");

        if (contadorAnotacoes) {
            contadorAnotacoes.textContent = "Carregando...";
        }

        if (containerAnotacoes) {
            containerAnotacoes.innerHTML = `
                <div class="anotacao-vazio">
                    <p><i class="fa-solid fa-spinner fa-spin"></i> Carregando anotações do projeto...</p>
                </div>
            `;
        }
    }

    modal.style.display = "flex";
    document.body.classList.add("modal-aberto");
}

// Renderiza a lista de anotações dentro do modal
function renderizarAnotacoesModal(lista) {
    var container = document.getElementById("modal-lista-anotacoes");
    var contador = document.getElementById("modal-total-anotacoes");

    if (!container) return;

    var anotacoes = lista || [];

    if (contador) {
        contador.textContent = anotacoes.length +
            (anotacoes.length === 1 ? " anotação" : " anotações");
    }

    if (anotacoes.length === 0) {
        container.innerHTML = `
            <div class="anotacao-vazio">
                <p>Nenhuma anotação vinculada a este projeto.</p>
            </div>
        `;
        return;
    }

    var htmlAnotacoes = "";

    for (var i = 0; i < anotacoes.length; i++) {
        var nota = anotacoes[i];
        var data = formatarData(nota.criado_em || nota.data);

        htmlAnotacoes += `
            <div class="card-anotacao-item">
                <div class="anotacao-item-topo">
                    <h4 class="anotacao-item-titulo">${nota.titulo}</h4>
                    <time class="anotacao-item-data">${data}</time>
                </div>
                <p class="anotacao-item-conteudo">${nota.conteudo}</p>
            </div>
        `;
    }

    container.innerHTML = htmlAnotacoes;
}

// Fecha o popup modal
function fecharModal() {
    var modal = document.getElementById("modal-publicacao");

    if (modal) {
        modal.style.display = "none";
    }

    document.body.classList.remove("modal-aberto");
}

// Fecha o modal ao clicar fora dele
function fecharModalExterno(event) {
    if (event.target && event.target.id === "modal-publicacao") {
        fecharModal();
    }
}

// Formata data para DD/MM/YYYY
function formatarData(dataTexto) {
    if (!dataTexto) return "";

    var texto = dataTexto.toString().trim();

    if (texto.indexOf("/") !== -1) return texto;

    if (texto.indexOf("T") !== -1) {
        texto = texto.split("T")[0];
    }

    var partes = texto.split("-");

    if (partes.length === 3) {
        return partes[2].substring(0, 2) + "/" +
            partes[1] + "/" + partes[0];
    }

    return texto;
}

// Inicializa a tela e adiciona os ouvintes de eventos

function inicializar() {
    var campoPesquisa = document.getElementById("filtro-pesquisa");
    var selectEstrelas = document.getElementById("filtro-estrelas");
    var selectOrdenar = document.getElementById("ordenar");
    var btnLimpar = document.getElementById("btn-limpar-filtros");
    var selectSemana = document.getElementById("filtro-semana");
    var campoInicial = document.getElementById("filtro-data-inicial");
    var campoFinal = document.getElementById("filtro-data-final");

    // Pesquisa enquanto digita
    if (campoPesquisa) {
        campoPesquisa.addEventListener("input", aplicarFiltros);
    }

    // Aplica ao selecionar a avaliação
    if (selectEstrelas) {
        selectEstrelas.addEventListener("change", aplicarFiltros);
    }

    // Aplica ao alterar a ordenação
    if (selectOrdenar) {
        selectOrdenar.addEventListener("change", aplicarFiltros);
    }

    // Limpa todos os filtros
    if (btnLimpar) {
        btnLimpar.addEventListener("click", limparFiltros);
    }

    // Seleção de semana
    if (selectSemana) {
        selectSemana.addEventListener("change", aplicarFiltroSemana);
    }

    // Alteração manual da data inicial
    if (campoInicial) {
        campoInicial.addEventListener("change", function () {
            if (
                campoFinal.value &&
                campoInicial.value > campoFinal.value
            ) {
                window.alert("A data inicial não pode ser posterior à data final.");
                campoInicial.value = "";
            }

            if (selectSemana) selectSemana.value = "";

            atualizarLimitesDatas();
            aplicarFiltros();
        });
    }

    // Alteração manual da data final
    if (campoFinal) {
        campoFinal.addEventListener("change", function () {
            if (
                campoInicial.value &&
                campoFinal.value < campoInicial.value
            ) {
                window.alert("A data final não pode ser anterior à data inicial.");
                campoFinal.value = "";
            }

            if (selectSemana) selectSemana.value = "";

            atualizarLimitesDatas();
            aplicarFiltros();
        });
    }

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            fecharModal();
        }
    });

    buscarPublicacoes();
}

// Compatibilidade para testes ou scripts externos
window.dadosMockados = buscarPublicacoes;
window.buscarPublicacoes = buscarPublicacoes;
window.aplicarFiltros = aplicarFiltros;
window.limparFiltros = limparFiltros;
window.abrirModal = abrirModal;
window.definirNota = definirNota;
window.fecharModal = fecharModal;
window.fecharModalExterno = fecharModalExterno;

// Preenche os dados do usuário na barra lateral
function preencherUsuario() {
    var nome = sessionStorage.NOME_USUARIO;
    var email = sessionStorage.EMAIL_USUARIO;

    if (nome) {
        document.getElementById("a_usuario").innerHTML = nome;
    }

    if (email) {
        document.getElementById("c_email").innerHTML = email;
    }
}

// Inicia quando o documento estiver carregado
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
} else {
    inicializar();
}