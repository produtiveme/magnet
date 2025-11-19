// --- DADOS MOCKADOS (Para o Admin) ---
// (No futuro, isso virá de uma API)
const mockAdminData = {
    "POP-001": {
        "id": "POP-001",
        "titulo": "Como eu preparo um vídeo para o YouTube",
        "autor": "1", // ID do autor
        "pop_slug": "POP-001",
        "empresa_contexto": "ProdutiveMe - canal digital",
        "categoria": "Marketing / YouTube",
        "camada": "Operacional",
        "tags": ["roteiro", "edição", "thumbnail"],
        "nivel_complexidade": "Intermediário",
        "objetivo": "Padronizar a criação de vídeos e reduzir tempo de produção",
        "passo_a_passo": [
            { "ordem": 1, "descricao": "Revisar o roteiro e marcar pontos de corte/B-roll", "responsavel": "Editor" },
            { "ordem": 2, "descricao": "Sincronizar áudio e vídeo", "responsavel": "Editor" },
            { "ordem": 3, "descricao": "Fazer o primeiro corte (remover erros e pausas)", "responsavel": "Editor" }
        ],
        "dicas_e_boas_praticas": "Use templates (presets) no CapCut/Premiere para agilizar a edição.",
        "problemas_comuns": "Gravar sem revisar o áudio e perder todo o material.",
        "ferramentas_usadas": ["Notion", "CapCut (Desktop)", "YouTube Studio"],
        "historia_curta": "Criei esse fluxo após perceber que estávamos perdendo muito tempo com retrabalho na edição.",
        "impacto_no_negocio": "Redução de 50% no tempo de produção de cada vídeo.",
        "fluxograma_mermaid": `graph LR;\n    A[Início] --> B(Revisar);\n    B --> C(Gravar);\n    C --> D(Editar);\n    D --> E[Fim];`
    },
    "empty": {
        "id": null, "titulo": "", "autor": "1", "pop_slug": "", "empresa_contexto": "",
        "categoria": "", "camada": "Operacional", "tags": [], "nivel_complexidade": "Iniciante",
        "objetivo": "", "passo_a_passo": [], "dicas_e_boas_praticas": "", "problemas_comuns": "",
        "ferramentas_usadas": [], "historia_curta": "", "impacto_no_negocio": "", "fluxograma_mermaid": "graph LR;\n    A[Início] --> B[Fim];"
    }
};


// --- LÓGICA DA APLICAÇÃO ADMIN ---

const app = {
    // Estado do Editor
    currentSteps: [],
    mermaidRenderTimer: null, // Timer para o "debounce"

    // --- Lógica do Editor ---

    openEditor(popData = null) {
        if (!popData) {
            popData = mockAdminData['empty'];
            document.getElementById('editor-title').textContent = "Criar Novo POP";
        } else {
            document.getElementById('editor-title').textContent = "Editar POP";
        }

        // Preenche os campos simples
        document.getElementById('pop-titulo').value = popData.titulo;
        document.getElementById('pop-autor').value = popData.autor; // No futuro, buscaria o autor
        document.getElementById('pop-slug').value = popData.pop_slug || '';
        document.getElementById('pop-empresa_contexto').value = popData.empresa_contexto;
        document.getElementById('pop-objetivo').value = popData.objetivo;
        document.getElementById('pop-categoria').value = popData.categoria;
        document.getElementById('pop-camada').value = popData.camada;
        document.getElementById('pop-nivel_complexidade').value = popData.nivel_complexidade;
        document.getElementById('pop-historia_curta').value = popData.historia_curta;
        document.getElementById('pop-dicas_e_boas_praticas').value = popData.dicas_e_boas_praticas;
        document.getElementById('pop-problemas_comuns').value = popData.problemas_comuns;
        document.getElementById('pop-impacto_no_negocio').value = popData.impacto_no_negocio;

        // Preenche campos de array (convertidos de JSON)
        document.getElementById('pop-tags').value = (popData.tags || []).join(', ');
        document.getElementById('pop-ferramentas_usadas').value = (popData.ferramentas_usadas || []).join(', ');

        // Preenche o editor de Passo a Passo
        this.currentSteps = JSON.parse(JSON.stringify(popData.passo_a_passo || [])); // Clona o array
        this.renderSteps();

        // Preenche o editor Mermaid
        const mermaidEditor = document.getElementById('mermaid-code');
        mermaidEditor.value = popData.fluxograma_mermaid || '';
        this.updateMermaidPreview(); // Renderiza o preview inicial
    },

    // --- Lógica do Passo a Passo (2.2.2) ---

    renderSteps() {
        const list = document.getElementById('steps-list');
        if (!list) return; // Segurança: só roda se a lista existir

        list.innerHTML = ''; // Limpa a lista

        if (this.currentSteps.length === 0) {
            list.innerHTML = `<li class="text-center text-gray-500 italic">Nenhuma etapa adicionada.</li>`;
            return;
        }

        this.currentSteps.forEach((step, index) => {
            const li = document.createElement('li');
            li.className = "flex items-start gap-4 p-4 border border-secondary-200 rounded-lg";
            li.innerHTML = `
                <span class="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-primary-500 text-white font-bold rounded-full">${index + 1}</span>
                <div class="flex-grow space-y-2">
                    <input 
                        type="text" 
                        value="${step.descricao}" 
                        oninput="app.updateStep(${index}, 'descricao', this.value)"
                        placeholder="Descrição da etapa"
                        class="w-full px-3 py-1 rounded-md border border-secondary-300"
                    >
                    <input 
                        type="text" 
                        value="${step.responsavel || ''}" 
                        oninput="app.updateStep(${index}, 'responsavel', this.value)"
                        placeholder="Responsável (Opcional)"
                        class="w-full px-3 py-1 rounded-md border border-secondary-300 text-sm"
                    >
                </div>
                <button onclick="app.removeStep(${index})" class="text-gray-400 hover:text-red-500" title="Remover Etapa">
                    <svg class="w-6 h-6"><use href="#icon-trash"></use></svg>
                </button>
            `;
            list.appendChild(li);
        });
    },

    addStep() {
        const newOrder = this.currentSteps.length + 1;
        this.currentSteps.push({ ordem: newOrder, descricao: "", responsavel: "" });
        this.renderSteps();
    },

    removeStep(index) {
        this.currentSteps.splice(index, 1);
        // Re-ordena
        this.currentSteps.forEach((step, i) => step.ordem = i + 1);
        this.renderSteps();
    },

    updateStep(index, field, value) {
        if (this.currentSteps[index]) {
            this.currentSteps[index][field] = value;
        }
        // Não precisa re-renderizar, o input já atualiza
    },

    // --- Lógica do Editor Mermaid (2.3) ---

    handleMermaidInput() {
        // Limpa o timer anterior
        if (this.mermaidRenderTimer) {
            clearTimeout(this.mermaidRenderTimer);
        }
        // Define um novo timer
        this.mermaidRenderTimer = setTimeout(() => {
            this.updateMermaidPreview();
        }, 300); // 300ms de atraso
    },

    async updateMermaidPreview() {
        const code = document.getElementById('mermaid-code').value;
        const previewContainer = document.getElementById('mermaid-preview-container');

        try {
            // Passo 1: Tenta validar (parse) a sintaxe.
            await mermaid.parse(code);

            // Passo 2: Se a validação passou, limpa o container
            previewContainer.innerHTML = '';
            const { svg } = await mermaid.render('mermaid-preview-graph', code);
            previewContainer.innerHTML = svg;

        } catch (e) {
            // Passo 3: Se a validação falhou, mostra o erro DENTRO do container.
            const errorMessage = (e.message || 'Erro ao processar o gráfico.')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');

            previewContainer.innerHTML = `
                <div class="mermaid-error-placeholder">
                    <strong>Erro de Sintaxe:</strong>
                    <p>${errorMessage}</p>
                </div>
            `;
        }
    },

    // --- Funções de Inicialização por Página ---

    /**
     * Carrega o cabeçalho reutilizável
     */
    async loadHeader() {
        const headerPlaceholder = document.getElementById('header-placeholder');
        if (!headerPlaceholder) return; // Não carrega se não houver placeholder

        try {
            const response = await fetch('_header.html');
            if (!response.ok) throw new Error('Cabeçalho não encontrado');
            const headerHTML = await response.text();
            headerPlaceholder.innerHTML = headerHTML;
        } catch (error) {
            console.error("Falha ao carregar o cabeçalho:", error);
            headerPlaceholder.innerHTML = '<p class="text-red-500 text-center">Erro ao carregar o menu.</p>';
        }
    },

    /**
     * Inicializa os listeners da página de Login
     */
    initLoginPage() {
        const loginForm = document.getElementById('login-form');
        const loginError = document.getElementById('login-error');

        // URL do Webhook do N8N (ProduPop - Admin Login)
        const N8N_WEBHOOK_URL = 'https://work.produ-cloud.com/webhook/produpop_envia_login';

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const submitButton = loginForm.querySelector('button[type="submit"]');
            const originalButtonText = submitButton.innerText;

            // Estado de carregamento
            submitButton.disabled = true;
            submitButton.innerText = 'Entrando...';
            loginError.classList.add('hidden');

            try {
                const response = await fetch(N8N_WEBHOOK_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (response.ok) {
                    // Login com sucesso
                    // Salva o token e dados do usuário (se retornados)
                    // O N8N retorna um JWT no nó "JWT" -> "Respond to Webhook"
                    // Assumindo que a resposta seja algo como { "token": "...", "user": { ... } }
                    // Ou se for direto o JWT, precisamos ajustar. 
                    // Baseado no JSON do usuário, o último nó é "Respond to Webhook" ligado ao "JWT".
                    // O nó JWT gera o token. O Respond to Webhook deve retornar esse token.

                    // Vamos salvar o que vier por enquanto.
                    localStorage.setItem('authToken', JSON.stringify(data));
                    localStorage.setItem('user', username); // Salva o usuário para referência

                    window.location.href = 'dashboard.html';
                } else {
                    // Erro de login (401 ou outro)
                    throw new Error(data.status || 'Erro ao fazer login.');
                }
            } catch (error) {
                console.error('Erro no login:', error);
                loginError.textContent = error.message || 'Erro de conexão com o servidor.';
                loginError.classList.remove('hidden');
            } finally {
                submitButton.disabled = false;
                submitButton.innerText = originalButtonText;
            }
        });
    },

    /**
     * Inicializa os listeners da página de Dashboard
     */
    initDashboardPage() {
        // Anexa o clique do botão "Editar"
        const editButton = document.getElementById('edit-pop-001');
        if (editButton) {
            editButton.addEventListener('click', () => {
                // Salva o ID no localStorage para o editor saber qual POP carregar
                localStorage.setItem('editPopId', 'POP-001');
                window.location.href = 'editor.html';
            });
        }

        // Anexa o clique do botão "Novo POP"
        const newPopButton = document.getElementById('new-pop-button');
        if (newPopButton) {
            newPopButton.addEventListener('click', () => {
                localStorage.removeItem('editPopId'); // Limpa o ID
                window.location.href = 'editor.html';
            });
        }
    },

    /**
     * Inicializa os listeners da página do Editor
     */
    initEditorPage() {
        // Tenta carregar o POP salvo no localStorage
        const popIdToEdit = localStorage.getItem('editPopId');
        const popData = popIdToEdit ? mockAdminData[popIdToEdit] : mockAdminData['empty'];
        this.openEditor(popData);

        // "Liga" o editor mermaid
        const mermaidEditor = document.getElementById('mermaid-code');
        if (mermaidEditor) {
            mermaidEditor.addEventListener('input', () => this.handleMermaidInput());
        }

        // "Liga" o botão de Adicionar Etapa
        const addStepButton = document.getElementById('add-step-button');
        if (addStepButton) {
            addStepButton.addEventListener('click', () => this.addStep());
        }
    },

    /**
     * Inicializador Principal da Aplicação
     */
    init() {
        // Configuração inicial do Mermaid (global)
        if (typeof mermaid !== 'undefined') {
            mermaid.initialize({
                startOnLoad: false,
                theme: 'neutral',
                flowchart: {
                    useMaxWidth: false
                }
            });
        }

        // Detecta em qual página estamos e roda a inicialização correta
        if (document.getElementById('page-login')) {
            this.initLoginPage();
        } else if (document.getElementById('page-dashboard')) {
            this.loadHeader(); // Carrega o cabeçalho
            this.initDashboardPage();
        } else if (document.getElementById('page-editor')) {
            this.loadHeader(); // Carrega o cabeçalho
            this.initEditorPage();
        }
    }
};

// Dispara o inicializador quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});