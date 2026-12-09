
var listaGeneros = [];
var generosEscolhidos = [];

document.addEventListener("DOMContentLoaded", function () {

    var modalProjeto = document.getElementById("modal-projeto");
    var modalAnotacao = document.getElementById("formulario-anotacao");

    var formProjeto = document.getElementById("form-projeto");
    var formAnotacao = document.getElementById("form-anotacao");

    var btnAbrirProjeto = document.getElementById("abrir-modal-projeto");
    var btnFecharProjeto = document.getElementById("fechar-modal-projeto");
    var btnCancelarProjeto = document.getElementById("cancelar-projeto");

    var btnAbrirAnotacao = document.getElementById("abrir-formulario-anotacao");
    var btnFecharAnotacao = document.getElementById("fechar-formulario");
    var btnCancelarAnotacao = document.getElementById("cancelar-anotacao");
    var btnNovaAnotacaoProjeto = document.getElementById("nova-anotacao-projeto");

    var btnVoltarProjetos = document.getElementById("voltar-projetos");
    var campoBusca = document.getElementById("busca_nota");

    var telaProjetos = document.getElementById("tela-projetos");
    var telaDetalhes = document.getElementById("tela-detalhes");

    var dashboardAtual = {
        projetos: [],
        anotacoes: [],
        projetoSelecionado: null
    };

    function contarAnotacoes(idProjeto) {
        var total = 0;

        for (var i = 0; i < dashboardAtual.anotacoes.length; i++) {
            if (dashboardAtual.anotacoes[i].projeto_id == idProjeto) {
                total++;
            }
        }

        return total;
    }

    function nomeDoProjeto(idProjeto) {
        for (var i = 0; i < dashboardAtual.projetos.length; i++) {
            if (dashboardAtual.projetos[i].id == idProjeto) {
                return dashboardAtual.projetos[i].nome;
            }
        }

        return "";
    }

    function atualizarBotao(botao, icone, texto) {
        if (botao) {
            botao.innerHTML =
                '<i class="fa-solid ' + icone + '" aria-hidden="true"></i> ' +
                escapar(texto);
        }
    }

    function abrirModal(modal) {
        if (modal) {
            modal.classList.add("aberto");
            modal.setAttribute("aria-hidden", "false");
        }
    }

    function fecharModal(modal) {
        if (modal) {
            modal.classList.remove("aberto");
            modal.setAttribute("aria-hidden", "true");
        }
    }

    function abrirTelaDetalhes() {
        if (telaProjetos) {
            telaProjetos.hidden = true;
        }

        if (telaDetalhes) {
            telaDetalhes.hidden = false;
        }

        atualizarTela();
    }

    function voltarParaProjetos() {
        if (telaDetalhes) {
            telaDetalhes.hidden = true;
        }

        if (telaProjetos) {
            telaProjetos.hidden = false;
        }

        dashboardAtual.projetoSelecionado = null;
        atualizarTela();
    }

    function mostrarErro(mensagem, erro) {
        console.error(mensagem, erro || "");
        alert(mensagem);
    }

    function preencherUsuario() {
        var nome = sessionStorage.NOME_USUARIO;
        var email = sessionStorage.EMAIL_USUARIO;
        var elementoUsuario = document.getElementById("a_usuario");
        var elementoEmail = document.getElementById("c_email");

        if (elementoUsuario && nome) {
            elementoUsuario.textContent = nome;
        }

        if (elementoEmail && email) {
            elementoEmail.textContent = email;
        }
    }

    preencherUsuario();

    if (btnAbrirProjeto) {
        btnAbrirProjeto.addEventListener("click", function () {
            prepararFormularioProjeto();
            abrirModal(modalProjeto);
        });
    }

    function prepararFormularioProjeto() {
        if (formProjeto) {
            formProjeto.reset();
        }

        var campoId = document.getElementById("projeto_id");
        var tituloModal = document.getElementById("titulo-modal-projeto");
        var botaoSalvar = document.getElementById("salvar-projeto");

        generosEscolhidos = [];
        exibirGenerosEscolhidos();

        if (campoId) {
            campoId.value = "";
        }

        if (tituloModal) {
            tituloModal.textContent = "Criar projeto";
        }

        atualizarBotao(botaoSalvar, "fa-folder-plus", "Criar projeto");
    }

    function fecharModalProjeto() {
        fecharModal(modalProjeto);
        prepararFormularioProjeto();
    }

    if (btnFecharProjeto) {
        btnFecharProjeto.addEventListener("click", fecharModalProjeto);
    }

    if (btnCancelarProjeto) {
        btnCancelarProjeto.addEventListener("click", fecharModalProjeto);
    }

    if (btnAbrirAnotacao) {
        btnAbrirAnotacao.addEventListener("click", function () {
            limparFormulario();
            abrirModal(modalAnotacao);
        });
    }

    function fecharModalAnotacao() {
        fecharModal(modalAnotacao);
    }

    if (btnFecharAnotacao) {
        btnFecharAnotacao.addEventListener("click", function () {
            limparFormulario();
            fecharModalAnotacao();
        });
    }

    if (btnCancelarAnotacao) {
        btnCancelarAnotacao.addEventListener("click", function () {
            limparFormulario();
            fecharModalAnotacao();
        });
    }

    if (btnNovaAnotacaoProjeto) {
        btnNovaAnotacaoProjeto.addEventListener("click", function () {
            limparFormulario();

            if (dashboardAtual.projetoSelecionado !== null) {
                document.getElementById("selectProjeto").value =
                    dashboardAtual.projetoSelecionado;
            }

            abrirModal(modalAnotacao);
        });
    }

    if (btnVoltarProjetos) {
        btnVoltarProjetos.addEventListener("click", voltarParaProjetos);
    }

    if (formProjeto) {
        formProjeto.addEventListener("submit", adicionarProjeto);
    }

    if (formAnotacao) {
        formAnotacao.addEventListener("submit", salvarAnotacao);
    }

    if (campoBusca) {
        campoBusca.addEventListener("input", exibirAnotacoes);
    }

    function atualizarTela() {
        exibirProjetos();
        exibirSelectProjeto();
        exibirAnotacoes();
    }

    function obterProjetos() {
        var idUsuario = sessionStorage.ID_USUARIO;

        if (!idUsuario) {
            console.error("Usuário não identificado na sessão.");
            return Promise.resolve();
        }

        return fetch("/anotacoes/projetos/listar/" + encodeURIComponent(idUsuario), {
            cache: "no-store"
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    throw new Error("Não foi possível carregar os projetos.");
                }

                return resposta.json();
            })
            .then(function (projetos) {
                dashboardAtual.projetos = projetos;

                if (
                    dashboardAtual.projetoSelecionado !== null &&
                    !dashboardAtual.projetos.some(function (projeto) {
                        return projeto.id == dashboardAtual.projetoSelecionado;
                    })
                ) {
                    dashboardAtual.projetoSelecionado = null;
                }

                atualizarTela();

                return projetos;
            })
            .catch(function (erro) {
                mostrarErro("Erro ao carregar os projetos.", erro);
            });
    }

    function exibirProjetos() {
        var container = document.getElementById("lista-projetos-tabela");

        if (!container) {
            console.error("Elemento lista-projetos-tabela não encontrado.");
            return;
        }

        container.innerHTML = "";

        if (dashboardAtual.projetos.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="4">Nenhum projeto cadastrado.</td>
                </tr>
            `;
            return;
        }

        for (var i = 0; i < dashboardAtual.projetos.length; i++) {
            var projeto = dashboardAtual.projetos[i];
            var linha = document.createElement("tr");

            linha.innerHTML = `
                <td>${escapar(projeto.nome)}</td>
                <td>${montarTagsProjeto(projeto.generos) || "—"}</td>
                <td>${contarAnotacoes(projeto.id)} anotações</td>

                <td>
                    <div class="projeto-acoes">
                        <button
                            type="button"
                            class="btn-abrir-projeto"
                            data-abrir-projeto="${escapar(projeto.id)}">
                            <i class="fa-solid fa-folder-open" aria-hidden="true"></i>
                            Abrir projeto
                        </button>

                        <button
                            type="button"
                            class="btn-editar-projeto"
                            data-editar-projeto="${escapar(projeto.id)}">
                            <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                            Editar
                        </button>

                        <button
                            type="button"
                            class="btn-excluir-projeto"
                            data-excluir-projeto="${escapar(projeto.id)}">
                            <i class="fa-solid fa-trash" aria-hidden="true"></i>
                            Excluir
                        </button>
                    </div>
                </td>
            `;

            container.appendChild(linha);
        }

        container.querySelectorAll("[data-abrir-projeto]").forEach(function (botao) {
            botao.addEventListener("click", function () {
                selecionarProjeto(botao.dataset.abrirProjeto);
                abrirTelaDetalhes();
            });
        });

        container.querySelectorAll("[data-editar-projeto]").forEach(function (botao) {
            botao.addEventListener("click", function () {
                editarProjeto(botao.dataset.editarProjeto);
            });
        });

        container.querySelectorAll("[data-excluir-projeto]").forEach(function (botao) {
            botao.addEventListener("click", function () {
                excluirProjeto(botao.dataset.excluirProjeto);
            });
        });
    }

    function editarProjeto(idProjeto) {
        var projetoEncontrado = null;

        for (var i = 0; i < dashboardAtual.projetos.length; i++) {
            if (dashboardAtual.projetos[i].id == idProjeto) {
                projetoEncontrado = dashboardAtual.projetos[i];
                break;
            }
        }

        if (!projetoEncontrado) {
            alert("Não foi possível encontrar esse projeto.");
            return;
        }

        var campoId = document.getElementById("projeto_id");
        var campoNome = document.getElementById("projeto_nome");
        var tituloModal = document.getElementById("titulo-modal-projeto");
        var botaoSalvar = document.getElementById("salvar-projeto");

        if (!campoId || !campoNome) {
            alert("Não foi possível encontrar os campos do formulário de projeto.");
            return;
        }

        campoId.value = projetoEncontrado.id;
        campoNome.value = projetoEncontrado.nome;

        generosEscolhidos = [];

        if (projetoEncontrado.generos) {
            for (var g = 0; g < projetoEncontrado.generos.length; g++) {
                generosEscolhidos.push(Number(projetoEncontrado.generos[g].id));
            }
        }

        exibirGenerosEscolhidos();

        if (tituloModal) {
            tituloModal.textContent = "Editar projeto";
        }

        atualizarBotao(botaoSalvar, "fa-floppy-disk", "Salvar alterações");

        abrirModal(modalProjeto);
        campoNome.focus();
    }

    function excluirProjeto(idProjeto) {
        if (contarAnotacoes(idProjeto) > 0) {
            alert("Este projeto possui anotações. Exclua as anotações antes de excluir o projeto.");
            return;
        }

        if (!confirm("Tem certeza de que deseja excluir este projeto?")) {
            return;
        }

        var idUsuario = sessionStorage.ID_USUARIO;

        fetch("/anotacoes/projetos/excluir", {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: idProjeto,
                idUsuario: idUsuario
            })
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    return resposta.text().then(function (mensagem) {
                        throw new Error(mensagem || "Não foi possível excluir o projeto.");
                    });
                }

                return resposta.text();
            })
            .then(function () {
                if (dashboardAtual.projetoSelecionado == idProjeto) {
                    voltarParaProjetos();
                }

                return Promise.all([
                    obterProjetos(),
                    obterAnotacoes()
                ]);
            })
            .catch(function (erro) {
                mostrarErro("Erro ao excluir projeto.", erro);
            });
    }

    function adicionarProjeto(evento) {
        evento.preventDefault();

        var campoId = document.getElementById("projeto_id");
        var campoNome = document.getElementById("projeto_nome");

        var idProjeto = campoId ? campoId.value : "";
        var nome = campoNome ? campoNome.value.trim() : "";
        var idUsuario = sessionStorage.ID_USUARIO;
        var generos = generosEscolhidos;

        if (!idUsuario) {
            alert("Não foi possível identificar o usuário. Entre novamente.");
            return;
        }

        if (nome === "") {
            alert("Digite o nome do projeto.");
            return;
        }

        if (generos.length === 0) {
            var dica = document.getElementById("dicaGenero");

            if (dica) {
                dica.classList.add("erro");
            }

            alert("Escolha pelo menos um gênero para o projeto.");
            return;
        }

        var editando = idProjeto !== "";

        var rota = editando
            ? "/anotacoes/projetos/editar"
            : "/anotacoes/projetos/criar";

        var metodo = editando ? "PUT" : "POST";

        fetch(rota, {
            method: metodo,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: idProjeto,
                idUsuario: idUsuario,
                nome: nome,
                generos: generos
            })
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    return resposta.text().then(function (mensagem) {
                        throw new Error(mensagem || "Não foi possível salvar o projeto.");
                    });
                }

                if (editando) {
                    return {};
                }

                return resposta.json();
            })
            .then(function (dados) {
                fecharModalProjeto();

                if (!editando && dados.id) {
                    dashboardAtual.projetoSelecionado = String(dados.id);
                }

                return obterProjetos();
            })
            .catch(function (erro) {
                mostrarErro("Erro ao salvar projeto.", erro);
            });
    }

    function obterGeneros() {
        return fetch("/anotacoes/generos/listar", {
            cache: "no-store"
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    throw new Error("Não foi possível carregar os gêneros.");
                }

                return resposta.json();
            })
            .then(function (generos) {
                listaGeneros = generos;
                exibirGenerosEscolhidos();

                return generos;
            })
            .catch(function (erro) {
                mostrarErro("Erro ao carregar os gêneros.", erro);
            });
    }

    function obterAnotacoes() {
        var idUsuario = sessionStorage.ID_USUARIO;

        if (!idUsuario) {
            console.error("Usuário não identificado na sessão.");
            return Promise.resolve();
        }

        return fetch("/anotacoes/listar/" + encodeURIComponent(idUsuario), {
            cache: "no-store"
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    throw new Error("Não foi possível carregar as anotações.");
                }

                return resposta.json();
            })
            .then(function (anotacoes) {
                dashboardAtual.anotacoes = anotacoes;
                atualizarTela();

                return anotacoes;
            })
            .catch(function (erro) {
                mostrarErro("Erro ao carregar as anotações.", erro);
            });
    }

    function exibirSelectProjeto() {
        var select = document.getElementById("selectProjeto");

        if (!select) {
            return;
        }

        var valorAnterior = select.value;

        select.innerHTML = "";

        if (dashboardAtual.projetos.length === 0) {
            select.innerHTML = `
                <option value="">Crie um projeto primeiro</option>
            `;
            return;
        }

        select.innerHTML = `
            <option value="">Selecione um projeto</option>
        `;

        for (var i = 0; i < dashboardAtual.projetos.length; i++) {
            var projeto = dashboardAtual.projetos[i];
            var option = document.createElement("option");

            option.value = projeto.id;
            option.textContent = projeto.nome;

            select.appendChild(option);
        }

        if (dashboardAtual.projetoSelecionado !== null) {
            select.value = dashboardAtual.projetoSelecionado;
        } else if (valorAnterior !== "") {
            select.value = valorAnterior;
        }
    }

    function selecionarProjeto(idProjeto) {
        dashboardAtual.projetoSelecionado =
            idProjeto === null ? null : String(idProjeto);

        atualizarTela();
    }

    function exibirAnotacoes() {
        var container = document.getElementById("listaAnotacoes");

        if (!container) {
            return;
        }

        var campoBusca = document.getElementById("busca_nota");
        var busca = campoBusca ? campoBusca.value.toLowerCase().trim() : "";

        container.innerHTML = "";

        var nomeAtivo = "Todos os projetos";

        if (dashboardAtual.projetoSelecionado !== null) {
            nomeAtivo = nomeDoProjeto(dashboardAtual.projetoSelecionado);
        }

        var tituloProjeto = document.getElementById("nome-projeto-ativo");

        if (tituloProjeto) {
            tituloProjeto.textContent = nomeAtivo;
        }

        var tagsAtivo = document.getElementById("tagsProjetoAtivo");

        if (tagsAtivo) {
            tagsAtivo.innerHTML = "";

            for (var k = 0; k < dashboardAtual.projetos.length; k++) {
                if (dashboardAtual.projetos[k].id == dashboardAtual.projetoSelecionado) {
                    var generosDoProjeto = dashboardAtual.projetos[k].generos || [];

                    for (var m = 0; m < generosDoProjeto.length; m++) {
                        tagsAtivo.innerHTML += montarTagGenero(generosDoProjeto[m], false);
                    }
                }
            }
        }

        var exibidas = 0;

        for (var i = 0; i < dashboardAtual.anotacoes.length; i++) {
            var anotacao = dashboardAtual.anotacoes[i];

            if (
                dashboardAtual.projetoSelecionado !== null &&
                anotacao.projeto_id != dashboardAtual.projetoSelecionado
            ) {
                continue;
            }

            var texto = (
                String(anotacao.titulo || "") + " " +
                String(anotacao.conteudo || "")
            ).toLowerCase();

            if (texto.indexOf(busca) === -1) {
                continue;
            }

            var tituloTodas = "";

            if (dashboardAtual.projetoSelecionado === null) {
                tituloTodas = `
                    <span class="note-tag">
                        <i class="fa-solid fa-folder" aria-hidden="true"></i>
                        ${escapar(nomeDoProjeto(anotacao.projeto_id))}
                    </span>
                `;
            }

            var data = new Date(anotacao.criado_em);

            var dataFormatada = isNaN(data.getTime())
                ? ""
                : data.toLocaleString("pt-BR");

            var item = document.createElement("li");
            item.className = "card note-item";
            item.dataset.notaId = anotacao.id;

            item.innerHTML = `
                <div class="note-body">
                    <h2>${tituloTodas}</h2>
                    <h4>${escapar(anotacao.titulo)}</h4>
                    <p>${escapar(anotacao.conteudo)}</p>
                    <time datetime="${escapar(anotacao.criado_em)}">
                        Criada em: ${escapar(dataFormatada)}
                    </time>
                </div>

                <div class="note-actions">
                    <button
                        type="button"
                        class="btn-icon btn-editar"
                        aria-label="Editar anotação"
                        data-editar-nota="${escapar(anotacao.id)}">
                        <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        Editar
                    </button>

                    <button
                        type="button"
                        class="btn-icon btn-excluir"
                        aria-label="Excluir anotação"
                        data-excluir-nota="${escapar(anotacao.id)}">
                        <i class="fa-solid fa-trash" aria-hidden="true"></i>
                        Excluir
                    </button>
                </div>
            `;

            container.appendChild(item);
            exibidas++;
        }

        if (exibidas === 0) {
            container.innerHTML = `
                <li class="note-vazio">Nenhuma anotação encontrada.</li>
            `;
        }

        container.querySelectorAll("[data-editar-nota]").forEach(function (botao) {
            botao.addEventListener("click", function () {
                editarAnotacao(botao.dataset.editarNota);
            });
        });

        container.querySelectorAll("[data-excluir-nota]").forEach(function (botao) {
            botao.addEventListener("click", function () {
                excluirAnotacao(botao.dataset.excluirNota);
            });
        });
    }

    function salvarAnotacao(evento) {
        evento.preventDefault();

        var idNota = document.getElementById("nota_id").value;
        var idProjeto = document.getElementById("selectProjeto").value;
        var titulo = document.getElementById("nota_titulo").value.trim();
        var conteudo = document.getElementById("nota_texto").value.trim();
        var idUsuario = sessionStorage.ID_USUARIO;

        if (!idUsuario) {
            alert("Não foi possível identificar o usuário. Entre novamente.");
            return;
        }

        if (idProjeto === "") {
            alert("Crie ou selecione um projeto para salvar a anotação.");
            return;
        }

        if (titulo === "" || conteudo === "") {
            alert("Preencha o título e o conteúdo da anotação.");
            return;
        }

        var rota = "/anotacoes/criar";
        var metodo = "POST";

        if (idNota !== "") {
            rota = "/anotacoes/editar";
            metodo = "PUT";
        }

        fetch(rota, {
            method: metodo,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: idNota,
                idUsuario: idUsuario,
                idProjeto: idProjeto,
                titulo: titulo,
                conteudo: conteudo
            })
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    throw new Error("Não foi possível salvar a anotação.");
                }

                return resposta.text();
            })
            .then(function () {
                dashboardAtual.projetoSelecionado = String(idProjeto);

                limparFormulario();
                fecharModalAnotacao();
                abrirTelaDetalhes();

                return obterAnotacoes();
            })
            .catch(function (erro) {
                mostrarErro("Erro ao salvar a anotação.", erro);
            });
    }

    function editarAnotacao(idNota) {
        for (var i = 0; i < dashboardAtual.anotacoes.length; i++) {
            var anotacao = dashboardAtual.anotacoes[i];

            if (anotacao.id == idNota) {
                document.getElementById("nota_id").value = anotacao.id;
                document.getElementById("selectProjeto").value = anotacao.projeto_id;
                document.getElementById("nota_titulo").value = anotacao.titulo;
                document.getElementById("nota_texto").value = anotacao.conteudo;

                var tituloFormulario = document.getElementById("titulo-formulario");
                var botaoSalvar = document.getElementById("salvar-anotacao");

                if (tituloFormulario) {
                    tituloFormulario.textContent = "Editar anotação";
                }

                atualizarBotao(botaoSalvar, "fa-floppy-disk", "Salvar alterações");

                abrirModal(modalAnotacao);
                document.getElementById("nota_titulo").focus();

                break;
            }
        }
    }

    function limparFormulario() {
        if (formAnotacao) {
            formAnotacao.reset();
        }

        var campoId = document.getElementById("nota_id");

        if (campoId) {
            campoId.value = "";
        }

        var tituloFormulario = document.getElementById("titulo-formulario");
        var botaoSalvar = document.getElementById("salvar-anotacao");

        if (tituloFormulario) {
            tituloFormulario.textContent = "Nova anotação";
        }

        atualizarBotao(botaoSalvar, "fa-floppy-disk", "Salvar anotação");

        exibirSelectProjeto();
    }

    function excluirAnotacao(idNota) {
        if (!confirm("Deseja excluir esta anotação?")) {
            return;
        }

        var idUsuario = sessionStorage.ID_USUARIO;

        fetch("/anotacoes/excluir", {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: idNota,
                idUsuario: idUsuario
            })
        })
            .then(function (resposta) {
                if (!resposta.ok) {
                    throw new Error("Não foi possível excluir a anotação.");
                }

                return resposta.text();
            })
            .then(function () {
                return obterAnotacoes();
            })
            .catch(function (erro) {
                mostrarErro("Erro ao excluir a anotação.", erro);
            });
    }

    obterGeneros();
    obterProjetos();
    obterAnotacoes();

});

function escapar(texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
}

var traducaoGeneros = {
    "Drama": "Drama",
    "Action": "Ação",
    "Science Fiction": "Ficção científica",
    "Adventure": "Aventura",
    "Animation": "Animação",
    "Family": "Família",
    "Fantasy": "Fantasia",
    "Comedy": "Comédia",
    "Thriller": "Suspense",
    "Crime": "Crime",
    "Horror": "Terror",
    "Mystery": "Mistério",
    "History": "História",
    "War": "Guerra",
    "Documentary": "Documentário",
    "Romance": "Romance",
    "Music": "Música",
    "Western": "Faroeste",
    "TV Movie": "Filme para TV"
};

function nomeDoGenero(nome) {
    if (traducaoGeneros[nome]) {
        return traducaoGeneros[nome];
    }

    return nome;
}

function corDoGenero(nome) {
    var cor = 0;

    for (var i = 0; i < nome.length; i++) {
        cor = (cor * 31 + nome.charCodeAt(i)) % 360;
    }

    return cor;
}

function montarTagGenero(genero, comBotao) {
    var botao = "";

    if (comBotao) {
        botao = `<button type="button" class="genero-tag-remover" onclick="removerGenero(${genero.id})" aria-label="Remover gênero">×</button>`;
    }

    return `
        <span class="genero-tag" style="--h: ${corDoGenero(genero.nome)}">
            ${escapar(nomeDoGenero(genero.nome))}${botao}
        </span>
    `;
}

function montarTagsProjeto(generos) {
    var tags = "";

    if (!generos) {
        return "";
    }

    for (var i = 0; i < generos.length; i++) {
        tags += montarTagGenero(generos[i], false);
    }

    if (tags === "") {
        return "";
    }

    return `<div class="genero-tags">${tags}</div>`;
}

function buscarGenero(idGenero) {
    for (var i = 0; i < listaGeneros.length; i++) {
        if (listaGeneros[i].id == idGenero) {
            return listaGeneros[i];
        }
    }

    return null;
}

function generoJaEscolhido(idGenero) {
    for (var i = 0; i < generosEscolhidos.length; i++) {
        if (generosEscolhidos[i] == idGenero) {
            return true;
        }
    }

    return false;
}

function exibirGenerosEscolhidos() {
    var caixa = document.getElementById("tagsGeneroForm");
    var select = document.getElementById("selectGenero");

    if (!caixa || !select) {
        return;
    }

    var tags = "";

    for (var i = 0; i < generosEscolhidos.length; i++) {
        var genero = buscarGenero(generosEscolhidos[i]);

        if (genero) {
            tags += montarTagGenero(genero, true);
        }
    }

    caixa.innerHTML = tags;

    var opcoes = `<option value="">+ Adicionar gênero</option>`;

    for (var j = 0; j < listaGeneros.length; j++) {
        if (!generoJaEscolhido(listaGeneros[j].id)) {
            opcoes += `<option value="${listaGeneros[j].id}">${escapar(nomeDoGenero(listaGeneros[j].nome))}</option>`;
        }
    }

    select.innerHTML = opcoes;
    select.value = "";
    select.disabled = select.options.length === 1;

    var dica = document.getElementById("dicaGenero");

    if (dica) {
        dica.classList.remove("erro");
    }
}

function adicionarGenero() {
    var select = document.getElementById("selectGenero");

    if (select.value !== "") {
        generosEscolhidos.push(Number(select.value));
        exibirGenerosEscolhidos();
    }
}

function removerGenero(idGenero) {
    var restantes = [];

    for (var i = 0; i < generosEscolhidos.length; i++) {
        if (generosEscolhidos[i] != idGenero) {
            restantes.push(generosEscolhidos[i]);
        }
    }

    generosEscolhidos = restantes;
    exibirGenerosEscolhidos();
}